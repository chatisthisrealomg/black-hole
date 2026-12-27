// Orbit lab: the same launch under Newton's gravity and Einstein's.
import { orbitStep, circularL, hill, hillNewton, precession } from './physics.js'; import { $, slider, put, stage2d, pauseButton, label, disc, GAS, ERGO, INK, SOFT, EMBER } from './ui.js';
const box = $('#orbits'); let A, B, trailA, trailB, L, E, Rmax, api = null, dead = null;
const start = slider(box, 'r', v => v.toFixed(1) + ' GM/c²', launch), push = slider(box, 'v', v => Math.round(v * 100) + '%', launch);
function launch() {
  const r = start.value; L = push.value * circularL(r); E = Math.sqrt(hill(r, L)); A = [r, 0, 0]; B = [r, 0, 0]; trailA = [[r, 0]]; trailB = [[r, 0]]; dead = null; Rmax = r * 1.15;
  const p = precession(r, L); let far = r, near = r, s = [r, 0, 0]; for (let i = 0; i < 9000; i++) { s = orbitStep(s, L, 0.02 * s[0] ** 1.5, true); if (s[0] < 2.02 || s[0] > 400) break; far = Math.max(far, s[0]); near = Math.min(near, s[0]); }
  const fate = s[0] < 2.02 ? 'falls in' : s[0] > 400 || E >= 1 ? 'escapes' : Math.abs(push.value - 1) < 0.004 ? 'circles' : 'orbits'; if (fate === 'orbits') Rmax = far * 1.15; else if (fate === 'escapes') Rmax = r * 3;
  put(box, 'fate', fate); put(box, 'turn', fate === 'orbits' && isFinite(p) ? (p * 180 / Math.PI).toFixed(p < 0.17 ? 1 : 0) + '°' : '–'); put(box, 'near', fate === 'falls in' ? '0' : near.toFixed(1)); put(box, 'energy', E.toFixed(4)); api?.redraw();
}
const run = (s, trail, ein, T) => { let t = 0; while (t < T) { if (s[0] < (ein ? 2.0 : 0.15) || s[0] > 500) break; const h = Math.min(T - t, 0.03 * s[0] ** 1.5); s = orbitStep(s, L, h, ein); t += h; trail.push([s[0] * Math.cos(s[2]), s[0] * Math.sin(s[2])]); } if (trail.length > 2600) trail.splice(0, trail.length - 2600); return s; };
api = stage2d($('canvas', box), 0.62, (g, w, h, dt) => {
  if (dt) { const T = dt * 26 * (start.value / 12) ** 1.2; A = run(A, trailA, true, T); B = run(B, trailB, false, T); if (A[0] <= 2.0) { dead ??= 0; dead += dt; if (dead > 2.4) launch(); } }
  const size = Math.min(w * (w < 520 ? 1 : 0.62), h), cx = w < 520 ? w / 2 : size * 0.52, cy = h / 2, k = size / 2 / Rmax;
  const path = (t, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); t.forEach(([x, y], i) => (i ? g.lineTo(cx + x * k, cy - y * k) : g.moveTo(cx + x * k, cy - y * k))); g.stroke(); };
  g.setLineDash([4, 6]); g.strokeStyle = '#5b4a39'; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, 6 * k, 0, 7); g.stroke(); g.setLineDash([]);
  path(trailB, '#8fc6f2aa', 1.6); path(trailA, GAS, 2.2); disc(g, cx, cy, Math.max(3, 2 * k));
  const ball = ([r, , p], c) => { const x = cx + r * Math.cos(p) * k, y = cy - r * Math.sin(p) * k; g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 12; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); g.shadowBlur = 0; }; ball(B, ERGO); if (A[0] > 2.0) ball(A, '#ffd9a8');
  label(g, 'Einstein', 14, h - 34, GAS, 'left'); label(g, 'Newton', 14, h - 13, ERGO, 'left');
  if (w < 520) return;
  // the energy hill
  const x0 = w * 0.67, x1 = w - 18, y0 = h * 0.14, y1 = h * 0.82, X = r => x0 + ((x1 - x0) * Math.log(r / 2)) / Math.log((Rmax * 1.3) / 2); const vals = []; for (let r = 2.05; r < Rmax * 1.3; r *= 1.02) vals.push([r, hill(r, L), hillNewton(r, L)]);
  const top = Math.max(E * E, ...vals.filter(v => v[0] > 3).map(v => v[1])), low = Math.min(E * E, ...vals.filter(v => v[0] > 4.5).map(v => v[1])), pad = (top - low) * 0.35 + 0.004, Y = v => y1 - ((y1 - y0) * (v - low + pad)) / (top - low + 2 * pad);
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); const curve = (j, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); vals.forEach((v, i) => (i ? g.lineTo(X(v[0]), Y(v[j])) : g.moveTo(X(v[0]), Y(v[j])))); g.stroke(); }; curve(2, '#8fc6f299', 1.6); curve(1, GAS, 2.4);
  g.setLineDash([5, 5]); g.strokeStyle = '#f1e9dd99'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, Y(E * E)); g.lineTo(x1, Y(E * E)); g.stroke(); g.setLineDash([]); if (A[0] > 2.05) { g.fillStyle = '#ffd9a8'; g.beginPath(); g.arc(X(A[0]), Y(E * E), 5.5, 0, 7); g.fill(); } g.restore();
  g.strokeStyle = '#5b4a39'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y1); g.lineTo(x1, y1); g.stroke(); label(g, 'The energy hill', x0, y0 - 14, INK, 'left'); label(g, 'horizon', x0, y1 + 20, SOFT, 'left', 13); label(g, 'farther out', x1, y1 + 20, SOFT, 'right', 13);
});
pauseButton(box, api);
for (const b of box.querySelectorAll('[data-orbit]')) b.onclick = () => { const [r, v] = b.dataset.orbit.split(' '); start.value = r; push.value = v; launch(); };
$('[data-reset]', box).onclick = () => { start.value = 20; push.value = 0.8; launch(); };
launch();
