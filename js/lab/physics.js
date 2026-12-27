// The Lab's equations. Units G = c = M = 1 unless a name says otherwise.
export const SUN_SECONDS = 4.925490947e-6;              // G Msun / c^3
export const SUN_KM = 1.476625;                         // G Msun / c^2
export const B_CRIT = Math.sqrt(27);

/**
 * Light past a non-spinning hole, coming in from far away on the left, aimed to miss the centre by b.
 * Integrates u'' + u = 3u^2 with u = 1/r. Returns the path as [x, y] points, the fate and the total bend.
 */
export function lightPath(b, { step = 0.004, maxTurns = 8 } = {}) {
  if (b < 1e-6) return { points: [[-60, 0], [0, 0]], fate: 'in', bend: 0, closest: 0, turns: 0 };
  let u = 0, w = 1 / b, phi = 0, top = 0; const points = [], f = u => 3 * u * u - u;
  for (let i = 0; i < (maxTurns * 2 * Math.PI) / step; i++) {
    if (u > 0.0125) points.push([-Math.cos(phi) / u, Math.sin(phi) / u]); else if (!points.length && u > 0.0118) points.push([-90, b]);
    if (u > top) top = u;
    if (u > 1) return { points, fate: 'in', bend: NaN, closest: 0, turns: phi / (2 * Math.PI) };
    const k1 = w, l1 = f(u), k2 = w + step / 2 * l1, l2 = f(u + step / 2 * k1), k3 = w + step / 2 * l2, l3 = f(u + step / 2 * k2), k4 = w + step * l3, l4 = f(u + step * k3);
    const u1 = u + step / 6 * (k1 + 2 * k2 + 2 * k3 + k4), w1 = w + step / 6 * (l1 + 2 * l2 + 2 * l3 + l4);
    if (u1 <= 0) { const end = phi + step * u / (u - u1); return { points, fate: 'out', bend: end - Math.PI, closest: 1 / top, turns: end / (2 * Math.PI) }; }
    u = u1; w = w1; phi += step;
  }
  return { points, fate: 'lost', bend: Infinity, closest: 1 / top, turns: maxTurns };
}

/** The "hill": squared effective potential for Einstein, and Newton's version on the same scale. */
export const hill = (r, L) => (1 - 2 / r) * (1 + (L * L) / (r * r));
export const hillNewton = (r, L) => 1 - 2 / r + (L * L) / (r * r);
/** Angular momentum of a circular orbit at r (r > 3). */
export const circularL = r => r / Math.sqrt(r - 3);

/** One orbiting body. state = [r, dr/dtau, phi]. */
export function orbitStep(s, L, h, einstein) {
  const f = ([r, v]) => [v, -1 / (r * r) + (L * L) / r ** 3 - (einstein ? (3 * L * L) / r ** 4 : 0), L / (r * r)];
  const add = (a, b, k) => a.map((x, i) => x + k * b[i]);
  const k1 = f(s), k2 = f(add(s, k1, h / 2)), k3 = f(add(s, k2, h / 2)), k4 = f(add(s, k3, h));
  return s.map((x, i) => x + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

/** Angle the ellipse turns between two closest approaches, minus a full circle. NaN if it falls in or escapes. */
export function precession(r0, L, einstein = true, max = 4e6) {
  let s = [r0, 0, 0]; const e0 = -1 / (r0 * r0) + (L * L) / r0 ** 3 - (einstein ? 3 * L * L / r0 ** 4 : 0); let prev = 0, seen = null;
  const outward = e0 > 0;                                 // starts at the closest or the farthest point
  for (let i = 0; i < max; i++) {
    const h = 0.004 * s[0] ** 1.5, n = orbitStep(s, L, h, einstein); if (n[0] < 2 || n[0] > 1e5) return NaN;
    const same = outward ? s[1] < 0 && n[1] >= 0 : s[1] > 0 && n[1] <= 0;
    if (same && i > 3) { const t = s[1] / (s[1] - n[1]); return s[2] + (n[2] - s[2]) * t - 2 * Math.PI; }
    s = n;
  }
  return NaN;
}

/** Distance you would really travel from the horizon out to R, for horizon radius rs. */
export const realDistance = (R, rs) => Math.sqrt(R * (R - rs)) + rs * Math.log((Math.sqrt(R) + Math.sqrt(R - rs)) / Math.sqrt(rs));
export const funnel = (r, rs) => 2 * Math.sqrt(rs * Math.max(0, r - rs));

/** Rate at which falling things are dragged round, at the equator of a spinning hole. */
export const dragRate = (r, a) => (2 * a) / (r ** 3 + a * a * r + 2 * a * a);

// ---------- mergers ----------
export const chirpMass = (m1, m2) => (m1 * m2) ** 0.6 / (m1 + m2) ** 0.2;
/** Share of the mass turned into waves, for holes without spin (fit by Husa and others, 2016). */
export function radiated(m1, m2) { const n = (m1 * m2) / (m1 + m2) ** 2; return 0.0559745 * n + 0.580951 * n ** 2 - 0.9606726 * n ** 3 + 3.3524112 * n ** 4; }
export function finalSpin(m1, m2) { const n = (m1 * m2) / (m1 + m2) ** 2; return Math.sqrt(12) * n - 3.871 * n * n + 4.028 * n ** 3; }
/** Pitch (Hz) and fading time (s) of a ringing hole (fit by Berti, Cardoso and Will, 2006). */
export function ringing(mass, a) {
  const F = 1.5251 - 1.1568 * (1 - a) ** 0.1292, Q = 0.7 + 1.4187 * (1 - a) ** -0.499, f = F / (2 * Math.PI * mass * SUN_SECONDS);
  return { f, tau: Q / (Math.PI * f) };
}
const timeLeft = (f, mc) => (5 / 256) * (mc * SUN_SECONDS) ** (-5 / 3) * (Math.PI * f) ** (-8 / 3);
const pitchAt = (t, mc) => ((5 / (256 * t)) ** (3 / 8) * (mc * SUN_SECONDS) ** (-5 / 8)) / Math.PI;

/** Simplified merger wave: leading-order inspiral, blended into the ringing of the final hole. Masses in Suns. */
export function merger(m1, m2, { fLow = 15, maxTime = 2.6, rate = 16000 } = {}) {
  const mc = chirpMass(m1, m2), e = radiated(m1, m2), mass = (m1 + m2) * (1 - e), spin = finalSpin(m1, m2), ring = ringing(mass, spin);
  const fJoin = 0.55 * ring.f, tJoinLeft = timeLeft(fJoin, mc), start = Math.min(timeLeft(fLow, mc), maxTime + tJoinLeft), T = start - tJoinLeft;
  const slope = (3 / 8) * fJoin / tJoinLeft, k = (ring.f - fJoin) / slope, tPeak = T + 1.1 * k, end = tPeak + 7 * ring.tau, n = Math.ceil(end * rate);
  const h = new Float32Array(n), f = new Float32Array(n), phase = new Float32Array(n); let ph = 0;
  const amp = q => (q / ring.f) ** (2 / 3);
  for (let i = 0; i < n; i++) {
    const t = i / rate, q = t < T ? pitchAt(start - t, mc) : ring.f - (ring.f - fJoin) * Math.exp(-(t - T) / k);
    ph += (2 * Math.PI * q) / rate; const x = (t - tPeak) / ring.tau, a = amp(q) * (x < 0 ? 1 : 1 / Math.cosh(x)); f[i] = q; phase[i] = ph; h[i] = a * Math.cos(ph);
  }
  return { h, f, phase, rate, tPeak, end, mc, mass, spin, ring, lost: (m1 + m2) * e, fStart: f[0] };
}
