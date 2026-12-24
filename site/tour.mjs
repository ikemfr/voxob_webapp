// Pictures and the clip without words for the guide pages and the READMEs, drawn frame by frame by the app itself.
//   media/worlds.jpg   the six worlds in photo mode      media/share.jpg   1200×630, shown when a link is shared
//   media/places.jpg   six real places from the map, in photo mode
//   media/tour.webm / .mp4 / .jpg   evening falls → walk in → blast → rewind
// usage: node site/tour.mjs [stills] [places] [share] [tour]   (from the repo root; needs Playwright with Chromium, and ffmpeg with libvpx-vp9 and libx264)
//   PLAYWRIGHT, CHROMIUM and THREE_JS work as in tests/lib.mjs; SPP = light rays per pixel for the stills (default 24)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { open, browser } from '../tests/lib.mjs';

const ARGS = process.argv.slice(2), want = (s) => !ARGS.length || ARGS.includes(s), SPP = +(process.env.SPP || 24), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'voxob-tour-'));
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
const file = (n, url) => { const f = path.join(TMP, n); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); return f };
// run jobs a few at a time: one page each
const pool = async (jobs, n) => { const q = [...jobs]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await q.shift()() })) };
const page = async (fn, arg) => { const { p, ctx, errs } = await open('en', { width: 1280, height: 800 }); try { const r = await p.evaluate(fn, arg); if (errs.length) throw new Error(errs[0]); return r } finally { await ctx.close() } };

const still = (id, w, h, cam) => page(async ([id, w, h, spp, k]) => {
  __seed(7); g3d = false; rebGrid(); cam.aspect = w / h; cam.updateProjectionMatrix(); VoxoBWorlds.world(id); VoxoBPhoto.P.on = true; if (k) { cT += k[0]; cP += k[1]; cD *= k[2]; cTgt.y += k[3] } uCam();
  const b = await VoxoBPhoto.save(w, h, spp); return new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b) });
}, [id, w, h, SPP, cam]);

if (want('stills') || want('share')) {
  const ids = ['shrine', 'keep', 'neon', 'volcano', 'cabin', 'skyisle'], f = {};
  await pool([...(want('stills') ? ids : []).map((id) => async () => { f[id] = file(id + '.png', await still(id, 504, 400, [0, .02, .92, 0])); console.log('  ' + id) }), async () => { f.share = file('share.png', await still('shrine', 1200, 630, [-.12, .1, .8, 1])); console.log('  share') }], 2);
  if (want('stills')) ff(...ids.flatMap((id) => ['-i', f[id]]), '-filter_complex', `${ids.map((_, i) => `[${i}]pad=508:404:2:2:white[p${i}]`).join(';')};${ids.map((_, i) => `[p${i}]`).join('')}xstack=inputs=6:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0,crop=iw-4:ih-4:2:2`, '-q:v', '3', 'media/worlds.jpg');
  ff('-i', f.share, '-q:v', '3', 'media/share.jpg');
}

if (want('places')) {
  const ids = ['tokyo', 'fuji', 'osaka', 'shinjuku', 'canyon', 'italy'], f = {};
  await pool(ids.map((id) => async () => { f[id] = file(id + '.png', await page(async ([id, w, h, spp]) => {
    __seed(7); g3d = false; rebGrid(); cam.aspect = w / h; cam.updateProjectionMatrix(); const P = VoxoBAtlas.places[id][4] || {}, cut = P.a ? (await VoxoBAtlasCore.load('names.json', 'json')).a.find((r) => r[1] === P.a)[10] : null, r = await VoxoBAtlas.build(VoxoBAtlas.frameOf(id), { n: 144, st: P.st || 'nat', cut }); VoxoBAtlas.place(r); delete frames[0].cr; VoxoBPhoto.P.on = true; VoxoBWorlds.frameWorld(r.cam); cD *= P.a ? 1.15 : .66; uCam();   // the credit stands in the caption under the picture
    const b = await VoxoBPhoto.save(w, h, spp); return new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b) });
  }, [id, 504, 400, SPP])); console.log('  ' + id) }), 1);   // one after the other: they are heavy
  ff(...ids.flatMap((id) => ['-i', f[id]]), '-filter_complex', `${ids.map((_, i) => `[${i}]pad=508:404:2:2:white[p${i}]`).join(';')};${ids.map((_, i) => `[p${i}]`).join('')}xstack=inputs=6:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0,crop=iw-4:ih-4:2:2`, '-q:v', '3', 'media/places.jpg');
}

if (want('tour')) {
  const VW = 760, VH = 470, FPS = 20;
  const head = `const FPS = ${FPS}, out = [], shot = () => { shDirty = true; ren.render(scn, cam); out.push(c3.toDataURL('image/jpeg', .94)) }, ease = (k) => k * k * (3 - 2 * k); __seed(7); g3d = false; rebGrid(); LIGHT.q = 2; const size = () => { ren.setPixelRatio(1); ren.setSize(${VW}, ${VH}, false); cam.aspect = ${VW / VH}; cam.updateProjectionMatrix() };`;
  const ONLY = ARGS.filter((a) => ['light', 'walk', 'blast'].includes(a)), SHOTS = {
    // the afternoon turns into night while the view turns
    light: `VoxoBWorlds.world('shrine'); size(); cD *= .56; cP += .1; cT -= .25; cTgt.y += 1; const n = 58; for (let i = 0; i < n; i++) { const k = ease(i / (n - 1)); cT += .009; uCam(); VoxoBDock.setHour(14 + 6.6 * k); shot() }`,
    // in through the gate
    walk: `VoxoBWorlds.world('shrine'); VoxoBDock.setHour(18.2); size(); cD *= .56; uCam(); VoxoBWalk.toggle(true); const w = VoxoBWalk, q = w.P, n = 74; for (let i = 0; i < n; i++) { q.intro += 1 / FPS; if (i > 13) { w.keys.add('KeyW'); for (let j = 0; j < 3; j++) w.step(1 / 60) } uCam(); shot() }`,
    // two blasts, then time runs backwards
    blast: `VoxoBWorlds.world('keep'); document.body.classList.add('blast'); VoxoBDock.sync(); size(); cD *= .6; cTgt.y += 3; uCam(); const hit = (x, y, r) => { const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(x, y), cam); const h = voxRay(rc.ray), e = h ? h.ex : { x: W * .4, y: H * .3, z: D * .6 }; VoxoBBlast.blast(new THREE.Vector3(e.x + .5, e.y + .5, e.z + .5), r) }, run = (s) => { for (let i = 0; i < s * FPS; i++) { for (let j = 0; j < 3; j++) VoxoBBlast.step(1 / 60); cT += .004; uCam(); shot() } }; run(.5); hit(.02, .1, 9); run(1.7); hit(-.16, -.02, 8); run(2.1); VoxoBBlast.rewind(); run(.9); VoxoBBlast.rewind(); run(1.4)`,
  };
  if (ONLY.length) for (const n of Object.keys(SHOTS)) if (!ONLY.includes(n)) delete SHOTS[n];
  const got = {}; await pool(Object.entries(SHOTS).map(([n, js]) => async () => { got[n] = await page((js) => new Function(js)(), `${head} ${js}; return out`); console.log(`  ${n}: ${got[n].length} frames`) }), 3);
  let i = 0; for (const n of Object.keys(SHOTS)) for (const u of got[n]) file(`f${String(i++).padStart(4, '0')}.jpg`, u);
  const src = ['-framerate', String(FPS), '-i', path.join(TMP, 'f%04d.jpg')];
  ff(...src, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-row-mt', '1', '-pix_fmt', 'yuv420p', '-an', 'media/tour.webm'); ff(...src, '-c:v', 'libx264', '-crf', '25', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', 'media/tour.mp4'); if (got.light) ff('-i', path.join(TMP, `f${String(Math.round(got.light.length * .62)).padStart(4, '0')}.jpg`), '-q:v', '4', 'media/tour.jpg');
}
fs.rmSync(TMP, { recursive: true }); await browser.close(); process.exit(0);
