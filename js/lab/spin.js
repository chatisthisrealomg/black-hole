// The parts of a spinning black hole, with exact radii, drawn with r as distance from the centre.
import { dragRate } from './physics.js'; import { horizon, ergosphere, isco, photonOrbit, efficiency } from '../kerr.js'; import { scene3d, revolve, ring, polyline } from './mesh3d.js'; import { $, slider, put, pauseButton } from './ui.js';
const box = $('#kerr'), K = 0.52; let api = null, a = 0.9, ang = [];
const spin = slider(box, 'a', v => v.toFixed(2), build), cut = slider(box, 'cut', v => (v ? Math.round(v) + '°' : 'closed'), v => { if (api) { api.cut = [0, (v * Math.PI) / 360]; api.redraw(); } });
const BEADS = [1.75, 2.2, 2.8, 3.6];
function build(v) {
  a = v; put(box, 'rp', horizon(a).toFixed(3)); put(box, 'isco', isco(a).toFixed(3)); put(box, 'lin', photonOrbit(a).toFixed(3)); put(box, 'lout', photonOrbit(a, false).toFixed(3)); put(box, 'eff', (efficiency(a) * 100).toFixed(1) + '%'); put(box, 'gap', (2 - horizon(a)).toFixed(3)); if (!api) return;
  const rh = horizon(a) * K; api.set('horizon', 'surface', revolve(t => [rh * Math.sin(Math.PI * t), -rh * Math.cos(Math.PI * t)], [0.94, 0.6, 0.28, 1]));
  api.set('ergo', 'surface', revolve(t => { const q = Math.PI * t, r = ergosphere(a, Math.PI - q) * K * 1.004; return [r * Math.sin(q), -r * Math.cos(q)]; }, [0.36, 0.66, 0.95, 0.2]));
  const l = []; for (const e of [0, 0.01, -0.01]) { l.push(...ring(photonOrbit(a) * K, e, [1, 1, 1, 0.75])); l.push(...ring(photonOrbit(a, false) * K, e, [0.45, 0.72, 1, 0.75])); l.push(...ring(isco(a) * K + e, 0, [1, 0.55, 0.2, 0.9])); }
  for (let i = 1; i < 26; i++) { const r = isco(a) + i * 0.13; if (r > 7.2) break; l.push(...ring(r * K, 0, [0.95, 0.5, 0.16, 0.34 * (1 - i / 28)])); } l.push(...polyline([[0, 0, -2.4], [0, 0, 2.4]], [0.5, 0.42, 0.34, 0.8])); api.set('rings', 'lines', l); api.redraw();
}
api = scene3d($('canvas', box), { tilt: 0.42, turn: 0, distance: 7.2, ratio: 0.62, spin: 0 }, (s, dt) => {
  // four falling-straight-in observers, carried round by space itself
  const o = []; BEADS.forEach((r0, i) => { const r = Math.max(r0, horizon(a) * 1.02); ang[i] = (ang[i] ?? -1.2 + i * 0.35) + dt * dragRate(r, a) * 5; const x = r * K * Math.cos(ang[i]), y = r * K * Math.sin(ang[i]); for (let j = 0; j < 14; j++) { const p = (j * Math.PI) / 14, d = 0.055; o.push(...polyline([[x + d * Math.cos(p), y + d * Math.sin(p), -0.0], [x - d * Math.cos(p), y - d * Math.sin(p), 0]], [1, 0.86, 0.6, 1])); o.push(...polyline([[x + d * Math.cos(p), y, d * Math.sin(p)], [x - d * Math.cos(p), y, -d * Math.sin(p)]], [1, 0.86, 0.6, 1])); } const tail = Array.from({ length: 22 }, (_, j) => [r * K * Math.cos(ang[i] - j * 0.03 * Math.min(1, dragRate(r, a) * 8)), r * K * Math.sin(ang[i] - j * 0.03 * Math.min(1, dragRate(r, a) * 8)), 0]); o.push(...polyline(tail, [1, 0.8, 0.5, 0.5])); }); s.set('beads', 'lines', o);
});
if (api) { api.cut = [0, (cut.value * Math.PI) / 360]; pauseButton(box, api); } build(spin.value);
$('[data-reset]', box).onclick = () => { spin.value = 0.9; cut.value = 100; if (api) { api.tilt = 0.42; api.turn = 0; api.cut = [0, (100 * Math.PI) / 360]; } build(0.9); };
