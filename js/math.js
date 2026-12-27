// Typesets LaTeX with KaTeX: <div class="eq">…</div> on its own line, <i class="m">…</i> inside a sentence.
const macros = { '\\Msun': 'M_\\odot', '\\dd': '\\mathrm{d}' };
export function typeset(root = document) {
  if (!window.katex) return;                      // without KaTeX the LaTeX source stays readable
  for (const el of root.querySelectorAll('.eq,.m')) { if (el.dataset.done) continue; const tex = el.textContent.trim(); el.dataset.done = 1; el.setAttribute('data-tex', tex); window.katex.render(tex, el, { displayMode: el.classList.contains('eq'), macros: { ...macros }, throwOnError: false, output: 'htmlAndMathml' }); if (el.classList.contains('eq') && el.scrollWidth > el.clientWidth) el.tabIndex = 0; }
}
typeset();
