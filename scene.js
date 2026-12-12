// +z east, +x inland
function shore(z) {
  return (
    0.0018 * (z - 42) ** 2 -
    3 +
    1.1 * sin(z * 0.095) -
    9 * exp(-(((z + 6) / 12) ** 2)) -
    21 * exp(-(((z - 105) / 22) ** 2))
  );
}
function ease(a, b, v) {
  let t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
function track(z) {
  const t = ease(11, 32, z);
  return (
    (3 - 0.14 * z) * (1 - t) + (shore(z) + 4.4 - 6.1 * ease(32, 70, z)) * t
  );
}
function ground(x, z) {
  let d = x - shore(z),
    dune = 2.95 * ease(17, -4, z) * ease(-6, 2, x);
  return (
    d * 0.072 +
    (sin(z * 0.65 + x) * 0.046 +
      sin(z * 1.42 - x * 0.77) * 0.022 +
      0.14 * sin(x * 0.53 + z * 0.23)) *
      ease(1, 10, d) +
    dune +
    ease(14, 22, x) * 1.6
  );
}
function deck(z) {
  return ground(track(z), z) + 0.24 - 0.2 * ease(10, 13, z);
}
function height(x, z) {
  return z < 13 && Math.abs(x - track(z)) < 1.45 ? deck(z) : ground(x, z);
}
function buildWorld(gl, mobile) {
  let seed = 912345;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const rnd = (a, b) => a + (b - a) * rand(),
    TAU = PI * 2;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul = (a, t) => [a[0] * t, a[1] * t, a[2] * t];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const unit = (a) => mul(a, 1 / (hypot(...a) || 1));
  const polar = (a, r, h = 0) => [cos(a) * r, h, sin(a) * r];
  const rocks = [],
    groups = [];
  let data = new Float32Array(11 * 300000),
    idx = 0;
  function vert(a, n, c, k, b = 0) {
    if (idx >= data.length) {
      const buf = new Float32Array(data.length * 2);
      buf.set(data);
      data = buf;
    }
    data.set(a, idx);
    data.set(n, idx + 3);
    data.set(c, idx + 6);
    data[idx + 9] = b;
    data[idx + 10] = k;
    idx += 11;
  }
  function tri(a, b, c, col, k = 1, n = null) {
    n = n || unit(cross(sub(b, a), sub(c, a)));
    vert(a, n, col, k);
    vert(b, n, col, k);
    vert(c, n, col, k);
  }
  function quad(a, b, c, d, col, k = 1) {
    tri(a, b, c, col, k);
    tri(c, d, a, col, k);
  }
  function group(shadow = true, x = 0, z = 0, r = 0) {
    if (!idx) return;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, idx), gl.STATIC_DRAW);
    [3, 3, 3, 1, 1].forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(
        i,
        size,
        gl.FLOAT,
        false,
        44,
        [0, 12, 24, 36, 40][i],
      );
    });
    groups.push({ vao, size: idx / 11, x, z, r, shadow });
    idx = 0;
  }
  function tube(a, b, r, R, col, k = 1, N = 8) {
    const dir = unit(sub(b, a)),
      u = unit(cross(dir, Math.abs(dir[0]) > 0.8 ? [0, 0, 1] : [1, 0, 0])),
      v = cross(dir, u);
    let l, h;
    for (let i = 0; i <= N; i++) {
      let d = add(mul(u, cos((i * TAU) / N)), mul(v, sin((i * TAU) / N))),
        m = add(a, mul(d, r)),
        t = add(b, mul(d, R));
      if (i) {
        quad(l, m, t, h, col, k);
        tri(b, h, t, col, k);
      }
      l = m;
      h = t;
    }
  }
  function box(x, y, z, w, h, d, col, k = 1) {
    const a = [x - w / 2, y, z - d / 2],
      b = [x + w / 2, y, z - d / 2],
      c = [x + w / 2, y, z + d / 2],
      e = [x - w / 2, y, z + d / 2],
      up = [0, h, 0];
    const p = [a, b, c, e, a],
      t = p.map((v) => add(v, up));
    for (let i = 0; i < 4; i++) quad(p[i], t[i], t[i + 1], p[i + 1], col, k);
    quad(...t.slice(0, 4).reverse(), col, k);
  }
  function blob(x, y, z, r, h, d, col, k = 2, N = 7, L = 4) {
    let last,
      twist = rnd(-0.5, 0.5);
    for (let j = 0; j <= L; j++) {
      let row = [],
        a = PI * (j / L - 0.5),
        w = cos(a),
        v = sin(a);
      for (let i = 0; i < N; i++) {
        let f = ((i + 0.32 * (j % 2) + rnd(-0.16, 0.16)) * TAU) / N,
          s = w * rnd(0.78, 1.18);
        row.push([
          x + r * (s * cos(f) + twist * v),
          y + h * (v + w * rnd(-0.16, 0.16)),
          z + d * s * sin(f),
        ]);
      }
      if (j)
        for (let i = 0; i < N; i++) {
          let t = (i + 1) % N;
          quad(last[i], row[i], row[t], last[t], mul(col, rnd(0.92, 1.06)), k);
        }
      last = row;
    }
  }
  const wood = [0.49, 0.323, 0.202],
    cream = [1, 0.964, 0.86],
    black = [0.22, 0.217, 0.22],
    leaf = [0.23, 0.395, 0.12];
  function grid(x1, x2, z1, z2, n, m, fn, col, k) {
    let last;
    for (let i = 0; i <= n; i++) {
      let row = [],
        x = x1 + ((x2 - x1) * i) / n;
      for (let j = 0; j <= m; j++) {
        let z = z1 + ((z2 - z1) * j) / m;
        row.push([x, fn(x, z), z]);
        if (i && j) quad(last[j - 1], last[j], row[j], row[j - 1], col, k);
      }
      last = row;
    }
  }
  grid(-32, 46, -48, 145, 130, 322, ground, cream, 0);
  group();
  function hill(x, z) {
    let u = (x + 47) / 152,
      v = (z - 344) / 129;
    let f =
      1 -
      u * u -
      v * v +
      0.058 * sin(x * 0.063 + z * 0.035) +
      0.024 * cos(z * 0.18 - x * 0.102) +
      0.014 * sin(z * 0.71 + x * 0.53);
    return (
      48 * Math.pow(max(0, f), 0.69) -
      3.4 +
      3 * sin(x * 0.03) * ease(0.1, 0.6, f)
    );
  }
  grid(-212, 110, 189, 487, 136, 108, hill, leaf, 4);
  for (let i = 0; i < 4400; i++) {
    let x = rnd(-202, 99),
      z = rnd(212, 361),
      y = hill(x, z);
    if (y < 1 || (y < 16 + 6 * sin(x * 0.068) && x > -137)) continue;
    let r = rnd(1.1, 3.8);
    blob(
      x,
      y,
      z,
      r,
      r * 0.88,
      r,
      mul([0.126, 0.272, 0.119], rnd(0.69, 1.22)),
      5,
      5,
      3,
    );
  }
  for (let i = 0; i < 560; i++) {
    let x = rnd(-205, 0),
      z = rnd(200, 331);
    if (Math.abs(hill(x, z)) < 2.9)
      blob(x, 0.3, z, 4, rnd(1, 4), 5, black, 2, 5, 3);
  }
  grid(
    10,
    110,
    99,
    290,
    35,
    67,
    (x, z) => ease(99, 155, z) * ease(10, 55, x) * (15 + 4 * sin(z * 0.16)) - 1,
    leaf,
    4,
  );
  group(false);
  // Sloping boardwalk
  for (let z = -10; z < 13; z += 0.218) {
    const at = (s, t, h = 0) => [track(t) + s, deck(t) + h, t];
    let f = z + 0.207;
    quad(
      at(-1.4, z),
      at(-1.4, f),
      at(1.4, f),
      at(1.4, z),
      mul([0.71, 0.545, 0.385], rnd(0.86, 1.09)),
      3,
    );
    quad(
      at(-1.4, f),
      at(-1.4, f, -0.105),
      at(1.4, f, -0.105),
      at(1.4, f),
      wood,
      3,
    );
    for (let s of [-1, 1]) {
      let l = s * 1.4;
      quad(at(l, z), at(l, z, -0.11), at(l, f, -0.11), at(l, f), wood, 3);
      tube(
        at(s * 1.04, z + 0.1),
        at(s * 1.04, z + 0.1, 0.005),
        0.014,
        0.014,
        black,
        1,
        6,
      );
    }
  }
  for (let s of [-1, 1])
    for (let i = -4; i <= 5; i++) {
      let z = i * 2.58 - 0.92,
        x = track(z) + s * 1.32,
        y = deck(z);
      tube([x, y - 0.64, z], [x, y + 0.94, z], 0.087, 0.074, wood, 3, 12);
      tube(
        [x, y + 0.94, z],
        [x, y + 0.947, z],
        0.074,
        0.074,
        [0.75, 0.61, 0.45],
      );
      for (let h of [0.4, 0.8]) {
        tube(
          [x, y + h - 0.05, z],
          [x, y + h + 0.05, z],
          0.088,
          0.088,
          [0.73, 0.59, 0.39],
          3,
        );
        if (i === 5) continue;
        let prev;
        for (let j = 0; j <= 10; j++) {
          let u = j / 10,
            t = z + 2.58 * u,
            pt = [
              track(t) + s * 1.32,
              y + (deck(z + 2.58) - y) * u + h - 0.14 * 4 * u * (1 - u),
              t,
            ];
          if (j) tube(prev, pt, 0.024, 0.024, [0.86, 0.739, 0.538], 3, 6);
          prev = pt;
        }
      }
    }
  group();
  function rock(x, z, r, y = ground(x, z), scale = 0.77) {
    const h = r * scale;
    blob(
      x,
      y - 0.13 * h,
      z,
      r,
      h,
      r * rnd(0.73, 1.15),
      mul(black, rnd(0.7, 1.25)),
      2,
      r > 0.65 ? 10 : 6,
      r > 0.65 ? 6 : 4,
    );
    if (h > 0.42 && z >= -10 && z < 92) rocks.push(x, z, r + 0.1);
  }
  for (let i = 0; i < 470; i++) {
    let z = rnd(-12, 13),
      x = rnd(-14, 13);
    if (
      Math.abs(x - track(z)) < 2.35 ||
      x < shore(z) - 6 ||
      (z > 5 && x > shore(z) - 1 && x < track(z))
    )
      continue;
    rock(x, z, rnd(0.13, 1.1));
  }
  for (let [X, Z, R] of [
    [-10, 16, 3],
    [-10, 19, 2],
    [-19, 36, 2.7],
    [-16, 55, 1.9],
    [-21, 72, 4.1],
    [-17, 76, 2.2],
    [-14, 90, 5],
    [-27, 102, 9],
    [-41, -22, 14],
    [-22, -30, 12],
  ]) {
    for (let i = 0; i < 58; i++) {
      let a = rand() * TAU,
        t = rand(),
        x = X + cos(a) * R * t * 1.45,
        z = Z + sin(a) * R * t;
      rock(
        x,
        z,
        rnd(0.33, 1.65) * (1.2 - 0.71 * t),
        max(-0.29, ground(x, z)),
        rnd(0.52, 1.06),
      );
    }
  }
  for (let i = 0; i < 900; i++) {
    let z = rnd(-4, 92),
      x = shore(z) + rnd(-2, 13);
    rock(x, z, 0.016 + rand() ** 6 * 0.058);
  }
  group();
  // Beach furniture
  function umbrella(x, z, r, col) {
    const y = ground(x, z),
      H = y + 2.56;
    rocks.push(x, z, 0.25);
    tube([x, y - 0.3, z], [x, H + 0.09, z], 0.038, 0.032, cream);
    const pt = (i, t) => [
      x + r * t * cos((i * TAU) / 36),
      H - r * (0.19 * t + 0.226 * t * t + 0.03 * cos((TAU * i) / 3) * t),
      z + r * t * sin((i * TAU) / 36),
    ];
    for (let i = 0; i < 36; i++) {
      const hue = Math.floor(i / 3) % 2 ? cream : col;
      for (let j = 0; j < 3; j++)
        quad(
          pt(i, j / 3),
          pt(i + 1, j / 3),
          pt(i + 1, (j + 1) / 3),
          pt(i, (j + 1) / 3),
          hue,
          7,
        );
      let a = pt(i, 1),
        b = pt(i + 1, 1);
      quad(
        a,
        b,
        add(b, [0, (i + 1) % 3 ? -0.154 : -0.09, 0]),
        add(a, [0, i % 3 ? -0.154 : -0.09, 0]),
        hue,
        7,
      );
      if (i % 3 === 0)
        tube([x, H - 0.24, z], pt(i, 1), 0.012, 0.012, wood, 1, 4);
    }
    for (let s of [-0.56, 0.56]) {
      let l = z + s;
      box(x - 0.38, y + 0.24, l, 1.3, 0.05, 0.63, cream);
      quad(
        [x + 0.27, y + 0.28, l - 0.315],
        [x + 0.27, y + 0.28, l + 0.315],
        [x + 0.83, y + 0.9, l + 0.315],
        [x + 0.83, y + 0.9, l - 0.315],
        cream,
        7,
      );
      for (let t of [-0.32, 0.32]) {
        let pos = l + t;
        tube(
          [x - 1.06, y + 0.26, pos],
          [x + 0.29, y + 0.26, pos],
          0.034,
          0.034,
          wood,
          1,
          5,
        );
        tube(
          [x + 0.28, y + 0.26, pos],
          [x + 0.84, y + 0.91, pos],
          0.034,
          0.034,
          wood,
          1,
          5,
        );
        for (let f of [-0.85, 0.23])
          box(x + f, y - 0.13, pos, 0.052, 0.4, 0.052, wood);
      }
      rocks.push(x - 0.32, l, 0.78);
    }
  }
  const red = [0.955, 0.275, 0.149],
    aqua = [0.049, 0.625, 0.667],
    gold = [1, 0.646, 0.116];
  for (let i = 0; i < 14; i++) {
    let z = 18 + i * 6.1;
    umbrella(
      shore(z) + rnd(9.2, 11.7),
      z,
      rnd(1.49, 1.82),
      [red, gold, aqua, red][i % 4],
    );
    if (i % 3) umbrella(shore(z) + 15.4, z + 1, 1.74, [aqua, red, gold][i % 3]);
  }
  group();
  // Coastal vegetation
  function palm(x, z, h) {
    let y = ground(x, z) - 0.4,
      prev = [x, y, z],
      lean = rnd(-2, 0.3);
    for (let i = 1; i <= 24; i++) {
      let p = [
        x + lean * (1 - (i / 24 - 1) ** 2),
        y + (h * i) / 24,
        z + (0.49 * i) / 24,
      ];
      tube(
        prev,
        p,
        0.17 + 0.1 * (1 - i / 24),
        0.145 + 0.1 * (1 - i / 24),
        mul(wood, rnd(0.64, 1)),
        3,
        7,
      );
      prev = p;
    }
    for (let j = 0; j < 19; j++) {
      let a = j * 2.4,
        l = rnd(0.37, 0.48) * h,
        up = j / 19,
        c = mul([0.29, 0.46, 0.13], rnd(0.68, 1.29));
      const point = (t) =>
        add(
          prev,
          polar(
            a,
            l * t * (1 - 0.54 * up),
            l * (t * (0.31 + up) - t * t * 0.75),
          ),
        );
      for (let k = 0; k < 23; k++) {
        let t = k / 23,
          p = point(t),
          q = point((k + 1) / 23);
        for (let s of [-1, 1]) {
          let d = polar(
            a + 0.94 * s,
            l * (0.046 + 0.133 * sin(t * PI)),
            -l * (0.04 + 0.091 * t),
          );
          quad(p, q, add(q, d), add(p, mul(d, 0.84)), c, 5);
        }
      }
    }
  }
  for (let i = 0; i < 22; i++)
    palm(rnd(18.6, 23), -12 + i * 6 + rnd(-1, 1), rnd(7, 11));
  for (let i = 0; i < 410; i++) {
    let z = rnd(-42, 143),
      x = rnd(21, 32),
      r = rnd(0.6, 2.45);
    blob(
      x,
      ground(x, z) + 0.33 * r,
      z,
      r,
      r * 0.9,
      r,
      mul(leaf, rnd(0.6, 1.08)),
      5,
      7,
      4,
    );
  }
  group();
  function hotel(x, y, z, w, h, d) {
    const base = mul(cream, rnd(0.69, 0.95));
    box(x, y, z, w, h, d, base);
    for (let j = 1; j < h / 3.2; j++) {
      let t = y + j * 3.1 - 0.3;
      for (let i = 0; i < d / 3.2 - 1; i++)
        box(
          x - w / 2,
          t,
          z - d / 2 + 2.3 + i * 3.2,
          0.13,
          1.98,
          2.62,
          [0.16, 0.27, 0.338],
        );
      box(x - w / 2 - 0.45, t - 0.26, z, 1.55, 0.23, d + 0.5, base);
      box(x - w / 2 - 0.98, t, z, 0.07, 0.69, d, [0.35, 0.479, 0.52]);
    }
    box(x, y + h, z, w + 0.6, 0.26, d + 0.68, cream);
    box(x, y + h, z, w * 0.38, 1.67, d * 0.38, base);
  }
  for (let i = 0; i < 13; i++)
    hotel(rnd(39, 53), 3, i * 17 - 44, 14, rnd(6, 23), rnd(13, 17));
  // Rocky point with an arched white footbridge and a glass-fronted cafe
  for (let i = 0; i < 120; i++)
    rock(rnd(-47, -11), rnd(-42, -28), rnd(1, 3), rnd(-0.4, 1.4));
  box(-24, 2, -34, 19, 4, 8, [0.14, 0.214, 0.257]);
  for (let i = 0; i < 14; i++)
    box(-33 + i * 1.4, 2, -29.88, 0.14, 4, 0.23, cream);
  box(-24, 5.96, -34, 20, 0.35, 9.4, wood);
  box(-24, 2, -30, 21, 0.41, 3.6, cream);
  for (let i = 0; i < 36; i++) {
    let x = -18 - i * 0.83;
    box(x, 2.36, -28.45, 0.055, 1.08, 0.066, cream);
  }
  box(-32.55, 3.4, -28.45, 29.3, 0.08, 0.08, cream);
  function bridge(i) {
    return [-9 - 0.86 * i, 1.42 + 1.64 * sin((PI * i) / 28), -9 - 0.91 * i];
  }
  for (let i = 0; i < 28; i++) {
    let a = bridge(i),
      b = bridge(i + 1);
    for (let s of [-1, 1]) {
      let off = [s, 0, -s],
        m = add(a, off),
        n = add(b, off);
      tube(m, n, 0.15, 0.15, cream);
      tube(m, add(m, [0, 1.06, 0]), 0.054, 0.054, cream, 1, 5);
      for (let h of [0.47, 1.05])
        tube(add(m, [0, h, 0]), add(n, [0, h, 0]), 0.056, 0.056, cream, 1, 6);
      if (i % 5 === 0) tube(m, add(m, [0, -4, 0]), 0.16, 0.16, cream);
    }
    quad(
      add(a, [1, 0, -1]),
      add(b, [1, 0, -1]),
      add(b, [-1, 0, 1]),
      add(a, [-1, 0, 1]),
      wood,
      3,
    );
  }
  for (let [x, z, r] of [
    [-76, 83, 1],
    [-120, 49, 0.67],
    [-88, -36, 1.1],
    [-61, 109, 0.59],
  ]) {
    tube([x, 0.15, z], [x, 9 * r, z], 0.046, 0.036, cream);
    tri(
      [x, 1.18 * r, z - 0.25],
      [x, 8.9 * r, z - 0.25],
      [x, 1.04 * r, z - 3.27 * r],
      cream,
      7,
    );
    tri(
      [x, 0.86 * r, z + 0.23],
      [x, 7 * r, z + 0.23],
      [x, 0.83 * r, z + 2.24 * r],
      cream,
      7,
    );
    box(x, 0.06, z, 1.63 * r, 0.66 * r, 6.6 * r, cream);
    box(x, 0.09, z, 1.69 * r, 0.22 * r, 6.8 * r, red);
  }
  group(false);
  for (let X = -6; X < 26; X += 4)
    for (let Z = -10; Z < 98; Z += 4) {
      if (X < 14 && Z > 14) continue;
      for (let j = 0; j < (mobile ? 200 : 345); j++) {
        let x = X + 4 * rand(),
          z = Z + 4 * rand(),
          y = ground(x, z);
        let density = ease(13, 3, z) * ease(-5, 0, x) + ease(15, 20, x);
        if (rand() > density || (Math.abs(x - track(z)) < 1.4 && z < 13))
          continue;
        let h = rnd(0.12, 0.55) * density,
          c = mul([0.51, 0.607, 0.18], rnd(0.68, 1.25)),
          p = [x, y - 0.054, z];
        for (let i = 0; i < 6; i++) {
          let a = rand() * TAU,
            b = polar(a, h * rnd(0.3, 1.2), h * rnd(0.43, 1.23)),
            d = polar(a + 1.57, rnd(0.012, 0.025));
          let n = polar(a, 0.5, 0.8);
          vert(add(p, d), n, mul(c, 0.41), 6);
          vert(sub(p, d), n, mul(c, 0.41), 6);
          vert(add(p, b), n, c, 6, h * 2);
        }
        if (rand() < 0.063) {
          let o = add(p, [0, h * 1.47, 0]);
          tube(p, o, 0.006, 0.004, leaf, 5, 3);
          for (let k = 0; k < 6; k++)
            tri(
              o,
              add(o, polar(k * 1.047, 0.049, 0.029)),
              add(o, polar(k * 1.047 + 0.8, 0.046, 0.016)),
              k % 2 ? gold : [1, 0.82, 0.23],
              7,
            );
        }
      }
      group(true, X + 2, Z + 2, 4);
    }
  // Ocean is drawn last, after opaque geometry for early depth testing.
  quad(
    [-1900, 0, -1900],
    [-1900, 0, 1900],
    [110, 0, 1900],
    [110, 0, -1900],
    aqua,
    8,
  );
  group(false);
  return { groups, rocks };
}
