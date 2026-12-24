// Prepares the famous places of the map so that they open at once and without asking anybody else: maps/p/<id>.webp and maps/places.json
// Sources: Terrain Tiles on AWS (SRTM, GMTED2010, 3DEP, ETOPO1) and Project PLATEAU, MLIT (CC BY 4.0), resampled to a grid. Same rules as site/atlas.js.
// usage: node site/places.mjs [id ...]   (from the repo root; needs python3 with Pillow and curl; downloads are kept in PLACES_CACHE)
import fs from 'node:fs'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { open, browser, net } from '../tests/lib.mjs';
const cache = process.env.PLACES_CACHE || os.tmpdir() + '/voxob-map', tmp = fs.mkdtempSync(os.tmpdir() + '/places-'), want = process.argv.slice(2), out = fs.existsSync('maps/places.json') ? JSON.parse(fs.readFileSync('maps/places.json')) : {}; fs.mkdirSync('maps/p', { recursive: true });
const first = await open('en', { width: 500, height: 400 }), all = await first.p.evaluate(() => VoxoBAtlas.ids); await first.ctx.close(); const list = all.filter((i) => !want.length || want.includes(i));
async function run() {
  const { p, ctx } = await open('en', { width: 500, height: 400 }); await net(ctx, cache);
  while (list.length) {
    const id = list.shift(), r = await p.evaluate(async (id) => {
      const o = VoxoBAtlas.places[id][4] || {}, f = VoxoBAtlas.frameOf(id), A = VoxoBAtlasCore; if (!o.w) f.s *= 1.08; const J = await A.cities(), city = o.b ? A.citiesIn(J, A.boxOf(f)) : null, S = await A.sheet(f, o.b ? 420 : o.w ? 400 : o.a ? 380 : 288, { city });
      let lo = 1e9, hi = -1e9; for (const v of S.g) { lo = Math.min(lo, v); hi = Math.max(hi, v) } const q = Math.max(.1, Math.ceil((hi - lo) / 5000 * 10) / 10), n = S.w * S.h, d = new Uint8Array(n * 3 * (o.b ? 3 : 1)); lo = Math.floor(lo);
      for (let i = 0; i < n; i++) { const v = Math.round((S.g[i] - lo) / q); d[i * 3] = v >> 8; d[i * 3 + 1] = v & 255; if (!o.b) continue; const h = Math.min(65535, Math.round(S.b[i] * 10)), j = (i + n) * 3, k = (i + n * 2) * 3; d[j] = h >> 8; d[j + 1] = h & 255; d[k] = S.b[i] > 0 ? S.u[i] : 0; d[k + 1] = S.l[i] }
      let s = ''; for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode(...d.subarray(i, i + 8192)); return { w: S.w, h: d.length / 3 / S.w, b: btoa(s), m: { bx: S.bx.map((v) => +v.toFixed(9)), lo, q, ...(S.by.length ? { by: S.by } : {}), ...(o.b ? { c: S.city } : {}) } };
    }, id); fs.writeFileSync(`${tmp}/${id}.raw`, Buffer.from(r.b, 'base64')); execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.frombytes("RGB",(int(sys.argv[3]),int(sys.argv[4])),open(sys.argv[1],"rb").read()).save(sys.argv[2],lossless=True,quality=100,method=6)', `${tmp}/${id}.raw`, `maps/p/${id}.webp`, r.w, r.h]);
    out[id] = r.m; console.log(id, r.w + '×' + r.h, Math.round(fs.statSync(`maps/p/${id}.webp`).size / 1024) + ' KB', (r.m.c || []).join(' '), (r.m.by || []).join(' '));
  } await ctx.close();
}
await Promise.all([run(), run(), run(), run()]); for (const k of Object.keys(out)) if (!all.includes(k)) { delete out[k]; fs.rmSync(`maps/p/${k}.webp`, { force: true }) } fs.writeFileSync('maps/places.json', JSON.stringify(Object.fromEntries(all.filter((k) => out[k]).map((k) => [k, out[k]])))); await browser.close(); fs.rmSync(tmp, { recursive: true }); process.exit(0);
