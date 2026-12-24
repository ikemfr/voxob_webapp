// Real places: ready-made ones, the map window, live data (made-up tiles, nothing leaves the machine), and the credits.
import zlib from 'node:zlib';
import { open, ok, finish } from './lib.mjs';

// ---------- made-up data in the real formats ----------
const crc = (b) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0) } return ~c >>> 0 };
// a terrarium tile: 256 × 256 heights in metres
function png(h) {
  const raw = Buffer.alloc(256 * 769); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = h(x, y) + 32768, o = y * 769 + 1 + x * 3; raw[o] = v >> 8; raw[o + 1] = v & 255; raw[o + 2] = (v % 1) * 256 }
  const ch = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]) }, ih = Buffer.alloc(13); ih.writeUInt32BE(256, 0); ih.writeUInt32BE(256, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', zlib.deflateSync(raw)), ch('IEND', Buffer.alloc(0))]);
}
// a vector tile whose west half is water and whose east half is a park
function mvt() {
  const vi = (n) => { const o = []; do { o.push(n & 127 | (n > 127 ? 128 : 0)); n >>>= 7 } while (n); return o }, f = (id, w, d) => [...vi(id << 3 | w), ...(w === 2 ? vi(d.length) : []), ...d], s = (t) => [...Buffer.from(t)], zz = (n) => vi(n < 0 ? -n * 2 - 1 : n * 2);
  const box = (x, w, tag) => f(2, 2, [...f(2, 2, [0, tag]), ...f(3, 0, [3]), ...f(4, 2, [...vi(9), ...zz(x), ...zz(0), ...vi(26), ...zz(w), 0, 0, ...zz(4096), ...zz(-w), 0, ...vi(15)])]);
  return Buffer.from(f(3, 2, [...f(1, 2, s('luse')), ...box(0, 2048, 0), ...box(2048, 2048, 1), ...f(3, 2, s('luse:class')), ...f(4, 2, f(1, 2, s('水面'))), ...f(4, 2, f(1, 2, s('公共空地'))), ...f(5, 0, vi(4096)), ...f(15, 0, [2])]));
}
const R = Math.PI / 180, ecef = (la, lo, h) => { const e2 = .00669438002290, s = Math.sin(la * R), N = 6378137 / Math.sqrt(1 - e2 * s * s); return [(N + h) * Math.cos(la * R) * Math.cos(lo * R), (N + h) * Math.cos(la * R) * Math.sin(lo * R), (N * (1 - e2) + h) * s] };
// one office block, 100 m square, from 30 m up to 130 m above the sea
function b3dm(la, lo) {
  const dy = 50 / 111000, dx = dy / Math.cos(la * R), c = ecef(la, lo, 30), P = []; for (const h of [30, 130]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = ecef(la + b * dy, lo + a * dx, h).map((v, i) => v - c[i]); P.push(p[0], p[2], -p[1]) }
  const I = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, ...[0, 1, 2, 3].flatMap((i) => { const j = (i + 1) % 4; return [i, j, j + 4, i, j + 4, i + 4] })], bin = Buffer.concat([Buffer.from(new Float32Array(P).buffer), Buffer.from(new Float32Array(8).buffer), Buffer.from(new Uint16Array(I).buffer)]);
  const pad = (s, n = 8) => { const b = Buffer.from(s); return Buffer.concat([b, Buffer.alloc((n - b.length % n) % n, 32)]) }, u32 = (...a) => Buffer.from(new Uint32Array(a).buffer), T = { SCALAR: 1, VEC3: 3 }, acc = (v, t, c, n) => ({ bufferView: v, componentType: c, type: t, count: n / T[t] });
  const js = pad(JSON.stringify({ asset: { version: '2.0' }, extensions: { CESIUM_RTC: { center: c } }, meshes: [{ primitives: [{ attributes: { POSITION: 0, _BATCHID: 1 }, indices: 2 }] }], accessors: [acc(0, 'VEC3', 5126, 24), acc(1, 'SCALAR', 5126, 8), acc(2, 'SCALAR', 5123, I.length)], bufferViews: [{ byteOffset: 0, byteLength: 96 }, { byteOffset: 96, byteLength: 32 }, { byteOffset: 128, byteLength: I.length * 2 }], buffers: [{ byteLength: bin.length }] }), 4);
  const glb = Buffer.concat([u32(0x46546C67, 2, 28 + js.length + bin.length, js.length, 0x4E4F534A), js, u32(bin.length, 0x004E4942), bin]), ft = pad('{"BATCH_LENGTH":1}'), bt = pad(JSON.stringify({ gml_id: ['b1'], 'bldg:usage': ['業務施設'] })); return Buffer.concat([u32(0x6D643362, 1, 28 + ft.length + bt.length + glb.length, ft.length, 0, bt.length, 0), ft, bt, glb]);
}
const SENDAI = [38.27, 140.83], tileAt = (la, lo, z) => [Math.floor((lo + 180) / 360 * 2 ** z), Math.floor((1 - Math.asinh(Math.tan(la * R)) / Math.PI) / 2 * 2 ** z)];
// o.src(z, x, y) → where the tile's heights come from · o.h(z, x, y) → its height · o.slow: ms before a building arrives · o.off: no network
async function fake(ctx, o = {}) {
  const log = [], cors = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'x-amz-meta-x-imagery-sources' };
  await ctx.route(/^https:\/\/(s3\.amazonaws\.com|assets\.cms\.plateau\.reearth\.io)\//, async (r) => {
    const u = r.request().url(); log.push(u); if (o.off) return r.abort(); const m = /terrarium\/(\d+)\/(\d+)\/(\d+)\.png/.exec(u);
    if (m) { const a = m.slice(1).map(Number), H = o.h ? o.h(...a) : 100; return r.fulfill({ body: png((x, y) => H + (x + y) / 16), headers: { ...cors, 'content-type': 'image/png', 'x-amz-meta-x-imagery-sources': o.src ? o.src(...a) : 'srtm/N00E000.tif' } }).catch(() => { }) }
    if (/tileset\.json$/.test(u)) { const [la, lo] = SENDAI.map((v) => v * R); return r.fulfill({ json: { root: { boundingVolume: { region: [lo - .01, la - .01, lo + .01, la + .01, 0, 200] }, children: [{ boundingVolume: { region: [lo - 1e-4, la - 1e-4, lo + 1e-4, la + 1e-4, 0, 200] }, content: { uri: 'data/1.b3dm' } }, { boundingVolume: { region: [lo + .005, la, lo + .006, la + .001, 0, 9] }, content: { uri: 'data/far.b3dm' } }] } }, headers: cors }) }
    if (/\.b3dm$/.test(u)) { if (o.slow) await new Promise((ok) => setTimeout(ok, o.slow)); return r.fulfill({ body: b3dm(...SENDAI), headers: cors }).catch(() => { }) }
    if (/luse.*\.mvt$/.test(u)) return r.fulfill({ body: mvt(), headers: cors }); r.fulfill({ status: 404, body: '', headers: cors });
  }); return log;
}
const until = (p, f, a) => p.waitForFunction(f, a, { timeout: 25000 }).then(() => true, () => false);

// ---------- the famous places are ready-made ----------
const readyMade = async () => {
  const { p, ctx, errs } = await open('ja'), log = await fake(ctx);
  const all = await p.evaluate(async () => { const M = await (await fetch('/maps/places.json')).json(), out = []; for (const id of VoxoBAtlas.ids) { const o = VoxoBAtlas.places[id][4] || {}; const r = await VoxoBAtlas.build(VoxoBAtlas.frameOf(id), { n: 64, st: o.st || 'nat' }), v = Object.values(r.S.v); out.push([id, !!M[id], v.length, new Set(v.map((c) => c.c)).size, r.S.h, r.S.glow ? r.S.glow.size || r.S.glow.length : 0, !!r.credit.must === !!o.b, r.credit.full.length > 40]) } return out });
  ok(all.length === 18 && all.every((a) => a[1] && a[2] > 2500 && a[3] >= 12 && a[4] <= 256 && a[6] && a[7]), `18 famous places are kept ready and each carries its credit (${all.map((a) => a[0] + ' ' + a[2]).join(', ')})`);
  ok(all.filter((a) => a[5]).length === 3, `the three night cities have lit windows (${all.filter((a) => a[5]).map((a) => a[0])})`); ok(log.length === 0, `they are made without asking anybody (${log.length} requests)`);
  await p.evaluate(() => { gen('house') }); const before = await p.evaluate(() => Object.keys(V()).length); await p.click('#atQk [data-place=tokyo]'); ok(await until(p, () => !$('crd').hidden && Object.keys(V()).length > 20000), 'one press on the Make tab makes Tokyo Station'); ok(/PLATEAU/.test(await p.textContent('#crd')) && await p.isVisible('#crd'), 'its credit stands on the picture');
  await p.evaluate(() => undo()); ok(await p.evaluate((n) => Object.keys(V()).length === n && $('crd').hidden, before), 'undo brings the old model back and takes the credit away'); await p.evaluate(() => redo()); ok(await p.evaluate(() => !$('crd').hidden), 'redo brings both back');
  await p.click('#crd'); ok(await p.evaluate(() => $('abtM').classList.contains('on') && /mlit\.go\.jp\/plateau/.test($('abtNow').textContent) && /加工/.test($('abtNow').textContent)), 'the credit opens the full text with the source');
  ok(errs.length === 0, `no page errors (${errs.slice(0, 2)})`); await ctx.close();
};
// ---------- live data ----------
const live = async () => {
  const { p, ctx, errs } = await open('en'); const lat = 47, near = (z, x, y, la, lo) => { const [a, b] = tileAt(la, lo, z); return Math.abs(a - x) <= 1 && Math.abs(b - y) <= 1 };
  const log = await fake(ctx, { src: (z, x, y) => z > 9 && near(z, x, y, lat, 9) ? 'eudem/x.tif, srtm/y.tif' : z > 9 && near(z, x, y, 61, 8) ? 'kartverket/x.tif' : 'srtm/N00E000.tif', h: (z, x, y) => z > 9 && near(z, x, y, lat, 9) ? 3000 : 500 });
  const s = await p.evaluate(async () => { const C = VoxoBAtlasCore, at = (la, lo, km) => ({ X: C.lon2X(lo), Y: C.lat2Y(la), s: km / C.kmOf(1, C.lat2Y(la)), asp: 1 }), mid = async (f) => { const S = await C.sheet(f, 32); return { z: Math.max(...[...C.tiles.keys()].map((k) => +k.split('/')[0])), h: S.g[16 * 32 + 16], by: S.by, cr: VoxoBAtlas.credit(S) } }; return [await mid(at(47, 9, 4)), await mid(at(61, 8, 4)), await mid(at(0, 100, 4))] });
  ok(s[0].z > 9 && s[0].h < 600, `heights under other terms are left out, the coarser free ones take their place (${Math.round(s[0].h)} m)`); ok(s[1].by.join() === 'kartverket' && s[1].cr.must && /Kartverket \(CC BY 4\.0\)/.test(s[1].cr.short), `CC BY 4.0 heights are used and named (${s[1].cr.short})`); ok(!s[2].cr.must && /USGS/.test(s[2].cr.short), 'free heights ask for no stamp');
  const b = await p.evaluate(async ([la, lo]) => {
    const C = VoxoBAtlasCore, f = { X: C.lon2X(lo), Y: C.lat2Y(la), s: .6 / C.kmOf(1, C.lat2Y(la)), asp: 1 }, r = await VoxoBAtlas.build(f, { n: 60, st: 'nat' }), v = r.S.v, top = (x, z) => { for (let y = r.S.h - 1; y >= 0; y--) if (v[vk(x, y, z)]) return y; return -1 };
    let n = 0, water = 0; const low = top(5, 5); for (let x = 0; x < 60; x++) for (let z = 0; z < 60; z++) if (top(x, z) > low + 6) n++; return { n, rise: top(29, 29) - low, cm: r.cm, cr: r.credit.full, one: [top(29, 29), low] };
  }, SENDAI);
  ok(Math.abs(b.rise - 10) <= 2 && b.n >= 81 && b.n <= 144, `a 100 m block stands 10 blocks high on 10 × 10 blocks (${b.rise} high, ${b.n} columns)`); ok(/仙台市/.test(b.cr) && /加工/.test(b.cr) && /creativecommons\.org\/licenses\/by\/4\.0/.test(b.cr), 'the city, the change and the licence are named'); ok(!log.some((u) => /far\.b3dm/.test(u)), 'buildings outside the frame are not loaded');
  ok(errs.length === 0, `no page errors (${errs.slice(0, 2)})`); await ctx.close();
};
// ---------- the window ----------
const map = async () => {
  const { p, ctx, errs } = await open('ja'); const o = { slow: 1500 }, log = await fake(ctx, o); const st = () => p.evaluate(() => VoxoBAtlas.state);
  ok(log.length === 0, 'nothing is loaded before the map is opened'); await p.click('#atOp'); ok(await until(p, () => VoxoBAtlas.state.on && !$('atB').hidden), 'the map opens'); ok(log.length > 0 && /AWS/.test(await p.textContent('#atNo')) && /Kartverket.*PLATEAU/.test(await p.textContent('.atby')), 'it says where its data comes from and who made it');
  await p.fill('#atQ', 'いたりあ'); await p.waitForTimeout(100); ok(/^イタリア/.test(await p.textContent('#atR button')), 'hiragana finds イタリア'); await p.evaluate(() => $('atQ').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }))); ok(await p.evaluate(() => $('atQ').value !== ''), 'Enter while a Japanese word is still being typed does not jump');
  await p.focus('#atQ'); await p.keyboard.press('Enter'); let s = await st(); ok(s.cut && s.cut[1] === 'Italy' && s.km > 900 && s.km < 1700 && await p.isVisible('#atCl'), `Enter goes there, with the outline ready to cut (${Math.round(s.km)} km)`);
  for (const [q, want] of [['仙台市青葉区', 'b'], ['zzzz', '']]) { await p.fill('#atQ', q); await p.waitForTimeout(100); const n = await p.locator('#atR button').count(); ok(want ? n >= 1 : n === 0 && (await p.textContent('#atR')).length > 3, want ? 'wards are found' : 'a name that does not exist says so'); await p.keyboard.press(want ? 'Enter' : 'Escape') }
  ok(await p.evaluate(() => VoxoBAtlas.state.on), 'Escape clears the search first'); s = await st(); ok(s.km < 3 && await until(p, () => $('atB').classList.contains('yes')), 'close up it says that buildings are there');
  await p.focus('#atC'); const x0 = s.X, k0 = s.K; await p.keyboard.press('ArrowRight'); await p.keyboard.press('+'); s = await st(); ok(s.X > x0 && s.K > k0, 'arrow keys move, + goes closer'); await p.mouse.move(500, 400); await p.mouse.down(); await p.mouse.move(400, 400, { steps: 3 }); await p.mouse.up(); const x1 = s.X; s = await st(); ok(s.X > x1, 'dragging moves the map');
  await p.focus('#atX'); for (let i = 0; i < 60; i++) await p.keyboard.press('Tab'); ok(await p.evaluate(() => $('atM').contains(document.activeElement)), 'Tab stays inside the window');
  await p.evaluate(([la, lo]) => { const C = VoxoBAtlasCore; VoxoBAtlas.set({ n: 64 }); VoxoBAtlas.show({ X: C.lon2X(lo), Y: C.lat2Y(la), s: .6 / C.kmOf(1, C.lat2Y(la)) }, 1) }, SENDAI); const n0 = await p.evaluate(() => Object.keys(V()).length);
  await p.click('#atGo'); ok(await until(p, () => VoxoBAtlas.state.busy && /MB|%/.test($('atGo').textContent)), 'the button shows how far it is'); await p.click('#atGo'); await p.waitForTimeout(1900); ok(await p.evaluate((n) => !VoxoBAtlas.state.busy && VoxoBAtlas.state.on && Object.keys(V()).length === n, n0), 'pressing it again stops, the model is untouched');
  o.slow = 0; await p.click('#atGo'); ok(await until(p, () => !VoxoBAtlas.state.on && Object.keys(V()).length > 3000), 'then it makes the place and closes'); ok(/PLATEAU/.test(await p.textContent('#crd')), 'with its credit');
  await p.click('#atOp'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); ok(await p.evaluate(() => !VoxoBAtlas.state.on && document.activeElement === $('atOp')), 'Escape closes it and gives the focus back');
  o.off = 1; const n1 = await p.evaluate(() => { VoxoBAtlas.open(); const C = VoxoBAtlasCore; VoxoBAtlas.show({ X: C.lon2X(-70), Y: C.lat2Y(-30), s: .01 }, 1); return Object.keys(V()).length }); await p.waitForTimeout(300); await p.click('#atGo'); ok(await until(p, () => !VoxoBAtlas.state.busy && [...document.querySelectorAll('body *')].some((e) => !e.children.length && /通信|接続|読み込め/.test(e.textContent) && e.getClientRects().length)) && await p.evaluate((n) => Object.keys(V()).length === n, n1), 'without a connection it says so and leaves the model alone');
  ok(errs.length === 0, `no page errors (${errs.slice(0, 2)})`); await ctx.close();
};
// ---------- the credit goes wherever the model goes ----------
const credits = async () => {
  const { p, ctx, errs } = await open('en'); await fake(ctx);
  const r = await p.evaluate(async () => {
    const out = {}, b = await VoxoBAtlas.build(VoxoBAtlas.frameOf('osaka'), { n: 64, st: 'nat' }); VoxoBAtlas.place(b); const grab = async (f) => { __dl.length = 0; await f(); for (let i = 0; i < 100 && !__dl.length; i++) await new Promise((r) => setTimeout(r, 50)); return [...__dl] }, text = async (d) => new TextDecoder().decode(await (await fetch(d.href)).arrayBuffer());
    const has = (s) => /PLATEAU/.test(s); out.obj = has((await Promise.all((await grab(() => xOBJ())).map(text))).join('')); out.stl = has((await text((await grab(() => xSTL()))[0])).slice(0, 80)); const glb = await text((await grab(() => xGLB()))[0]); out.glb = has(glb.slice(0, 3000)); out.vox = has(new TextDecoder().decode(VoxoBVox.write()));
    const cv = () => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#446'; x.fillRect(0, 0, 400, 300); return c }, ink = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] !== 0x44) n++; return n }; out.stamp = ink(stampCr(cv())) > 60;
    const im = await createImageBitmap(await stampBlob(await new Promise((r) => cv().toBlob(r)))), k = document.createElement('canvas'); k.width = im.width; k.height = im.height; k.getContext('2d').drawImage(im, 0, 0); out.photo = ink(k) > 60;
    dupFrame(); curFrame = 0; delFrame(); out.frames = !!creditOf(); const pj = JSON.parse(JSON.stringify(packFrames(frames))); out.json = has(unpackFrames(pj).map((f) => (f.cr || {}).full).join()); autoSave(); return out;
  });
  for (const [k, v] of Object.entries(r)) ok(v, `the credit is kept: ${{ obj: 'OBJ', stl: 'STL', glb: 'GLB', vox: '.vox', stamp: 'written on pictures and videos', photo: 'written on photos', frames: 'after copying a frame and deleting the first', json: 'in the project file' }[k]}`);
  await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(1200); ok(await p.evaluate(() => !$('crd').hidden && /PLATEAU/.test(creditOf().full)), 'it is there again after a reload');
  const c = await p.evaluate(async () => { const b = await VoxoBAtlas.build(VoxoBAtlas.frameOf('fuji'), { n: 64, st: 'nat' }); VoxoBAtlas.place(b); const k = document.createElement('canvas'); k.width = k.height = 50; stampCr(k); return [creditOf().short, [...k.getContext('2d').getImageData(0, 0, 50, 50).data].some(Boolean)] }); ok(/USGS/.test(c[0]) && !c[1], 'public domain places are credited on screen, pictures stay clean');
  await p.evaluate(() => clearAll()); ok(await p.evaluate(() => $('crd').hidden && !creditOf()), 'clearing everything clears the credit');
  const g = await p.evaluate(async () => { const f = VoxoBAtlas.frameOf('hokkaido'), o = VoxoBAtlas.places.hokkaido[4], c = (await VoxoBAtlasCore.load('names.json', 'json')).a.find((r) => r[1] === o.a)[10], full = await VoxoBAtlas.build(f, { n: 64, st: 'nat' }), cut = await VoxoBAtlas.build(f, { n: 64, st: 'nat', cut: c }), col = (r) => { const s = new Set(); for (const k in r.S.v) { const [x, , z] = pv_(k); s.add(x + ',' + z) } return s.size / r.S.w / r.S.d }; const st = []; for (const k of ['night', 'band', 'white']) { const r = await VoxoBAtlas.build(VoxoBAtlas.frameOf('fuji'), { n: 64, st: k }); st.push(new Set(Object.values(r.S.v).map((v) => v.c)).size) } return [col(full), col(cut), ...st] });
  ok(g[0] > .99 && g[1] > .25 && g[1] < .75, `a cut-out is the land alone (${Math.round(g[1] * 100)}% of the board)`); ok(new Set(g.slice(2)).size > 1 && g.slice(2).every((n) => n > 1), `night, bands and white model differ (${g.slice(2)} colours)`);
  ok(errs.length === 0, `no page errors (${errs.slice(0, 2)})`); await ctx.close();
};
// ---------- on a phone, and in every language ----------
const small = async () => {
  await Promise.all(['en', 'ja', 'es', 'pt', 'zh'].map(async (l) => {
    const { p, ctx, errs } = await open(l, { width: 360, height: 640 }, { ctx: { hasTouch: true, isMobile: true } }); await fake(ctx); await p.evaluate(() => VoxoBAtlas.open()); await p.evaluate(() => { $('atD').open = true }); await until(p, () => VoxoBAtlas.state.pick === 'fuji' && document.querySelectorAll('#atPs .atp').length === 18); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const q = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length), B = (e) => e.getBoundingClientRect(), over = q('#atM button, #atM .atnote, #atM summary').filter((e) => !e.closest('.atps') && (e.scrollWidth > e.clientWidth + 1 || B(e).right > innerWidth + 1 || B(e).left < -1)).map((e) => e.id || e.textContent.slice(0, 20)), go = B($('atGo')); return { over, go: go.bottom <= innerHeight && go.height >= 44, tap: q('#atM button').filter((e) => B(e).height < 40).map((e) => e.id || e.textContent), txt: q('#atM button, #atM p, #atM summary').some((e) => /undefined|\{\d\}/.test(e.textContent)), map: B($('atP')).top > 150, x: [$('atX').scrollWidth, $('atX').clientWidth, B($('atX')).right] } });
    ok(!r.over.length && r.go && !r.tap.length && !r.txt && r.map, `${l}, 360 px: the map fits, every button can be hit (${JSON.stringify(r)})`); ok(errs.length === 0, `${l}: no page errors (${errs.slice(0, 2)})`); await ctx.close();
  }));
};
// one part alone: node tests/atlas.test.mjs live
const PARTS = { readyMade, live, map, credits, small }, only = process.argv[2], run = (...n) => Promise.all(n.filter((k) => !only || k === only).map((k) => PARTS[k]().catch((e) => ok(false, `${k}: ${e.message.slice(0, 300)}`))));
await run('readyMade', 'live'); await run('map', 'credits'); await run('small');
await finish();
