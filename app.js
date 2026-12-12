const $ = (q) => document.querySelector(q),
  canvas = $("canvas"),
  help = $("dialog");
const { sin, cos, hypot, atan2, min, max, exp, PI } = Math;
const clamp = (x, a, b) => max(a, min(x, b));
const wrap = (a) => atan2(sin(a), cos(a));
let noteTimer;
function note(s) {
  $("#note").textContent = s;
  $("#note").classList.add("show");
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => $("#note").classList.remove("show"), 1700);
}
let ctx, master, windBuffer;
function noiseSource(frequency, volume) {
  const node = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain();
  node.buffer = windBuffer;
  node.loop = true;
  filter.frequency.value = frequency;
  gain.gain.value = volume;
  node.connect(filter).connect(gain).connect(master);
  node.start(0, Math.random() * 8);
  return gain;
}
function toggleSound() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    windBuffer = ctx.createBuffer(1, ctx.sampleRate * 10, ctx.sampleRate);
    const data = windBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    for (const [freq, vol, rate] of [
      [310, 0.26, 0.157],
      [1300, 0.091, 0.157],
      [5200, 0.021, 0.161],
    ]) {
      const gain = noiseSource(freq, vol),
        lfo = ctx.createOscillator(),
        amount = ctx.createGain();
      lfo.frequency.value = rate;
      amount.gain.value = vol * 0.76;
      lfo.connect(amount).connect(gain.gain);
      lfo.start();
    }
  }
  ctx.resume();
  const enabled = $("#audio").getAttribute("aria-pressed") !== "true";
  master.gain.setTargetAtTime(enabled ? 1 : 0, ctx.currentTime, 0.12);
  $("#audio").setAttribute("aria-pressed", String(enabled));
  $("#audio").title = enabled ? "파도 소리 끄기" : "파도 소리 켜기";
  $("#audio").setAttribute("aria-label", $("#audio").title);
}
function step() {
  if (!ctx || $("#audio").getAttribute("aria-pressed") !== "true") return;
  const t = ctx.currentTime;
  for (const [frequency, volume, delay] of [
    [240, 1.05, 0],
    [2900, 0.13, 0.035],
  ]) {
    const src = ctx.createBufferSource(),
      b = ctx.createBiquadFilter(),
      g = ctx.createGain();
    src.buffer = windBuffer;
    b.frequency.value = frequency * (0.83 + 0.34 * Math.random());
    g.gain.setValueAtTime(0, t + delay);
    g.gain.linearRampToValueAtTime(volume, t + delay + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.32);
    src.connect(b).connect(g).connect(master);
    src.start(t + delay, Math.random() * 9, 0.34);
  }
}
async function main() {
  const { render, height, track, rocks } = await setup(canvas);
  const stops = [0, 67, 132],
    keys = new Set(),
    camera = {};
  let x,
    y,
    z,
    yaw,
    pitch,
    auto = false,
    drag = null,
    joy = null,
    joyX = 0,
    joyY = 0;
  let travel = 0,
    swing = 0,
    time = 0,
    lookOffset = 0;
  let air = true,
    altitude = 64,
    flight = null;
  function mode(flying) {
    air = flying;
    document.body.classList.toggle("air", air);
    $("#view span").textContent = air ? "지상으로" : "항공 전경";
    $(".guide kbd:last-of-type").parentElement.lastChild.textContent = air
      ? "비행"
      : "이동";
  }
  function overview() {
    setAuto(false);
    flight = null;
    mode(true);
    const narrow = innerWidth < innerHeight;
    x = narrow ? -375 : -245;
    z = 83;
    altitude = y = narrow ? 102 : 63;
    yaw = PI / 2;
    pitch = narrow ? -0.21 : -0.184;
    swing = travel = 0;
    route();
  }
  function changeView() {
    if (air) place(1);
    else overview();
  }
  $("#view").onclick = changeView;
  $("#home").onclick = overview;
  const climb = (delta) => {
    if (air && !flight) altitude = clamp(altitude + delta, 21, 168);
  };
  $("#higher").onclick = () => climb(12);
  $("#lower").onclick = () => climb(-12);
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (air && !help.open) {
        e.preventDefault();
        climb(-clamp(e.deltaY * 0.086, -11, 11));
      }
    },
    { passive: false },
  );
  function course(z) {
    return Math.atan((track(z + 5) - track(z)) / 5);
  }
  function setAuto(v) {
    if (!v && flight) {
      flight = null;
      altitude = clamp(y, 21, 168);
    }
    auto = v;
    $("#auto").setAttribute("aria-pressed", String(v));
    $("#auto span").textContent = v ? "산책 중지" : "자동 산책";
    if (v) lookOffset = 0;
  }
  function jump(to, view = course(to), tilt = -0.095) {
    flight = null;
    mode(false);
    setAuto(false);
    z = to;
    x = track(z);
    y = height(x, z) + 1.575;
    yaw = view;
    pitch = tilt;
    travel = swing = 0;
    route();
  }
  function place(i) {
    jump(stops[i], [-0.12, -0.51, -1.14][i], [-0.129, -0.084, -0.13][i]);
  }
  const markers = Array.from(document.querySelectorAll("[data-stop]"));
  overview();
  markers.forEach((el, i) => (el.onclick = () => place(i)));
  function route() {
    const at = air ? 0 : clamp(z, 0, stops[2]);
    const progress =
      at < 67 ? (50 * at) / 67 : 50 + (50 * (at - 67)) / (stops[2] - 67);
    $("#route").style.setProperty("--progress", progress + "%");
    markers.forEach((b, i) =>
      b.setAttribute(
        "aria-current",
        String(!air && Math.abs(at - stops[i]) < 0.6),
      ),
    );
  }
  function toggleWalk() {
    if (air) {
      if (flight) {
        flight = null;
        setAuto(false);
        altitude = clamp(y, 21, 168);
        return;
      }
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        place(0);
        setAuto(true);
        return;
      }
      flight = { x, y, z, yaw, pitch, t: 0 };
      setAuto(true);
      return;
    }
    if (!auto && (z >= stops[2] - 0.02 || Math.abs(x - track(z)) > 1.1))
      place(0);
    setAuto(!auto);
  }
  $("#auto").onclick = toggleWalk;
  $("#audio").onclick = toggleSound;
  $("#help").onclick = () => {
    clear();
    help.showModal();
  };
  $("#close").onclick = () => help.close();
  help.onclick = (e) => {
    const r = help.getBoundingClientRect();
    if (
      e.target === help &&
      (e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom)
    )
      help.close();
  };
  $("#full").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      note("이 브라우저에서는 전체 화면을 사용할 수 없어요");
    }
  };

  if (!document.fullscreenEnabled) $("#full").style.display = "none";
  document.addEventListener("fullscreenchange", () => {
    const on = !!document.fullscreenElement;
    $("#full").setAttribute("aria-pressed", String(on));
    $("#full").title = on ? "전체 화면 종료" : "전체 화면";
    $("#full").setAttribute("aria-label", $("#full").title);
  });
  const moves = [
    "KeyQ",
    "KeyE",
    "KeyW",
    "KeyA",
    "KeyS",
    "KeyD",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "ShiftLeft",
    "ShiftRight",
  ];
  window.addEventListener("keydown", (e) => {
    if (help.open || e.ctrlKey || e.metaKey || e.altKey) return;
    const code = e.code;
    if (moves.includes(code)) {
      e.preventDefault();
      keys.add(code);
      if (auto && !code.startsWith("Shift")) setAuto(false);
    }
    if (e.repeat) return;
    if (code === "KeyR") {
      if (air) overview();
      else jump(clamp(z, 0, 132));
    }
    if (code === "KeyV") changeView();
    if (code === "KeyH") document.body.classList.toggle("clean");
    if (code === "Escape") document.body.classList.remove("clean");
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  function clear() {
    keys.clear();
    drag = joy = null;
    joyX = joyY = 0;
    $("#stick div").style.transform = "";
  }
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", () => {
    clear();
    if (ctx) {
      if (document.hidden) ctx.suspend();
      else ctx.resume();
    }
  });
  canvas.onpointerdown = (e) => {
    if (drag || e.button !== 0) return;
    canvas.focus();
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  canvas.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const f = 1.62 / Math.min(innerHeight, 900);
    const dx = (e.clientX - drag.x) * f;
    yaw += dx;
    if (auto) lookOffset += dx;
    pitch = clamp(pitch - (e.clientY - drag.y) * f, -1.24, 1.18);
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onlostpointercapture = () => (drag = null);
  const stick = $("#stick");
  function turn(e) {
    if (joy !== e.pointerId) return;
    const r = stick.getBoundingClientRect(),
      a = e.clientX - r.left - r.width * 0.5,
      b = e.clientY - r.top - r.height * 0.5;
    const length = max(32, hypot(a, b));
    joyX = a / length;
    joyY = -b / length;
    $("#stick div").style.transform =
      "translate(" + joyX * 32 + "px," + -joyY * 32 + "px)";
  }
  stick.onpointerdown = (e) => {
    joy = e.pointerId;
    stick.setPointerCapture(joy);
    setAuto(false);
    turn(e);
  };
  stick.onpointermove = turn;
  stick.onlostpointercapture = () => {
    joy = null;
    joyX = joyY = 0;
    $("#stick div").style.transform = "";
  };
  let lastWarn = -10;
  function move(dt) {
    let oldX = x,
      oldZ = z;
    const key = (k) => (keys.has(k) ? 1 : 0);
    if (air) {
      if (flight) {
        const start = flight;
        start.t += dt;
        const t = ease(0, 5.6, start.t);
        x = start.x + (track(0) - start.x) * t;
        z = start.z * (1 - t) - 31 * sin(PI * t);
        const target = height(track(0), 0) + 1.575;
        y = target + (start.y - target) * (1 - t) + 16 * sin(t * PI);
        yaw =
          start.yaw + wrap(-0.12 - start.yaw) * ease(0.43, 1, t) + lookOffset;
        pitch = start.pitch + (-0.129 - start.pitch) * t - 0.18 * sin(PI * t);
        if (t >= 1) {
          const finalLook = lookOffset;
          place(0);
          setAuto(true);
          lookOffset = finalLook;
          yaw += lookOffset;
        }
      } else {
        yaw += (key("ArrowRight") - key("ArrowLeft")) * dt * 1.27;
        climb((key("KeyE") - key("KeyQ")) * dt * 36);
        const f =
          key("KeyW") + key("ArrowUp") - key("KeyS") - key("ArrowDown") + joyY;
        const side = key("KeyD") - key("KeyA") + joyX;
        const speed =
          (dt * (key("ShiftLeft") || key("ShiftRight") ? 69 : 32)) /
          max(1, hypot(f, side));
        x = clamp(x + (sin(yaw) * f + cos(yaw) * side) * speed, -425, 44);
        z = clamp(z + (cos(yaw) * f - sin(yaw) * side) * speed, -92, 221);
        const previousY = y;
        y += (altitude - y) * (1 - exp(-dt * 6));
        pitch = clamp(pitch - (y - previousY) * 0.0028, -1.48, 1.18);
      }
      const str = Math.round(y) + " m";
      if ($("#home span").textContent !== str)
        $("#home span").textContent = str;
      Object.assign(camera, { x, y, z, yaw, pitch, air: ease(6, 21, y) });
      return;
    }
    camera.air = 0;
    if (auto) {
      const dz = dt * 2.74 * clamp((stops[2] - z) * 0.8, 0.18, 1);
      z = Math.min(z + dz, stops[2]);
      x = track(z) + (oldX - track(oldZ)) * exp(-dt * 2.4);
      const pan = clamp((z - 65) / 67, 0, 1);
      yaw +=
        wrap(
          (course(z) * 0.55 - 0.35) * (1 - pan) - 1.28 * pan + lookOffset - yaw,
        ) *
        (1 - exp(-dt * 3.5));
      if (z >= stops[2]) {
        setAuto(false);
        note("물가에 도착했습니다");
      }
    } else {
      yaw += (key("ArrowRight") - key("ArrowLeft")) * dt * 1.64;
      const f =
        key("KeyW") + key("ArrowUp") - key("KeyS") - key("ArrowDown") + joyY;
      const side = key("KeyD") - key("KeyA") + joyX;
      const speed =
        ((key("ShiftLeft") || key("ShiftRight") ? 5.5 : 2.26) * dt) /
        max(1, hypot(f, side));
      const nextZ = z + (cos(yaw) * f - sin(yaw) * side) * speed,
        nextX = x + (sin(yaw) * f + cos(yaw) * side) * speed;
      z = clamp(nextZ, -7, 158);

      let slideX = nextX;
      // Deflect the walker around the larger basalt boulders.
      if (f || side)
        for (let i = 0; i < rocks.length; i += 3) {
          const dx = slideX - rocks[i],
            dz = z - rocks[i + 1],
            r = rocks[i + 2],
            dist = hypot(dx, dz);
          if (dist < r && dist > 0.0001) {
            slideX += dx * (r / dist - 1);
            z = clamp(z + dz * (r / dist - 1), -7, 158);
          }
        }
      const waterLimit = shore(z) - 14;
      const westPoint = -8 - 36 * ease(41, 52, z);
      x = clamp(
        slideX,
        z < 52 ? Math.max(westPoint, waterLimit) : waterLimit,
        41,
      );
      // Keep the walking camera on the beach side of the breakwater.
      if (z > 132 && x < 21) {
        const wall = 130.9 + 0.356 * (18 - x);
        if (z > wall) z = wall;
      }
      if (z < 12 && Math.abs(oldX - track(oldZ)) < 1.18 && oldZ < 12)
        x = clamp(x, track(z) - 1.16, track(z) + 1.16);
      if (
        z < 12 &&
        Math.abs(oldX - track(oldZ)) >= 1.18 &&
        Math.abs(x - track(z)) < 1.6
      )
        x = track(z) + Math.sign(oldX - track(oldZ)) * 1.61;
      if (
        time - lastWarn > 3 &&
        hypot(nextZ - z, nextX - x) > 0.002 &&
        hypot(x - oldX, z - oldZ) < 0.002
      ) {
        note(
          z < 12 && Math.abs(x - track(z)) < 1.2
            ? "데크 끝에서 모래사장으로 내려갈 수 있어요"
            : "산책 구역 끝입니다",
        );
        lastWarn = time;
      }
    }
    const moved = hypot(x - oldX, z - oldZ),
      before = Math.floor(travel / 0.84);
    travel += moved;
    if (Math.floor(travel / 0.84) > before) step();
    swing += ((moved > 0.0005 ? 1 : 0) - swing) * (1 - exp(-dt * 11));
    const phase = (travel / 0.84) * PI;
    y += (height(x, z) + 1.575 - y) * (1 - exp(-dt * 18));
    const lean = 0.033 * sin(phase) * swing;
    Object.assign(camera, {
      x: x + cos(yaw) * lean,
      z: z - sin(yaw) * lean,
      y: y - 0.021 * cos(phase * 2 - 0.62) * swing,
      yaw,
      pitch: pitch + 0.002 * sin(phase * 2) * swing,
    });
    if (moved || !time || !$("#route").style.length) route();
  }
  function resize() {
    const factor = min(
      devicePixelRatio,
      2,
      Math.sqrt(
        (matchMedia("(pointer:coarse)").matches ? 1200000 : 2350000) /
          (innerWidth * innerHeight),
      ),
    );
    canvas.width = Math.round(innerWidth * factor);
    canvas.height = Math.round(innerHeight * factor);
  }
  resize();
  window.addEventListener("resize", resize);
  let last = performance.now();
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 0.08);
    last = now;
    if (!help.open) move(dt);
    time += dt;
    render(camera, time);
    requestAnimationFrame(frame);
  }
  move(0);
  frame(last);
  $("#loading").remove();
  canvas.onwebglcontextlost = (e) => {
    e.preventDefault();
    note("그래픽 연결이 끊겼습니다. 페이지를 새로고침해 주세요.");
  };
  canvas.onwebglcontextrestored = () => location.reload();
}
main().catch((e) => {
  console.error(e);
  $("#loading").textContent = e.message;
});
