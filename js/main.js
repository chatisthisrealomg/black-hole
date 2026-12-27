// Home page: ties the live black hole to the scroll story, explore mode, photo mode and the fall.
import { createRenderer, ORIGINAL, QUALITY } from './renderer.js';
import { STOPS, storyView, toView, frameBox, Flight } from './camera.js';
import { fallTable, fallView, CAPTIONS } from './fall.js';
import { takePhoto } from './photo.js';
import { kerrSchild } from './kerr.js';

const $ = id => document.getElementById(id), root = document.documentElement, body = document.body;
const stage = $('stage'), canvas = $('live'), original = $('original'), after = document.querySelector('.after');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const sections = [...document.querySelectorAll('.story section')];

let R = null;
try { R = createRenderer(canvas); } catch (e) { console.error(e); }
if (!R) root.classList.add('nogl');

// ---------- quality ----------
const small = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
const auto = { scale: small ? 0.4 : 0.6 };
let choice = 'auto', lastFrames = [];
function quality() {
  if (choice !== 'auto') return QUALITY[choice];
  const s = auto.scale; return { scale: s, steps: s < 0.45 ? 110 : s < 0.75 ? 160 : 220, step: s < 0.45 ? 0.2 : s < 0.75 ? 0.155 : 0.125 };
}
function tuneQuality(ms) {           // aim for a smooth 40-60 frames a second
  if (choice !== 'auto' || ms > 1500) return;
  lastFrames.push(ms); if (lastFrames.length < 24) return;
  const mid = lastFrames.sort((a, b) => a - b)[12]; lastFrames = [];
  if (mid > 27) auto.scale = Math.max(0.2, auto.scale * (mid > 60 ? 0.7 : 0.87)); else if (mid < 17.6) auto.scale = Math.min(1, auto.scale * 1.08);
}

// ---------- state ----------
const look = { ...ORIGINAL };
let mode = 'story', gasTime = 40, dirty = true, busy = false, W = 1, H = 1;
const flight = new Flight(stage, () => (dirty = true));
const fall = { s: 0, table: null, paused: false };

function size() {
  W = innerWidth; H = stage.clientHeight; const d = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
  canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
  const b = frameBox(W, H); Object.assign(original.style, { width: b.w + 'px', height: b.h + 'px', left: (W - b.w) / 2 + 'px', top: (H - b.h) / 2 - (b.lift * H) / 2 + 'px' });
  dirty = true;
}

/** Story position: one unit per section. */
function storyAt() {
  const y = scrollY + H; let t = 0;
  for (let i = 1; i < sections.length; i++) { const top = sections[i].offsetTop, end = top + sections[i].offsetHeight * 0.72; t += Math.min(1, Math.max(0, (y - top - H * 0.12) / (end - top - H * 0.12))); }
  return t;
}

let shown = 0;
function frame(now, dt) {
  let view, L = look;
  if (mode === 'story') {
    const goal = storyAt(); shown = still.matches ? goal : shown + (goal - shown) * (1 - Math.exp(-dt * 6));
    if (Math.abs(goal - shown) > 1e-4) dirty = true;
    const k = storyView(shown); view = toView(k, W, H); L = { ...ORIGINAL, spin: k.spin, bright: k.bright, sky: k.sky };
    const o = Math.min(1, Math.max(0, 1 - (shown - 0.015) / 0.1)); if (R) { original.style.opacity = o; original.style.visibility = o ? 'visible' : 'hidden'; }
    if (scrollY > after.offsetTop) return false;                       // the stage is covered
  } else if (mode === 'explore') {
    if (flight.step(dt, still.matches)) dirty = true;
    view = toView(flight.now, W, H); readout(flight.now.D, view.pos);
  } else {
    if (!fall.paused && !still.matches) fall.s += dt / 34; if (fall.s >= 1) return endFall();
    view = fallView(fall.table, fall.s, look.spin, W, H); L = { ...look, sky: Math.min(60, 0.5 / view.exposure) };
    view.fade = Math.min(1, fall.s * 14, (1 - fall.s) * 40); fallRead(view); dirty = true;
  }
  if (!still.matches) { gasTime += dt * (mode === 'fall' ? 3 : 7); dirty = true; }
  if (!R || !dirty) return false;
  view.time = gasTime; R.render(view, L, quality()); dirty = false; return true;
}

let last = 0, drew = false, held = false;
function loop(now) {
  requestAnimationFrame(loop); if (document.hidden || busy || held) { last = now; drew = false; return; }
  const ms = now - last; last = now; if (drew) tuneQuality(ms);
  try { drew = frame(now, Math.min(ms, 100) / 1000); } catch (e) { console.error(e); R = null; root.classList.add('nogl'); original.style.opacity = 1; original.style.visibility = 'visible'; }
}

// ---------- readouts ----------
const num = (v, d = 1) => v.toFixed(d);
function readout(D, pos) {
  const rate = Math.sqrt(Math.max(0, 1 - kerrSchild(pos, look.spin).f));
  $('rD').textContent = num(D); $('rT').textContent = num(rate * 100, 1) + '%';
}
let spoken = -1;
function fallRead(v) {
  $('fR').textContent = num(v.r, 2); $('fT').textContent = (v.tau < 0 ? '−' : '+') + num(Math.abs(v.tau), 2);
  const i = CAPTIONS.reduce((n, [r], k) => (v.r <= (k === 5 ? 1 + Math.sqrt(1 - look.spin ** 2) : r) ? k : n), 0);
  if (i !== spoken) { spoken = i; $('caption').textContent = CAPTIONS[i][1]; }
}

// ---------- explore mode ----------
const setUrl = u => { try { history.replaceState(null, '', u); } catch { /* some embedded previews forbid this */ } };
const sheets = [$('look'), $('help')], opener = { look: $('openLook'), help: $('openHelp') };
const toggle = id => { for (const s of sheets) { s.hidden = s.id === id ? !s.hidden : true; opener[s.id].setAttribute('aria-expanded', !s.hidden); } };
function enter() {
  if (!R || mode !== 'story') return;
  const k = storyView(shown); Object.assign(flight.now, { D: k.D, inc: k.inc, az: k.az, fov: k.fov, x: k.x, y: k.y });
  const az = 150 + 360 * Math.round((k.az - 150) / 360); Object.assign(flight.goal, { D: 40, inc: 74, az, fov: 48, x: 0, y: 0 });
  mode = 'explore'; flight.on = true; original.style.visibility = 'hidden'; body.classList.add('exploring'); sheets.forEach(s => (s.hidden = true));
  $('modeFly').hidden = false; $('modeFall').hidden = true; $('caption').textContent = ''; dirty = true; stage.focus({ preventScroll: true });
  setUrl('#explore');
}
function leave() { mode = 'story'; flight.on = false; body.classList.remove('exploring', 'falling'); setUrl(location.pathname + location.search); shown = storyAt(); original.style.visibility = ''; dirty = true; $('explore').focus({ preventScroll: true }); }

const fields = { spin: v => v.toFixed(2), bright: v => Math.round(v * 100) + '%', outer: v => v.toFixed(0), heat: v => (v < 0.75 ? 'cooler' : v > 1.35 ? 'hotter' : 'original'), beam: v => (v < 0.05 ? 'off' : v > 0.95 ? 'real' : Math.round(v * 100) + '%') };
function showFields() { for (const k in fields) { const i = $('s-' + k); i.value = look[k]; $('o-' + k).textContent = fields[k](look[k]); i.style.setProperty('--p', ((look[k] - i.min) / (i.max - i.min)) * 100 + '%'); } }
for (const k in fields) $('s-' + k).addEventListener('input', e => { look[k] = +e.target.value; showFields(); dirty = true; });
showFields();
$('quality').addEventListener('change', e => { choice = e.target.value; dirty = true; });
$('resetLook').onclick = () => { Object.assign(look, ORIGINAL); Object.assign(flight.goal, { D: 40, inc: 74, az: 150 + 360 * Math.round((flight.goal.az - 150) / 360) }); showFields(); dirty = true; };
$('openLook').onclick = () => toggle('look'); $('openHelp').onclick = () => toggle('help');
$('exit').onclick = leave; for (const b of document.querySelectorAll('[data-explore]')) b.onclick = enter;
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || mode === 'story') return;
  if (!$('photo').hidden) closePhoto(); else if (mode === 'fall') endFall(); else if (sheets.some(s => !s.hidden)) toggle(''); else leave();
});

// ---------- the fall ----------
const cut = async fn => { $('cut').style.opacity = 1; await new Promise(r => setTimeout(r, still.matches ? 0 : 620)); fn(); $('cut').style.opacity = 0; };
$('fall').onclick = () => cut(() => {
  mode = 'fall'; flight.on = false; fall.table = fallTable(look.spin); fall.s = still.matches ? 0.08 : 0; fall.paused = false; spoken = -1; body.classList.add('falling');
  $('modeFly').hidden = true; $('modeFall').hidden = false; $('pause').textContent = still.matches ? 'Next view' : 'Pause'; dirty = true; $('pause').focus();
});
$('pause').onclick = () => { if (still.matches) { fall.s += 0.115; dirty = true; } else { fall.paused = !fall.paused; $('pause').textContent = fall.paused ? 'Resume' : 'Pause'; } };
function endFall() { mode = 'hold'; cut(() => { mode = 'explore'; flight.on = true; body.classList.remove('falling'); $('modeFly').hidden = false; $('modeFall').hidden = true; $('caption').textContent = ''; dirty = true; $('fall').focus(); }); return false; }
$('endFall').onclick = endFall;

// ---------- photo mode ----------
let url = null, photoWidth = 3840;
if (self !== top) { $('save').hidden = true; document.querySelector('#photo .credit').textContent = 'To save it, press and hold or right-click the picture.'; }   // embedded previews block downloads
$('shoot').onclick = async () => {
  busy = true; sheets.forEach(s => (s.hidden = true)); const b = $('shoot'), was = b.textContent; b.disabled = true;
  try {
    const view = { ...toView(flight.now, W, H), time: gasTime };
    const { blob, w, h } = await takePhoto(R, canvas, view, look, p => (b.textContent = `Drawing ${Math.round(p * 100)}%`), photoWidth);
    url = URL.createObjectURL(blob); $('shot').src = url; $('save').href = url; $('shotSize').textContent = `${w} × ${h} pixels`; $('photo').hidden = false; ($('save').hidden ? $('closePhoto') : $('save')).focus();
  } catch (e) { console.error(e); $('caption').textContent = 'The photo was too big for this device.'; setTimeout(() => ($('caption').textContent = ''), 4000); }
  b.textContent = was; b.disabled = false; busy = false; dirty = true;
};
function closePhoto() { $('photo').hidden = true; if (url) URL.revokeObjectURL(url); url = null; $('shoot').focus(); }
$('closePhoto').onclick = closePhoto;

canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); R = null; root.classList.add('nogl'); if (mode !== 'story') leave(); });
addEventListener('resize', size); addEventListener('scroll', () => (dirty = true), { passive: true });
still.addEventListener('change', () => (dirty = true));
size(); shown = storyAt(); requestAnimationFrame(t => { last = t; loop(t); }); if (location.hash === '#explore') enter();

// for tests
window.__blackhole = { get state() { return { mode, shown, look: { ...look }, now: { ...flight.now }, scale: quality().scale, fall: fall.s, live: !!R }; }, seek(s) { fall.s = s; fall.paused = true; dirty = true; }, set scale(v) { auto.scale = v; }, set photoWidth(v) { photoWidth = v; }, set hold(v) { held = v; }, jump() { shown = storyAt(); Object.assign(flight.now, flight.goal); }, pump() { const t = performance.now(); dirty = true; frame(t, 0.016); R?.gl.finish(); } };
