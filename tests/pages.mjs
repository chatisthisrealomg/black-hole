// node tests/pages.mjs outDir page...  - loads pages at desktop and phone width; checks errors, overflow, equations; full-page pictures
import { serve, launch, watch } from './server.mjs';
const [, , out, ...names] = process.argv, s = await serve(), b = await launch(); let bad = 0;
await Promise.all(names.flatMap(n => [1280, 390].map(async w => {
  const p = await b.newPage({ viewport: { width: w, height: 850 } }), log = []; watch(p, log); await p.goto(s.url + n + '.html'); await p.waitForTimeout(500);
  const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, raw: [...document.querySelectorAll('.eq,.m')].filter(e => !e.querySelector('.katex')).length, tex: document.querySelectorAll('.katex-error,.katex [style*="cc0000"]').length, eq: document.querySelectorAll('.eq').length }));
  if (r.over > 0) log.push(`sideways overflow ${r.over}px`); if (r.raw || r.tex) log.push(`equations not drawn: ${r.raw} raw, ${r.tex} errors`);
  if (out !== '-') await p.screenshot({ path: `${out}/${n}-${w}.png`, fullPage: true }); if (log.length) bad++; console.log(n, w, log.length ? log : 'ok', r.eq ? r.eq + ' display equations' : '');
}))); await b.close(); s.close(); process.exitCode = bad ? 1 : 0;
