import * as P from '../js/lab/physics.js'; import { isco } from '../js/kerr.js';
let bad = 0; const ok = (n, v, want, tol) => { const p = Math.abs(v - want) <= tol; if (!p) bad++; console.log(p ? 'ok  ' : 'FAIL', n, +(+v).toPrecision(6), 'want', want, '±', tol); };
const yes = (n, p) => { if (!p) bad++; console.log(p ? 'ok  ' : 'FAIL', n); };
yes('caught just inside sqrt27', P.lightPath(P.B_CRIT - 1e-3).fate === 'in'); yes('escapes just outside', P.lightPath(P.B_CRIT + 1e-3).fate === 'out');
const sunB = 6.957e5 / P.SUN_KM; ok('Sun bends light, arcsec', P.lightPath(sunB, { step: 0.0005 }).bend * 206264.8, 1.751, 0.004);
ok('bend at b=100', P.lightPath(100).bend, 4 / 100 + 15 * Math.PI / 4 / 1e4, 2e-4);
ok('Newton does not precess', P.precession(20, 4.2, false), 0, 1e-5);
{ // wide orbit against 6 pi M / (a (1 - e^2))
  const rp = 2000, ra = 3000, a = (rp + ra) / 2, e = (ra - rp) / (ra + rp), L = Math.sqrt(a * (1 - e * e)) * (1 + 1.5 / (a * (1 - e * e))); const v = P.precession(rp, L); ok('precession, wide orbit', v / (6 * Math.PI / (a * (1 - e * e))), 1, 0.01); }
{ const a = 5.7909e7 / P.SUN_KM, e = 0.20563, per = 6 * Math.PI / (a * (1 - e * e)); ok('Mercury, arcsec per century', per * 206264.8 * 36525 / 87.9691, 42.98, 0.02); }
{ const fall = r0 => { let s = [r0 * 0.999, 0, 0]; const L = P.circularL(r0); for (let i = 0; i < 60000; i++) { s = P.orbitStep(s, L, 0.02 * r0 ** 1.5 / 10, true); if (s[0] < 2.05) return true; } return false; }; yes('orbit at 5.8 plunges', fall(5.8)); yes('orbit at 6.6 holds', !fall(6.6)); }
ok('last safe orbit, no spin', isco(0), 6, 1e-9);
ok('real distance vs number', (() => { let d = 0; const n = 4e5, x1 = Math.sqrt(18); for (let i = 0; i < n; i++) { const x = (i + .5) * x1 / n, r = 2 + x * x; d += 2 * x / Math.sqrt(1 - 2 / r) * x1 / n; } return d; })(), P.realDistance(20, 2), 1e-4);
ok('drag at horizon a=.9', P.dragRate(1.43589, .9), .3134, 1e-3);
{ const w = P.merger(36 * 1.09, 29 * 1.09), i = w.f.findIndex(q => q >= 35); console.log('GW150914 as detected: chirp mass', w.mc.toFixed(1), 'ring', w.ring.f.toFixed(0), 'Hz'); ok('time from 35 Hz to peak, s (observed about 0.2)', w.tPeak - i / w.rate, .2, .05); ok('ring pitch, Hz (observed about 250)', w.ring.f, 250, 15); }
{ const w = P.merger(36, 29); ok('mass lost, Suns', w.lost, 3.0, .5); ok('final mass', w.mass, 62, 4); ok('final spin', w.spin, .67, .07); let j = 0; for (let i = 1; i < w.f.length; i++) j = Math.max(j, Math.abs(w.f[i] - w.f[i - 1])); yes('pitch never jumps', j < 2); }
process.exitCode = bad ? 1 : 0; console.log(bad ? bad + ' failed' : 'all passed');
