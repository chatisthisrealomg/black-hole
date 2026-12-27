// Small helpers shared by the Lab simulations.
export const $ = (s, el = document) => el.querySelector(s);
export const still = matchMedia('(prefers-reduced-motion: reduce)');
export const INK = '#f1e9dd', GAS = '#f0a050', ERGO = '#8fc6f2', EMBER = '#ff7f52', SOFT = '#b9ab99', LINE = '#3a2e22';
export const FONT = '"Avenir Next","Nunito Sans",sans-serif';

/** Slider with its value shown beside it. */
export function slider(box, name, show, onInput) {
  const i = $(`[data-in=${name}]`, box), o = $(`[data-val=${name}]`, box);
  const paint = () => { o.textContent = show(+i.value); i.style.setProperty('--p', ((i.value - i.min) / (i.max - i.min)) * 100 + '%'); };
  i.addEventListener('input', () => { paint(); onInput(+i.value); }); paint();
  return { get value() { return +i.value; }, set value(v) { i.value = v; paint(); } };
}
export const put = (box, name, text) => { const e = $(`[data-num=${name}]`, box); if (e.textContent !== text) e.textContent = text; };

/** Canvas that keeps its shape, redraws on resize, and animates only while on screen. draw(g, w, h, dt) */
export function stage2d(canvas, ratio, draw) {
  const g = canvas.getContext('2d'); let w = 0, h = 0, seen = false, last = 0, raf = 0; const api = { playing: !still.matches, redraw: () => paint(0) };
  const fit = () => { const d = Math.min(2, devicePixelRatio || 1); w = canvas.clientWidth; h = Math.round(w * (w < 520 ? Math.max(ratio, 0.95) : ratio)); if (!w) return; canvas.width = w * d; canvas.height = h * d; canvas.style.height = h + 'px'; g.setTransform(d, 0, 0, d, 0, 0); paint(0); };
  const paint = dt => { if (!w) return; g.clearRect(0, 0, w, h); g.save(); draw(g, w, h, dt); g.restore(); };
  const tick = t => { raf = 0; const dt = Math.min(0.05, (t - last) / 1000); last = t; if (api.playing) paint(dt); if (seen) raf = requestAnimationFrame(tick); };
  new ResizeObserver(fit).observe(canvas.parentElement);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }).observe(canvas);
  return api;
}
export function pauseButton(box, api) {
  const b = $('[data-pause]', box), say = () => (b.textContent = api.playing ? 'Pause' : 'Play'); b.onclick = () => { api.playing = !api.playing; say(); }; say(); api.say = say;
}
export function label(g, text, x, y, color = INK, align = 'center', size = 15) { g.font = `600 ${size}px ${FONT}`; g.textAlign = align; g.lineJoin = 'round'; g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); }
export function disc(g, x, y, r, rim = GAS) { const q = g.createRadialGradient(x, y, r * 0.55, x, y, r); q.addColorStop(0, '#000'); q.addColorStop(1, '#3a2410'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = rim; g.lineWidth = 1.8; g.stroke(); }
