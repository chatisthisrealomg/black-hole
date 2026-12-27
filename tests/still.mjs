// node tests/still.mjs out.png '[w,h,D,inc,fov,look,view,quality]'
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return createRequire('/')('playwright'); } })();
const root = path.resolve(import.meta.dirname, '..'), types = { html: 'text/html', js: 'text/javascript', css: 'text/css', mjs: 'text/javascript' };
const srv = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': types[f.split('.').pop()] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
p.on('console', m => console.log('[page]', m.text())); p.on('pageerror', e => console.log('[error]', e.message));
await p.goto(`http://localhost:${srv.address().port}/tests/pages/still.html`); await p.waitForFunction('window.ready');
for (let i = 2; i < process.argv.length; i += 2) { const r = await p.evaluate(a => window.shot(...a), JSON.parse(process.argv[i + 1])); fs.writeFileSync(process.argv[i], Buffer.from(r.u.split(',')[1], 'base64')); console.log(process.argv[i], Math.round(r.ms) + ' ms', 'gl', r.err); }
await b.close(); srv.close();
