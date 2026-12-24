// Pictures for the buttons, made by the app itself: every generator (media/gen.webp, transparent) and every diorama (media/wd.webp).
// usage: node site/thumbs.mjs [gen] [wd]   (from the repo root)
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { open, browser } from '../tests/lib.mjs';
const want = process.argv.slice(2), on = (k) => !want.length || want.includes(k), tmp = fs.mkdtempSync('/tmp/thumbs-');
const CELL = 128, COLS = 8;
async function gens() {
  const { p, ctx } = await open('en', { width: 900, height: 700 });
  const ids = await p.evaluate(() => GENS.map((g) => g.id));
  const urls = await p.evaluate(async ({ ids, CELL, COLS }) => {
    const N = 40, S = 512, out = document.createElement('canvas'); out.width = COLS * CELL; out.height = Math.ceil(ids.length / COLS) * CELL; const o = out.getContext('2d'); g3d = false; LIGHT.q = 2; LIGHT.env = 'studio';
    $('sW').value = $('sH').value = $('sD').value = N; appSz(); ren.setPixelRatio(1); ren.setSize(S, S, false); cam.aspect = 1; cam.updateProjectionMatrix();
    const grab = (c) => { bg.type = 'solid'; bg.c1 = bg.c2 = c; ren.setClearColor(new THREE.Color(c), 1); applyLight(); shDirty = true; ren.render(scn, cam); const k = document.createElement('canvas'); k.width = k.height = S; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(c3, 0, 0); return x.getImageData(0, 0, S, S) };
    for (let i = 0; i < ids.length; i++) {
      let s = 40 + i; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }; gen(ids[i]); clearGhost && clearGhost(); if (gG) gG.visible = false;
      let a = [1e9, 1e9, 1e9], b = [-1, -1, -1]; for (const k in V()) { const q = pv_(k); for (let j = 0; j < 3; j++) { a[j] = Math.min(a[j], q[j]); b[j] = Math.max(b[j], q[j] + 1) } }
      cTgt.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); cT = .72; cP = 1.12; cD = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.32; uCam(); if (gG) gG.visible = false;
      const K = grab('#000000'), Wt = grab('#ffffff'), d = K.data, w = Wt.data, im = new ImageData(S, S); let x0 = S, x1 = 0, y0 = S, y1 = 0;
      for (let q = 0; q < d.length; q += 4) { const al = 255 - Math.max(w[q] - d[q], w[q + 1] - d[q + 1], w[q + 2] - d[q + 2]); const A = al < 100 ? 0 : 255; im.data[q + 3] = A; if (A) { for (let c = 0; c < 3; c++) im.data[q + c] = Math.min(255, d[q + c]); const px = q / 4 % S, py = q / 4 / S | 0; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py) } }
      const k = document.createElement('canvas'); k.width = k.height = S; k.getContext('2d').putImageData(im, 0, 0); const m = Math.max(x1 - x0, y1 - y0) || 1, z = (CELL - 8) / m, ww = (x1 - x0) * z, hh = (y1 - y0) * z; o.imageSmoothingQuality = 'high'; o.drawImage(k, x0, y0, x1 - x0, y1 - y0, i % COLS * CELL + (CELL - ww) / 2, (i / COLS | 0) * CELL + (CELL - hh) / 2, ww, hh);
      if (i % 8 === 7) await new Promise((r) => setTimeout(r));
    } return out.toDataURL('image/png') }, { ids, CELL, COLS });
  fs.writeFileSync(`${tmp}/gen.png`, Buffer.from(urls.split(',')[1], 'base64')); execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2],quality=82,method=6,alpha_quality=90)', `${tmp}/gen.png`, 'media/gen.webp']); await ctx.close(); console.log('gen', ids.length, fs.statSync('media/gen.webp').size, ids.join(' '));
}
async function worlds() {
  const { p, ctx } = await open('en', { width: 900, height: 700 }); const list = await p.evaluate(() => VoxoBWorlds.ids), w = 288, h = 200; const url = await p.evaluate(async ({ list, w, h }) => { const out = document.createElement('canvas'); out.width = w * list.length; out.height = h; const o = out.getContext('2d'); o.imageSmoothingQuality = 'high';
    for (let i = 0; i < list.length; i++) { let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }; const r = VoxoBWorlds.world(list[i], true); g3d = false; rebGrid(); LIGHT.q = 2; ren.setPixelRatio(1); ren.setSize(w * 3, h * 3, false); cam.aspect = w / h; cam.updateProjectionMatrix(); VoxoBWorlds.frameWorld(r.cam); LIGHT.t = r.t; applyLight(); cD *= .74; uCam(); if (gG) gG.visible = false; shDirty = true; ren.render(scn, cam); o.drawImage(c3, i * w, 0, w, h); await new Promise((r) => setTimeout(r)) } return out.toDataURL('image/png') }, { list, w, h });
  fs.writeFileSync(`${tmp}/wd.png`, Buffer.from(url.split(',')[1], 'base64')); execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=80,method=6)', `${tmp}/wd.png`, 'media/wd.webp']); await ctx.close(); console.log('wd', fs.statSync('media/wd.webp').size);
}
await Promise.all([on('gen') && gens(), on('wd') && worlds()]); await browser.close(); fs.rmSync(tmp, { recursive: true }); process.exit(0);
