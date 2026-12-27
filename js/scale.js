// Real black holes to scale. All circles touch at the bottom, so you can compare widths directly.
const RS = 2.953250;                                  // km of horizon radius per solar mass, no spin
const hole = (name, mass, note) => ({ name, km: 2 * RS * mass, mass, note, hole: true });
export const THINGS = [
  { name: 'A large city', km: 40, note: 'About 40 km across.' },
  hole('Cygnus X-1', 21.2, '21.2 ± 2.2 Suns. The first object widely accepted as a black hole.'),
  hole('The hole LIGO heard form', 62, '62 ± 4 Suns, made in the collision called GW150914.'),
  { name: 'The Moon', km: 3475 }, { name: 'Earth', km: 12742 }, { name: 'The Sun', km: 1391400 },
  hole('Sagittarius A*', 4.297e6, '4.3 million Suns, at the center of our galaxy.'),
  { name: 'Mercury’s orbit', km: 115.8e6 }, { name: 'Earth’s orbit', km: 299.2e6 }, { name: 'Neptune’s orbit', km: 8.99e9 },
  hole('M87*', 6.5e9, '6.5 ± 0.7 billion Suns. The first black hole ever pictured.'),
];
export const pretty = km => (km >= 1e9 ? (km / 1e9).toPrecision(3) + ' billion km' : km >= 1e6 ? (km / 1e6).toPrecision(3) + ' million km' : Math.round(km).toLocaleString('en-US') + ' km');

const box = document.getElementById('scale');
if (box) {
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), sl = box.querySelector('input'), out = box.querySelector('[data-out]'), say = box.querySelector('[data-say]');
  const LO = Math.log(75), HI = Math.log(5.4e10); let now = +sl.value, goal = now, raf = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const stops = THINGS.map(t => (Math.log(t.km * 1.75) - LO) / (HI - LO));
  const row = box.querySelector('[data-stops]');
  THINGS.forEach((t, i) => { if (!t.hole) return; const b = document.createElement('button'); b.textContent = t.name; b.onclick = () => go(stops[i]); row.append(b); });
  function go(v) { goal = Math.min(1, Math.max(0, v)); sl.value = goal; if (!raf) raf = requestAnimationFrame(step); }
  function step() { const d = goal - now; now = still.matches || Math.abs(d) < 0.0004 ? goal : now + d * 0.09; draw(); raf = now === goal ? 0 : requestAnimationFrame(step); }
  function draw() {
    const w = cv.clientWidth, h = Math.round(Math.min(520, Math.max(330, w * 0.55))), d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; cv.style.height = h + 'px'; g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const view = Math.exp(LO + (HI - LO) * now), px = (h - 40) / view * 1.12, base = h - 22, cx = w / 2;
    let used = 1e9; g.textAlign = 'center'; g.lineJoin = 'round';
    for (const t of [...THINGS].reverse()) {
      const r = (t.km * px) / 2; if (r < 1.2 || r > 60 * w) continue; const cy = base - r, a = Math.min(1, (r - 1.2) / 6) * Math.min(1, Math.max(0.25, 1.4 - r / (h * 1.4)));
      g.globalAlpha = a; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.lineWidth = t.hole ? 3 : 1.6; g.strokeStyle = t.hole ? '#f0a050' : '#8fc6f2'; g.fillStyle = t.hole ? '#000' : 'rgba(143,198,242,.07)'; g.fill(); g.stroke();
    }
    g.globalAlpha = 1; let near = null, best = 9;
    for (const [i, t] of THINGS.entries()) { const r = (t.km * px) / 2, y = base - 2 * r - 9; const q = Math.abs(Math.log((2 * r) / (h * 0.55))); if (q < best) { best = q; near = t; }
      if (2 * r > 24 && y > 14 && used - y > 19) { g.font = `600 15px "Avenir Next","Nunito Sans",sans-serif`; g.strokeStyle = '#000'; g.lineWidth = 5; g.strokeText(t.name, cx, y); g.fillStyle = t.hole ? '#ffc27f' : '#bfe0fa'; g.fillText(t.name, cx, y); used = y; } }
    sl.style.setProperty('--p', sl.value * 100 + '%'); out.textContent = pretty(view) + ' from top to bottom';
    if (near) say.textContent = `${near.name}: ${pretty(near.km)} across. ${near.note || ''}`;
  }
  sl.addEventListener('input', () => go(+sl.value)); new ResizeObserver(draw).observe(cv.parentElement); draw(); document.fonts?.ready.then(draw);
}
