// Merger: two holes spiral together. The wave is a simplified model, and the sound is made from the same numbers.
import { merger, SUN_SECONDS } from './physics.js'; import { $, slider, put, stage2d, label, INK, GAS, ERGO, SOFT } from './ui.js';
const box = $('#merger'); let W, at = 0, speed = 0, src = null, ctx = null, api = null, t0 = 0;
const m1 = slider(box, 'm1', v => v + ' Suns', build), m2 = slider(box, 'm2', v => v + ' Suns', build);
const N = 150, img = document.createElement('canvas'); img.width = img.height = N; const ig = img.getContext('2d'), px = ig.createImageData(N, N);
function build() { stop(); W = merger(m1.value, m2.value); at = Math.max(0, W.tPeak - 0.12); put(box, 'final', W.mass.toFixed(1) + ' Suns'); put(box, 'lost', W.lost.toFixed(1) + ' Suns'); put(box, 'spin', W.spin.toFixed(2)); put(box, 'pitch', Math.round(W.ring.f).toLocaleString('en-US') + ' Hz'); api?.redraw(); }
function stop() { speed = 0; try { src?.stop(); } catch {} src = null; $('[data-play]', box).textContent = 'Play with sound'; }
function play(slow) {
  stop(); at = slow ? Math.max(0, W.tPeak - 0.35) : 0; speed = slow ? Math.min(0.12, (W.end - at) / 7) : 1; if (slow) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); const up = $('[data-raise]', box).checked ? 4 : 1, sr = ctx.sampleRate, n = Math.ceil(W.end * sr), buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { const q = (i / sr) * W.rate, j = Math.min(W.h.length - 2, Math.floor(q)), f = q - j, ph = W.phase[j] + (W.phase[j + 1] - W.phase[j]) * f, amp = envelope(j); d[i] = 0.55 * amp * Math.cos(ph * up) * Math.min(1, i / 900, (n - i) / 900); }
    src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); src.start(); t0 = ctx.currentTime; $('[data-play]', box).textContent = 'Stop';
  } catch (e) { console.warn('No sound here', e); }
}
const envelope = i => { const t = i / W.rate, x = (t - W.tPeak) / W.ring.tau; return (W.f[i] / W.ring.f) ** (2 / 3) * (x < 0 ? 1 : 1 / Math.cosh(x)); };
api = stage2d($('canvas', box), 0.62, (g, w, h, dt) => {
  if (speed) { at = src ? ctx.currentTime - t0 : at + dt * speed; if (at >= W.end) { at = W.end - 1e-3; stop(); } }
  const i = Math.min(W.f.length - 1, Math.max(0, Math.floor(at * W.rate))), f = W.f[i], M = m1.value + m2.value, unit = M * SUN_SECONDS, sep = Math.max(0, (Math.PI * f * unit) ** (-2 / 3)), merged = at > W.tPeak - 0.25 * W.ring.tau || sep < 2.1, ph = W.phase[i] / 2;
  // ripples spreading out: what you see at distance r left the pair earlier
  const gh = h * 0.68, cx = w / 2, cy = gh / 2, view = Math.min(60, Math.max(17, sep * 2.6)), d = px.data;
  for (let y = 0, o = 0; y < N; y++) for (let x = 0; x < N; x++, o += 4) { const X = ((x + 0.5) / N - 0.5) * 2 * view * (w / gh), Y = ((y + 0.5) / N - 0.5) * 2 * view, r = Math.hypot(X, Y * 1.0) + 1e-3, j = Math.floor((at - r * unit) * W.rate); let v = 0; if (j >= 0) v = (envelope(j) * Math.cos(W.phase[j] - 2 * Math.atan2(-Y, X)) * 9) / (r + 5) * Math.min(1, r / 6); const u = Math.tanh(Math.abs(v) * 2.4); d[o] = v > 0 ? 240 * u : 20 * u; d[o + 1] = v > 0 ? 140 * u : 95 * u; d[o + 2] = v > 0 ? 40 * u : 225 * u; d[o + 3] = 255; }
  ig.putImageData(px, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, w, gh); const k = gh / (2 * view), hole = (x, y, r) => { g.fillStyle = '#000'; g.beginPath(); g.arc(cx + x * k, cy - y * k, Math.max(2.5, r * k), 0, 7); g.fill(); g.strokeStyle = '#ffc27f'; g.lineWidth = 1.6; g.stroke(); };
  if (merged) hole(0, 0, 2 * (W.mass / M) * 0.9); else { const q1 = m1.value / M, q2 = m2.value / M; hole(sep * q2 * Math.cos(ph), sep * q2 * Math.sin(ph), 2 * q1); hole(-sep * q1 * Math.cos(ph), -sep * q1 * Math.sin(ph), 2 * q2); }
  // the wave as LIGO would plot it
  const y0 = gh + (h - gh) / 2 + 4, amp = (h - gh) * 0.36, from = Math.max(0, W.tPeak - 0.55), to = W.tPeak + 8 * W.ring.tau, X = t => 14 + ((w - 28) * (t - from)) / (to - from); g.fillStyle = '#000'; g.fillRect(0, gh, w, h - gh); g.strokeStyle = '#33281d'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, gh + 0.5); g.lineTo(w, gh + 0.5); g.stroke();
  const wave = (a, b, c) => { g.strokeStyle = c; g.lineWidth = 1.5; g.beginPath(); let n = 0; const st = Math.max(1, Math.floor(((to - from) * W.rate) / (w * 3))); for (let j = Math.floor(a * W.rate); j < Math.min(W.h.length, b * W.rate); j += st) { const x = X(j / W.rate), y = y0 - W.h[j] * amp; n++ ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }; wave(from, to, '#6d5a45'); if (at > from) { wave(from, at, GAS); g.fillStyle = INK; g.beginPath(); g.arc(X(Math.min(at, to)), y0 - W.h[i] * amp, 4, 0, 7); g.fill(); }
  label(g, merged ? 'one black hole, ringing' : 'spiraling in', 14, 26, INK, 'left'); label(g, Math.round(f).toLocaleString('en-US') + ' Hz', w - 14, 26, GAS, 'right', 17); label(g, 'the wave', 14, gh + 20, SOFT, 'left', 13);
});
api.playing = true; $('[data-play]', box).onclick = () => (src ? stop() : play(false)); $('[data-slow]', box).onclick = () => play(true);
for (const b of box.querySelectorAll('[data-pair]')) b.onclick = () => { const [a, c] = b.dataset.pair.split(' '); m1.value = a; m2.value = c; build(); };
$('[data-reset]', box).onclick = () => { m1.value = 36; m2.value = 29; build(); };
build();
