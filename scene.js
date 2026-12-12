// Scene metres. The central sand flat is flanked by the cafe spit and eastern park.
function shore(z) {
  return (
    15 +
    9 * sin(z * 0.027) -
    41 * ease(-125, -50, z) -
    68 * ease(-58, -18, z) +
    54 * ease(-18, 10, z) +
    15 * ease(34, 56, z) -
    24 * ease(118, 168, z) -
    63 * ease(160, 201, z) +
    60 * ease(204, 265, z) +
    1.5 * sin(z * 0.101) +
    0.55 * sin(z * 0.214)
  );
}
function ease(a, b, v) {
  let t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
function track(z) {
  const t = ease(34, 61, z);
  return (
    (-2 - 0.14 * min(z, 15)) * (1 - t) +
    t * (shore(z) + 16 - 18 * ease(61, 132, z))
  );
}
function ground(x, z) {
  const d = x - shore(z);
  const ledge = 2.9 * ease(17, -4, z) * ease(-10, 1, x) * ease(-23, -7, z);
  const flank =
    5.3 * ease(144, 169, z) * ease(0, 15, d) +
    3.5 * ease(52, 28, z) * ease(0, 10, d) * ease(1, -18, x);
  const sand =
    0.048 * d +
    0.053 * sin(z * 0.41 + x) * ease(0, 6, d) +
    0.12 * sin(z * 0.14 - x * 0.27) * ease(1, 12, d);
  const shelf =
    d * 0.034 - 0.022 * sin(z * 0.18 + x * 0.28) + 0.014 * min(0, d + 39);
  let h = (d < 0 ? shelf : sand) + ledge + flank * ease(318, 246, z);
  if (z > 231 || z < -105)
    h +=
      min(1, max(0, d * 0.06)) *
      ease(0, 140, max(z - 231, -105 - z)) *
      (3.7 + 2.7 * cos(z * 0.047) + 1.7 * sin(x * 0.07));
  h += (5.2 - h) * ease(35, 59, x);
  return h;
}
function deck(z) {
  return ground(track(z), z) + 0.25 - 0.2 * ease(10, 13, z);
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
          s = w * rnd(0.84, 1.16);
        row.push([
          x + r * (s * cos(f) + twist * v),
          y + h * (v + w * rnd(-0.16, 0.16)),
          z + d * s * sin(f),
        ]);
      }
      if (j)
        for (let i = 0; i < N; i++) {
          let t = (i + 1) % N;
          const drawFace = (a, b, c) => {
            const face = unit(cross(sub(b, a), sub(c, a)));
            for (const p of [a, b, c]) {
              const out = unit([
                (p[0] - x) / r,
                (p[1] - y) / h,
                (p[2] - z) / d,
              ]);
              vert(p, unit(add(mul(out, 0.66), mul(face, 0.34))), col, k);
            }
          };
          drawFace(last[i], row[i], row[t]);
          drawFace(row[t], last[t], last[i]);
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
  grid(-112, 60, -78, 230, 150, 255, ground, cream, 0);
  grid(-112, 60, -575, -78, 40, 110, ground, cream, 0);
  grid(-112, 60, 230, 622, 42, 125, ground, cream, 0);
  grid(-720, -112, -575, 622, 14, 180, ground, cream, 0);
  // Continue the coast into the mist on each side of the playable cove.
  for (const side of [-1, 1]) {
    const edge = side < 0 ? -575 : 622;
    const far = edge + side * 1950;
    grid(
      -320,
      1200,
      min(edge, far),
      max(edge, far),
      106,
      88,
      (x, z) => {
        const end = ease(0, 220, Math.abs(z - edge));
        const coast = 85 + 119 * sin(z * 0.008) + 69 * sin(z * 0.017);
        const value = min(
          17 + (sin(z * 0.019) + cos(x * 0.042)) * 6,
          (x - coast) * 0.15,
        );
        const base = x > 60 ? 4 : ground(x, edge);
        return base + (value - base) * end;
      },
      [0.23, 0.34, 0.274],
      11,
    );
  }
  group();
  // Relief for the eastern headland. Project the visible skyline of the
  // photographic strip onto progressively nearer fields and headland spurs.
  const relief = (u, t) => {
    const z =
      430 - 65 * u - 44 * Math.sin(u * 8) - 76 * (1 - t) * ease(0.34, 0.73, u);
    const x = (u * 1.145 - 0.706) * z;
    const taper = ease(0.54, 0.92, u);
    return [
      x,
      (t - 0.064) * 0.218 * z * (1 - 0.91 * taper) - taper * 4.2,
      z + 36 * taper,
    ];
  };
  for (let i = 0; i < 120; i++)
    for (let j = 0; j < 14; j++) {
      const point = (a, b) => vert(relief(a, b), [0, 1, 0], [a, 1 - b, 0], 4);
      let a = i / 120,
        b = (i + 1) / 120,
        h = j / 14,
        v = (j + 1) / 14;
      point(a, h);
      point(b, h);
      point(b, v);
      point(b, v);
      point(a, v);
      point(a, h);
    }
  group(false);
  // Sloping boardwalk
  for (let z = -10; z < 13; z += 0.218) {
    const at = (s, t, h = 0) => [track(t) + s, deck(t) + h, t];
    let f = z + 0.215;
    quad(
      at(-1.4, z),
      at(-1.4, f),
      at(1.4, f),
      at(1.4, z),
      mul([0.62, 0.524, 0.443], rnd(0.92, 1.07)),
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
    const h = r * scale * 0.86;
    blob(
      x,
      y - 0.13 * h,
      z,
      r,
      h,
      r * rnd(0.73, 1.15),
      mul(black, rnd(0.7, 1.25)),
      2,
      r > 0.7 ? 14 : 6,
      r > 0.7 ? 9 : 4,
    );
    if (h > 0.42 && z >= -10 && z < 166) rocks.push(x, z, r + 0.1);
  }
  for (let i = 0; i < 470; i++) {
    let z = rnd(-12, 13),
      x = rnd(-14, 11);
    if (
      Math.abs(x - track(z)) < 2.35 ||
      x < shore(z) - 6 ||
      (z > 5 && x > shore(z) - 1 && x < track(z))
    )
      continue;
    rock(x, z, rnd(0.13, 0.83));
  }
  for (let [X, Z, R] of [
    [-36, 39, 4.1],
    [-29, 44, 2.9],
    [-21, 46, 1.8],
    [-57, 161, 5.6],
    [-64, 166, 3.9],
    [-94, 187, 7.2],
    [-45, 6, 5.1],
    [-76, -5, 5],
    [-97, -19, 8],
    [-63, -32, 5],
  ]) {
    for (let i = 0; i < 44; i++) {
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
  for (let i = 0; i < 490; i++) {
    let z = rnd(15, 146),
      x = shore(z) + rnd(-2, 13);
    rock(x, z, 0.009 + rand() ** 6 * 0.037);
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
  const red = [0.77, 0.397, 0.264],
    aqua = [0.245, 0.505, 0.519],
    gold = [0.82, 0.654, 0.432];
  for (let i = 0; i < 14; i++) {
    let z = 28 + i * 8.3 + rnd(-1.3, 1.3);
    if ([2, 4, 5, 9, 12].includes(i)) continue;
    umbrella(rnd(24, 34), z, rnd(1.49, 1.82), [red, gold, aqua, red][i % 4]);
    if (i % 4 === 1) umbrella(34, z + 1, 1.74, [aqua, red, gold][i % 3]);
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
      let a = j * 2.4 + rnd(-0.24, 0.24),
        l = rnd(0.26, 0.405) * h,
        up = j / 19,
        c = mul([0.254, 0.372, 0.146], rnd(0.61, 1.24));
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
          let tip = add(q, mul(d, rnd(0.72, 1.24)));
          tri(p, q, tip, mul(c, rnd(0.76, 1.13)), 5);
          tri(p, tip, add(p, mul(d, 0.66)), mul(c, 0.79), 5);
        }
      }
    }
  }
  // Coastal street, rows of trees, basalt banks and both shoulders of the bay
  for (let i = 0; i < 20; i++)
    palm(rnd(43, 51), -36 + i * 13 + rnd(-3, 3), rnd(6, 10));
  for (let i = 0; i < 12; i++) palm(rnd(-29, 36), rnd(168, 207), rnd(5.1, 9));
  for (let i = 0; i < 8; i++) palm(rnd(-6, 28), rnd(-37, -12), rnd(5, 9));
  group();
  for (let i = 0; i < 820; i++) {
    let z = rnd(-111, 263),
      x = rnd(52, 56),
      r = rnd(0.39, 1.35);
    if (z > 48 && z < 122 && rand() < 0.81) continue;
    blob(
      x,
      ground(x, z) + 0.45 * r,
      z,
      r,
      r * 0.87,
      r,
      mul(leaf, rnd(0.57, 1.15)),
      5,
      6,
      3,
    );
  }
  for (let i = 0; i < 1650; i++) {
    let z = rnd(-65, 228);
    if (z > 45 && z < 149) continue;
    let x = shore(z) + rnd(-1.54, 5.44),
      r = rnd(0.35, 1.63);
    blob(
      x,
      ground(x, z) + r * 0.05,
      z,
      r,
      r * rnd(0.54, 1.07),
      r * 0.91,
      mul(black, rnd(0.67, 1.25)),
      2,
      6,
      4,
    );
  }
  // A short basalt groyne and two paths across the park.
  for (let i = 0; i < 175; i++) {
    let u = rand(),
      x = -53 + 70 * u + rnd(-1, 1),
      z = 158 - 25 * u + rnd(-1, 1);
    blob(
      x,
      ground(x, z) + 0.3,
      z,
      rnd(0.47, 1.19),
      rnd(0.4, 0.87),
      1,
      mul(black, rnd(0.78, 1.18)),
      2,
      6,
      3,
    );
  }
  function lane(a, b, width, col) {
    let prev;
    const off = mul(unit([a[1] - b[1], 0, b[0] - a[0]]), width / 2);
    for (let j = 0; j <= 80; j++) {
      const at = (s) => {
        const x = a[0] + ((b[0] - a[0]) * j) / 80 + off[0] * s,
          z = a[1] + ((b[1] - a[1]) * j) / 80 + off[2] * s;
        return [x, ground(x, z) + 0.14, z];
      };
      let next = [at(-1), at(1)];
      if (prev) quad(prev[0], prev[1], next[1], next[0], col);
      prev = next;
    }
  }
  lane([-83, 199], [48, 164], 3, [0.76, 0.723, 0.625]);
  lane([-22, 174], [23, 250], 2.7, [0.76, 0.723, 0.625]);
  group();
  // Coffee terrace on the western promontory
  const tiles = [0.211, 0.228, 0.245],
    stucco = [0.89, 0.852, 0.764];
  function pavilion(x, y, z, w, d, h) {
    box(x, y, z, w, h, d, [0.136, 0.216, 0.248], 10);
    box(x, y - 0.38, z, w + 2, 0.5, d + 2, wood, 3);
    for (let t = 0; t <= d; t += 2.6)
      for (let s of [-1, 1])
        box(x + s * (w / 2 + 0.08), y, z - d / 2 + t, 0.18, h, 0.165, wood, 3);
    for (let s of [-1, 1]) {
      box(x + s * w * 0.5, y + h - 0.18, z, 0.39, 0.4, d + 0.2, wood, 3);
      box(x + s * w * 0.5, y + 1.1, z, 0.25, 0.11, d + 0.2, wood, 3);
      tri(
        [x + s * w * 0.58, y + h, z + d * 0.57],
        [x + s * w * 0.58, y + h, z - d * 0.57],
        [x + s * w * 0.58, y + h + 1.44, z],
        wood,
        3,
      );
    }
    for (let t = 0; t <= w; t += 2.6)
      box(x - w / 2 + t, y, z + d / 2 + 0.08, 0.16, h, 0.16, stucco);
    for (let s of [-1, 1]) {
      const a = [x - w * 0.58, y + h, z + d * 0.57 * s],
        b = [x + w * 0.58, y + h, z + d * 0.57 * s];
      const c = [x + w * 0.58, y + h + 1.44, z],
        e = [x - w * 0.58, y + h + 1.44, z];
      quad(a, b, c, e, mul(tiles, s > 0 ? 1.32 : 1.65), 3);
    }
  }
  box(-21, 0.27, 23, 24, 4.48, 37, [0.24, 0.225, 0.217], 2);
  box(-21, 4.74, 23, 25, 0.4, 38, [0.565, 0.443, 0.32], 3);
  pavilion(-21, 5.27, 29, 15, 16, 4.3);
  pavilion(-22, 5.23, 13, 14, 12, 3.5);
  for (let i = 0; i < 26; i++) {
    let z = 5.2 + i * 1.39;
    tube([-8.55, 5, z], [-8.55, 6.21, z], 0.042, 0.042, wood, 3, 6);
  }
  tube([-8.55, 6.21, 5], [-8.55, 6.21, 40], 0.056, 0.056, wood, 3, 6);
  for (let i = 0; i < 26; i++) {
    const z = 5.2 + i * 1.39;
    tube([-33.2, 5, z], [-33.2, 6.21, z], 0.052, 0.052, cream, 1, 4);
  }
  tube([-33.2, 6.21, 5], [-33.2, 6.21, 40], 0.061, 0.061, cream, 1, 5);
  for (let t = 0; t < 4; t++)
    pavilion(-53 + 6 * t, ground(-53 + 6 * t, -24) + 0.05, -24, 4.8, 5, 2.08);
  for (let i = 0; i < 15; i++) {
    const x = rnd(-29, 23),
      z = rnd(-44, -22);
    box(x, ground(x, z), z, 2, 1.43, 3.9, rand() < 0.6 ? cream : tiles);
  }
  group();
  group();
  // Beach visitors are built at pedestrian scale so the size of the bay reads from above.
  function visitor(x, z, rotation) {
    const base = ground(x, z) - 0.04,
      H = rnd(0.91, 1.08);
    const point = (a, b, d) => [
      x + H * (cos(rotation) * a + sin(rotation) * d),
      base + b * H,
      z + H * (-sin(rotation) * a + cos(rotation) * d),
    ];
    const shirt = [
      stucco,
      tiles,
      wood,
      [0.44, 0.56, 0.68],
      red,
      [0.26, 0.32, 0.34],
      cream,
      [0.41, 0.53, 0.51],
      gold,
    ][Math.floor(rand() * 9)];
    const jeans = rand() < 0.26 ? [0.76, 0.68, 0.524] : [0.145, 0.189, 0.244],
      skin = mul([0.81, 0.594, 0.438], rnd(0.74, 1.1));
    const stride = rnd(-0.21, 0.21);
    tube(point(0, 0.8, 0), point(0, 1.36, 0), 0.167 * H, 0.19 * H, shirt, 1, 7);
    tube(point(0, 1.33, 0), point(0, 1.51, 0), 0.082, 0.07, skin, 1, 5);
    let f = point(0, 1.56, 0.017);
    blob(...f, 0.112 * H, 0.134 * H, 0.117 * H, skin, 1, 7, 4);
    blob(
      f[0],
      f[1] + 0.075,
      f[2],
      0.117 * H,
      0.085 * H,
      0.126 * H,
      tiles,
      1,
      7,
      3,
    );
    if (rand() < 0.3)
      tube(point(0, 1.62, 0), point(0, 1.657, 0), 0.205, 0.17, cream, 1, 8);
    for (let s of [-1, 1]) {
      const foot = point(s * 0.111, 0.062, s * stride),
        knee = point(s * 0.104, 0.458, s * stride * 0.43 + 0.067);
      tube(foot, knee, 0.045, 0.064, skin, 1, 5);
      tube(knee, point(0.087 * s, 0.863, 0), 0.088, 0.104, jeans, 1, 5);
      tube(
        foot,
        add(foot, polar(PI / 2 - rotation, 0.15)),
        0.056,
        0.05,
        stucco,
        1,
        5,
      );
      const elbow = point(s * 0.237, 1.07, -s * stride * 0.58);
      tube(point(0.143 * s, 1.34, 0), elbow, 0.075, 0.058, shirt, 1, 5);
      tube(
        elbow,
        point(s * 0.246, 0.811, 0.136 - s * stride),
        0.056,
        0.039,
        skin,
        1,
        5,
      );
    }
  }
  for (let i = 0; i < 38; i++) {
    const z = rnd(49, 148),
      d = i < 19 ? rnd(-14, 6) : rnd(6, 46),
      x = shore(z) + d;
    if (
      Math.abs(x - track(z)) < 6 ||
      x > 20 ||
      hypot(x - track(67), z - 67) < 15
    )
      continue;
    for (let j = 0; j < (i % 3 === 1 ? 1 : 2); j++)
      visitor(x + rnd(-1.56, 1.56), z + j * rnd(1.7, 3.82), i * 1.74 + PI * j);
  }
  group();

  groups.at(-1).visitors = true;
  // Village blocks, with projected windows and planted courtyards.
  const grass = [0.226, 0.339, 0.216],
    street = [0.35, 0.369, 0.363];
  box(617, 3, 0, 1120, 2, 1250, grass, 11);
  box(65, 5.03, 0, 17, 0.22, 1250, street);
  for (let s of [57.8, 71.5]) {
    box(s, 5.25, 0, 1.86, 0.16, 1180, [0.72, 0.72, 0.665]);
    box(s + 1.16, 5.26, 0, 0.135, 0.01, 1180, cream);
  }
  for (let i = -90; i < 90; i++) box(65, 5.26, i * 6, 0.125, 0.017, 2.9, gold);
  for (let i = 0; i < 52; i++) {
    const z = -180 + i * 8.5;
    if (rand() > 0.33) {
      const x = rand() < 0.5 ? 60 : 70,
        k = rand();
      box(
        x,
        5.32,
        z,
        1.81,
        0.71,
        4.4,
        k < 0.38 ? cream : k < 0.89 ? tiles : red,
      );
      box(x, 6.03, z, 1.7, 0.67, 2.46, k < 0.38 ? stucco : tiles);
    }
    if (i % 2 === 0) {
      tube([57, 5.2, z], [57, 11.6, z], 0.091, 0.065, tiles, 1, 4);
      box(57.63, 11.6, z, 1.47, 0.18, 0.27, tiles);
    }
  }
  function block(x, z, w, d, h, k, redRoof) {
    const base = mul(
      [
        [0.785, 0.766, 0.731],
        [0.676, 0.654, 0.62],
        [0.32, 0.351, 0.38],
        [0.794, 0.797, 0.776],
        [0.625, 0.606, 0.577],
      ][k],
      rnd(0.64, 1.07),
    );
    box(x, 3.98, z, w, h, d, base, 9);
    const y = 3.98 + h,
      roof = redRoof
        ? [0.646, 0.37, 0.28]
        : rand() < 0.14
          ? [0.202, 0.412, 0.426]
          : mul(base, 0.785);
    box(x, y, z, w + 0.34, 0.29, d + 0.43, roof);
    if (redRoof) {
      for (let s of [-1, 1])
        quad(
          [x + s * w * 0.54, y + 0.24, z - d * 0.52],
          [x + s * w * 0.54, y + 0.24, z + d * 0.52],
          [x, y + 2.26, z + d * 0.52],
          [x, y + 2.26, z - d * 0.52],
          mul(roof, s === 1 ? 1.06 : 1.36),
        );
    } else
      box(
        x - 1,
        y + 0.29,
        z + 0.22 * d,
        w * 0.27,
        rnd(0.74, 2.08),
        d * 0.27,
        base,
        9,
      );
    if (x < 130 && h > 14) {
      for (let f = -1; f <= 1; f += 2)
        for (let i = 0; i < 3; i++)
          box(
            x + w * 0.14 * i,
            y + 0.29,
            z + f * d * 0.29,
            1.34,
            0.72,
            1.5,
            stucco,
          );
    }
    if (x < 215) {
      if (x < 102)
        for (let v = 0; v < d; v += 2.94)
          box(
            x - w * 0.5 - 0.12,
            4,
            z - d * 0.5 + v,
            0.23,
            h,
            0.135,
            mul(base, 0.96),
          );
      if (x < 102 && h > 10)
        box(
          x - w * 0.5 - 0.24,
          6.2,
          z - d * 0.45,
          0.49,
          h * 0.69,
          0.74,
          rand() < 0.5 ? [0.57, 0.183, 0.12] : [0.09, 0.165, 0.23],
        );
      for (let j = 0; j < d - 1; j += 3.1) {
        box(
          x - w / 2 - 0.28,
          4.11,
          z - d / 2 + j + 1.49,
          0.57,
          3.25,
          2.57,
          [0.165, 0.234, 0.27],
          10,
        );
      }
      box(
        x - w / 2 - 0.67,
        7.41,
        z,
        1.52,
        0.45,
        d + 0.21,
        rand() < 0.6 ? wood : cream,
      );
      if (h > 15)
        for (let t = 4; t < h; t += 3.1)
          box(x - w / 2 - 0.19, t + 4, z, 0.56, 0.16, d + 0.14, cream);
    }
  }
  for (let i = 0; i < 120; i++) {
    let x = rnd(55, 58),
      z = rnd(-205, 350),
      h = rnd(3, 6);
    if (z > 60 && z < 112) continue;
    tube([x, 5, z], [x, 5 + h, z], 0.111, 0.086, wood, 1, 5);
    for (let j = 0; j < 5; j++)
      blob(
        x + rnd(-1, 1),
        5 + h + rnd(-1, 1),
        z + rnd(-1, 1),
        rnd(0.84, 1.8),
        rnd(0.95, 2),
        rnd(0.75, 1.8),
        mul(grass, rnd(0.65, 1.16)),
        5,
        6,
        3,
      );
  }
  for (let z of [10, 83, 165])
    for (let i = 0; i < 10; i++)
      box(59.3 + i * 1.28, 5.292, z, 0.49, 0.02, 3.55, cream);
  for (let j = -16; j <= 17; j++) {
    const z = 80 + j * 22;
    if (j === 1 || j === -3 || j === 5) continue;
    block(
      85 + rnd(-7, 5),
      z,
      rnd(13, 17),
      rnd(16, 21.4),
      j < -5 ? rnd(18, 25) : j > 4 ? rnd(14, 19) : rnd(6, 13.5),
      Math.floor(rand() * 5),
      j > 4,
    );
  }
  for (let i = 0; i < 22; i++) {
    let x = 119 + i * 28;
    for (let j = -22; j < 25; j++) {
      const z = j * 27 + rand() * 6;
      if (rand() < 0.24 || j % 8 === 2) continue;
      block(
        x + rnd(-4, 4),
        z,
        rnd(9, 21),
        rnd(10, 23),
        rnd(3.9, 10) + rand() ** 8 * 12,
        Math.floor(rand() * 5),
        rand() < 0.17,
      );
    }
  }
  group();
  for (let i = 0; i < 2600; i++) {
    const x = rnd(80, 660),
      z = rnd(-650, 745),
      r = rnd(2.2, 7.48);
    blob(
      x,
      4 + r * 0.69,
      z,
      r,
      r * 1.16,
      r,
      mul(grass, rnd(0.65, 1.29)),
      5,
      5,
      3,
    );
  }
  group(false);
  // Distant inland ridge, rendered at landscape scale
  for (let row = 0; row < 3; row++) {
    const x = 737 + row * 178;
    function ridge(z) {
      return (
        28 +
        row * 18 +
        14 * sin(z * 0.011 + row * 4) +
        9 * cos(z * 0.023 + row) +
        5 * cos(z * 0.033) +
        1.4 * sin(z * 0.13) +
        2 * rand()
      );
    }
    let last;
    for (let i = -440; i <= 440; i++) {
      const z = i * 7,
        t = [x, ridge(z), z],
        b = [x, -3, z];
      if (last) quad(last[0], last[1], t, b, [0.156, 0.311, 0.31], 12);
      last = [b, t];
    }
  }
  group(false);

  for (let [x, z, r] of [
    [-159, 275, 0.69],
    [-196, 250, 0.48],
    [-187, -148, 0.88],
    [-222, 312, 0.36],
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
    box(x, 0.018, z, 1.63 * r, 0.68 * r, 6.6 * r, cream);
    box(x, 0.645 * r, z + 0.28 * r, 1.17 * r, 0.38 * r, 2.62 * r, cream);
    box(
      x,
      0.79 * r,
      z + 0.23 * r,
      1.193 * r,
      0.15 * r,
      2.08 * r,
      [0.127, 0.176, 0.197],
    );
    tube([x, 8.9 * r, z], [x, 0.6 * r, z + 3.4 * r], 0.017, 0.015, wood, 1, 4);
    tube([x, 8.9 * r, z], [x, 0.6 * r, z - 3.1 * r], 0.017, 0.015, wood, 1, 4);
    tri(
      [x, 8.85 * r, z],
      [x, 8.47 * r, z],
      [x + 0.21 * r, 8.7 * r, z - 0.9 * r],
      red,
      7,
    );
    box(x, 0.09, z, 1.69 * r, 0.22 * r, 6.8 * r, red);
  }
  group(false);
  for (let X = -10; X < 54; X += 4)
    for (let Z = -10; Z < 148; Z += 4) {
      if (X < 42 && Z > 14) continue;
      for (let j = 0; j < (mobile ? 90 : 165); j++) {
        let x = X + 4 * rand(),
          z = Z + 4 * rand(),
          y = ground(x, z);
        let density = ease(13, 3, z) * ease(-10, 1, x) + ease(41, 47, x);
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
  return { groups, rocks };
}
