// The fall: the exact path of someone dropped from rest, far away (E = 1, no sideways push).
import * as K from './kerr.js';

const THETA = 1.02;                      // stays on this cone, about 58 degrees from the spin axis
export const START = 15, END = 0.8;

const rates = (r, a) => {
  const c = Math.cos(THETA), S = r * r + a * a * c * c, s = Math.sqrt(2 * r * (r * r + a * a));
  return { dr: -s / S, dphi: (-2 * a * r) / (S * (2 * r + s)) };
};

/** Table of the whole fall: radius, angle and the falling clock, zero at the horizon. */
export function fallTable(a, n = 1400) {
  const rows = [], rh = K.horizon(a); let r = START, phi = 0, tau = 0, cross = 0;
  const h = (START - END) / n;
  for (let i = 0; i <= n; i++) {
    rows.push([r, phi, tau]); if (r > rh) cross = tau;
    const m = rates(r - h / 2, a); tau += h / -m.dr; phi += (m.dphi * h) / -m.dr; r -= h;
  }
  rows.forEach(v => (v[2] -= cross)); return rows;
}

const mix = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));

// The light gets fierce on the way in, so the exposure follows it down, like an eye adjusting.
const STEPS = [[15, 0.42], [11, 0.26], [8, 0.15], [5.5, 0.075], [3.7, 0.032], [2.5, 0.014], [1.8, 0.0062], [1.43, 0.0034], [1.1, 0.0022], [0.8, 0.0017]];
function exposureAt(r) {
  const i = Math.max(0, STEPS.findIndex(([q]) => q <= r) - 1), [r0, e0] = STEPS[i], [r1, e1] = STEPS[Math.min(i + 1, STEPS.length - 1)];
  const t = r0 === r1 ? 0 : (r0 - r) / (r0 - r1); return e0 * Math.pow(e1 / e0, Math.min(1, Math.max(0, t)));
}

/** Viewer at step s (0..1) of the fall. */
export function fallView(table, s, a, W, H) {
  const f = Math.min(0.99999, Math.max(0, s)) * (table.length - 1), i = Math.floor(f), t = f - i;
  const [r, phi, tau] = table[i].map((v, k) => v + (table[i + 1][k] - v) * t);
  const st = Math.sin(THETA), c = Math.cos(phi - 0.9), sn = Math.sin(phi - 0.9);
  const pos = [(r * c - a * sn) * st, (r * sn + a * c) * st, r * Math.cos(THETA)], n = Math.hypot(...pos);
  // Look at the hole, then slowly turn towards the bright edge as it fills the sky
  let fw = pos.map(v => -v / n); const yaw = 0.75 * mix(0, 1, (6 - r) / 5), cy = Math.cos(yaw), sy = Math.sin(yaw);
  fw = [fw[0] * cy - fw[1] * sy, fw[0] * sy + fw[1] * cy, fw[2] * mix(1, 0.75, (6 - r) / 5)];
  const l = Math.hypot(...fw); fw = fw.map(v => v / l);
  const tall = W / H < 1;
  return { r, tau, pos, forward: fw, up: [0, 0, 1], falling: true, fov: tall ? 1.05 : 1.5, exposure: exposureAt(r) };
}

export const CAPTIONS = [
  [15, 'You let go, far above the disk.'],
  [11.5, 'No engine, no sideways push. You feel weightless the whole way.'],
  [7.5, 'Falling this fast squeezes the view forward, so the hole looks smaller than it should.'],
  [4.2, 'The hole’s spin starts to carry you around with it.'],
  [2.4, 'Light from the approaching gas turns blue and fierce.'],
  [1.4359, 'That was the horizon. Nothing marked the spot.'],
  [1.1, 'Every path now leads inward.'],
];
