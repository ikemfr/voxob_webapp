  // ===== VoxoB Atlas, second half: a sheet of a real place becomes voxels, and the window where a place is picked =====
  (() => {
    const A = VoxoBAtlasCore, { cl, noise, kmOf, X2lon, Y2lat, lon2X, lat2Y, boxOf } = A;
    const L = {
      en: { cat: '🗺 Real places', open: 'Open the map', openS: 'Any spot on Earth, any street block in 446 Japanese cities', title: 'Pick a place', find: 'Country, city, mountain…', none: 'Nothing found', make: 'Make it in voxels', stop: 'Stop', st: { nat: 'Natural', night: 'Night', band: 'Heights', white: 'Model' }, size: 'Blocks', shape: 'Shape', ex: 'Height', cut: 'Cut out the shape of {0}', more: 'Size and height', km: '{0} × {1}', cell: '1 block = {0}', bld: 'Buildings: {0}', zoom: 'Zoom in to the buildings', load: 'Loading {0}%', net: 'The map data could not be loaded. Check the connection and try again.', priv: 'Map tiles come from AWS and PLATEAU while this window is open. Your models are never sent.', made: '{0} is ready', in: 'Zoom in', out: 'Zoom out', close: 'Close', here: 'This place', map: 'Map. Drag to move, scroll or pinch to zoom, arrow keys and + − also work.', kind: { c: 'Country', s: 'Region', p: 'City', b: 'Buildings' } },
      ja: { cat: '🗺 実在の地図', open: '地図をひらく', openS: '地球のどこでも。日本の446市区は建物つき', title: '場所をえらぶ', find: '国・都市・区の名前で探す', none: '見つかりませんでした', make: 'ボクセルにする', stop: 'やめる', st: { nat: '自然', night: '夜景', band: '色分け', white: '白い模型' }, size: '細かさ', shape: 'かたち', ex: '高さ', cut: '{0}の形で切り抜く', more: '細かさ・かたち・高さ', km: '{0} × {1}', cell: '1ブロック = {0}', bld: '建物あり：{0}', zoom: '建物が見えるまで寄る', load: '読み込み中 {0}%', net: '地図データを読み込めませんでした。通信を確かめて、もう一度お試しください。', priv: '地図はこの画面を開いている間だけ AWS と PLATEAU から読み込みます。作品は送りません。', made: '{0}ができました', in: '拡大', out: '縮小', close: '閉じる', here: 'この場所', map: '地図。ドラッグで移動、ホイールかピンチで拡大。矢印キーと + − も使えます。', kind: { c: '国', s: '地域', p: '都市', b: '建物あり' } },
    };
    Object.keys(I18N).forEach(l => { if (I18N[l].AT) L[l] = I18N[l].AT });
    const t = () => L[lang] || L.en, F = (s, ...a) => s.replace(/\{(\d)\}/g, (_, i) => a[i]), LI = () => Math.max(0, ['en', 'ja', 'es', 'pt', 'zh'].indexOf(lang));
    // the famous places: [latitude, longitude, width in km, names in en ja es pt zh, more]. b: with buildings, a: outline to cut out
    const PLACES = {
      fuji: [35.3606, 138.7274, 38, ['Mt. Fuji', '富士山', 'Monte Fuji', 'Monte Fuji', '富士山']], tokyo: [35.6817, 139.7625, 1.15, ['Tokyo Station', '東京駅・丸の内', 'Estación de Tokio', 'Estação de Tóquio', '东京站'], { b: 1 }],
      japan: [37.6, 137.2, 2100, ['Japan', '日本列島', 'Japón', 'Japão', '日本列岛'], { a: 'Japan', ex: 1 }], shinjuku: [35.6905, 139.6945, 1.15, ['Shinjuku', '新宿', 'Shinjuku', 'Shinjuku', '新宿'], { b: 1, st: 'night' }],
      canyon: [36.16, -112.14, 34, ['Grand Canyon', 'グランドキャニオン', 'Gran Cañón', 'Grand Canyon', '大峡谷']], tower: [35.6590, 139.7462, 1.0, ['Tokyo Tower', '東京タワー', 'Torre de Tokio', 'Torre de Tóquio', '东京塔'], { b: 1 }], nagoya: [35.1850, 136.9000, 1.1, ['Nagoya Castle', '名古屋城', 'Castillo de Nagoya', 'Castelo de Nagoia', '名古屋城'], { b: 1 }],
      everest: [27.988, 86.925, 30, ['Mt. Everest', 'エベレスト', 'Everest', 'Everest', '珠穆朗玛峰']], osaka: [34.6868, 135.5262, 1.1, ['Osaka Castle', '大阪城', 'Castillo de Osaka', 'Castelo de Osaka', '大阪城'], { b: 1 }],
      hawaii: [19.6, -155.5, 170, ['Hawaii Island', 'ハワイ島', 'Isla de Hawái', 'Ilha do Havaí', '夏威夷岛']], skytree: [35.7101, 139.8085, 1.15, ['Tokyo Skytree', '東京スカイツリー', 'Tokyo Skytree', 'Tokyo Skytree', '东京晴空塔'], { b: 1, st: 'night' }],
      sakura: [31.585, 130.657, 22, ['Sakurajima', '桜島', 'Sakurajima', 'Sakurajima', '樱岛']], yokohama: [35.4562, 139.6335, 1.2, ['Yokohama Bay', '横浜みなとみらい', 'Yokohama', 'Yokohama', '横滨港未来'], { b: 1, st: 'night' }],
      italy: [41.9, 12.6, 1250, ['Italy', 'イタリア', 'Italia', 'Itália', '意大利'], { a: 'Italy' }], shibuya: [35.6595, 139.7010, 1.1, ['Shibuya', '渋谷', 'Shibuya', 'Shibuya', '涩谷'], { b: 1 }],
      hokkaido: [43.45, 142.8, 620, ['Hokkaido', '北海道', 'Hokkaido', 'Hokkaido', '北海道'], { a: 'Hokkaidō' }],
      alps: [45.95, 7.75, 70, ['Matterhorn & Alps', 'マッターホルンとアルプス', 'Cervino y Alpes', 'Matterhorn e Alpes', '马特洪峰与阿尔卑斯']], world: [0, 0, 0, ['The world', '世界地図', 'El mundo', 'O mundo', '世界地图'], { w: 1 }],
    };
    const nameOf = (id) => PLACES[id][3][LI()] || PLACES[id][3][0], sizeOf = (km, la) => km / (A.EQ * Math.cos(la * A.R));
    const frameOf = (id) => { const [la, lo, km, , o = {}] = PLACES[id]; return o.w ? { X: .5, Y: .43, s: 1, asp: .62 } : { X: lon2X(lo), Y: lat2Y(la), s: sizeOf(km, la), asp: 1 } };

    // ---------- colours ----------
    const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], hx = (c) => '#' + c.map(v => (cl(Math.round(v / 9) * 9, 0, 255) | 256).toString(16).slice(1)).join(''), dim = (c, k) => c.map(v => v * k), ramp = (R, k) => { k = cl(k, 0, 1) * (R.length - 1); const i = Math.min(R.length - 2, k | 0); return mix(R[i], R[i + 1], k - i) };
    const SEA = ['#8fdfe0', '#4fb9d3', '#2f8fc0', '#2269a4', '#1a4c86'].map(rgb), ROCK = rgb('#8b8378'), SNOW = rgb('#f3f6fb'), SAND = rgb('#e8d6a4'), ICE = rgb('#e6eff6'), SOIL = rgb('#6d4c35'), STRATA = ['#8f7c66', '#7c6a57', '#a08c72', '#6f5f50', '#93806b'].map(rgb), BAND = ['#2f8f6b', '#74b562', '#c4cf6d', '#f0d777', '#e8a857', '#cf7446', '#9c4a3a', '#f6efe6'].map(rgb);
    // Natural Earth's land cover is printed pale; as blocks it needs the depth back
    function cover(c) { const l = c[0] * .3 + c[1] * .59 + c[2] * .11, w = Math.min(...c); if (w > 224 && c[2] >= c[0] - 6) return { c: ICE, ice: 1, dry: 0 }; const dry = cl((c[0] - c[1] + 12) / 34, 0, 1), k = 1.9; return { c: [l + (c[0] - l) * k + 2, l + (c[1] - l) * k - 6, l + (c[2] - l) * k - 8].map(v => cl(v, 0, 255) * (.78 + .1 * dry) - 8), ice: 0, dry } }
    let covP; const coverMap = () => covP || (covP = fetch('/maps/cover.webp').then(r => r.blob()).then(A.pixels).catch(e => { covP = null; throw e }));
    const coverAt = (P, X, Y) => { const u = (((X % 1) + 1) % 1) * P.w - .5, v = cl((90 - Y2lat(Y)) / 180 * P.h - .5, 0, P.h - 1.001), i = Math.floor(u), j = v | 0, a = u - i, b = v - j, o = (x, y) => (y * P.w + ((x % P.w) + P.w) % P.w) * 4, r = [0, 0, 0]; for (const [x, y, w] of [[i, j, (1 - a) * (1 - b)], [i + 1, j, a * (1 - b)], [i, j + 1, (1 - a) * b], [i + 1, j + 1, a * b]]) { const q = o(x, y); for (let k = 0; k < 3; k++) r[k] += P.d[q + k] * w } return r };
    const snowline = (la) => { const T = [[0, 4900], [20, 5300], [28, 5100], [35, 2900], [46, 2700], [60, 1300], [70, 600], [80, 60], [90, 0]]; la = Math.abs(la); for (let i = 1; i < T.length; i++) if (la <= T[i][0]) return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (la - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return 0 };

    // ---------- a sheet becomes voxels ----------
    // connected water lies flat: every pond, moat and lake gets one level
    function level(m, lev, w, h) { const seen = new Uint8Array(w * h); for (let s = 0; s < m.length; s++) { if (!m[s] || seen[s]) continue; const q = [s]; seen[s] = 1; for (let i = 0; i < q.length; i++) { const o = q[i], x = o % w; for (const p of [x ? o - 1 : -1, x < w - 1 ? o + 1 : -1, o - w, o + w]) if (p >= 0 && p < m.length && m[p] && !seen[p]) { seen[p] = 1; q.push(p) } } const v = q.map(o => lev[o]).sort((a, b) => a - b)[Math.floor(q.length * .15)]; q.forEach(o => { lev[o] = v }) } }
    // a river drawn on a small-scale map runs beside its valley: walk along it, always looking for the lowest way
    function river(line, ht, w, h, r, out) {
      const low = (x, y, r) => { let b = -1, v = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = Math.round(x) + i, Y = Math.round(y) + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = ht[Y * w + X] + Math.hypot(i, j) * .5; if (q < v) { v = q; b = Y * w + X } } return b };
      let prev = -1, px = 0, py = 0;
      for (let i = 0; i < line.length; i += 2) {
        const x = line[i], y = line[i + 1]; if (i && i < line.length - 2 && Math.hypot(x - px, y - py) < r * 2.2) continue; px = x; py = y; if (x < -r || y < -r || x > w + r || y > h + r) { prev = -1; continue }
        const b = low(x, y, r); if (b < 0) { prev = -1; continue } if (prev >= 0 && prev !== b) {
          const tx = b % w, ty = b / w | 0, fx = prev % w, fy = prev / w | 0, m = r + 3, x0 = Math.max(0, Math.min(tx, fx) - m), x1 = Math.min(w - 1, Math.max(tx, fx) + m), y0 = Math.max(0, Math.min(ty, fy) - m), y1 = Math.min(h - 1, Math.max(ty, fy) + m), cost = new Map([[prev, 0]]), from = new Map(), open = [[0, prev]]; let lo = 1e9, hi = -1e9; for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) { const q = ht[Y * w + X]; lo = Math.min(lo, q); hi = Math.max(hi, q) } const sp = Math.max(1, hi - lo);
          while (open.length) { let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i; const [c, o] = open.splice(k, 1)[0]; if (o === b) break; if (c > cost.get(o)) continue; const X = o % w, Y = o / w | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = X + dx, ny = Y + dy; if (nx < x0 || ny < y0 || nx > x1 || ny > y1) continue; const p = ny * w + nx, d = c + .05 + ((ht[p] - lo) / sp) ** 1.5 * 6; if (!(cost.get(p) <= d)) { cost.set(p, d); from.set(p, o); open.push([d, p]) } } }
          for (let o = b, g = 0; o !== undefined && g++ < 4000; o = from.get(o)) out[o] = 1;
        } prev = b;
      }
    }
    // a cut-out fills the canvas: the frame closes in on the outline
    async function tighten(f, tag) { const q = (await A.states()).s.find(i => i.tag === tag); if (!q) return f; const g = 240, bx = boxOf(f), m = A.area([q], bx, g, g, 60); let a = g, b = -1, c = g, d = -1; for (let i = 0; i < m.length; i++) if (m[i]) { const x = i % g, y = i / g | 0; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y) } if (b < a) return f; const w = (b - a + 3) / g, h = (d - c + 3) / g; return { X: bx[0] + (a + b + 1) / 2 / g * f.s, Y: bx[1] + (c + d + 1) / 2 / g * f.s * f.asp, s: f.s * w, asp: cl(f.asp * h / w, .1, 10) } }
    async function voxels(S, f, o) {
      const cutting = o.cut !== undefined && o.cut !== null; if (cutting) { f = await tighten(f, o.cut); o = { ...o, n: Math.min(256, Math.round(o.n * 1.6)) } }
      const nx = Math.max(8, f.asp <= 1 ? o.n : Math.round(o.n / f.asp)), nz = Math.max(8, Math.round(nx * f.asp)), N = nx * nz, bx = boxOf(f), la = Y2lat(f.Y), cm = kmOf(f.s, f.Y) * 1000 / nx, night = o.st === 'night', at = (x, z) => z * nx + x;
      const kx = S.w / (S.bx[2] - S.bx[0]), kz = S.h / (S.bx[3] - S.bx[1]), sx = (x) => (bx[0] + x / nx * f.s - S.bx[0]) * kx, sz = (z) => (bx[1] + z / nz * f.s * f.asp - S.bx[1]) * kz, sub = [1 / 6, .5, 5 / 6];
      const bil = (a, u, v) => { u = cl(u - .5, 0, S.w - 1.001); v = cl(v - .5, 0, S.h - 1.001); const i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * S.w + i; return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + S.w] * (1 - p) + a[k + S.w + 1] * p) * q };
      const G = new Float32Array(N), max = new Float32Array(N), lev = new Int16Array(N), bh = new Int16Array(N), use = new Uint8Array(N), land = new Uint8Array(N), wet = new Uint8Array(N), out = new Uint8Array(N);
      for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { let s = 0, m = -1e9; for (const b of sub) for (const a of sub) { const v = bil(S.g, sx(x + a), sz(z + b)); s += v; m = Math.max(m, v) } G[at(x, z)] = s / 9; max[at(x, z)] = m }
      if (cutting) { const q = (await A.states()).s.find(i => i.tag === o.cut); if (q) { const m = A.area([q], bx, nx, nz, 96); for (let i = 0; i < N; i++) out[i] = m[i] ? 0 : 1; if (out.every(v => v)) out.fill(0) } }
      const glow = new Set(), col = new Array(N), v = {}, put = (x, y, z, c) => { v[vk(x, y, z)] = { c, a: 255 } }, edge = (x, z) => x < 0 || z < 0 || x >= nx || z >= nz || out[at(x, z)], n4 = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let side, H, auto = 1;

      if (!S.b) {
        const [P, sh] = await Promise.all([coverMap(), A.shapes()]), LM = A.area(sh.land, bx, nx, nz), r = Math.min(nx, Math.ceil(2500 / cm)), sea = new Uint8Array(N); for (let i = 0; i < N; i++) { const h = G[i] + .3 * (max[i] - G[i]); G[i] = G[i] > 0 ? h : G[i] }
        // below zero is sea, unless the outline of the land says that this lies well inland (the Netherlands, Death Valley)
        const inner = LM.slice(); for (let k = 0; k < Math.min(r, 12); k++) { const p = inner.slice(); for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) if (p[at(x, z)] && n4.some(([a, b]) => x + a >= 0 && z + b >= 0 && x + a < nx && z + b < nz && !p[at(x + a, z + b)])) inner[at(x, z)] = 0 }
        for (let i = 0; i < N; i++) sea[i] = G[i] <= .3 && !inner[i] && !cutting ? 1 : 0;
        const lakes = A.area(sh.lakes, bx, nx, nz), town = cm < 30000 ? A.area(sh.urban, bx, nx, nz, 90) : new Uint8Array(N), riv = new Uint8Array(N), rank = cm > 25000 ? -1 : cm > 9000 ? 2 : cm > 4000 ? 4 : cm > 1500 ? 6 : cm > 90 ? 10 : -1;
        for (const it of sh.rivers) { if (it.tag > rank) continue; for (const dx of [-1, 0, 1]) { if (it.b[0] + dx > bx[2] || it.b[2] + dx < bx[0] || it.b[1] > bx[3] || it.b[3] < bx[1]) continue; for (const q of it.r) { const p = new Float32Array(q.length); for (let j = 0; j < q.length; j += 2) { p[j] = (q[j] + dx - bx[0]) / f.s * nx; p[j + 1] = (q[j + 1] - bx[1]) / (f.s * f.asp) * nz } river(p, G, nx, nz, Math.max(1, Math.min(7, Math.round(1400 / cm))), riv) } } }
        let lo = 1e9, hi = -1e9, deep = 0, anySea = false; for (let i = 0; i < N; i++) { if (out[i]) continue; if (sea[i]) { anySea = true; deep = Math.max(deep, -G[i]) } else { lo = Math.min(lo, G[i]); hi = Math.max(hi, G[i]) } } if (lo > hi) lo = hi = 0; if (anySea) lo = Math.min(0, Math.max(lo, -60));
        if (cutting) lo = Math.max(lo, 0); const B = cutting ? Math.max(3, Math.round(o.n * .03)) : Math.max(5, Math.round(o.n * .055)), rel = hi - lo, want = o.n * (.05 + .2 * Math.min(1, rel / 2600) ** .7) * cl(1 - .38 * Math.log10(cm * nx / 4e4), .34, 1); auto = Math.max(1, want / Math.max(.5, rel / cm)); if (rel / cm > o.n * .42) auto = o.n * .42 / (rel / cm); const vs = auto * o.ex / cm;
        for (let i = 0; i < N; i++) { lev[i] = sea[i] ? B : B + Math.min(230 - B, Math.max(anySea ? 1 : 0, Math.round((G[i] - lo) * vs))); wet[i] = sea[i] ? 1 : 0; if (lakes[i] && !sea[i]) wet[i] = 2 }
        // still water is dead level in the measurements, which finds the lakes the small-scale map leaves out
        const calm = new Uint8Array(N), seen = new Uint8Array(N); for (let z = 1; z < nz - 1; z++) for (let x = 1; x < nx - 1; x++) { const i = at(x, z); if (wet[i] || G[i] < 1) continue; let ok = 1; for (let b = -1; b < 2 && ok; b++) for (let a = -1; a < 2; a++) if (Math.abs(G[at(x + a, z + b)] - G[i]) > .04) { ok = 0; break } calm[i] = ok }
        for (let s = 0; s < N; s++) { if (!calm[s] || seen[s]) continue; const q = [s]; seen[s] = 1; for (let k = 0; k < q.length; k++) for (const [a, b] of n4) { const p = q[k] + a + b * nx; if (p >= 0 && p < N && calm[p] && !seen[p]) { seen[p] = 1; q.push(p) } } if (q.length < Math.max(3, 3e5 / cm / cm)) continue; for (const c of q) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const p = c + a + b * nx; if (!wet[p] && Math.abs(G[p] - G[c]) < .7) wet[p] = 2 } }
        const lk = wet.map(w => w === 2 ? 1 : 0); level(lk, lev, nx, nz); for (let i = 0; i < N; i++) if (riv[i] && !wet[i]) wet[i] = 3;
        if (o.st === 'band') { const st = Math.max(1, Math.round((hi - lo) * vs / 13)); for (let i = 0; i < N; i++) if (!wet[i]) lev[i] = B + Math.max(anySea ? 1 : 0, Math.round((lev[i] - B) / st) * st) }
        const sl = snowline(la), tl = Math.min(sl - 500, Math.abs(la) < 25 ? 3000 : 4000);
        for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
          const i = at(x, z), n = noise(x, z, 7), e = G[i], w = wet[i]; let c;
          if (w === 1) { const k = Math.log(1 + Math.max(0, -e) / 9) / Math.log(1 + 6000 / 9); c = o.st === 'white' ? mix(rgb('#a9cfe0'), rgb('#7fb0cc'), k) : ramp(SEA, (e > -1.5 ? n4.some(([a, b]) => !edge(x + a, z + b) && !sea[at(x + a, z + b)]) ? .22 : .42 : k * 1.05) + (n - .5) * .08); if (LM[i] && la * la > 3600 && !night) { c = coverAt(P, bx[0] + (x + .5) / nx * f.s, bx[1] + (z + .5) / nz * f.s * f.asp); c = Math.min(...c) > 235 ? ICE : ramp(SEA, 0) } }
          else if (w) c = o.st === 'white' ? rgb('#a9cfe0') : mix(rgb('#4fa8d2'), rgb('#3f94c4'), n);
          else if (o.st === 'white') c = mix(rgb('#f6f3ec'), rgb('#e9e4da'), n * .7);
          else if (o.st === 'band') c = ramp(BAND, (lev[i] - B) / Math.max(1, (hi - lo) * vs));
          else {
            const q = cover(coverAt(P, bx[0] + (x + .5) / nx * f.s, bx[1] + (z + .5) / nz * f.s * f.asp)); c = q.c; let st = 0; for (const [a, b] of n4) if (!edge(x + a, z + b)) st = Math.max(st, Math.abs(lev[at(x + a, z + b)] - lev[i])); const steep = cl((st - 1) / 3, 0, 1), green = !q.ice && q.dry < .5;
            if (q.dry > .15) { const b = Math.sin(e / 47 + noise(x >> 3, z >> 3, 2) * .8); c = mix(c, b > .3 ? rgb('#cf8d5e') : b < -.4 ? rgb('#a85436') : rgb('#e0b885'), Math.min(1, .25 * q.dry + 2.2 * steep * cl(q.dry * 3, 0, 1))) }
            if (green && n < .3) c = dim(c, .87); else if (green && n > .8) c = mix(c, rgb('#b8c46a'), .18);
            if (!q.ice) { const al = cl((e - tl) / 700, 0, 1); c = mix(c, n < .5 ? ROCK : rgb('#7a6a5c'), Math.max(steep * (green ? .7 : 0), al * .92)); if (e > sl + q.dry * 1100 + (n - .5) * 500 && (st < 2 || n > .62)) c = SNOW }
            if (anySea && lev[i] <= B + 1 && cm < 4000 && !q.ice && la * la < 3300 && n4.some(([a, b]) => !edge(x + a, z + b) && sea[at(x + a, z + b)])) c = SAND;
            if (town[i]) c = n < .62 ? rgb('#cbc6bb') : n < .84 ? rgb('#bdb8ae') : n < .92 ? rgb('#dcd8ce') : rgb('#a9aeb4'); else c = dim(c, .95 + noise(x, z, 3) * .1);
          }
          if (night) { const L0 = c; c = w ? mix(dim(L0, .4), rgb('#143a6e'), .6) : mix(dim(L0, .46), rgb('#1d2c50'), .35); if (town[i] && n < .82) { c = n < .3 ? rgb('#ffe7b0') : n < .6 ? rgb('#ffc765') : rgb('#ff9f43') } }
          col[i] = hx(c); if (night && town[i] && !w && n < .82) glow.add(col[i]);
        }
        if (night || cm > 1500) { const J = await A.load('names.json', 'json'), X0 = bx[0], sc = nx / f.s; for (const p of J.p) { if (p[7] < cm / 40 && !p[8]) continue; const X = lon2X(p[6]); for (const dx of [-1, 0, 1]) { const x = Math.floor((X + dx - X0) * sc), z = Math.floor((lat2Y(p[5]) - bx[1]) * sc); if (x < 0 || z < 0 || x >= nx || z >= nz) continue; const i = at(x, z); if (out[i] || wet[i] === 1) continue; if (night) { const r = Math.max(0, Math.min(3, Math.round(Math.sqrt(p[7] / 2500) * 40000 / Math.max(cm, 9000)))); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (a * a + b * b > r * r + .5 || edge(x + a, z + b) || wet[at(x + a, z + b)] || noise(x + a, z + b, 5) < .25 && (a || b)) continue; const c = hx(rgb(a || b ? '#ffc765' : '#ffe7b0')); col[at(x + a, z + b)] = c; glow.add(c) } } else if (o.st === 'nat' && !town[i]) col[i] = hx(rgb('#c3bdb2')) } } }
        const flr = lev.map((l, i) => wet[i] === 1 ? l - cl(Math.round(-G[i] / Math.max(150, deep) * (B - 3)), 1, B - 3) : l - (wet[i] ? 1 : 0));
        side = (x, y, z, i) => { const d = lev[i] - y, w = wet[i]; if (w && y > flr[i]) return y === lev[i] ? col[i] : hx(night ? dim(rgb('#1d4a74'), .75) : o.st === 'white' ? rgb('#8fbdd4') : ramp(SEA, .35 + d / B * .7)); if (o.st === 'white') return hx(rgb(y % 4 < 2 ? '#e4ded3' : '#dad3c6')); if (o.st === 'band') return hx(dim(ramp(BAND, (y - B) / Math.max(1, (hi - lo) * vs)), .93)); let c = d < 3 ? SOIL : STRATA[Math.floor((y + Math.sin(x * .13 + z * .11) * 1.6 + 40) / 2.4) % 5]; if (w === 1 && y === flr[i]) c = SAND; return hx(night ? dim(c, .45) : c) };
      } else {
        for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
          const i = at(x, z), hs = [], cnt = new Uint8Array(8); for (const b of sub) for (const a of sub) { const k = cl(sz(z + b) | 0, 0, S.h - 1) * S.w + cl(sx(x + a) | 0, 0, S.w - 1); cnt[S.l[k]]++; if (S.b[k] > 1.6) hs.push([S.b[k], S.u[k]]) }
          let c = 0; for (let k = 0; k < 8; k++) if (cnt[k] > cnt[c]) c = k; if (cnt[1] >= 4) c = 1; else if (cnt[5] >= 4) c = 5; land[i] = c; if (hs.length >= 5) { hs.sort((a, b) => a[0] - b[0]); const m = hs[Math.floor(hs.length * .6)]; G[i] = Math.min(G[i], max[i]); bh[i] = -1; use[i] = m[1]; max[i] = m[0] } wet[i] = c === 1 && hs.length < 5 ? 1 : 0;
        }
        let lo = 1e9, hi = -1e9, tall = 0; const q = Float32Array.from(G).sort(); lo = q[Math.floor(N * .01)]; for (let i = 0; i < N; i++) { hi = Math.max(hi, G[i]); if (bh[i]) tall = Math.max(tall, G[i] - lo + max[i]) } let vs = o.ex / cm; const B = Math.max(4, Math.round(o.n * .035)); if (tall * vs + B > 236) vs = (236 - B) / tall; auto = vs * cm / o.ex;
        for (let i = 0; i < N; i++) { lev[i] = B + cl(Math.round((G[i] - lo) * vs), 0, 200); bh[i] = bh[i] ? Math.max(1, Math.round(max[i] * vs)) : 0 }
        level(wet, lev, nx, nz); for (let i = 0; i < N; i++) if (wet[i]) lev[i] = Math.max(1, lev[i] - Math.max(1, Math.round(1.5 * vs)));
        const GR = ['#e3ddd0', '#5fb0d6', '#8bb56c', '#5f9455', '#a9bd62', '#575d69', '#8d8678', '#cfc9bd'].map(rgb), tree = new Set(), top = (x, z) => { const i = at(x, z), n = noise(x, z, 7), k = land[i]; let c = GR[k]; if (o.st === 'white') c = k === 1 ? rgb('#a9cfe0') : k === 5 ? rgb('#dcd7cc') : rgb('#efebe2'); else if (o.st === 'band') c = k === 1 ? rgb('#8cc4dd') : k === 5 ? rgb('#c9ccd2') : rgb('#e4e2dc'); if (k !== 5) c = dim(c, .94 + n * .12); if (night) { c = k === 1 ? rgb('#1b4a80') : mix(dim(c, .42), rgb('#222e55'), .4); if (k === 5 && n > .93) { c = rgb('#ffd98a'); glow.add(hx(c)) } } return hx(c) };
        for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const i = at(x, z); col[i] = top(x, z); if (!bh[i] && !wet[i] && (land[i] === 2 || land[i] === 3) && o.st !== 'band' && noise(x, z, 11) < (land[i] === 3 ? .42 : .2)) tree.add(i) }
        const WALL = { 1: ['#f0e6d6', '#e4d3b9', '#ddd8cf', '#f5f1e8', '#cdb79a'], 2: ['#ece6db', '#dcd3c4', '#cdbfab', '#f2eee6', '#c7a98f'], 3: ['#8fb4cf', '#7ea5c3', '#a7c1d2', '#c4ccd3', '#6f96b5'], 4: ['#f0dcae', '#e6ab7c', '#d8917c', '#a5c6c2', '#e8e4dc'], 5: ['#e9d9bd', '#d6bfa0', '#c9ced6'], 6: ['#ebe1cb', '#dccaa9', '#d1d7d3'], 7: ['#bdc4c9', '#aab4bc', '#ccc6b8'], 0: ['#d9d5cd', '#c9c6c0', '#e2ded5', '#bfc4c9'] }, ROOF = ['#8c4e3c', '#5f6875', '#43536a', '#7e5d48', '#a0644a', '#6d7d6a'];
        const HOT = [rgb('#6fb4c9'), rgb('#a6cf8f'), rgb('#f2d977'), rgb('#ee9d58'), rgb('#d95b4c'), rgb('#93305a')], lit = ['#ffe2a0', '#ffd07a', '#cfe6ff'], big = Math.max(40, tall * .8);
        const body = (x, y, z, i, roof) => {
          const u = use[i] & 15, w = use[i] >> 4, hm = max[i], h = y - lev[i], W0 = WALL[u] || WALL[0]; let c = rgb(W0[w % W0.length]); if (o.st === 'white') return hx(dim(rgb('#fbf8f1'), roof ? 1 : h % 2 ? .97 : .93)); if (o.st === 'band') return hx(dim(ramp(HOT, Math.sqrt(hm / big)), roof ? 1 : h % 2 ? .95 : .88));
          if (roof) { c = hm < 11 && u !== 3 ? rgb(ROOF[w % 6]) : mix(c, rgb('#a9adb0'), .6); c = dim(c, .95 + noise(x, z, 3) * .1); return hx(night ? mix(dim(c, .42), rgb('#222e55'), .35) : c) }
          const glass = u === 3 && hm > 28 || hm > 90, win = glass ? (x + z) % 3 !== 0 : h % 2 === 1 && (x + z) % 2 === 0;
          if (night) { if (win && noise(x + (w << 5), y, z) < (glass ? .5 : .42)) { const l = lit[glass && w % 3 === 0 ? 2 : w % 2]; glow.add(l); return l } return hx(mix(dim(c, .42), rgb('#222e55'), .4)) }
          return hx(win ? (glass ? mix(c, rgb('#4f7fa6'), .45 + (y % 3 === 0 ? .25 : 0)) : mix(c, rgb('#54708a'), .62)) : c);
        };
        side = (x, y, z, i) => { if (y > lev[i]) return body(x, y, z, i, y === lev[i] + bh[i]); if (y === lev[i]) return col[i]; const d = lev[i] - y; if (o.st === 'white') return hx(rgb(y % 4 < 2 ? '#e4ded3' : '#dad3c6')); const c = wet[i] && d < 2 ? rgb('#3f8fbd') : d < 2 ? rgb('#8a7560') : STRATA[Math.floor((y + Math.sin(x * .13 + z * .11) + 40) / 2.2) % 5]; return hx(night ? dim(c, .42) : c) };
        // trees in parks and woods stand for the green area; they are not surveyed one by one
        const tv = Math.max(1, Math.round(6 * vs)); for (const i of tree) { const x = i % nx, z = i / nx | 0, y0 = lev[i] + 1, g = hx(o.st === 'white' ? rgb('#e6e6d8') : night ? rgb('#1c3a38') : mix(rgb('#4b8a4a'), rgb('#6fa352'), noise(x, z, 4))); for (let y = y0; y < y0 + tv; y++) put(x, y, z, g) }
      }
      // only what can be seen from outside: the top, the drops to the neighbours, the sides and the bottom
      const T = (x, z) => edge(x, z) ? -1 : lev[at(x, z)] + bh[at(x, z)]; H = 0;
      for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { if (out[at(x, z)]) continue; const i = at(x, z), y1 = lev[i] + bh[i], y0 = Math.min(y1, T(x + 1, z) + 1, T(x - 1, z) + 1, T(x, z + 1) + 1, T(x, z - 1) + 1); H = Math.max(H, y1); for (let y = Math.max(0, y0); y <= y1; y++) put(x, y, z, side(x, y, z, i)); if (y1 > lev[i] && y0 > lev[i] && !v[vk(x, lev[i], z)]) put(x, lev[i], z, col[i]); if (y0 > 0) put(x, 0, z, side(x, 0, z, i)); if (!bh[i] && !v[vk(x, y1, z)]) put(x, y1, z, col[i]); else if (!bh[i]) v[vk(x, y1, z)].c = col[i] }
      const city = !!S.b, tilt = Math.max(nx, nz);
      return { S: { w: nx, h: cl(H + 7, 8, 256), d: nz, v, glow }, t: night ? 20.4 : city ? 15.4 : 15, cam: [Math.PI / 2 - .5, o.look || (city ? .95 : cutting ? .8 : .98), 1.24, cl(H / Math.max(1, H + 7) * .28, .1, .3)], ex: auto * o.ex, cm, credit: credit(S) };
    }
    // who made the data: on screen, inside every exported file, and on exported pictures where the licence asks for it
    function credit(S) {
      const by = (S.by || []).map(k => A.BY[k]).filter(Boolean), c = S.city, e = ['Terrain: SRTM, GMTED2010 and 3DEP courtesy of the U.S. Geological Survey, ETOPO1 (NOAA), Terrain Tiles by Mapzen', ...by.map(b => 'Terrain ' + b), 'Natural Earth'];
      if (c) e.unshift(`出典：国土交通省 PLATEAUウェブサイト（https://www.mlit.go.jp/plateau/）の3D都市モデル（${c.join('・')}）を加工して作成 / Project PLATEAU, MLIT Japan, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), converted to voxels`);
      return { full: e.join(' | '), short: c ? '国土交通省 PLATEAU（CC BY 4.0）を加工' + (by.length ? ' ' + by.join(' ') : '') : by.length ? by.join(' ') : 'USGS · NASA · NOAA · Natural Earth', en: c ? 'Buildings: Project PLATEAU (MLIT Japan), CC BY 4.0, modified' : 'Map data: USGS, NASA, NOAA, Natural Earth' + (by.length ? '; ' + by.join('; ') : ''), must: !!(c || by.length) };
    }

    // ---------- the map ----------
    const win = document.createElement('div'); win.id = 'atM'; win.setAttribute('role', 'dialog'); win.setAttribute('aria-modal', 'true');
    win.innerHTML = `<canvas id="atC" tabindex="0"></canvas><div class="attop"><div class="atq"><span class="ic">${VoxoBIcons.svg('search')}</span><input id="atQ" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="atR"><div id="atR" role="listbox"></div></div><button class="atx" id="atX"></button></div><div class="atzoom"><button id="atI">${VoxoBIcons.svg('plus')}</button><button id="atO">${VoxoBIcons.svg('minus')}</button></div>
      <div class="atcard" id="atP"><div class="atps" id="atPs"></div><div class="atst" id="atSt" role="group"></div><button class="atbl" id="atB"></button><label class="ck atcut" id="atCl"><input type="checkbox" id="atCut"><span></span></label>
      <details class="atmore" id="atD"><summary></summary><div class="atrow"><span id="atNl"></span><div class="atseg" id="atN"></div></div><div class="atrow"><span id="atAl"></span><div class="atseg" id="atA"></div></div><div class="atrow"><span id="atEl"></span><input type="range" id="atE" min="-10" max="10" value="0"><b id="atEv"></b></div></details>
      <button class="atgo" id="atGo"></button><p class="atnote"><span id="atNo"></span> <span class="atby" lang="ja">USGS · NASA · NOAA · Natural Earth · © Kartverket · © Commonwealth of Australia (Geoscience Australia) 2017 · 国土交通省 PLATEAUの3D都市モデルを加工 (CC BY 4.0)</span></p></div>`;
    document.body.appendChild(win);
    const cv = $('atC'), g = cv.getContext('2d'), wide = matchMedia('(min-width: 901px)');
    let on = false, X = lon2X(138.73), Y = lat2Y(35.36), K = 4e6, asp = 1, n = 128, st = 'nat', exv = 0, cut = null, pick = null, busy = null, free = { x: 0, y: 0, w: 1, h: 1 }, names = null, J = null, ready = null, vw = 1, vh = 1, raf = 0, from = null;
    const fit = () => Math.min(free.w, free.h) * (wide.matches ? .7 : .82), size = () => { const F = fit(); return asp <= 1 ? [F, F * asp] : [F / asp, F] }, frame = () => ({ X, Y, s: size()[0] / K, asp }), width = () => kmOf(frame().s, Y);
    const kmT = (k) => { const m = k < 1 ? Math.round(k * 1000) + ' m' : (k < 10 ? k.toFixed(1) : Math.round(k).toLocaleString(lang)) + ' km'; return m };
    function clampView() { const F = size(); K = cl(K, Math.max(F[0], 180), F[0] / sizeOf(.35, Y2lat(Y))); X -= Math.floor(X); Y = cl(Y, .02, .98) }
    function show(f, a) { if (a !== undefined) asp = a; X = f.X; Y = f.Y; K = size()[0] / f.s; clampView(); draw() }

    // one map tile: heights as light and colour
    const pics = new Map(), tries = new Map(), WATER = ['#a9e3e8', '#7ccbe0', '#58abd0', '#3b86b8', '#2b689b', '#21507f'].map(rgb);
    function pic(z, x, y) {
      const key = z + '/' + x + '/' + y; let p = pics.get(key); if (p) return p; p = { cv: null, z, x, y }; pics.set(key, p); if (pics.size > 260) pics.delete(pics.keys().next().value);
      p.job = Promise.all([A.tile(z, x, y), coverMap()]).then(([T, P]) => {
        const c = document.createElement('canvas'); c.width = c.height = 256; const im = new ImageData(256, 256), k = 2 ** z, H = new Float32Array(257 * 257), cw = Array.from({ length: 17 * 17 }, (_, i) => cover(coverAt(P, (x + (i % 17) / 16) / k, (y + (i / 17 | 0) / 16) / k)).c), la = Y2lat((y + .5) / k), m = kmOf(1 / k / 256, (y + .5) / k) * 1000, zf = (1 + Math.max(0, 11 - z) * .75) / m, sl = snowline(la);
        for (let j = 0; j < 257; j++) for (let i = 0; i < 257; i++) H[j * 257 + i] = A.inTile(T, (x + i / 256) / k, (y + j / 256) / k);
        for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
          const o = j * 257 + i, h = H[o], q = (j * 256 + i) * 4; let c; const dx = (H[o + 1] - h) * zf, dy = (H[o + 257] - h) * zf;
          if (h <= 0) { c = ramp(WATER, Math.log(1 - h / 20) / Math.log(300)); const s = cl(1 + (dx + dy) * .12, .9, 1.1); c = c.map(v => v * s) }
          else { const u = i / 16, v = j / 16, a = u | 0, b = v | 0, f = u - a, e = v - b, w = b * 17 + a; c = mix(mix(cw[w], cw[w + 1], f), mix(cw[w + 17], cw[w + 18], f), e); c = mix(c, [236, 236, 226], .3); if (h > sl) c = mix(c, [250, 251, 253], cl((h - sl) / 500, 0, 1)); const s = (1 - (dx + dy) * .75) / Math.sqrt(1 + dx * dx + dy * dy); c = c.map(v => v * cl(.34 + .68 * s, .35, 1.22)) }
          im.data[q] = c[0]; im.data[q + 1] = c[1]; im.data[q + 2] = c[2]; im.data[q + 3] = 255;
        }
        c.getContext('2d').putImageData(im, 0, 0); p.cv = c; draw();
      }).catch(() => { p.bad = 1; const n = (tries.get(key) || 0) + 1; tries.set(key, n); if (n < 6) setTimeout(() => { pics.delete(key); draw() }, 1500 * n) }); return p;
    }
    // land use as a street map, close up, where PLATEAU has it
    const plans = new Map(), PLAN = ['#e9e2d6', '#8fcfe8', '#b7dd9f', '#8fc387', '#d5dfa4', '#ffffff', '#c9c4d4', '#ddd6cb'];
    function plan(z, x, y) {
      const key = z + '/' + x + '/' + y; let p = plans.get(key); if (p) return p; p = { cv: null }; plans.set(key, p); if (plans.size > 200) plans.delete(plans.keys().next().value);
      const n = 2 ** z, e = 1e-8, list = A.citiesIn(J, [x / n + e, y / n + e, (x + 1) / n - e, (y + 1) / n - e]).slice(0, 4), u = (s) => J.p + s.replace('{z}', z).replace('{x}', x).replace('{y}', y); if (!list.length) return p;
      Promise.all(list.map(r => Promise.all([r[11] ? A.vtile(u(r[11])).catch(() => []) : [], r[13] && z === 15 ? A.vtile(u(r[13])).catch(() => []) : []]))).then(R => {
        const S = 320, B = Array.from({ length: 8 }, () => []), c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = S; if (!R.some(([a, b]) => a.length || b.length)) return;
        for (const [lu, rd] of R) { for (const L of lu) { const ci = L.keys.findIndex(s => /luse.class$/.test(s)); for (const F of L.f) { if (F.type !== 3) continue; let c = 7; for (let i = 0; i < F.tags.length; i += 2) if (F.tags[i] === ci) c = A.luOf(String(L.vals[F.tags[i + 1]])); B[c].push([F, S / L.ext]) } } for (const L of rd) for (const F of L.f) if (F.type === 3) B[5].push([F, S / L.ext]) }
        for (const k of [7, 0, 4, 3, 2, 6, 5, 1]) { q.fillStyle = q.strokeStyle = PLAN[k]; q.lineWidth = .8; for (const [F, e] of B[k]) { q.beginPath(); A.path(q, F, e, 0, 0); q.fill('evenodd'); q.stroke() } } p.cv = c; draw();
      }); return p;
    }
    function draw() { if (on && !raf) raf = requestAnimationFrame(paint) }
    function paint() {
      raf = 0; if (!on) return; const dpr = Math.min(2, devicePixelRatio || 1), cx = free.x + free.w / 2, cy = free.y + free.h / 2, F = size(), w = width();
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#cfd6d6'; g.fillRect(0, 0, vw, vh); g.imageSmoothingQuality = 'high';
      const z = cl(Math.round(Math.log2(K / 256) + .2), 0, 14), k = 2 ** z, s = K / k, sx = (a) => cx + (a - X) * K, sy = (b) => cy + (b - Y) * K, x0 = Math.floor((X - cx / K) * k), x1 = Math.floor((X + (vw - cx) / K) * k), y0 = Math.max(0, Math.floor((Y - cy / K) * k)), y1 = Math.min(k - 1, Math.floor((Y + (vh - cy) / K) * k)), todo = [];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) todo.push([x, y, Math.hypot((x + .5) / k - X, (y + .5) / k - Y)]); todo.sort((a, b) => a[2] - b[2]);
      for (const [x, y] of todo) { const m = ((x % k) + k) % k, p = pic(z, m, y), a = Math.floor(sx(x / k)), b = Math.floor(sy(y / k)), e = Math.ceil(s) + 1; if (p.cv) { g.drawImage(p.cv, a, b, e, e); continue } if (p.bad && z > 2) pic(z - 2, m >> 2, y >> 2); for (let d = 1; d <= 6 && z - d >= 0; d++) { const q = pics.get((z - d) + '/' + (m >> d) + '/' + (y >> d)); if (q && q.cv) { const f = 256 / 2 ** d; g.drawImage(q.cv, (m & 2 ** d - 1) * f, (y & 2 ** d - 1) * f, f, f, a, b, e, e); break } } }
      const bxV = [X - cx / K, Y - cy / K, X + (vw - cx) / K, Y + (vh - cy) / K], jp = J && Y > .37 && Y < .44 && X > .83 && X < .91;
      if (jp && w < 2.6) { const z = w < 1.4 ? 16 : 15, k = 2 ** z, e = K / k; for (let y = Math.floor(bxV[1] * k); y <= Math.floor(bxV[3] * k); y++) for (let x = Math.floor(bxV[0] * k); x <= Math.floor(bxV[2] * k); x++) { const p = plan(z, x, y); if (p.cv) g.drawImage(p.cv, sx(x / k), sy(y / k), e + .5, e + .5) } }
      // names, the biggest first, never one over another
      const used = [], label = (s, a, b, big, dot) => { const f = big ? 13.5 : 12; g.font = `${big ? 800 : 700} ${f}px ${getComputedStyle(document.body).fontFamily}`; const tw = g.measureText(s).width, bx = [a - tw / 2 - 5, b - 10, a + tw / 2 + 5, b + 10]; if (used.some(u => u[0] < bx[2] && u[2] > bx[0] && u[1] < bx[3] && u[3] > bx[1])) return false; used.push(bx); if (dot) { g.fillStyle = '#fff'; g.strokeStyle = '#1b2233'; g.lineWidth = 2; g.beginPath(); g.arc(a, b - 15, 3, 0, 7); g.fill(); g.stroke() } g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,255,255,.88)'; g.strokeText(s, a - tw / 2, b + f * .35); g.fillStyle = '#1b2233'; g.fillText(s, a - tw / 2, b + f * .35); return true }, li = LI(), nm = (r, o) => r[o + li] || r[o];
      if (names) { let c = 0; const inn = (x, y) => x > 20 && x < vw - 20 && y > 20 && y < vh - 10;
        if (w > 1100) for (const r of names.a) { if (r[0] !== 'c') break; const wd = (r[8] - r[6]) / 360 * K; if (wd < 44) continue; let a = sx(lon2X((r[6] + r[8]) / 2)); const b = sy(lat2Y((r[7] + r[9]) / 2)); if (a < 0) a += K; if (inn(a, b) && label(nm(r, 1), a, b, wd > 150)) if (++c > 40) break }
        else for (const r of names.p) { const a = sx(lon2X(r[6])), b = sy(lat2Y(r[5])); if (inn(a, b) && label(nm(r, 0), a, b + 15, c < 3, 1) && ++c > (vw > 900 ? 26 : 14)) break } }
      if (jp && w < 60) { let c = 0; for (const r of A.citiesIn(J, bxV)) { const a = sx(lon2X((r[3] + r[5]) / 2)), b = sy(lat2Y((r[4] + r[6]) / 2)); if (a > 0 && b > 0 && a < vw && b < vh && label(li === 1 || li === 4 ? r[0] : r[1] || r[0], a, b) && ++c > 24) break } }
      // the frame: what is inside becomes the model
      const a = cx - F[0] / 2, b = cy - F[1] / 2; g.fillStyle = 'rgba(12,15,24,.46)'; g.beginPath(); g.rect(0, 0, vw, vh); g.roundRect ? g.roundRect(a, b, F[0], F[1], 14) : g.rect(a, b, F[0], F[1]); g.fill('evenodd');
      if (cut && $('atCut').checked && sts) { const q = sts.find(i => i.tag === cut[10]); if (q) { g.save(); g.beginPath(); g.rect(a, b, F[0], F[1]); g.clip(); g.beginPath(); g.rect(a, b, F[0], F[1]); g.save(); g.translate(a, b); A.trace(g, [q], boxOf(frame()), F[0], F[1]); g.restore(); g.fillStyle = 'rgba(12,15,24,.5)'; g.fill('evenodd'); g.restore() } }
      g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.roundRect ? g.roundRect(a, b, F[0], F[1], 14) : g.rect(a, b, F[0], F[1]); g.stroke(); g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = '#ffd23f';
      for (const [ex, ey, dx, dy] of [[a, b, 1, 1], [a + F[0], b, -1, 1], [a, b + F[1], 1, -1], [a + F[0], b + F[1], -1, -1]]) { g.beginPath(); g.moveTo(ex, ey + dy * 34); g.lineTo(ex, ey + dy * 14); g.quadraticCurveTo(ex, ey, ex + dx * 14, ey); g.lineTo(ex + dx * 34, ey); g.stroke() }
      const s1 = F_(w); g.font = `800 13px ${getComputedStyle(document.body).fontFamily}`; const tw = g.measureText(s1).width; g.fillStyle = 'rgba(16,19,29,.82)'; g.beginPath(); g.roundRect ? g.roundRect(cx - tw / 2 - 12, b + F[1] - 15, tw + 24, 30, 15) : g.rect(cx - tw / 2 - 12, b + F[1] - 15, tw + 24, 30); g.fill(); g.fillStyle = '#fff'; g.fillText(s1, cx - tw / 2, b + F[1] + 5);
      state();
    }
    const F_ = (w) => F(t().km, kmT(w), kmT(w * asp)) + ' ・ ' + F(t().cell, kmT(w * Math.max(1, asp) / n)); let sts = null;

    // ---------- the card ----------
    const withB = () => { const w = width() * Math.max(1, asp); return J && w <= 3.2 ? A.citiesIn(J, boxOf(frame())) : [] };
    function state() {
      const w = width(), c = withB(), li = LI(), here = J && w > 3.2 && w < 400 && A.citiesIn(J, [X, Y, X, Y].map((v, i) => v + (i < 2 ? -1e-7 : 1e-7))).length, b = $('atB'); b.hidden = !(c.length || here); if (c.length) b.innerHTML = VoxoBIcons.svg('city') + `<span>${F(t().bld, c.slice(0, 2).map(r => li === 1 || li === 4 ? r[0] : r[1]).join('・'))}</span>`; else if (here) b.innerHTML = VoxoBIcons.svg('city') + `<span>${t().zoom}</span>`; b.classList.toggle('yes', !!c.length); b.disabled = !!c.length;
      $('atCl').hidden = !cut; if (cut) $('atCl').querySelector('span').textContent = F(t().cut, cut[1 + li] || cut[1]);
      const e = Math.round(2 ** (exv / 5) * 10) / 10; $('atEv').textContent = '×' + e;
    }
    function seg(id, list, get, set) { const box = $(id); box.innerHTML = ''; list.forEach(([v, s, l]) => { const b = document.createElement('button'); b.innerHTML = s; if (l) b.setAttribute('aria-label', l); b.className = get() === v ? 'on' : ''; b.setAttribute('aria-pressed', get() === v); b.onclick = () => { set(v); seg(id, list, get, set); snd('click'); draw() }; box.appendChild(b) }) }
    function relabel() {
      const T = t(); $('ptAt').textContent = T.cat; $('atOp').querySelector('b').textContent = T.open; $('atOp').querySelector('small').textContent = T.openS; win.setAttribute('aria-label', T.title); $('atQ').placeholder = T.find; $('atQ').setAttribute('aria-label', T.find); cv.setAttribute('aria-label', T.map); $('atX').innerHTML = VoxoBIcons.svg('x'); $('atX').setAttribute('aria-label', T.close); $('atI').setAttribute('aria-label', T.in); $('atO').setAttribute('aria-label', T.out);
      $('atD').querySelector('summary').textContent = T.more; $('atNl').textContent = T.size; $('atAl').textContent = T.shape; $('atEl').textContent = T.ex; $('atE').setAttribute('aria-label', T.ex); $('atGo').textContent = T.make; $('atNo').textContent = T.priv;
      seg('atSt', Object.entries(T.st), () => st, v => { st = v }); seg('atN', [64, 96, 128, 192].map(v => [v, v]), () => n, v => { n = v }); const sh = (w, h) => `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><rect x="${12 - w / 2}" y="${12 - h / 2}" width="${w}" height="${h}" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`; seg('atA', [[1, sh(14, 14), '1:1'], [.6, sh(18, 11), '5:3'], [1.6, sh(11, 18), '3:5']], () => asp > 1.2 ? 1.6 : asp < .85 ? .6 : 1, v => { const s = frame().s; asp = v; K = size()[0] / s; clampView() });
      for (const id of ['atPs', 'atQk']) { const box = $(id); box.innerHTML = ''; Object.keys(PLACES).forEach((p, i) => { if (id === 'atQk' && i > 7) return; const b = document.createElement('button'); b.className = 'atp'; b.dataset.place = p; b.innerHTML = `<span class="gi" style="--x:${i % 6};--y:${i / 6 | 0}"></span><span class="wn">${nameOf(p)}</span>`; b.onclick = () => { if (id === 'atPs') { choose(p); snd('click') } else quick(p, b) }; box.appendChild(b) }) }
      state();
    }
    const outline = (s) => names && names.a.find(r => r[1] === s);
    function choose(id) { pick = id; const [, , , , o = {}] = PLACES[id]; st = o.st || (st === 'night' ? 'nat' : st); cut = o.a ? outline(o.a) || null : null; $('atCut').checked = !!cut; if (cut) needStates(); show(frameOf(id), o.asp || (o.w ? .62 : 1)); relabel(); document.querySelectorAll('#atPs .atp').forEach(b => b.classList.toggle('on', b.dataset.place === id)) }
    const needStates = () => A.states().then(s => { sts = s.s; draw() }).catch(() => { });

    // ---------- finding a place by name ----------
    const plain = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 96)).replace(/[・\s'’.-]/g, ''); let hits = [], hi = -1, index = null;
    function buildIndex() { const li = LI(), I = []; Object.keys(PLACES).forEach(id => (PLACES[id][4] || {}).a || I.push({ k: PLACES[id][3].map(plain), n: nameOf(id), s: '', w: 5e6, id })); const add = (r, o, kind, w, sub, x) => { const k = []; for (let i = 0; i < 5; i++) if (r[o + i]) k.push(plain(r[o + i])); I.push({ k, n: r[o + li] || r[o], s: sub || t().kind[kind], w, kind, r, ...x }) }; for (const r of names.a) add(r, 1, r[0], r[0] === 'c' ? 4e6 : 9e4 + (r[8] - r[6]) * 1000); for (const r of names.p) add(r, 0, 'p', r[7]); for (const r of J.c) I.push({ k: [plain(r[0]), plain(r[1]), plain(r[2] + r[0])], n: li === 1 || li === 4 ? r[2] + r[0] : (r[1] || r[0]), s: t().kind.b, w: 2e5, kind: 'b', r }); return I }
    function search() {
      const q = plain($('atQ').value); hits = []; hi = -1; if (q && names && J) { index = index || buildIndex(); for (const e of index) { let b = 0; for (const k of e.k) b = Math.max(b, k === q ? 3 : k.startsWith(q) ? 2 : q.length > 1 && k.includes(q) ? 1 : 0); if (b) hits.push([b * 1e8 + e.w, e]) } hits.sort((a, b) => b[0] - a[0]); hits = hits.slice(0, 8).map(h => h[1]) }
      const box = $('atR'); box.innerHTML = ''; hits.forEach((e, i) => { const b = document.createElement('button'); b.setAttribute('role', 'option'); b.id = 'atR' + i; const s = document.createElement('span'), m = document.createElement('small'); s.textContent = e.n; m.textContent = e.s; b.append(s, m); b.onclick = () => go(e); box.appendChild(b) }); if (q && !hits.length) { const p = document.createElement('p'); p.textContent = t().none; box.appendChild(p) } box.classList.toggle('on', !!q); $('atQ').setAttribute('aria-expanded', !!q);
    }
    function go(e) {
      $('atQ').value = ''; search(); $('atQ').blur(); if (e.id) return choose(e.id); const r = e.r; pick = null; cut = null; document.querySelectorAll('#atPs .on').forEach(b => b.classList.remove('on'));
      if (e.kind === 'c' || e.kind === 's') { let a = lon2X(r[6]), b = lon2X(r[8]); const c = lat2Y(cl(r[9], -84, 84)), d = lat2Y(cl(r[7], -84, 84)), w = Math.max(b - a, 1e-5), h = Math.max(d - c, 1e-5); cut = r; $('atCut').checked = true; needStates(); const q = cl(h / w, .6, 1.6), as = q > 1.2 ? 1.6 : q < .85 ? .6 : 1; show({ X: (a + b) / 2, Y: (c + d) / 2, s: Math.max(w, h / as) * 1.08 }, as) }
      else if (e.kind === 'p') { const X = lon2X(r[6]), Y = lat2Y(r[5]), b = A.citiesIn(J, [X - 1e-7, Y - 1e-7, X + 1e-7, Y + 1e-7]).length; show({ X, Y, s: sizeOf(b ? 1.2 : 36, r[5]) }, 1) }
      else show({ X: lon2X((r[3] + r[5]) / 2), Y: lat2Y((r[4] + r[6]) / 2), s: sizeOf(1.2, r[4]) }, 1);
      relabel();
    }

    // ---------- making it ----------
    const list = () => ready || (ready = A.load('places.json', 'json').catch(() => ({})));
    async function sheetFor(f, tick, stop, fine) {
      const M = await list(), km = kmOf(f.s, f.Y) * Math.max(1, f.asp), cs = J || (await A.cities()), c = km <= 3.2 ? A.citiesIn(cs, boxOf(f)) : [];
      for (const id of [pick, ...Object.keys(M)]) if (id && M[id] && A.near(f, M[id].bx) && (M[id].c ? km <= 3.2 : !c.length && f.s > (M[id].bx[2] - M[id].bx[0]) * .3)) { const S = await A.ready(id).catch(() => null); if (S) return S }
      return A.sheet(f, c.length ? Math.min(512, n * 3) : Math.round(n * (fine ? 1.5 : 1)), { city: c.length ? c : null, tick, stop });
    }
    async function build(f, o, tick = () => { }, stop = () => false) { const S = await sheetFor(f, tick, stop, o.cut !== undefined && o.cut !== null); if (!S || stop()) return null; return voxels(S, f, { n, st, ex: 1, cut: null, ...o }) }
    async function make(name) {
      if (busy) { busy.off = true; busy = null; idle(); return } const job = busy = { off: false }, T = t(), f = frame(), go = $('atGo'); go.classList.add('busy'); go.innerHTML = `<span>${F(T.load, 0)}</span><small>${T.stop}</small>`;
      try { const r = await build(f, { n, st, ex: 2 ** (exv / 5), cut: cut && $('atCut').checked ? cut[10] : null }, (k, mb) => { if (busy !== job) return; go.style.setProperty('--p', k); go.innerHTML = `<span>${F(t().load, Math.round(k * 100))}${mb ? ' ・ ' + mb.toFixed(1) + ' MB' : ''}</span><small>${t().stop}</small>` }, () => job.off); if (job.off || !r) return; place(r); close(); if (matchMedia('(max-width: 900px)').matches) $('rp').classList.remove('on'); vxToast(F(t().made, name || (pick ? nameOf(pick) : cut ? cut[1 + LI()] || cut[1] : t().here))) }
      catch (e) { if (!job.off) { console.warn(e); vxToast(t().net) } } finally { if (busy === job) busy = null; idle() }
    }
    const idle = () => { const go = $('atGo'); go.classList.remove('busy'); go.style.removeProperty('--p'); go.textContent = t().make };
    function place(r) { const c = r.cam.slice(); if (viewAsp() < .85) c[2] *= 1.28; VoxoBWorlds.put({ ...r, cam: c }) }   // upright windows: step back until both sides are in
    async function quick(id, b) { if (b.classList.contains('busy')) return; b.classList.add('busy'); try { const [, , , , o = {}] = PLACES[id]; let c = null; if (o.a) { names = names || await A.load('names.json', 'json'); c = outline(o.a) } pick = id; const r = await build(frameOf(id), { n: 128, st: o.st || 'nat', cut: c ? c[10] : null }); place(r); vxToast(F(t().made, nameOf(id))); if (matchMedia('(max-width: 900px)').matches) $('rp').classList.remove('on') } catch (e) { console.warn(e); vxToast(t().net) } b.classList.remove('busy') }

    // ---------- opening, moving, closing ----------
    function measure() { vw = innerWidth; vh = innerHeight; const d = Math.min(2, devicePixelRatio || 1), s = frame().s; cv.width = vw * d; cv.height = vh * d; const c = $('atP').getBoundingClientRect(); free = wide.matches ? { x: 0, y: 0, w: c.left, h: vh } : { x: 0, y: 62, w: vw, h: Math.max(120, c.top - 62) }; K = size()[0] / s; clampView(); draw() }
    async function open(id) {
      if (on) return; from = document.activeElement; on = true; win.classList.add('on'); document.body.classList.add('atlas'); if (id) pick = null; relabel(); const c = $('atP').getBoundingClientRect(); vw = innerWidth; vh = innerHeight; free = wide.matches ? { x: 0, y: 0, w: c.left, h: vh } : { x: 0, y: 62, w: vw, h: Math.max(120, c.top - 62) }; if (!pick) { choose(id || 'fuji') } measure(); cv.focus({ preventScroll: true });
      try { [names, J] = await Promise.all([A.load('names.json', 'json'), A.cities()]); if (pick && PLACES[pick][4] && PLACES[pick][4].a && !cut) choose(pick); draw() } catch (e) { vxToast(t().net) }
    }
    function close() { if (!on) return; on = false; if (busy) { busy.off = true; busy = null; idle() } win.classList.remove('on'); document.body.classList.remove('atlas'); if (from && from.focus) from.focus({ preventScroll: true }) }
    const moved = () => { if (pick) { pick = null; document.querySelectorAll('#atPs .on').forEach(b => b.classList.remove('on')) } };
    function zoomAt(k, px = free.x + free.w / 2, py = free.y + free.h / 2) { const cx = free.x + free.w / 2, cy = free.y + free.h / 2, a = X + (px - cx) / K, b = Y + (py - cy) / K; K *= k; const F = size(); K = cl(K, Math.max(F[0], 180), F[0] / sizeOf(.35, Y2lat(Y))); X = a - (px - cx) / K; Y = b - (py - cy) / K; moved(); clampView(); draw() }
    const P = new Map(); let pin = 0, tap = 0;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pin = 0; $('atQ').blur(); $('atR').classList.remove('on') });
    cv.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const q = [e.clientX, e.clientY]; if (P.size === 1) { if (q[0] === p[0] && q[1] === p[1]) return; X -= (q[0] - p[0]) / K; Y -= (q[1] - p[1]) / K; moved(); clampView() } P.set(e.pointerId, q); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pin) { X -= (m[0] - pin[1][0]) / K; Y -= (m[1] - pin[1][1]) / K; zoomAt(d / pin[0], m[0], m[1]) } pin = [d, m] } draw() });
    const up = (e) => { P.delete(e.pointerId); pin = 0 }; cv.addEventListener('pointerup', e => { up(e); if (e.pointerType === 'touch') { const n = performance.now(); if (n - tap < 280) zoomAt(2, e.clientX, e.clientY); tap = n } }); cv.addEventListener('pointercancel', up); cv.addEventListener('dblclick', e => zoomAt(2, e.clientX, e.clientY));
    cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-cl(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * .0022), e.clientX, e.clientY) }, { passive: false });
    win.addEventListener('keydown', e => { e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Tab') { const f = [...win.querySelectorAll('canvas, input, button, summary')].filter(b => !b.disabled && b.getClientRects().length), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() } return }
      if (e.key === 'Escape') { if ($('atR').classList.contains('on')) { $('atQ').value = ''; search(); return } close(); return } if (e.target === $('atQ')) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!hits.length) return; hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; [...$('atR').children].forEach((b, i) => { b.classList.toggle('on', i === hi); b.setAttribute('aria-selected', i === hi) }); $('atQ').setAttribute('aria-activedescendant', 'atR' + hi) } else if (e.key === 'Enter' && hits.length) go(hits[Math.max(0, hi)]); return } if (e.target !== cv) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); X += d[0] * fit() * .12 / K; Y += d[1] * fit() * .12 / K; moved(); clampView(); draw() } else if (e.key === '+' || e.key === '=' || e.key === ';') zoomAt(1.4); else if (e.key === '-') zoomAt(1 / 1.4); else if (e.key === 'Enter') make() });
    $('atQ').addEventListener('input', search); $('atX').onclick = close; $('atI').onclick = () => zoomAt(1.6); $('atO').onclick = () => zoomAt(1 / 1.6); $('atGo').onclick = () => make(); $('atCut').onchange = draw; $('atE').oninput = () => { exv = +$('atE').value; state() }; $('atB').onclick = () => { show({ X, Y, s: sizeOf(1.2, Y2lat(Y)) }, 1); moved(); relabel() }; $('atD').addEventListener('toggle', () => { if (on) measure() }); addEventListener('resize', () => { if (on) measure() }); if (window.ResizeObserver) new ResizeObserver(() => { if (on) measure() }).observe($('atP'));

    // its own section on the Make tab, right under the dioramas
    const ps = document.createElement('div'); ps.className = 'ps'; ps.innerHTML = '<div class="pt" id="ptAt"></div><button class="atopen" id="atOp"><span class="gi"></span><span class="tx"><b></b><small></small></span></button><div class="atqk" id="atQk"></div>'; $('ptWd').closest('.ps').after(ps); $('atOp').onclick = () => { snd('click'); open() };
    const _sl = setLang; setLang = function (l) { _sl(l); index = null; relabel(); draw() }; relabel();
    window.VoxoBAtlas = { open, close, build, place, quick, frameOf, ids: Object.keys(PLACES), places: PLACES, show: (f, a) => { moved(); cut = null; show(f, a) }, get state() { return { X, Y, K, asp, n, st, pick, cut, on, km: width(), busy: !!busy } }, set: (o) => { if (o.n) n = o.n; if (o.st) st = o.st; relabel() }, sheet: A.sheet, voxels, credit };
  })();
  // the credit line over the picture
  (() => {
    const b = document.createElement('button'); b.id = 'crd'; b.hidden = true; $('v3').appendChild(b); b.onclick = () => $('abtM').classList.add('on');
    function sync() { const c = creditOf(); b.hidden = !c; if (c && b.textContent !== c.short) { b.textContent = c.short; b.setAttribute('aria-label', c.short) } $('abtNow').textContent = c ? '▸ ' + c.full : '' }
    const _u = uCnt; uCnt = function () { _u(); sync() }; sync();
  })();
