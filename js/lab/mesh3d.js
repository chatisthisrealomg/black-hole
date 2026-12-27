// A very small WebGL2 scene for the two 3D models: lit surfaces, glowing lines, drag to turn.
import { still } from './ui.js';
const VS = `#version 300 es
in vec3 p; in vec3 n; in vec4 c; uniform mat4 m; uniform mat3 r; out vec3 vn; out vec4 vc; out vec3 vp; void main(){ gl_Position=m*vec4(p,1.); vn=r*n; vc=c; vp=p; }`;
const FS = `#version 300 es
precision highp float; in vec3 vn; in vec4 vc; in vec3 vp; uniform float lit; uniform vec2 cut; out vec4 o;
void main(){ if(lit>0. && vc.a<.99 && abs(atan(vp.x,-vp.y)-cut.x)<cut.y) discard; vec3 c=vc.rgb; if(lit>0.){ vec3 n=normalize(vn); if(!gl_FrontFacing) n=-n; float rim=pow(1.-abs(n.z),2.2); c=c*(.10+.45*max(dot(n,normalize(vec3(-.4,.6,.7))),0.))+vc.rgb*rim*1.25; o=vec4(c,vc.a+(1.-vc.a)*rim*.6*step(vc.a,.99)); } else o=vec4(c,1.)*vc.a; }`;
export function scene3d(canvas, { ratio = 0.68, tilt = 0.5, turn = 0.5, distance = 9, spin = 0.12 } = {}, frame) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false }); if (!gl) { const p = document.createElement('p'); p.textContent = 'This model needs WebGL 2, which this browser doesn’t offer.'; p.style.padding = '24px'; canvas.replaceWith(p); return null; }
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(pr, q); } gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  const loc = n => gl.getAttribLocation(pr, n), U = Object.fromEntries(['m', 'r', 'lit', 'cut'].map(n => [n, gl.getUniformLocation(pr, n)])), meshes = new Map(); let w = 1, h = 1, seen = false, last = 0, raf = 0, held = false;
  const api = { playing: !still.matches, tilt, turn, cut: [0, 0], distance,
    /** kind 'surface' takes triangles, 'lines' takes point pairs; data is [x,y,z, nx,ny,nz, r,g,b,a] per point */
    set(name, kind, data) { let e = meshes.get(name); if (!e) { e = { vao: gl.createVertexArray(), buf: gl.createBuffer() }; meshes.set(name, e); gl.bindVertexArray(e.vao); gl.bindBuffer(gl.ARRAY_BUFFER, e.buf); for (const [n, s, o] of [['p', 3, 0], ['n', 3, 12], ['c', 4, 24]]) { gl.enableVertexAttribArray(loc(n)); gl.vertexAttribPointer(loc(n), s, gl.FLOAT, false, 40, o); } } gl.bindBuffer(gl.ARRAY_BUFFER, e.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW); e.n = data.length / 10; e.kind = kind; e.clear = kind === 'surface' && data[9] < 0.99; },
    redraw: () => paint(0) };
  function paint(dt) {
    if (w < 2) return; if (dt && api.playing && !held) api.turn += dt * spin; frame?.(api, dt);
    const ct = Math.cos(api.tilt), st = Math.sin(api.tilt), cu = Math.cos(api.turn), su = Math.sin(api.turn);
    // camera axes; z is up in the model
    const X = [cu, su, 0], Z = [su * ct, -cu * ct, st], Y = [-su * st, cu * st, ct], f = 2.6, as = w / h, z = Math.min(1, as * 0.78), D = api.distance, n = 0.3, F = 80;
    const A = (F + n) / (F - n), B = (2 * F * n) / (F - n), m = [];                 // perspective, column by column
    for (let i = 0; i < 3; i++) m.push((X[i] * f * z) / as, Y[i] * f * z, -A * Z[i], -Z[i]); m.push(0, 0, A * D - B, D);
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.uniformMatrix4fv(U.m, false, m); gl.uniformMatrix3fv(U.r, false, [X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]]); gl.uniform2f(U.cut, ...api.cut);
    const pass = (test, lit) => { gl.uniform1f(U.lit, lit); for (const e of meshes.values()) if (test(e)) { gl.bindVertexArray(e.vao); gl.drawArrays(e.kind === 'surface' ? gl.TRIANGLES : gl.LINES, 0, e.n); } };
    gl.disable(gl.BLEND); pass(e => e.kind === 'surface' && !e.clear, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); pass(e => e.kind === 'lines', 0); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); pass(e => e.clear, 1); gl.depthMask(true);
  }
  const fit = () => { const d = Math.min(2, devicePixelRatio || 1); w = canvas.clientWidth; h = Math.round(w * (w < 520 ? Math.max(ratio, 0.9) : ratio)); canvas.width = Math.max(2, w * d); canvas.height = Math.max(2, h * d); canvas.style.height = h + 'px'; paint(0); };
  const tick = t => { raf = 0; const dt = Math.min(0.05, (t - last) / 1000); last = t; if (api.playing || held) paint(api.playing ? dt : 0); if (seen) raf = requestAnimationFrame(tick); };
  let px, py; canvas.addEventListener('pointerdown', e => { held = true; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!held) return; api.turn -= (e.clientX - px) * 0.008; api.tilt = Math.max(-1.5, Math.min(1.5, api.tilt + (e.clientY - py) * 0.008)); px = e.clientX; py = e.clientY; paint(0); }); for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => (held = false));
  canvas.tabIndex = 0; canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]; if (!k) return; e.preventDefault(); api.turn += k[0]; api.tilt = Math.max(-1.5, Math.min(1.5, api.tilt + k[1])); paint(0); });
  new ResizeObserver(fit).observe(canvas.parentElement); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }).observe(canvas);
  return api;
}
/** Surface of revolution around z: r(t), z(t) for t in 0..1. */
export function revolve(fn, color, nt = 60, np = 96) {
  const out = [], at = (i, j) => { const t = i / nt, a = (2 * Math.PI * j) / np, [r, z] = fn(t), [r1, z1] = fn(Math.min(1, t + 1e-3)), [r0, z0] = fn(Math.max(0, t - 1e-3)); let nr = -(z1 - z0), nz = r1 - r0; const l = Math.hypot(nr, nz) || 1; nr /= l; nz /= l; return [r * Math.cos(a), r * Math.sin(a), z, nr * Math.cos(a), nr * Math.sin(a), nz, ...color]; };
  for (let i = 0; i < nt; i++) for (let j = 0; j < np; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); out.push(...a, ...b, ...c, ...c, ...b, ...d); } return out;
}
export function polyline(points, color) { const out = []; for (let i = 1; i < points.length; i++) out.push(...points[i - 1], 0, 0, 1, ...color, ...points[i], 0, 0, 1, ...color); return out; }
export const ring = (r, z, color, n = 120) => polyline(Array.from({ length: n + 1 }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n), z]), color);
