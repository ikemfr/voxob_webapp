  // ===== VoxoB Atlas: real places as voxel models =====
  // Heights: Terrain Tiles on AWS, only where every source of a tile is public domain (SRTM, GMTED2010, 3DEP, ETOPO1) or
  // CC BY 4.0 (Kartverket, Geoscience Australia); anywhere else the next coarser tile that qualifies is used.
  // Lakes, rivers, towns, names, land cover: Natural Earth (public domain), in maps/. Buildings and land use in Japan:
  // Project PLATEAU, MLIT (CC BY 4.0). The famous places are kept ready in maps/p/ (made by site/places.mjs).
  // A place becomes a "sheet" first (ground, building heights and land use on a fine grid), then voxels.
  const VoxoBAtlasCore = (() => {
    const TB = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/', R = Math.PI / 180, EQ = 40075.017;
    const lon2X = (lo) => (lo + 180) / 360, lat2Y = (la) => (1 - Math.asinh(Math.tan(la * R)) / Math.PI) / 2, X2lon = (X) => X * 360 - 180, Y2lat = (Y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * Y))) / R;
    const kmOf = (s, Y) => s * EQ * Math.cos(Y2lat(Y) * R);
    const cl = (v, a, b) => v < a ? a : v > b ? b : v, noise = (x, y, z = 0) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 };
    const file = {}; const load = (n, how) => file[n] || (file[n] = fetch('/maps/' + n).then(r => { if (!r.ok) throw Error(n + ' ' + r.status); return r[how]() }).catch(e => { delete file[n]; throw e }));

    // ---------- pictures as numbers ----------
    async function pixels(blob) {
      const im = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(() => createImageBitmap(blob)),   // older Safari knows no options
        c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); im.close && im.close(); return { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data };
    }
    // several downloads at a time, with a count for the button
    async function pool(list, n, fn, tick) { let i = 0, done = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const k = i++; await fn(list[k], k); tick && tick(++done, list.length) } })) }

    // ---------- heights ----------
    const PD = /^(srtm|gmted|etopo1|ned|greatlakes)/, BY = { kartverket: '© Kartverket (CC BY 4.0)', geoscience_au: '© Commonwealth of Australia (Geoscience Australia) 2017 (CC BY 4.0)' }, tiles = new Map();
    function tile(z, x, y) {
      const n = 2 ** z; x = ((x % n) + n) % n; y = cl(y, 0, n - 1); const key = z + '/' + x + '/' + y; let p = tiles.get(key); if (p) { tiles.delete(key); tiles.set(key, p); return p }
      p = fetch(TB + key + '.png').then(async r => {
        if (!r.ok) { if (z > 0 && r.status < 500) return tile(z - 1, x >> 1, y >> 1); throw Error('tile ' + r.status) }
        const src = [...new Set((r.headers.get('x-amz-meta-x-imagery-sources') || '').split(',').map(s => s.trim().split('/')[0]).filter(Boolean))];
        if (z > 8 && !(src.length && src.every(s => PD.test(s) || BY[s]))) return tile(z - 1, x >> 1, y >> 1);     // up to zoom 8 the whole world is SRTM, GMTED2010 and ETOPO1
        const { d } = await pixels(await r.blob()), h = new Float32Array(65536); for (let i = 0, j = 0; i < 65536; i++, j += 4) h[i] = d[j] * 256 + d[j + 1] + d[j + 2] / 256 - 32768;
        return { z, x, y, h, by: src.filter(s => BY[s]) };
      }).catch(e => { tiles.delete(key); throw e });
      tiles.set(key, p); if (tiles.size > 160) tiles.delete(tiles.keys().next().value); return p;
    }
    const inTile = (T, X, Y) => { const n = 2 ** T.z, u = cl((X * n - T.x) * 256 - .5, 0, 254.999), v = cl((Y * n - T.y) * 256 - .5, 0, 254.999), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * 256 + i, h = T.h; return (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + 256] * (1 - a) + h[o + 257] * a) * b };
    // heights on a w × h grid over the box [X0, Y0, X1, Y1] of the world square
    async function heights(bx, w, h, tick, zmax = 14) {
      const cell = (bx[2] - bx[0]) / w, z = cl(Math.ceil(Math.log2(1 / (256 * cell))), 0, zmax), n = 2 ** z, T = new Map(), need = [], by = new Set();
      for (let y = Math.floor(bx[1] * n); y <= Math.floor(bx[3] * n); y++) for (let x = Math.floor(bx[0] * n); x <= Math.floor(bx[2] * n); x++) if (y >= 0 && y < n) need.push([x, y]);
      await pool(need, 8, async ([x, y]) => { const t = await tile(z, x, y); t.by.forEach(s => by.add(s)); T.set(x + ',' + y, t) }, tick);
      const out = new Float32Array(w * h), ch = (bx[3] - bx[1]) / h;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0; for (const [a, b] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) { const X = bx[0] + (i + a) * cell, Y = cl(bx[1] + (j + b) * ch, 1e-6, 1 - 1e-6), tx = Math.floor(X * n), t = T.get(tx + ',' + Math.floor(Y * n)); s += t ? inTile(t, X - Math.floor(X), Y) : 0 } out[j * w + i] = s / 4 }
      return { h: out, by: [...by] };
    }

    // ---------- Natural Earth outlines (see site/atlas.py) ----------
    function unpack(buf, names) {
      const b = new Uint8Array(buf), out = {}; let p = 0; const V = () => { let r = 0, s = 1, c; do { c = b[p++]; r += (c & 127) * s; s *= 128 } while (c & 128); return r % 2 ? -(r + 1) / 2 : r / 2 };
      for (const nm of names) { const n = V(), L = out[nm] = []; for (let i = 0; i < n; i++) { const it = { tag: V(), r: [], b: [9, 9, -9, -9] }, m = V(); for (let k = 0; k < m; k++) { const c = V(), q = new Float32Array(c * 2); let x = 0, y = 0; for (let j = 0; j < c; j++) { x += V(); y += V(); const X = lon2X(x / 500), Y = lat2Y(cl(y / 500, -85.05, 85.05)); q[j * 2] = X; q[j * 2 + 1] = Y; if (X < it.b[0]) it.b[0] = X; if (X > it.b[2]) it.b[2] = X; if (Y < it.b[1]) it.b[1] = Y; if (Y > it.b[3]) it.b[3] = Y } it.r.push(q) } L.push(it) } }
      return out;
    }
    let shp, sts; const shapes = () => shp || (shp = load('shapes.bin', 'arrayBuffer').then(b => unpack(b, ['land', 'lakes', 'rivers', 'urban'])).catch(e => { shp = null; throw e })), states = () => sts || (sts = load('states.bin', 'arrayBuffer').then(b => unpack(b, ['s'])).catch(e => { sts = null; throw e }));
    // draws outlines that touch the box into a canvas; the box may stick out over the date line
    function trace(x, items, bx, w, h) {
      const kx = w / (bx[2] - bx[0]), ky = h / (bx[3] - bx[1]);
      for (const it of items) for (const dx of [-1, 0, 1]) { if (it.b[0] + dx > bx[2] || it.b[2] + dx < bx[0] || it.b[1] > bx[3] || it.b[3] < bx[1]) continue; for (const q of it.r) for (let j = 0; j < q.length; j += 2) { const a = (q[j] + dx - bx[0]) * kx, b = (q[j + 1] - bx[1]) * ky; j ? x.lineTo(a, b) : x.moveTo(a, b) } }
    }
    function mask(w, h, draw, th = 110) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = x.strokeStyle = '#000'; draw(x); const d = x.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > th ? 1 : 0; return m }
    const area = (items, bx, w, h, th) => mask(w, h, x => { x.beginPath(); trace(x, items, bx, w, h); x.fill('evenodd') }, th);

    // ---------- PLATEAU: land use (vector tiles) and buildings (3D Tiles) ----------
    function mvt(b) {
      let p = 0; const V = () => { let r = 0, s = 1, c; do { c = b[p++]; r += (c & 127) * s; s *= 128 } while (c & 128); return r }, S = (n) => { const s = new TextDecoder().decode(b.subarray(p, p + n)); p += n; return s }, skip = (w) => { if (w === 2) { const n = V(); p += n } else if (w === 0) V(); else p += w === 1 ? 8 : 4 }, out = [];
      while (p < b.length) {
        const k = V(); if (k !== 26) { skip(k & 7); continue }
        const end = V() + p, L = { keys: [], vals: [], f: [], ext: 4096 }; out.push(L);
        while (p < end) {
          const k = V(), f = k >> 3;
          if (f === 3) L.keys.push(S(V())); else if (f === 5) L.ext = V();
          else if (f === 4) { const e = V() + p; let v = null; while (p < e) { const k = V(); if ((k & 7) === 2) v = S(V()); else if ((k & 7) === 0) v = V(); else skip(k & 7) } L.vals.push(v) }
          else if (f === 2) { const e = V() + p, F = { tags: [], type: 0, g: [] }; while (p < e) { const k = V(), f = k >> 3; if (f === 2 || f === 4) { const e = V() + p, a = f === 2 ? F.tags : F.g; while (p < e) a.push(V()) } else if (f === 3) F.type = V(); else skip(k & 7) } L.f.push(F) }
          else skip(k & 7);
        }
      }
      return out;
    }
    function path(x, F, k, ox, oy) { const g = F.g; let i = 0, a = 0, b = 0; const zz = (v) => v % 2 ? -(v + 1) / 2 : v / 2; while (i < g.length) { const c = g[i++], op = c & 7; let n = Math.floor(c / 8); if (op === 7) { x.closePath(); continue } while (n--) { a += zz(g[i++]); b += zz(g[i++]); op === 1 ? x.moveTo(ox + a * k, oy + b * k) : x.lineTo(ox + a * k, oy + b * k) } } }
    // land classes: 0 plots, 1 water, 2 park, 3 wood, 4 field, 5 road, 6 railway, 7 paved
    const LU = [[/^(水面|河川)/, 1], [/^(公共空地|公園|緑地)/, 2], [/^(山林|森林|その他自然地|その他の自然地)/, 3], [/^(田|畑|農地)/, 4], [/^道路/, 5], [/^(交通施設|鉄道)/, 6], [/^(住宅|低未利用|その他の空地|空地|不明)/, 0]], luOf = (s) => { for (const [r, c] of LU) if (r.test(s)) return c; return 7 };
    const mvts = new Map();
    function vtile(u) { let p = mvts.get(u); if (!p) { p = fetch(u).then(async r => r.ok ? mvt(new Uint8Array(await r.arrayBuffer())) : r.status === 404 ? [] : Promise.reject(Error('tile ' + r.status))).catch(e => { mvts.delete(u); throw e }); mvts.set(u, p); if (mvts.size > 90) mvts.delete(mvts.keys().next().value) } return p }
    const cities = () => load('cities.json', 'json');
    // the cities whose buildings can be loaded for a box
    const citiesIn = (J, bx) => { const a = X2lon(bx[0]), c = X2lon(bx[2]), b = Y2lat(bx[3]), d = Y2lat(bx[1]); return J.c.filter(r => r[3] < c && r[5] > a && r[4] < d && r[6] > b).map(r => ({ r, k: Math.max(0, Math.min(c, r[5]) - Math.max(a, r[3])) * Math.max(0, Math.min(d, r[6]) - Math.max(b, r[4])) })).sort((p, q) => q.k - p.k).map(o => o.r) };
    async function landUse(J, list, bx, G, tick) {
      const w = kmOf(bx[2] - bx[0], (bx[1] + bx[3]) / 2), by = {}, jobs = [];
      for (const r of list) for (const [col, kind] of [[11, 'lu'], [13, 'road'], [12, 'water']]) { if (!r[col]) continue; const z = kind === 'lu' && w < 1.4 ? 16 : 15, n = 2 ** z; for (let y = Math.floor(bx[1] * n); y <= Math.floor(bx[3] * n); y++) for (let x = Math.floor(bx[0] * n); x <= Math.floor(bx[2] * n); x++) jobs.push({ u: J.p + r[col].replace('{z}', z).replace('{x}', x).replace('{y}', y), z, x, y, kind }) }
      await pool(jobs, 8, async (j) => { j.L = await vtile(j.u).catch(() => []) }, tick);
      const kx = G / (bx[2] - bx[0]), P = Array.from({ length: 8 }, () => []);
      for (const j of jobs) for (const L of j.L) { const n = 2 ** j.z, k = kx / n / L.ext, ox = (j.x / n - bx[0]) * kx, oy = (j.y / n - bx[1]) * kx, ci = L.keys.findIndex(s => /luse.class$/.test(s)); for (const F of L.f) { if (F.type !== 3) continue; let c = j.kind === 'road' ? 5 : j.kind === 'water' ? 1 : 7; if (j.kind === 'lu') for (let i = 0; i < F.tags.length; i += 2) if (F.tags[i] === ci) c = luOf(String(L.vals[F.tags[i + 1]])); P[c].push([F, k, ox, oy]) } }
      const out = new Uint8Array(G * G); for (const c of [7, 0, 4, 3, 2, 6, 5, 1]) { if (!P[c].length) continue; const m = mask(G, G, x => P[c].forEach(([F, k, ox, oy]) => { x.beginPath(); path(x, F, k, ox, oy); x.fill('evenodd') }), 127); for (let i = 0; i < m.length; i++) if (m[i]) out[i] = c } return { l: out, any: P.some(p => p.length) };
    }
    let drc; const draco = () => drc || (drc = new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/maps/draco/draco_wasm_wrapper.js'; s.onload = () => fetch('/maps/draco/draco_decoder.wasm').then(r => r.arrayBuffer()).then(b => { DracoDecoderModule({ wasmBinary: b, onModuleLoaded: (m) => ok({ m }) }) }).catch(no); s.onerror = () => no(Error('draco')); document.head.appendChild(s) }).catch(e => { drc = null; throw e }));
    // b3dm → [{ pos, idx, bid, c }] and the use of each building
    async function b3dm(buf) {
      const dv = new DataView(buf), u8 = new Uint8Array(buf), I = (o) => dv.getUint32(o, true), dec = new TextDecoder(); if (I(0) !== 0x6D643362) return null;
      const fj = I(12), fb = I(16), bj = I(20), bb = I(24), a = 28 + fj + fb, bs = dec.decode(u8.subarray(a, a + bj)), g = a + bj + bb, jl = I(g + 12), j = JSON.parse(dec.decode(u8.subarray(g + 20, g + 20 + jl))), bin = g + 28 + jl, arr = (k) => { const m = bs.match(new RegExp('"' + k + '":(\\[(?:"(?:[^"\\\\]|\\\\.)*"|[^\\]"])*\\])')); try { return m ? JSON.parse(m[1]) : [] } catch (e) { return [] } };
      const ft = fj ? JSON.parse(dec.decode(u8.subarray(28, 28 + fj))) : {}, c = (j.extensions && j.extensions.CESIUM_RTC || {}).center || (Array.isArray(ft.RTC_CENTER) ? ft.RTC_CENTER : [0, 0, 0]), parts = [], view = (i) => { const v = j.bufferViews[i]; return [bin + (v.byteOffset || 0), v.byteLength] };
      const acc = (i) => { const A = j.accessors[i], n = A.count * ({ SCALAR: 1, VEC2: 2, VEC3: 3 }[A.type]), [o] = view(A.bufferView), T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[A.componentType], s = o + (A.byteOffset || 0); return new T(buf.slice(s, s + n * T.BYTES_PER_ELEMENT)) };
      for (const m of j.meshes) for (const pr of m.primitives) {
        const e = pr.extensions && pr.extensions.KHR_draco_mesh_compression;
        if (!e) { const pos = acc(pr.attributes.POSITION); parts.push({ pos, idx: pr.indices === undefined ? Uint32Array.from({ length: pos.length / 3 }, (_, i) => i) : acc(pr.indices), bid: pr.attributes._BATCHID === undefined ? new Uint8Array(pos.length / 3) : acc(pr.attributes._BATCHID) }); continue }
        const D = (await draco()).m, [o, n] = view(e.bufferView), db = new D.DecoderBuffer(), de = new D.Decoder(), M = new D.Mesh(); db.Init(new Int8Array(buf, o, n), n); const st = de.DecodeBufferToMesh(db, M);
        if (st.ok() && M.ptr) {
          const np = M.num_points(), nf = M.num_faces(), get = (id, k) => { const at = de.GetAttributeByUniqueId(M, id), A = new D.DracoFloat32Array(); de.GetAttributeFloatForAllPoints(M, at, A); const r = new Float32Array(np * k); for (let i = 0; i < r.length; i++) r[i] = A.GetValue(i); D.destroy(A); return r }, idx = new Uint32Array(nf * 3), F = new D.DracoInt32Array();
          for (let i = 0; i < nf; i++) { de.GetFaceFromMesh(M, i, F); idx[i * 3] = F.GetValue(0); idx[i * 3 + 1] = F.GetValue(1); idx[i * 3 + 2] = F.GetValue(2) } D.destroy(F);
          parts.push({ pos: get(e.attributes.POSITION, 3), idx, bid: e.attributes._BATCHID === undefined ? new Float32Array(np) : get(e.attributes._BATCHID, 1) });
        }
        D.destroy(M); D.destroy(db); D.destroy(de);
      }
      return { c, parts, use: arr('bldg:usage'), ids: arr('gml_id') };
    }
    const useOf = (s) => !s ? 0 : /^(住宅|店舗等併用住宅|作業所併用住宅)/.test(s) ? 1 : /共同住宅/.test(s) ? 2 : /業務/.test(s) ? 3 : /商業/.test(s) ? 4 : /宿泊/.test(s) ? 5 : /官公庁|文教|厚生/.test(s) ? 6 : /工場|倉庫|供給|農林/.test(s) ? 7 : 0;
    // fills the gaps between known values: averages them down until nothing is missing, then blends back up
    function spread(v, w, n) {
      if (n < 3) { let s = 0, k = 0; for (let i = 0; i < v.length; i++) { s += v[i] * w[i]; k += w[i] } return v.map((a, i) => w[i] ? a : k ? s / k : 0) }
      const m = n + 1 >> 1, a = new Float32Array(m * m), b = new Float32Array(m * m); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, o = (y >> 1) * m + (x >> 1); a[o] += v[i] * w[i]; b[o] += w[i] } for (let i = 0; i < a.length; i++) if (b[i]) { a[i] /= b[i]; b[i] = 1 }
      const c = spread(a, b, m), out = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (w[i]) { out[i] = v[i]; continue } const u = cl(x / 2 - .25, 0, m - 1), t = cl(y / 2 - .25, 0, m - 1), p = Math.min(u | 0, m - 2), q = Math.min(t | 0, m - 2), f = u - p, g = t - q; out[i] = (c[q * m + p] * (1 - f) + c[q * m + p + 1] * f) * (1 - g) + (c[q * m + m + p] * (1 - f) + c[q * m + m + p + 1] * f) * g } return out;
    }
    async function buildings(J, list, bx, G, dem, tick, stop) {
      const Y = (bx[1] + bx[3]) / 2, la = Y2lat(Y) * R, lo = X2lon((bx[0] + bx[2]) / 2) * R, e2 = .00669438002290, N = 6378137 / Math.sqrt(1 - e2 * Math.sin(la) ** 2), sl = Math.sin(la), cs = Math.cos(la), so = Math.sin(lo), co = Math.cos(lo), O = [N * cs * co, N * cs * so, N * (1 - e2) * sl];
      const box = [X2lon(bx[0]) * R, Y2lat(bx[3]) * R, X2lon(bx[2]) * R, Y2lat(bx[1]) * R], hit = (r) => r[0] < box[2] && r[2] > box[0] && r[1] < box[3] && r[3] > box[1], jobs = [];
      await pool(list.slice(0, 5).flatMap(r => [[r[9], 0], [r[10], 1]]).filter(a => a[0]), 6, async ([p, rank]) => { const u = J.p + p, s = await fetch(u).then(r => r.ok ? r.json() : Promise.reject(Error('buildings ' + r.status))), walk = (t) => { if (t.boundingVolume.region && !hit(t.boundingVolume.region)) return; if (t.children && t.children.length) t.children.forEach(walk); else if (t.content) jobs.push({ u: u.replace(/[^/]*$/, '') + (t.content.uri || t.content.url), rank }) }; walk(s.root) });
      let mb = 0, n = 0; const seen = new Set(), res = []; await pool(jobs, 5, async (j) => { if (stop()) return; const b = await fetch(j.u).then(r => r.ok ? r.arrayBuffer() : Promise.reject(Error('buildings ' + r.status))); mb += b.byteLength / 1048576; const m = await b3dm(b); if (m) res.push({ m, rank: j.rank }); tick && tick(++n, jobs.length, mb) });
      const top = new Float32Array(G * G).fill(-1e9), own = new Uint8Array(G * G), base = new Float32Array(G * G).fill(1e9), px = G / (kmOf(bx[2] - bx[0], Y) * 1000), id2 = (i) => Math.imul(i + 1, 2654435761) >>> 28;
      res.sort((a, b) => a.rank - b.rank); let made = 0;
      for (const { m, rank } of res) {
        const skip = m.ids.map(s => rank > 0 && seen.has(s)); if (!rank) m.ids.forEach(s => seen.add(s));
        for (const { pos, idx, bid } of m.parts) {
          const np = pos.length / 3, q = new Float32Array(np * 3), lowest = new Map();
          for (let i = 0; i < np; i++) {           // glTF is y-up, the globe is z-up; then to east, north and up around the middle
            const x = pos[i * 3] + m.c[0] - O[0], y = -pos[i * 3 + 2] + m.c[1] - O[1], z = pos[i * 3 + 1] + m.c[2] - O[2], e = -so * x + co * y, nn = -sl * co * x - sl * so * y + cs * z, u = cs * co * x + cs * so * y + sl * z + (e * e + nn * nn) / 12756274;
            q[i * 3] = e * px + G / 2; q[i * 3 + 1] = u; q[i * 3 + 2] = G / 2 - nn * px; const b = bid[i]; if (!(lowest.get(b) <= u)) lowest.set(b, u);
          }
          made += lowest.size;
          for (let t = 0; t < idx.length; t += 3) {
            const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, id = bid[idx[t]]; if (skip[id]) continue;
            const x0 = q[a], z0 = q[a + 2], x1 = q[b], z1 = q[b + 2], x2 = q[c], z2 = q[c + 2], ar = (x1 - x0) * (z2 - z0) - (x2 - x0) * (z1 - z0); if (Math.abs(ar) < 1e-6) continue;
            const lx = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - .5)), hx = Math.min(G - 1, Math.floor(Math.max(x0, x1, x2) - .5)), lz = Math.max(0, Math.ceil(Math.min(z0, z1, z2) - .5)), hz = Math.min(G - 1, Math.floor(Math.max(z0, z1, z2) - .5)), lw = lowest.get(id), code = useOf(m.use[id]) | id2(id * 7 + made) << 4;
            for (let z = lz; z <= hz; z++) for (let x = lx; x <= hx; x++) { const X = x + .5, Z = z + .5, w1 = ((X - x0) * (z2 - z0) - (x2 - x0) * (Z - z0)) / ar, w2 = ((x1 - x0) * (Z - z0) - (X - x0) * (z1 - z0)) / ar; if (w1 < -1e-4 || w2 < -1e-4 || w1 + w2 > 1.0001) continue; const u = q[a + 1] * (1 - w1 - w2) + q[b + 1] * w1 + q[c + 1] * w2, o = z * G + x; if (u > top[o]) { top[o] = u; own[o] = code } if (lw < base[o]) base[o] = lw }
          }
        }
      }
      // the ground: the terrain, moved so that it meets the foot of every building
      const w = new Float32Array(G * G), d = new Float32Array(G * G); let any = 0; for (let i = 0; i < w.length; i++) if (base[i] < 1e8) { w[i] = 1; d[i] = base[i] - dem[i]; any = 1 }
      const f = any ? spread(d, w, G) : d, g = new Float32Array(G * G), b = new Float32Array(G * G); for (let i = 0; i < g.length; i++) { g[i] = dem[i] + f[i]; if (w[i]) b[i] = Math.max(0, top[i] - g[i]) } return { g, b, u: own, n: made, mb };
    }

    // ---------- a place on a fine grid ----------
    const boxOf = (f) => [f.X - f.s / 2, f.Y - f.s * f.asp / 2, f.X + f.s / 2, f.Y + f.s * f.asp / 2];
    // f: { X, Y, s, asp }, the middle and the width in parts of the world square, and height ÷ width
    async function sheet(f, G, { city = null, tick = () => { }, stop = () => false } = {}) {
      if (!city) { const bx = boxOf(f), w = f.asp <= 1 ? G : Math.round(G / f.asp), h = Math.round(w * f.asp), H = await heights(bx, w, h, (a, b) => tick(a / b)); return { w, h, bx, g: H.h, by: H.by } }
      const s = Math.max(f.s, f.s * f.asp), bx = boxOf({ ...f, s, asp: 1 }), J = await cities(), T = await heights(bx, G, G, null, 13), sm = spreadBlur(T.h, G), L = await landUse(J, city, bx, G, (a, b) => tick(a / b * .25)); if (stop()) return null;
      const B = await buildings(J, city, bx, G, sm, (a, b, mb) => tick(.25 + .75 * a / b, mb), stop); return { w: G, h: G, bx, g: B.g, b: B.b, u: B.u, l: L.l, by: T.by, city: city.map(r => r[2] + r[0]), n: B.n };
    }
    function spreadBlur(a, G) { const r = Math.max(1, Math.round(G / 40)); let s = a; for (let k = 0; k < 2; k++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(s.length); for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { let v = 0, n = 0; for (let i = -r; i <= r; i++) { const p = x + dx * i, q = y + dy * i; if (p >= 0 && q >= 0 && p < G && q < G) { v += s[q * G + p]; n++ } } o[y * G + x] = v / n } s = o } return s }
    // ready-made sheets: a lossless picture, three bands one above the other (see site/places.mjs)
    async function ready(id) {
      const M = (await load('places.json', 'json'))[id], r = await fetch('/maps/p/' + id + '.webp'); if (!M || !r.ok) throw Error(id); const { w, h: hh, d } = await pixels(await r.blob()), h = hh / (M.c ? 3 : 1), n = w * h, g = new Float32Array(n), S = { w, h, bx: M.bx, g, by: M.by || [] };
      for (let i = 0; i < n; i++) g[i] = (d[i * 4] * 256 + d[i * 4 + 1]) * M.q + M.lo; if (!M.c) return S;
      S.b = new Float32Array(n); S.u = new Uint8Array(n); S.l = new Uint8Array(n); S.city = M.c; for (let i = 0; i < n; i++) { const j = (i + n) * 4, k = (i + n * 2) * 4; S.b[i] = (d[j] * 256 + d[j + 1]) * .1; S.u[i] = d[k]; S.l[i] = d[k + 1] } return S;
    }
    const near = (f, bx) => { const b = boxOf(f), e = f.s * .004; return b[0] >= bx[0] - e && b[1] >= bx[1] - e && b[2] <= bx[2] + e && b[3] <= bx[3] + e };

    return { R, EQ, lon2X, lat2Y, X2lon, Y2lat, kmOf, cl, noise, load, pixels, pool, tile, inTile, heights, shapes, states, trace, mask, area, vtile, path, luOf, cities, citiesIn, landUse, boxOf, sheet, ready, near, BY, tiles };
  })();
