// Light bender: aim rays past a non-spinning hole.
import { lightPath, B_CRIT } from './physics.js'; import { $, slider, put, stage2d, pauseButton, label, disc, GAS, ERGO, EMBER, INK } from './ui.js';
const box = $('#light'), cv = $('canvas', box); let ray, fan = false, t = 0;
const aim = slider(box, 'b', v => v.toFixed(3) + ' GM/c²', set);
const crowd = Array.from({ length: 25 }, (_, i) => lightPath(Math.abs((i - 12) * 0.85) || 0.001, { step: 0.012 })).map((p, i) => ({ ...p, flip: i < 12 }));
const RANGE = 19;
function set(b) {
  ray = lightPath(b); t = 0; const turn = ray.bend * 180 / Math.PI;
  put(box, 'fate', ray.fate === 'in' ? 'falls in' : 'escapes'); put(box, 'close', ray.fate === 'in' ? 'the center' : ray.closest.toFixed(2) + ' GM/c²');
  put(box, 'bend', ray.fate === 'in' ? 'no way back' : turn.toFixed(turn < 10 ? 1 : 0) + '°'); put(box, 'loops', ray.fate === 'in' ? '–' : (ray.bend / (2 * Math.PI)).toFixed(2)); api?.redraw();
}
const trace = (g, pts, k, cx, cy, s) => { g.beginPath(); let n = 0; for (const [x, y] of pts) { if (Math.abs(x) > 70) continue; const X = cx + x * k, Y = cy - s * y * k; n++ ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); };
let api = null;
api = stage2d(cv, 0.62, (g, w, h, dt) => {
  const k = w / (2 * RANGE), cx = w * 0.52, cy = h * 0.5; t += dt;
  g.setLineDash([4, 6]); g.strokeStyle = '#8fc6f288'; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, 3 * k, 0, 7); g.stroke();
  g.strokeStyle = '#ff7f5288'; for (const s of [1, -1]) { g.beginPath(); g.moveTo(0, cy - s * B_CRIT * k); g.lineTo(cx, cy - s * B_CRIT * k); g.stroke(); } g.setLineDash([]);
  if (fan) for (const p of crowd) { g.strokeStyle = p.fate === 'in' ? '#ff7f5266' : '#f1e9dd66'; g.lineWidth = 1.3; trace(g, p.points, k, cx, cy, p.flip ? -1 : 1); }
  disc(g, cx, cy, 2 * k); if (w > 520) { label(g, 'light circle', cx, cy + 3 * k + 20, ERGO); label(g, 'capture line', 12, cy - B_CRIT * k - 9, EMBER, 'left'); }
  g.shadowColor = ray.fate === 'in' ? EMBER : GAS; g.shadowBlur = 12; g.strokeStyle = ray.fate === 'in' ? EMBER : '#ffd9a8'; g.lineWidth = 2.6; trace(g, ray.points, k, cx, cy, 1); g.shadowBlur = 0;
  // a photon riding the path
  const pts = ray.points.filter(([x, y]) => Math.abs(x) < RANGE * 1.15 && Math.abs(y) < RANGE); if (pts.length > 2 && api?.playing !== false) { let L = 0; const cum = pts.map((p, i) => (L += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0)), at = (t * 14) % (L + 8); const i = cum.findIndex(c => c >= at); if (i > 0) { g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 14; g.beginPath(); g.arc(cx + pts[i][0] * k, cy - pts[i][1] * k, 4.5, 0, 7); g.fill(); } }
  g.shadowBlur = 0; label(g, 'aim', 10, cy - aim.value * k + (aim.value > 1.5 ? 20 : -10), INK, 'left', 14);
});
pauseButton(box, api);
const drag = e => { const r = cv.getBoundingClientRect(), b = Math.abs((r.height / 2 - (e.clientY - r.top)) / (r.width / (2 * RANGE))); aim.value = Math.min(12, b); set(aim.value); };
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; cv.setPointerCapture(e.pointerId); drag(e); cv.onpointermove = drag; }); cv.addEventListener('pointerup', () => (cv.onpointermove = null));
for (const b of box.querySelectorAll('[data-b]')) b.onclick = () => { aim.value = b.dataset.b; set(+b.dataset.b); };
$('[data-fan]', box).onclick = e => { fan = !fan; e.target.setAttribute('aria-pressed', fan); api.redraw(); };
$('[data-reset]', box).onclick = () => { fan = false; $('[data-fan]', box).setAttribute('aria-pressed', false); aim.value = 5.6; set(5.6); };
set(aim.value);
