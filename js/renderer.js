// Draws the live black hole: trace -> bloom -> tone curve.
import { VERT, TRACE, BLUR, FINAL } from './shaders.js';
import * as K from './kerr.js';

/** The look of the Blender original. "Reset" returns here. */
export const ORIGINAL = { spin: 0.9, bright: 1, outer: 24, heat: 1, beam: 1 };

/** Cloud texture: four tiling noise patterns in one small 3D image. */
function cloudTexture(gl) {
  const N = 64, out = new Uint8Array(N ** 3 * 4);
  let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const layer = (ch, octaves) => {
    const sum = new Float32Array(N ** 3); let total = 0;
    for (const [f, amp] of octaves) {
      const g = Float32Array.from({ length: f ** 3 }, rnd); total += amp;
      const at = (i, j, k) => g[(i % f) + f * ((j % f) + f * (k % f))], s = N / f;
      const ix = Array.from({ length: N }, (_, i) => { const v = i / s, b = Math.floor(v), t = v - b; return [b, t * t * (3 - 2 * t)]; });
      for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o++) {
        const [a, u] = ix[x], [b, v] = ix[y], [c, w] = ix[z];
        const m = (p, q, t) => p + (q - p) * t;
        sum[o] += amp * m(m(m(at(a, b, c), at(a + 1, b, c), u), m(at(a, b + 1, c), at(a + 1, b + 1, c), u), v),
          m(m(at(a, b, c + 1), at(a + 1, b, c + 1), u), m(at(a, b + 1, c + 1), at(a + 1, b + 1, c + 1), u), v), w);
      }
    }
    let lo = 1e9, hi = -1e9; for (const v of sum) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < sum.length; i++) out[i * 4 + ch] = (255 * (sum[i] - lo)) / (hi - lo);
  };
  layer(0, [[4, 1], [8, .55], [16, .3], [32, .18]]);
  layer(1, [[8, 1], [16, .6], [32, .4]]);
  layer(2, [[16, 1], [32, .8], [8, .5]]);
  layer(3, [[6, 1], [12, .6], [24, .4], [48, .25]].map(([f, a]) => [f === 6 ? 4 : f === 12 ? 8 : f === 24 ? 16 : 32, a]));
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, N, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, p, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.generateMipmap(gl.TEXTURE_3D);
  return t;
}

export const QUALITY = {
  low: { scale: 0.42, steps: 110, step: 0.20 },
  medium: { scale: 0.62, steps: 170, step: 0.15 },
  high: { scale: 1, steps: 260, step: 0.115 },
};

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  gl.getExtension('OES_texture_float_linear');

  const program = frag => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const log = gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n');
      throw new Error('Shader: ' + (log || gl.getProgramInfoLog(p)));
    }
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  const trace = program(TRACE), blur = program(BLUR), final = program(FINAL), noise = cloudTexture(gl);
  gl.bindVertexArray(gl.createVertexArray());

  const target = (w, h) => {
    const tex = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  };
  const free = t => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); };
  let chain = [];
  const resize = (w, h) => {
    if (chain[0]?.w === w && chain[0]?.h === h) return;
    chain.forEach(free); chain = [target(w, h)];
    for (let i = 0; i < 5 && Math.min(w, h) > 8; i++) chain.push(target((w = Math.max(1, w >> 1)), (h = Math.max(1, h >> 1))));
  };
  const bindTex = (unit, tex, kind = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, tex); };
  const quad = (t, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  /** view: { pos, forward, up, fov, shift, falling, time, exposure, fade }, look: see ORIGINAL */
  function drawTrace(view, look, q, w, h) {
    const a = Math.min(Math.max(look.spin, 0), 0.99), side = view.falling ? -1 : 1, A = -side * a;
    const u = view.falling ? K.fallVelocity(view.pos, a) : K.hoverVelocity(view.pos, A);
    const ax = K.viewerAxes(view.pos, A, u, view.forward, view.up);
    gl.useProgram(trace.p); const U = trace.u; bindTex(0, noise, gl.TEXTURE_3D); gl.uniform1i(U.uNoise, 0);
    gl.uniform2f(U.uFull, w, h);
    const tan = Math.tan(view.fov / 2), sh = view.shift || [0, 0];
    gl.uniform1f(U.uTan, tan); gl.uniform2f(U.uShift, -sh[0] * tan, (-sh[1] * tan * h) / w);
    gl.uniform3f(U.uPos, ...view.pos); gl.uniform4f(U.uT, ...ax.time); gl.uniform4f(U.uF, ...ax.F); gl.uniform4f(U.uR, ...ax.R); gl.uniform4f(U.uU, ...ax.U);
    const f = { uSide: side, uA: A, uSpin: a, uTime: view.time, uBright: look.bright, uOuter: look.outer, uHeat: look.heat, uBeam: look.beam, uIsco: K.isco(a), uHorizon: K.horizon(a), uExposure: view.exposure ?? 1, uSky: look.sky ?? 1, uGas: look.gas ?? 1, uStep: q.step };
    for (const k in f) gl.uniform1f(U[k], f[k]);
    gl.uniform1i(U.uSteps, q.steps); quad(chain[0].fb, w, h);
  }
  function post(outW, outH, { glow = 0.035, grain = 0.012, fade = 1 } = {}) {
    gl.useProgram(blur.p); gl.uniform1i(blur.u.uTex, 0);
    for (let i = 1; i < chain.length; i++) { gl.uniform1f(blur.u.uMode, i === 1 ? 0 : 1); gl.uniform2f(blur.u.uTexel, 1 / chain[i].w, 1 / chain[i].h); bindTex(0, chain[i - 1].tex); quad(chain[i].fb, chain[i].w, chain[i].h); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1f(blur.u.uMode, 2);
    for (let i = chain.length - 1; i > 1; i--) { gl.uniform2f(blur.u.uTexel, 1 / chain[i - 1].w, 1 / chain[i - 1].h); bindTex(0, chain[i].tex); quad(chain[i - 1].fb, chain[i - 1].w, chain[i - 1].h); }
    gl.disable(gl.BLEND);
    gl.useProgram(final.p); bindTex(0, chain[0].tex); bindTex(1, (chain[1] || chain[0]).tex);
    gl.uniform1i(final.u.uTex, 0); gl.uniform1i(final.u.uBloom, 1); gl.uniform2f(final.u.uRes, outW, outH);
    gl.uniform1f(final.u.uGlow, glow); gl.uniform1f(final.u.uGrain, grain); gl.uniform1f(final.u.uFade, fade); quad(null, outW, outH);
  }
  return {
    gl, resize, chain: () => chain,
    render(view, look, q) {
      const w = Math.max(2, Math.round(canvas.width * q.scale)), h = Math.max(2, Math.round(canvas.height * q.scale));
      resize(w, h); drawTrace(view, look, q, w, h); post(canvas.width, canvas.height, view);
    },
    drawTrace, post,
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
