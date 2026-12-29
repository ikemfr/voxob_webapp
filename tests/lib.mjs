// Shared by the tests: a small web server, the browser, a page with seeded random numbers, and a fingerprint of the voxels.
//   PLAYWRIGHT=/path/to/playwright/index.mjs   CHROMIUM=/path/to/chromium
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
export const ROOT = process.cwd();
let fails = 0;
export const ok = (cond, msg) => { if (!cond) { fails++; console.log('  ✗ ' + msg) } else console.log('  ✓ ' + msg) };
export const finish = async () => { await browser.close(); srv.close(); console.log(fails ? `\n${fails} failed` : '\nall passed'); process.exit(fails ? 1 : 0) };
// over http, as visitors get it: from file:// Chromium sometimes forgets localStorage on reload
const TYPE = { css: 'text/css', woff2: 'font/woff2', webp: 'image/webp', jpg: 'image/jpeg', json: 'application/json', bin: 'application/octet-stream', js: 'text/javascript', wasm: 'application/wasm', mp4: 'video/mp4', webm: 'video/webm' };
// with the headers of the real site, so that a page the rules would stop fails here too
const HEAD = JSON.parse(fs.readFileSync('vercel.json', 'utf8')).headers[0].headers;
const srv = http.createServer((q, r) => {
  for (const h of HEAD) r.setHeader(h.key, h.value); if (q.url.startsWith('/_vercel')) { r.setHeader('content-type', 'text/javascript'); r.end(); return }
  // the app's own library, fonts, pictures and map data, as on the real site
  const m = /^\/(lib|lib\/fonts|media|maps|maps\/p|maps\/draco)\/([\w.-]+)\.(\w+)$/.exec(q.url), f = m && path.join(ROOT, m[1], `${m[2]}.${m[3]}`); if (f && fs.existsSync(f)) { r.setHeader('content-type', TYPE[m[3]] || 'application/octet-stream'); r.end(fs.readFileSync(f)); return }
  if (q.url !== '/' && q.url !== '/slow') { r.statusCode = 404; r.end(); return }
  const page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), cut = q.url === '/slow' ? page.lastIndexOf('<script>') : 0; r.setHeader('content-type', 'text/html; charset=utf-8');
  if (cut) { r.write(page.slice(0, cut)); setTimeout(() => r.end(page.slice(cut)), 700) } else r.end(page); // /slow: the modules arrive late, as on a weak connection
}).listen(0, '127.0.0.1'); await new Promise((r) => srv.once('listening', r));
export const URL0 = `http://127.0.0.1:${srv.address().port}/`;
export const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
// opt.first: as a first-time visitor · opt.ctx: more browser context options (touch, reduced motion…)
export async function open(lang = 'en', vp = { width: 1280, height: 800 }, opt = {}) {
  const ctx = await browser.newContext({ viewport: vp, acceptDownloads: true, ...opt.ctx });
  // three.js draws object ids from Math.random; give it its own stream so the seeded one only feeds the app
  await ctx.route('**/lib/three.min.js', (r) => {
    r.fulfill({ body: fs.readFileSync(path.join(ROOT, 'lib/three.min.js'), 'utf8').replaceAll('4294967295*Math.random()', '4294967295*(window.__idRand||Math.random)()'), contentType: 'text/javascript' });
  });
  await ctx.addInitScript(([l, first]) => {
    localStorage.setItem('vs_lang', l); if (!first) localStorage.setItem('vs_seen', '1');
    let s = 12345, q = 99; window.__seed = (n) => { s = n }; window.__idRand = () => (q = (q * 16807) % 2147483647) / 2147483647; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
    window.__dl = []; const ac = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__dl.push({ name: this.download, href: this.href }); return } return ac.call(this) };
    URL.revokeObjectURL = () => {};
    window.alert = (m) => (window.__alerts = (window.__alerts || []).concat(String(m))); window.confirm = () => true; window.prompt = (m, d) => d || 'test';
  }, [lang, !!opt.first]);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL0 + (opt.path || '')); await p.waitForTimeout(800);
  return { p, ctx, errs };
}
// a stable fingerprint of the current frame's voxels
export const FP = `(() => { const hex = (c) => c.length === 4 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.toLowerCase(); const v = V(); const ks = Object.keys(v).sort(); let h = 2166136261; for (const k of ks) { const s = k + hex(v[k].c) + (v[k].a || 255); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } } return ks.length + ':' + (h >>> 0).toString(16) })()`;

// Real map data for a page: requests to the tile hosts go through curl and are kept in a folder (used by site/places.mjs; the tests use made-up tiles)
export async function net(ctx, dir) {
  const { execFile } = await import('node:child_process'), fs = await import('node:fs'), { createHash } = await import('node:crypto'); fs.mkdirSync(dir, { recursive: true });
  await ctx.route(/^https:\/\/(s3\.amazonaws\.com\/elevation-tiles-prod|assets\.cms\.plateau\.reearth\.io)\//, async (r) => {
    const u = r.request().url(), f = `${dir}/${createHash('md5').update(u).digest('hex')}`; if (!fs.existsSync(f + '.h')) { await new Promise((ok) => execFile('curl', ['-sS', '-m', '60', '--retry', '2', '-D', f + '.t', '-o', f, u], ok)); if (fs.existsSync(f + '.t') && fs.existsSync(f)) fs.renameSync(f + '.t', f + '.h'); else return r.abort() }
    const t = fs.readFileSync(f + '.h', 'utf8').split(/\r?\n\r?\n/).filter((s) => /^HTTP/.test(s)).pop(), st = +t.match(/^HTTP\S+ (\d+)/)[1], src = t.match(/imagery-sources: (.*)/i); await r.fulfill({ status: st, body: fs.readFileSync(f), headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'x-amz-meta-x-imagery-sources', ...(src ? { 'x-amz-meta-x-imagery-sources': src[1].trim() } : {}) } }).catch(() => { });
  });
}
