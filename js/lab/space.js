// Curved space: the exact shape of a flat slice through the middle of a non-spinning hole (Flamm's paraboloid).
import { funnel, realDistance } from './physics.js'; import { scene3d, polyline, ring, revolve } from './mesh3d.js'; import { $, slider, put, pauseButton } from './ui.js';
const box = $('#space'), R = 20, K = 0.16; let api = null;
const mass = slider(box, 'm', v => v.toFixed(1), build);
function build(v) {
  const rs = 2 * v; put(box, 'rs', rs.toFixed(1)); put(box, 'flat', (R - rs).toFixed(1)); put(box, 'real', realDistance(R, rs).toFixed(1)); put(box, 'extra', '+' + ((realDistance(R, rs) / (R - rs) - 1) * 100).toFixed(0) + '%'); if (!api) return;
  const top = funnel(R, rs), Z = r => (funnel(r, rs) - top) * K + 1.1, lines = [], tone = r => { const t = Math.min(1, (r - rs) / 9); return [0.95 - 0.42 * t, 0.62 + 0.1 * t, 0.3 + 0.55 * t, 0.95 - 0.35 * t]; };
  for (let r = Math.ceil(rs + 0.001); r <= R; r++) lines.push(...ring(r * K, Z(r), tone(r)));
  for (let j = 0; j < 36; j++) { const a = (j * Math.PI) / 18, n = 40; for (let i = 0; i < n; i++) { const q = t => rs + (R - rs) * t * t, r0 = q(i / n), r1 = q((i + 1) / n), p = r => [r * K * Math.cos(a), r * K * Math.sin(a), Z(r)]; lines.push(...polyline([p(r0), p(r1)], tone(r0))); } }
  for (const e of [0, 0.012, -0.012]) lines.push(...ring(rs * K, Z(rs) + e, [1, 0.5, 0.2, 1])); api.set('grid', 'lines', lines);
  api.set('skin', 'surface', revolve(t => { const r = rs + (R - rs) * t * t; return [r * K, Z(r) - 0.004]; }, [0.03, 0.035, 0.05, 1], 50, 72)); api.redraw();
}
api = scene3d($('canvas', box), { tilt: 0.42, turn: 0.4, distance: 6.8, ratio: 0.62 }); if (api) pauseButton(box, api); build(mass.value);
$('[data-reset]', box).onclick = () => { mass.value = 1; if (api) { api.tilt = 0.42; api.turn = 0.4; } build(1); };
