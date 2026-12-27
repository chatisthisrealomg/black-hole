// node tests/home-shots.mjs outDir desktop|phone story|fly  - pictures of each story stop, explore mode and the fall
import { serve, launch, watch, devices } from './server.mjs';
const [, , out, kind, part] = process.argv, s = await serve(), b = await launch(), log = [];
const ctx = await b.newContext(kind === 'phone' ? { ...devices['iPhone 13'], deviceScaleFactor: 1 } : { viewport: { width: 1280, height: 800 } }), p = await ctx.newPage(); watch(p, log); p.setDefaultTimeout(20000);
await p.goto(s.url); await p.waitForFunction('window.__blackhole'); await p.evaluate(() => (__blackhole.hold = true));
const snap = async n => { await p.evaluate(() => { __blackhole.scale = .5; __blackhole.jump(); __blackhole.pump(); }); await p.screenshot({ path: `${out}/${kind}-${n}.png` }); };
if (part === 'story') {
  await snap('0'); const missed = [];
  for (let i = 1; i < 7; i++) { await p.evaluate(i => { const q = document.querySelectorAll('.story section')[i]; scrollTo(0, q.offsetTop + q.offsetHeight * .82 - innerHeight); }, i); await p.waitForTimeout(60); await snap(i); const at = await p.evaluate(() => __blackhole.state.shown); if (Math.abs(at - i) > .06) missed.push(i + ':' + at); }
  if (missed.length) log.push('story stops off: ' + missed);
} else {
  await p.click('[data-explore]'); await p.click('#openLook'); await snap('explore'); await p.click('#openLook');
  await p.click('#fall'); await p.waitForFunction("__blackhole.state.mode==='fall'"); await p.waitForTimeout(700);
  for (const f of [.1, .5, .8, .93, .965]) { await p.evaluate(f => __blackhole.seek(f), f); await snap('fall' + f); }
}
console.log(kind, part, log.length ? log : 'no errors'); await b.close(); s.close();
