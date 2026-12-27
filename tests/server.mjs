import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
export const { chromium, devices } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return createRequire('/')('playwright'); } })();
const root = path.resolve(import.meta.dirname, '..');
const types = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', jpg: 'image/jpeg', mp4: 'video/mp4', woff2: 'font/woff2', ipynb: 'application/json' };
/** Serves the site under /black-hole/, as GitHub Pages will. */
export function serve() {
  return new Promise(ok => { const s = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (!u.startsWith('/black-hole/')) { r.writeHead(404); return r.end(); } u = u.slice(11); if (u.endsWith('/')) u += 'index.html'; fs.readFile(path.join(root, u), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[u.split('.').pop()] || 'application/octet-stream' }); r.end(d); }); }).listen(0, () => ok({ url: `http://localhost:${s.address().port}/black-hole/`, close: () => s.close() })); });
}
export const launch = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
export function watch(page, log) {
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GL Driver|GPU stall|willReadFrequently/.test(m.text())) log.push(m.text()); });
  page.on('pageerror', e => log.push('exception: ' + e.message)); page.on('response', r => { if (r.status() >= 400) log.push(r.status() + ' ' + r.url()); });
}
