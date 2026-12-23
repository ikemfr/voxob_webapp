// The path tracer: it draws, light behaves like light, a photo of the wanted size is saved and the editor comes back unchanged.
import { open, ok, finish } from './lib.mjs';
const { p, ctx, errs } = await open('en', { width: 1100, height: 700 });
const r = await p.evaluate(async () => {
  const px = async (b) => { const i = await createImageBitmap(b), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return { w: i.width, h: i.height, at: (x, y, r = 3) => { const d = g.getImageData(Math.round(x * i.width) - r, Math.round(y * i.height) - r, r * 2 + 1, r * 2 + 1).data; let s = [0, 0, 0]; for (let k = 0; k < d.length; k += 4) for (let j = 0; j < 3; j++) s[j] += d[k + j]; return s.map((v) => v / (d.length / 4)) } } };
  W = H = D = 16; frames = [{ v: {}, ws: false, cam: null }]; curFrame = 0; GLOW.clear(); rebMesh(); rebGrid(); for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) setV(x, 0, z, '#dddddd', 255); for (let y = 1; y < 9; y++) for (let z = 4; z < 12; z++) setV(3, y, z, '#ee2222', 255); setV(9, 1, 8, '#ffcc44', 255);
  const cv = [c3.width, c3.height, cam.fov, cam.aspect], P = VoxoBPhoto.P; cT = .3; cP = .75; cD = 34; cTgt.set(8, 1, 8); VoxoBDock.setHour(13); P.on = true; P.gloss = 0;
  const scr = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return [(v.x + 1) / 2, (1 - v.y) / 2] }, shot = async (w, h, n) => px(await VoxoBPhoto.save(w, h, n));
  const a = await shot(240, 240, 5); cam.aspect = 1; cam.updateProjectionMatrix(); uCam(); const near = scr(4.6, 1.01, 8), far = scr(14, 1.01, 8), lamp = scr(11.5, 1.01, 8); const day = { w: a.w, h: a.h, near: a.at(...near), far: a.at(...far) };
  VoxoBDock.setHour(0); const dark = (await shot(240, 240, 5)).at(...lamp); GLOW.add('#ffcc44'); rebMesh(); const lit = (await shot(240, 240, 5)).at(...lamp); P.on = false; onR(); return { day, dark, lit, back: [c3.width, c3.height, cam.fov, cam.aspect].join() === cv.join() };
});
ok(r.day.w === 240 && r.day.h === 240, 'a photo of the wanted size'); ok(r.day.far.reduce((a, b) => a + b) > 300, `the white floor is bright by day (${r.day.far.map(Math.round)})`);
ok(r.day.near[0] / r.day.near[2] > r.day.far[0] / r.day.far[2] * 1.04, `light bounces off the red wall onto the floor beside it (${r.day.near.map(Math.round)})`);
ok(r.lit.reduce((a, b) => a + b) > r.dark.reduce((a, b) => a + b) * 1.25, `a lamp lights the floor at night (${r.dark.map(Math.round)} → ${r.lit.map(Math.round)})`); ok(r.back, 'the editor view is back as it was');
const u = await p.evaluate(async () => { VoxoBPhoto.toggle(true); await new Promise((r) => setTimeout(r, 2500)); const n = VoxoBPhoto.P.n; const b = await new Promise((r) => { const t = c3.toDataURL('image/png').length; r(t) }); VoxoBPhoto.toggle(false); return [n, b, document.body.classList.contains('stage')] });
ok(u[0] > 0 && u[1] > 5000 && !u[2], `it develops live while the view stands still (${u[0]} rays so far)`); ok(errs.length === 0, `no page errors (${errs.slice(0, 2)})`);
await ctx.close(); await finish();
