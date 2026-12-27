// Hover definitions. In a page: <dfn data-t="ergosphere">ergosphere</dfn>
export const WORDS = {
  horizon: 'Event horizon: the boundary around a black hole beyond which nothing, not even light, can get back out.',
  singularity: 'The place where the equations give infinite density. Most physicists read it as a sign that the theory breaks down there.',
  ergosphere: 'The zone just outside a spinning black hole where space is dragged around so fast that nothing can stand still.',
  disk: 'Accretion disk: gas orbiting a black hole, heated until it glows as it slowly spirals in.',
  photonring: 'Thin rings of light around the shadow, made by light that circled the hole before escaping.',
  photonsphere: 'The distance at which gravity bends light into a circle. Any small nudge sends the light in or out.',
  shadow: 'The dark area you see. It is bigger than the horizon, because light passing nearby gets caught too.',
  isco: 'Innermost stable circular orbit: closer than this, nothing can circle steadily, and it plunges in.',
  geodesic: 'The straightest possible path through curved spacetime. Light and freely falling things follow these.',
  spacetime: 'Space and time treated as one four-dimensional thing, which mass and energy can bend.',
  metric: 'A formula for the distance between two nearby points in spacetime. It holds everything about the shape.',
  lensing: 'Gravity bending light, the way a glass lens does.',
  redshift: 'Light stretched to longer, redder waves, by moving away from you or by climbing out of gravity.',
  beaming: 'Light from something moving fast toward you looks brighter and bluer; moving away, dimmer and redder.',
  framedrag: 'Frame dragging: a spinning mass pulls nearby space around with it.',
  tidal: 'The difference in gravity between two parts of an object. Near a small black hole it can pull things apart.',
  solarmass: 'The mass of the Sun, about 2 × 10³⁰ kilograms. A handy unit for heavy things.',
  gw: 'Gravitational waves: ripples in spacetime that travel at the speed of light.',
  ringdown: 'The last fading vibration of a black hole after a collision, like a struck bell.',
  hawking: 'Hawking radiation: the faint glow quantum theory predicts black holes give off. It has never been observed.',
  spin: 'How fast a black hole rotates, from 0 (not at all) to 1 (the most physics allows).',
  neutron: 'Neutron star: the crushed core of a dead star, heavier than the Sun but only about 20 km across.',
  chirpmass: 'The blend of two masses that sets how quickly a merging pair speeds up.',
};
const tip = document.createElement('div'); tip.id = 'tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true;
let owner = null;
const hide = () => { tip.hidden = true; owner?.removeAttribute('aria-describedby'); owner = null; };
function show(el) {
  owner = el; tip.textContent = WORDS[el.dataset.t]; tip.hidden = false; el.setAttribute('aria-describedby', 'tip');
  const r = el.getClientRects()[0] || el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)) + scrollX + 'px';
  tip.style.top = (r.top - h - 8 > 64 ? r.top - h - 8 : r.bottom + 8) + scrollY + 'px';
}
document.body.append(tip);
for (const el of document.querySelectorAll('dfn[data-t]')) {
  if (!WORDS[el.dataset.t]) { console.error('No definition for ' + el.dataset.t); continue; }
  el.classList.add('term'); el.tabIndex = 0;
  el.addEventListener('mouseenter', () => show(el)); el.addEventListener('mouseleave', hide); el.addEventListener('focus', () => show(el)); el.addEventListener('blur', hide);
  el.addEventListener('click', () => show(el));
}
addEventListener('keydown', e => e.key === 'Escape' && hide()); addEventListener('scroll', () => owner && !owner.matches(':focus') && hide(), { passive: true });
