// node tests/lab-shots.mjs outDir - picture of each simulation at both widths, plus a few interactions
import { serve, launch, watch } from './server.mjs';
const out = process.argv[2], s = await serve(), b = await launch(); let bad = 0;
await Promise.all([1280, 390].map(async w => {
  const p = await b.newPage({ viewport: { width: w, height: 900 } }), log = []; watch(p, log); await p.goto(s.url + 'lab.html'); await p.waitForTimeout(600);
  const num = (id, n) => p.textContent(`#${id} [data-num=${n}]`);
  const want = async (what, got, re) => { if (!re.test(got)) log.push(`${what}: ${got}`); };
  await p.click('#light [data-b="5.196"]'); await want('5.196', await num('light', 'fate'), /falls in/); await p.click('#light [data-b="5.197"]'); await want('5.197', await num('light', 'fate'), /escapes/); if (w > 900) await p.click('#light [data-fan]');
  for (const [k, re] of [['20 0.8', /^orbits/], ['26 0.7027', /^orbits/], ['12 0.8', /falls in/], ['6.6 1', /circles/]]) { await p.click(`#orbits [data-orbit="${k}"]`); await want('orbit ' + k + ' turn ' + await num('orbits', 'turn'), await num('orbits', 'fate'), re); if (k[0] === '2') console.log(w, k, 'turns', await num('orbits', 'turn')); } await p.click('#orbits [data-orbit="26 0.7027"]');
  await want('isco', await num('kerr', 'isco'), /2\.321/); await want('lost', await num('merger', 'lost'), /3\.1/); await p.click('#merger [data-play]'); await p.waitForTimeout(300); await p.click('#merger [data-slow]');
  for (const id of ['light', 'orbits', 'space', 'kerr', 'merger']) { await p.locator(`#${id} .sim`).scrollIntoViewIfNeeded(); await p.waitForTimeout(id === 'orbits' ? 5000 : 1500); await p.locator(`#${id} .sim`).screenshot({ path: `${out}/lab-${w}-${id}.png` }); }
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) log.push('overflow ' + over); if (log.length) bad++; console.log(w, log.length ? log : 'ok');
})); await b.close(); s.close(); process.exitCode = bad ? 1 : 0;
