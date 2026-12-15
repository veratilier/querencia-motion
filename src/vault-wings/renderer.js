import { flight, silverVane, plane, featherLight } from './shaders.js';

// Separable Gaussian with paired offsets. The distant halo runs at 1/3 scale.
const blur = `#version 300 es
precision highp float;
uniform sampler2D src;
uniform vec2 stepUV;
in vec2 uv;
out vec4 color;
void main(){
    vec2 a = stepUV * 1.417, b = stepUV * 3.32, c = stepUV * 5.22;
    color=texture(src,uv)*.19;
    color+=(texture(src,uv+a)+texture(src,uv-a))*.289;
    color+=(texture(src,uv+b)+texture(src,uv-b))*.100;
    color+=(texture(src,uv+c)+texture(src,uv-c))*.016;
}`;

export function renderer(gl, feathers) {
  function program(v, f) {
    const p = gl.createProgram();
    for (const [kind, code] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const sh = gl.createShader(kind);
      gl.shaderSource(sh, code);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
      gl.deleteShader(sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    return p;
  }
  const wing = program(flight, silverVane),
    filter = program(plane, blur),
    composite = program(plane, featherLight);
  const uniforms = (p) => gl.getUniformLocation(p, 'scene[0]');
  const flightScene = uniforms(wing),
    lightScene = uniforms(composite);
  const step = gl.getUniformLocation(filter, 'stepUV');
  gl.useProgram(composite);
  ['original', 'tight', 'wide'].forEach((name, i) =>
    gl.uniform1i(gl.getUniformLocation(composite, name), i)
  );
  const grid = gl.createVertexArray();
  gl.bindVertexArray(grid);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(feathers.flat()), gl.STATIC_DRAW);
  for (let i = 0; i < 8; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 128, i * 16);
    gl.vertexAttribDivisor(i, 1);
  }
  const faces = [];
  for (let row = 0; row < 56; row++)
    for (let x = 0; x < 16; x++) {
      const a = row * 17 + x;
      faces.push(a, a + 17, a + 1, a + 17, a + 18, a + 1);
    }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  function target() {
    const texture = gl.createTexture(),
      buffer = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const k of [gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, buffer };
  }
  const full = target(),
    near = target(),
    temp = target(),
    far = target(),
    small = target();
  function size(out, w, h) {
    if (w === out.w && h === out.h) return;
    out.w = w;
    out.h = h;
    gl.bindTexture(gl.TEXTURE_2D, out.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  }
  function dest(out) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.buffer);
    gl.viewport(0, 0, out.w, out.h);
  }
  function pass(src, out, dx, dy) {
    dest(out);
    gl.bindTexture(gl.TEXTURE_2D, src.texture);
    gl.uniform2f(step, dx / out.w, dy / out.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return (state) => {
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    const low = Math.min(402, w),
      tall = Math.round((low * h) / w);
    gl.activeTexture(gl.TEXTURE0);
    size(full, w, h);
    for (const t of [temp, near]) size(t, low, tall);
    for (const t of [small, far])
      size(t, Math.max(1, Math.round(low / 3)), Math.max(1, Math.round(tall / 3)));
    dest(full);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(wing);
    gl.uniform4fv(flightScene, state);
    gl.enable(gl.BLEND);
    gl.bindVertexArray(grid);
    gl.drawElementsInstanced(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0, feathers.length);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
    gl.useProgram(filter);
    pass(full, temp, 1, 0);
    pass(temp, near, 0, 1);
    pass(near, small, 1.1, 0);
    pass(small, far, 0, 1.1);
    dest({ buffer: null, w, h });
    gl.useProgram(composite);
    gl.uniform4fv(lightScene, state);
    [full, near, far].forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t.texture);
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
