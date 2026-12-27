// Where the camera goes: the scroll story, and free flight in explore mode.
const RAD = Math.PI / 180;

/** The Blender still was matched at this distance, angle and lens. */
export const OPENING = { D: 70, inc: 81.5, az: 0, fov: 33.5, x: 0, y: 0, spin: 0.9, bright: 1, sky: 1 };

/** One stop per section of the story, in page order. Angles in degrees, distance in units of GM/c^2. */
export const STOPS = [
  OPENING,
  { D: 34, inc: 77, az: 24, fov: 50, x: 0.24, y: 0.08, spin: 0.9, bright: 0.72, sky: 1 },
  { D: 27, inc: 60, az: 62, fov: 62, x: -0.2, y: 0.12, spin: 0.9, bright: 0.6, sky: 1 },
  { D: 30, inc: 84, az: 88, fov: 21, x: 0.34, y: 0.02, spin: 0.9, bright: 0.5, sky: 1 },
  { D: 46, inc: 86, az: 112, fov: 33, x: -0.22, y: 0.1, spin: 0, bright: 0.2, sky: 2.2 },
  { D: 46, inc: 86, az: 124, fov: 33, x: -0.22, y: 0.1, spin: 0.98, bright: 0.2, sky: 2.2 },
  { D: 40, inc: 74, az: 150, fov: 48, x: 0, y: 0.08, spin: 0.9, bright: 0.8, sky: 1 },
];

const ease = t => t * t * (3 - 2 * t);
/** Position in the story, 0 .. STOPS.length-1, with a short rest at each stop. */
export function storyView(t) {
  const n = STOPS.length - 1, i = Math.min(Math.floor(Math.max(t, 0)), n - 1), f = Math.min(Math.max(t - i, 0), 1);
  const k = ease(Math.min(Math.max((f - 0.1) / 0.8, 0), 1)), a = STOPS[i], b = STOPS[i + 1], o = {};
  for (const key in a) o[key] = a[key] + (b[key] - a[key]) * k;
  o.D = Math.exp(Math.log(a.D) + (Math.log(b.D) - Math.log(a.D)) * k);
  return o;
}

/** Turn distance and angles into a viewer for the renderer. */
export function toView({ D, inc, az, fov, x = 0, y = 0 }, W, H) {
  const s = Math.sin(inc * RAD), c = Math.cos(inc * RAD), a = az * RAD, d = [Math.sin(a) * s, -Math.cos(a) * s, c];
  const box = frameBox(W, H);
  return { pos: d.map(v => v * D), forward: d.map(v => -v), up: [0, 0, 1], fov: 2 * Math.atan((Math.tan((fov * RAD) / 2) * W) / box.w), shift: [x * Math.min(1, W / H / 1.2), y + box.lift] };
}

/** The 16:10 frame that covers the window. Tall phone screens show the middle of it, raised to leave room for text. */
export function frameBox(W, H) {
  const w = Math.max(W, Math.min(H * 1.6, W * 2.1)), lift = W / H < 0.8 ? 0.2 : 0;
  return { w, h: w / 1.6, lift };
}

/** Drag to orbit, wheel or pinch to zoom, arrow keys and + -. */
export class Flight {
  constructor(el, onChange) {
    this.goal = { D: 40, inc: 74, az: 150, fov: 48, x: 0, y: 0 }; this.now = { ...this.goal }; this.on = false;
    const pts = new Map(); let gap = 0;
    const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    el.addEventListener('pointerdown', e => { if (!this.on) return; el.setPointerCapture?.(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) gap = spread(); });
    el.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p || !this.on) return;
      if (pts.size === 1) this.turn((p.x - e.clientX) * 0.28, (p.y - e.clientY) * 0.22);
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2) { const g = spread(); if (gap > 0 && g > 0) this.zoom(gap / g); gap = g; }
      onChange();
    });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, e => pts.delete(e.pointerId));
    el.addEventListener('wheel', e => { if (!this.on) return; e.preventDefault(); this.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0022)); onChange(); }, { passive: false });
    addEventListener('keydown', e => {
      if (!this.on || e.target.matches?.('input,select') || e.metaKey || e.ctrlKey) return;
      const k = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key];
      if (k) this.turn(...k); else if (e.key === '+' || e.key === '=') this.zoom(0.9); else if (e.key === '-') this.zoom(1 / 0.9); else return;
      e.preventDefault(); onChange();
    });
  }
  turn(az, inc) { this.goal.az += az; this.goal.inc = Math.min(176, Math.max(4, this.goal.inc + inc)); }
  zoom(k) { this.goal.D = Math.min(160, Math.max(5, this.goal.D * k)); }
  /** Glide towards the goal. Returns true while still moving. */
  step(dt, snap) {
    const k = snap ? 1 : 1 - Math.exp(-dt * 7); let move = 0;
    for (const key in this.goal) { const d = this.goal[key] - this.now[key]; this.now[key] += d * k; move += Math.abs(d); }
    return move > 0.01;
  }
}
