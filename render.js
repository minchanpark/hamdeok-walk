async function setup(canvas) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: !matchMedia("(pointer:coarse)").matches,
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
    rock = loadImage("rock.jpg");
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
      "shadowMap",
    ])
      loc[k] = gl.getUniformLocation(p, k);
    return loc;
  }
  const world = program(vertex, surface),
    sky = program(background, horizon),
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
    await Promise.all([image, sand, rock].map((img) => img.decode()));
  } catch {
    throw Error("풍경을 불러오지 못했습니다. 새로고침해 주세요.");
  }
  for (const [i, img] of [
    [0, image],
    [3, sand],
    [4, rock],
  ]) {
    texture(i, true);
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
    const sy = Math.min(2.3, Math.max(1.32, (w / h) * 1.28)),
      sx = (sy * h) / w;

    if (lastShadow < 0) {
      lastShadow = t;
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.viewport(0, 0, size, size / 2);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadow.p);
      gl.uniform1f(shadow.seconds, t);
      for (let i = 0; i < groups.length; i++) {
        const g = groups[i];
        if (g.shadow) draw(g);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    function use(l) {
      gl.useProgram(l.p);
      gl.uniform1f(l.seconds, t);
      gl.uniform2f(l.res, w, h);
      gl.uniformMatrix3fv(l.basis, false, matrix);
      gl.uniform2f(l.scale, sx, sy);
    }
    use(world);
    gl.uniform3f(world.eye, x, y, z);
    gl.uniform1i(world.field, 1);
    gl.uniform1i(world.sky, 0);
    gl.uniform1i(world.sand, 3);
    gl.uniform1i(world.rock, 4);
    gl.uniform1i(world.shadowMap, 2);
    for (let i = 0; i < groups.length; i++) {
      const g = groups[i];
      if (g.r) {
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
    use(sky);
    gl.uniform1i(sky.sky, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { render, height, track, rocks };
}
