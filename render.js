// Hamdeok photographic material model, RGB samples from the trained network.
const palette = [
  [
    [0.72553, 0.77449, 0.73445],
    [0.69691, 0.7592, 0.72344],
    [0.6689, 0.744, 0.71244],
    [0.64163, 0.72896, 0.70151],
    [0.6152, 0.71412, 0.6907],
    [0.58976, 0.69955, 0.68006],
    [0.5654, 0.6853, 0.66964],
    [0.54223, 0.67143, 0.65948],
    [0.52034, 0.65798, 0.64963],
    [0.49981, 0.64499, 0.64011],
    [0.4807, 0.63251, 0.63097],
    [0.46305, 0.62056, 0.62223],
    [0.44691, 0.60918, 0.61392],
    [0.43227, 0.59838, 0.60606],
    [0.41914, 0.58816, 0.59866],
    [0.40747, 0.57855, 0.59174],
    [0.39723, 0.56953, 0.5853],
    [0.38835, 0.56109, 0.57936],
    [0.38074, 0.55322, 0.57389],
    [0.3743, 0.5459, 0.56892],
    [0.36893, 0.53908, 0.56442],
    [0.3645, 0.53275, 0.56039],
    [0.36087, 0.52686, 0.55682],
    [0.35792, 0.52137, 0.55369],
    [0.3555, 0.51624, 0.55099],
    [0.35348, 0.51142, 0.54869],
    [0.35173, 0.50687, 0.54677],
    [0.35014, 0.50256, 0.54523],
    [0.34857, 0.49843, 0.54402],
    [0.34694, 0.49445, 0.54314],
    [0.34515, 0.49059, 0.54256],
    [0.34313, 0.48681, 0.54225],
  ],
  [
    [0.56756, 0.49816, 0.5015],
    [0.56103, 0.50262, 0.50526],
    [0.55564, 0.50762, 0.50934],
    [0.55147, 0.51317, 0.51378],
    [0.5486, 0.51929, 0.51858],
    [0.5471, 0.52599, 0.52376],
    [0.54701, 0.53329, 0.52933],
    [0.54839, 0.54117, 0.53531],
    [0.55126, 0.54965, 0.54168],
    [0.55562, 0.55869, 0.54846],
    [0.56146, 0.5683, 0.55562],
    [0.56877, 0.57843, 0.56316],
    [0.57748, 0.58906, 0.57106],
    [0.58754, 0.60014, 0.5793],
    [0.59884, 0.61162, 0.58784],
    [0.61129, 0.62345, 0.59667],
    [0.62476, 0.63555, 0.60575],
    [0.63911, 0.64787, 0.61503],
    [0.65417, 0.66032, 0.62449],
    [0.66978, 0.67283, 0.63408],
    [0.68578, 0.68532, 0.64376],
    [0.70197, 0.6977, 0.65348],
    [0.71817, 0.7099, 0.66321],
    [0.73421, 0.72182, 0.6729],
    [0.74992, 0.7334, 0.68251],
    [0.76512, 0.74456, 0.692],
    [0.77968, 0.75523, 0.70132],
    [0.79344, 0.76535, 0.71045],
    [0.80628, 0.77485, 0.71934],
    [0.8181, 0.78369, 0.72796],
    [0.82881, 0.79183, 0.73629],
    [0.83832, 0.79923, 0.74429],
  ],
  [
    [0.15531, 0.14032, 0.12409],
    [0.15098, 0.14231, 0.12572],
    [0.14814, 0.14498, 0.12793],
    [0.14678, 0.14833, 0.13073],
    [0.14688, 0.15234, 0.13411],
    [0.14838, 0.15698, 0.13808],
    [0.15123, 0.16224, 0.14262],
    [0.15533, 0.16806, 0.14771],
    [0.16057, 0.1744, 0.15334],
    [0.16685, 0.18121, 0.15948],
    [0.17401, 0.18842, 0.1661],
    [0.18191, 0.19598, 0.17318],
    [0.19039, 0.20381, 0.18067],
    [0.19929, 0.21185, 0.18855],
    [0.20844, 0.22001, 0.19676],
    [0.21769, 0.22823, 0.20528],
    [0.22686, 0.23643, 0.21406],
    [0.23582, 0.24455, 0.22305],
    [0.24442, 0.25252, 0.23222],
    [0.25253, 0.26028, 0.24152],
    [0.26004, 0.26777, 0.25092],
    [0.26684, 0.27495, 0.26037],
    [0.27287, 0.28175, 0.26984],
    [0.27805, 0.28815, 0.27928],
    [0.28233, 0.29412, 0.28867],
    [0.28567, 0.29962, 0.29798],
    [0.28806, 0.30463, 0.30716],
    [0.28948, 0.30914, 0.3162],
    [0.28993, 0.31313, 0.32506],
    [0.28943, 0.31661, 0.33374],
    [0.288, 0.31957, 0.34219],
    [0.28567, 0.322, 0.35042],
  ],
];
async function setup(canvas) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!gl)
    throw Error(
      "WebGL 2를 사용할 수 없습니다. 브라우저의 그래픽 가속을 켜고 다시 열어 주세요.",
    );
  const mobile = matchMedia("(pointer:coarse)").matches;
  function loadImage(src) {
    const img = new Image();
    img.src = src;
    return img;
  }
  const image = loadImage(
    mobile || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 6144
      ? "sky-small.jpg"
      : "sky.jpg",
  );
  const sand = loadImage("sand.jpg"),
    rock = loadImage("rock.jpg"),
    hill = loadImage("seoubong.jpg"),
    sandN = loadImage("sand-normal.jpg"),
    stoneN = loadImage("stone-normal.jpg"),
    wood = loadImage("wood.jpg"),
    waves = loadImage("waves.jpg");
  function program(v, f) {
    const p = gl.createProgram();
    for (const [type, code] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(
        s,
        "#version 300 es\nprecision highp float;\nprecision highp int;\n" +
          code,
      );
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(p));
    const loc = { p };
    for (const k of [
      "res",
      "basis",
      "scale",
      "eye",
      "seconds",
      "field",
      "sand",
      "rock",
      "sky",
      "paletteMap",
      "shadowMap",
      "hill",
      "sandN",
      "stoneN",
      "wood",
      "waves",
      "colorTex",
      "mirrorTex",
      "depthTex",
      "mirror",
    ])
      loc[k] = gl.getUniformLocation(p, k);
    return loc;
  }
  const world = program(vertex, surface),
    sky = program(background, horizon),
    ocean = program(background, composite),
    shadow = program("#define SHADOW\n" + vertex, "void main(){}");
  const { groups, rocks } = buildWorld(gl, mobile);
  const tex = gl.TEXTURE_2D;
  function texture(unit, repeat) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    const t = gl.createTexture();
    gl.bindTexture(tex, t);
    for (const v of [gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER])
      gl.texParameteri(tex, v, gl.LINEAR);
    if (!repeat)
      for (const v of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(tex, v, gl.CLAMP_TO_EDGE);
    return t;
  }
  try {
    await Promise.all(
      [image, sand, rock, hill, sandN, stoneN, wood, waves].map((img) =>
        img.decode(),
      ),
    );
  } catch {
    throw Error("풍경을 불러오지 못했습니다. 새로고침해 주세요.");
  }
  for (const [i, img] of [
    [0, image],
    [3, sand],
    [4, rock],
    [5, hill],
    [6, sandN],
    [7, stoneN],
    [8, wood],
    [9, waves],
  ]) {
    texture(i, i !== 5);
    gl.texImage2D(tex, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    if (i === 0) gl.texParameteri(tex, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    else {
      gl.generateMipmap(tex);
      gl.texParameteri(tex, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
  }
  const noise = new Uint8Array(512 * 512);
  let seed = 814;
  for (let i = 0; i < noise.length; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    noise[i] = seed & 255;
  }
  texture(1, true);
  gl.texImage2D(tex, 0, gl.R8, 512, 512, 0, gl.RED, gl.UNSIGNED_BYTE, noise);
  texture(13, false);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(
    tex,
    0,
    gl.RGB8,
    32,
    3,
    0,
    gl.RGB,
    gl.UNSIGNED_BYTE,
    Uint8Array.from(palette.flat(2), (x) => Math.round(x * 255)),
  );
  const depth = texture(2, false),
    size = Math.min(mobile ? 2048 : 4096, gl.getParameter(gl.MAX_TEXTURE_SIZE));
  gl.texParameteri(tex, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(tex, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.texImage2D(
    tex,
    0,
    gl.DEPTH_COMPONENT24,
    size,
    size / 2,
    0,
    gl.DEPTH_COMPONENT,
    gl.UNSIGNED_INT,
    null,
  );
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, tex, depth, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
    throw Error("그림자 버퍼를 만들 수 없습니다.");
  gl.enable(gl.DEPTH_TEST);
  const draw = (g) => {
    gl.bindVertexArray(g.vao);
    gl.drawArrays(gl.TRIANGLES, 0, g.size);
  };
  // Resolve the opaque pass and a reflected camera into separate render targets.
  function target(unit, du) {
    const f = gl.createFramebuffer(),
      rgb = texture(unit, false);
    const dep = du ? texture(du, false) : gl.createRenderbuffer();
    let width = 0,
      height = 0;
    return (w, h) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.viewport(0, 0, w, h);
      if (width === w && height === h) return;
      width = w;
      height = h;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(tex, rgb);
      gl.texImage2D(tex, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        tex,
        rgb,
        0,
      );
      if (du) {
        gl.activeTexture(gl.TEXTURE0 + du);
        gl.bindTexture(tex, dep);
        gl.texParameteri(tex, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(tex, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texImage2D(
          tex,
          0,
          gl.DEPTH_COMPONENT24,
          w,
          h,
          0,
          gl.DEPTH_COMPONENT,
          gl.UNSIGNED_INT,
          null,
        );
        gl.framebufferTexture2D(
          gl.FRAMEBUFFER,
          gl.DEPTH_ATTACHMENT,
          tex,
          dep,
          0,
        );
      } else {
        gl.bindRenderbuffer(gl.RENDERBUFFER, dep);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
        gl.framebufferRenderbuffer(
          gl.FRAMEBUFFER,
          gl.DEPTH_ATTACHMENT,
          gl.RENDERBUFFER,
          dep,
        );
      }
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw Error("화면 버퍼를 만들 수 없습니다.");
    };
  }
  const solid = target(10, 11),
    reflected = target(12);
  let lastShadow = -1;
  function render(camera, t) {
    const { x, y, z, yaw, pitch } = camera;
    const s = Math.sin(yaw),
      c = Math.cos(yaw),
      u = Math.sin(pitch),
      v = Math.cos(pitch);
    const matrix = [c, 0, -s, -s * u, v, -c * u, s * v, u, c * v];
    const w = canvas.width,
      h = canvas.height;
    const normalFov = Math.min(2.3, Math.max(1.32, (w / h) * 1.28)),
      wideFov = Math.min(2.65, Math.max(1.045, (w / h) * 1.315)),
      sy = normalFov + (wideFov - normalFov) * (camera.air || 0),
      sx = (sy * h) / w;

    gl.enable(gl.DEPTH_TEST);
    if (lastShadow < 0) {
      lastShadow = t;
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.viewport(0, 0, size, size / 2);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadow.p);
      gl.uniform1f(shadow.seconds, t);
      for (let i = 0; i < groups.length; i++) {
        const g = groups[i];
        if (g.shadow && !g.visitors) draw(g);
      }
    }

    function use(l, ref = false) {
      gl.useProgram(l.p);
      gl.uniform1f(l.seconds, t);
      gl.uniform2f(l.res, w, h);
      gl.uniformMatrix3fv(
        l.basis,
        false,
        ref ? [c, 0, -s, -s * u, -v, -c * u, s * v, -u, c * v] : matrix,
      );
      gl.uniform2f(l.scale, sx, sy);
      gl.uniform3f(l.eye, x, ref ? -y : y, z);
      gl.uniform1i(l.mirror, ref);
      gl.uniform1i(l.sky, 0);
      gl.uniform1i(l.field, 1);
      gl.uniform1i(l.paletteMap, 13);
    }
    for (let ref of [true, false]) {
      if (ref) reflected(Math.ceil(w * 0.56), Math.ceil(h * 0.56));
      else solid(w, h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      use(world, ref);
      for (let [i, k] of [
        "shadowMap",
        "sand",
        "rock",
        "hill",
        "sandN",
        "stoneN",
        "wood",
      ].entries())
        gl.uniform1i(world[k], i + 2);
      for (const g of groups) {
        if (g.visitors && y < 12) continue;
        if (g.r) {
          if (ref) continue;
          let dx = g.x - x,
            dy = 2 - y,
            dz = g.z - z,
            front = dx * s + dz * c,
            along = front * v + dy * u;
          if (
            along < -5 ||
            dx * dx + dz * dz > 1450 ||
            Math.abs(dx * c - dz * s) * sx > along + 5 * (1 + sx) ||
            Math.abs(dy * v - front * u) * sy > along + 5 * (1 + sy)
          )
            continue;
        }
        draw(g);
      }
      gl.bindVertexArray(null);
      use(sky, ref);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.DEPTH_TEST);
    use(ocean);
    gl.uniform1i(ocean.waves, 9);
    gl.uniform1i(ocean.colorTex, 10);
    gl.uniform1i(ocean.depthTex, 11);
    gl.uniform1i(ocean.mirrorTex, 12);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { render, height, track, rocks };
}
