// Kerr spacetime in ingoing Kerr-Schild coordinates. Units: G = c = M = 1.
// Pure functions, shared by the live black hole, the Lab and the tests.

export const horizon = a => 1 + Math.sqrt(1 - a * a);
export const innerHorizon = a => 1 - Math.sqrt(1 - a * a);
export const ergosphere = (a, theta) => 1 + Math.sqrt(1 - (a * Math.cos(theta)) ** 2);
export const horizonSpin = a => a / (2 * horizon(a));
export const orbitRate = (r, a) => 1 / (r ** 1.5 + a);

/** Innermost stable circular orbit (Bardeen, Press & Teukolsky 1972). */
export function isco(a, prograde = true) {
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a));
  const z2 = Math.sqrt(3 * a * a + z1 * z1);
  const s = Math.sqrt((3 - z1) * (3 + z1 + 2 * z2));
  return 3 + z2 + (prograde ? -s : s);
}

/** Radius of the circular light orbit in the equator. */
export const photonOrbit = (a, prograde = true) =>
  2 * (1 + Math.cos((2 / 3) * Math.acos(prograde ? -a : a)));

/** Share of rest energy released by gas spiralling in to the last stable orbit. */
export const efficiency = a => 1 - Math.sqrt(1 - 2 / (3 * isco(a)));

/** Edge of the shadow (Bardeen 1973) as [x, y] points, for a distant viewer at angle inc from the spin axis. */
export function shadowCurve(a, inc, n = 240) {
  if (Math.abs(a) < 1e-4) {
    const R = Math.sqrt(27);
    return Array.from({ length: 2 * n }, (_, i) => [R * Math.cos((i * Math.PI) / n), R * Math.sin((i * Math.PI) / n)]);
  }
  const r1 = photonOrbit(a, true), r2 = photonOrbit(a, false), s = Math.sin(inc), c = Math.cos(inc);
  const at = r => {
    const D = r * r - 2 * r + a * a;
    const xi = (r * r * (3 - r) - a * a * (r + 1)) / (a * (r - 1));
    const eta = (r ** 3 * (4 * a * a - r * (r - 3) ** 2)) / (a * a * (r - 1) ** 2);
    return [-xi / s, eta + a * a * c * c - (xi * c / s) ** 2, D];
  };
  // Keep only orbits visible from this angle
  let lo = r1, hi = r2;
  const mid = (() => { for (let i = 1; i < 400; i++) { const r = r1 + ((r2 - r1) * i) / 400; if (at(r)[1] > 0) return r; } return 3; })();
  let A = r1, B = mid; for (let i = 0; i < 60; i++) { const m = (A + B) / 2; at(m)[1] > 0 ? (B = m) : (A = m); } lo = B;
  A = mid; B = r2; 
  let last = mid; for (let i = 1; i < 400; i++) { const r = mid + ((r2 - mid) * i) / 400; if (at(r)[1] > 0) last = r; }
  A = last; for (let i = 0; i < 60; i++) { const m = (A + B) / 2; at(m)[1] > 0 ? (A = m) : (B = m); } hi = A;
  const top = [], bottom = [];
  for (let i = 0; i <= n; i++) {
    const r = lo + (hi - lo) * 0.5 * (1 - Math.cos((Math.PI * i) / n));
    const [x, y2] = at(r), y = Math.sqrt(Math.max(y2, 0));
    top.push([x, y]); bottom.unshift([x, -y]);
  }
  return top.concat(bottom);
}

/** Boyer-Lindquist-style radius of a Cartesian Kerr-Schild point. */
export function radius([x, y, z], a) {
  const b = x * x + y * y + z * z - a * a;
  return Math.sqrt(0.5 * (b + Math.sqrt(b * b + 4 * a * a * z * z)));
}

/** f and the null vector l, so that g = eta + f l l (signature - + + +). */
export function kerrSchild(p, a) {
  const [x, y, z] = p, r = radius(p, a), B = r * r + a * a;
  return { r, f: (2 * r ** 3) / (r ** 4 + a * a * z * z), l: [1, (r * x + a * y) / B, (r * y - a * x) / B, z / r] };
}

const ETA = [-1, 1, 1, 1];
const dotG = ({ f, l }, u, v) => {
  let s = 0, lu = 0, lv = 0;
  for (let i = 0; i < 4; i++) { s += ETA[i] * u[i] * v[i]; lu += l[i] * u[i]; lv += l[i] * v[i]; }
  return s + f * lu * lv;
};
const lower = ({ f, l }, u) => {
  const lu = l[0] * u[0] + l[1] * u[1] + l[2] * u[2] + l[3] * u[3];
  return u.map((v, i) => ETA[i] * v + f * lu * l[i]);
};

/** Four-velocity of someone hovering at a fixed point. */
export const hoverVelocity = (p, a) => [1 / Math.sqrt(1 - kerrSchild(p, a).f), 0, 0, 0];

/** Four-velocity of someone falling freely from rest, far away, with no sideways push. */
export function fallVelocity(p, a) {
  const [x, y, z] = p, r = radius(p, a), B = r * r + a * a, S = r * r + (a * z / r) ** 2;
  const s = Math.sqrt(2 * r * B), dr = -s / S, dphi = (-2 * a * r) / (S * (2 * r + s));
  // x + iy = (r + ia) e^{i phi} sin(theta)
  return [1 + (2 * r * B) / (S * (B + s)), ((r * x + a * y) / B) * dr - y * dphi, ((r * y - a * x) / B) * dr + x * dphi, (z / r) * dr];
}

/**
 * The viewer's own right-angled axes, with indices lowered, ready for the shader.
 * forward/up are ordinary 3D directions; u is the viewer's four-velocity.
 */
export function viewerAxes(p, a, u, forward, up) {
  const g = kerrSchild(p, a), basis = [{ v: u, n: -1 }];
  const add = d => {
    let v = [0, ...d];
    for (const b of basis) { const k = dotG(g, v, b.v) / b.n; v = v.map((c, i) => c - k * b.v[i]); }
    const n = Math.sqrt(dotG(g, v, v)); v = v.map(c => c / n); basis.push({ v, n: 1 }); return lower(g, v);
  };
  const cross = [forward[1] * up[2] - forward[2] * up[1], forward[2] * up[0] - forward[0] * up[2], forward[0] * up[1] - forward[1] * up[0]];
  const F = add(forward), U = add(up), R = add(cross);
  return { time: lower(g, u), F, U, R, norm: dotG(g, u, u) };
}

/** Right-hand side of the light-path equations: d(x,y,z,px,py,pz)/d(lambda). Same maths as the shader. */
export function lightStep(s, E, a) {
  const [x, y, z, px, py, pz] = s, a2 = a * a, R2 = x * x + y * y + z * z, b = R2 - a2;
  const r2 = 0.5 * (b + Math.sqrt(b * b + 4 * a2 * z * z)), r = Math.sqrt(r2), B = r2 + a2, D = r2 * r2 + a2 * z * z;
  const f = (2 * r2 * r) / D, l = [(r * x + a * y) / B, (r * y - a * x) / B, z / r];
  const A = x * px + y * py, C = y * px - x * py, N = r * A + a * C, L = E + N / B + (z * pz) / r;
  const k = 1 / (r * (2 * r2 - b)), gr = [r2 * x * k, r2 * y * k, (r2 + a2) * z * k];
  const f1 = (6 * r2) / D - (8 * r2 * r2 * r2) / (D * D), f2 = (-4 * r2 * r * a2 * z) / (D * D);
  const q = A / B - (2 * r * N) / (B * B) - (z * pz) / r2;
  const dl = [(r * px - a * py) / B + gr[0] * q, (r * py + a * px) / B + gr[1] * q, pz / r + gr[2] * q];
  const df = [f1 * gr[0], f1 * gr[1], f1 * gr[2] + f2], h = 0.5 * L * L, w = f * L;
  return [px - w * l[0], py - w * l[1], pz - w * l[2], h * df[0] + w * dl[0], h * df[1] + w * dl[1], h * df[2] + w * dl[2]];
}

/** Trace one ray. Returns 'in' or 'out', with the final state. */
export function traceLight(s, E, a, { tol = 0.02, rMax = 200, max = 20000 } = {}) {
  const rp = horizon(a), add = (u, v, h) => u.map((c, i) => c + h * v[i]);
  for (let i = 0; i < max; i++) {
    const r = radius(s, a);
    if (r < rp * 1.0005) return { end: 'in', s, i };
    const k1 = lightStep(s, E, a);
    if (r > rMax && s[0] * k1[0] + s[1] * k1[1] + s[2] * k1[2] > 0) return { end: 'out', s, i };
    const h = tol * r / Math.hypot(k1[0], k1[1], k1[2]);
    const k2 = lightStep(add(s, k1, h / 2), E, a), k3 = lightStep(add(s, k2, h / 2), E, a), k4 = lightStep(add(s, k3, h), E, a);
    s = s.map((c, j) => c + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
  }
  return { end: 'lost', s };
}
