// Measures the shadow drawn by the shader against Bardeen's exact curve.
import { createRequire } from 'module'; import { execFileSync } from 'child_process'; import os from 'os'; import path from 'path'; import fs from 'fs';
import { shadowCurve } from '../js/kerr.js';
const { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return createRequire('/')('playwright'); } })();
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bh-')), N = 700, D = 900, fov = 2 * Math.atan(9 / D) * 180 / Math.PI;
const cases = [[0, 80], [0.5, 80], [0.9, 80], [0.9, 40], [0.99, 90]];
execFileSync('node', [path.join(import.meta.dirname, 'still.mjs'), ...cases.flatMap(([a, i], k) => [`${out}/${k}.png`, JSON.stringify([N, N, D, i, fov, { spin: a, gas: 0, sky: -1 }, { grain: 0, glow: 0 }])])]);
const b = await chromium.launch(), p = await b.newPage(); let bad = 0;
for (const [k, [a, inc]] of cases.entries()) {
  const m = await p.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); const c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data;
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let y = 0; y < i.height; y++) for (let x = 0; x < i.width; x++) if (d[(y * i.width + x) * 4] < 90) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, x1 + 1, y0, y1 + 1]; }, 'data:image/png;base64,' + fs.readFileSync(`${out}/${k}.png`, 'base64'));
  const M = 18 / N, got = [(m[0] - N / 2) * M, (m[1] - N / 2) * M, (m[3] - m[2]) * M / 2], c = shadowCurve(a, inc * Math.PI / 180, 2000), want = [Math.min(...c.map(p => p[0])), Math.max(...c.map(p => p[0])), Math.max(...c.map(p => p[1]))];
  const err = Math.max(...got.map((g, i) => Math.abs(g - want[i]))); if (err > 0.08) bad++;
  console.log(err > 0.08 ? 'FAIL' : 'ok  ', `spin ${a} angle ${inc}: left ${got[0].toFixed(2)} right ${got[1].toFixed(2)} half-height ${got[2].toFixed(2)}  exact ${want.map(v => v.toFixed(2)).join(' ')}`);
}
await b.close(); process.exitCode = bad ? 1 : 0;
