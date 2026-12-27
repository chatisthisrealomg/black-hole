// The website's simulations against the Python notebook's numbers (tests/reference.json).
import fs from 'fs'; import * as P from '../js/lab/physics.js'; import * as K from '../js/kerr.js';
const R = JSON.parse(fs.readFileSync(new URL('./reference.json', import.meta.url))); let bad = 0;
const c = K.shadowCurve(.9, 80 * Math.PI / 180, 4000), V = {
  critical: (() => { let lo = 4, hi = 7; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; P.lightPath(m).fate === 'out' ? (hi = m) : (lo = m); } return hi; })(), bend10: P.lightPath(10).bend, bend6: P.lightPath(6).bend,
  rosette: P.precession(20, .8 * P.circularL(20)), whirl: P.precession(26, .7027 * P.circularL(26)), horizon9: K.horizon(.9), isco9: K.isco(.9), lightin9: K.photonOrbit(.9), lightout9: K.photonOrbit(.9, false),
  shadowleft: Math.min(...c.map(p => p[0])), shadowright: Math.max(...c.map(p => p[0])), shadowtop: Math.max(...c.map(p => p[1])), chirp: P.chirpMass(36, 29), lost: 65 * P.radiated(36, 29) };
for (const k in V) { const e = Math.abs(V[k] / R[k] - 1), p = e < 5e-4; if (!p) bad++; console.log(p ? 'ok  ' : 'FAIL', k, V[k].toPrecision(6), 'notebook', R[k].toPrecision(6)); } process.exitCode = bad ? 1 : 0;
