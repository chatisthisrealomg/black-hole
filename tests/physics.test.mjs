import * as K from '../js/kerr.js';
let bad = 0; const ok = (n, v, want, tol) => { const p = Math.abs(v - want) <= tol; if (!p) bad++; console.log(p ? 'ok  ' : 'FAIL', n, +v.toPrecision(7), 'want', want); };
ok('horizon .9', K.horizon(.9), 1.4359, 1e-4); ok('ISCO .9', K.isco(.9), 2.3209, 1e-4); ok('ISCO 0', K.isco(0), 6, 1e-9);
ok('photon pro .9', K.photonOrbit(.9), 1.55785, 1e-5); ok('photon retro .9', K.photonOrbit(.9, false), 3.91027, 1e-5);
ok('efficiency .9', K.efficiency(.9), .156, 5e-4); ok('Omega_H .9', K.horizonSpin(.9), .313395, 1e-6);
const c = K.shadowCurve(.9, 80 * Math.PI / 180), xs = c.map(p => p[0]);
console.log('shadow .9 x range', Math.min(...xs), Math.max(...xs));
// four-velocities are unit length, inside and outside the horizon
for (const p of [[8, 0, 3], [1.5, .3, .6], [.9, .2, .5]]) { const u = K.fallVelocity(p, .9); ok('fall norm r=' + K.radius(p, .9).toFixed(2), K.viewerAxes(p, .9, u, [0, 0, -1], [1, 0, 0]).norm, -1, 1e-9); ok('  energy', -K.viewerAxes(p, .9, u, [0, 0, -1], [1, 0, 0]).time[0], 1, 1e-9); }
ok('hover norm', K.viewerAxes([0, -9, 1], .9, K.hoverVelocity([0, -9, 1], .9), [0, 1, 0], [0, 0, 1]).norm, -1, 1e-12);
// Shadow edge by bisection for a far, hovering viewer in the reversed picture (spin -> -a)
function edge(a, inc, ang) {
  const D = 2000, pos = [0, -D * Math.sin(inc), D * Math.cos(inc)], fwd = pos.map(v => -v / D), up = [0, Math.cos(inc), Math.sin(inc)];
  const ax = K.viewerAxes(pos, -a, K.hoverVelocity(pos, -a), fwd, up); let lo = 0, hi = 12;
  for (let i = 0; i < 34; i++) { const b = (lo + hi) / 2, X = b * Math.cos(ang) / D, Y = b * Math.sin(ang) / D, n = Math.hypot(1, X, Y);
    const p = [0, 1, 2, 3].map(i => ax.time[i] + (ax.F[i] + X * ax.R[i] + Y * ax.U[i]) / n);
    K.traceLight([...pos, p[1], p[2], p[3]], -p[0], -a, { rMax: 2100 }).end === 'in' ? lo = b : hi = b; }
  return lo;
}
for (const ang of [0, 1, 2.2]) ok('shadow a=0 angle ' + ang, edge(0, 1.4, ang), Math.sqrt(27), .02);
ok('shadow a=.9 right', edge(.9, 80 * Math.PI / 180, 0), Math.max(...xs), .03);
ok('shadow a=.9 left', edge(.9, 80 * Math.PI / 180, Math.PI), -Math.min(...xs), .03);
process.exitCode = bad ? 1 : 0; console.log(bad ? bad + ' failed' : 'all passed');
