  // ===== VoxoB Worlds: whole scenes at one press =====
  // Each world builds a small landscape on a canvas of its own size, with its own hour of the day and its own lamps, and is
  // different every time. Like a conversion it replaces the project in one undo step.
  (() => {
    const L = {
      en: { cat: '🌍 Worlds', hint: 'A whole scene in one press, different every time. Ctrl+Z brings your model back.', n: { shrine: 'Shrine isle', keep: 'Castle hill', neon: 'Neon city', volcano: 'Volcano', cabin: 'Winter cabin', skyisle: 'Sky island' } },
      ja: { cat: '🌍 ジオラマ', hint: '1回押すだけで景色がまるごと。毎回ちがう形になります。元の作品は Ctrl+Z で戻ります。', n: { shrine: '神社の島', keep: '丘の城', neon: 'ネオン街', volcano: '火山島', cabin: '雪の山小屋', skyisle: '空の島' } },
    };
    Object.keys(I18N).forEach(l => { if (I18N[l].WD) L[l] = I18N[l].WD });
    const t = () => L[lang] || L.en;
    const R = () => Math.random(), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = (a) => a[Math.floor(R() * a.length)];

    // a scene under construction
    function scene(w, h, d) {
      const v = {}, seed = R() * 1000;
      const S = {
        w, h, d, v, glow: new Set(),
        put(x, y, z, c, a = 255) { x = Math.round(x); y = Math.round(y); z = Math.round(z); if (x < 0 || y < 0 || z < 0 || x >= w || y >= h || z >= d) return; v[x + ',' + y + ',' + z] = { c, a } },
        cut(x, y, z) { delete v[Math.round(x) + ',' + Math.round(y) + ',' + Math.round(z)] },
        at: (x, y, z) => v[x + ',' + y + ',' + z],
        lamp(x, y, z, c) { S.glow.add(c); S.put(x, y, z, c) },
        box(x0, y0, z0, x1, y1, z1, c) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) S.put(x, y, z, typeof c === 'function' ? c(x, y, z) : c) },
        ball(cx, cy, cz, r, c, sq = 1, keep = false) { for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let y = Math.floor(cy - r * sq); y <= cy + r * sq; y++) for (let z = Math.floor(cz - r); z <= cz + r; z++) { const q = Math.hypot(x - cx, (y - cy) / sq, z - cz) / r; if (q > 1 || (q > .82 && R() < .35)) continue; if (keep && S.at(x, y, z)) continue; S.put(x, y, z, typeof c === 'function' ? c(x, y, z, q) : c) } },
        noise(x, z, f) { const g = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + seed) * 43758.5453; return s - Math.floor(s) }; x *= f; z *= f; const i = Math.floor(x), j = Math.floor(z); let u = x - i, w2 = z - j; u = u * u * (3 - 2 * u); w2 = w2 * w2 * (3 - 2 * w2); return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - w2) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * w2 },
        fbm(x, z, f) { return S.noise(x, z, f) * .55 + S.noise(x + 31, z + 17, f * 2.1) * .3 + S.noise(x + 7, z + 53, f * 4.3) * .15 },
        top(x, z, solid = true) { x = Math.round(x); z = Math.round(z); for (let y = h - 1; y >= 0; y--) { const q = S.at(x, y, z); if (q && (!solid || q.a === 255)) return y } return -1 },
      };
      return S;
    }
    const shades = (list) => (x, y, z) => list[Math.abs((x * 7 + y * 13 + z * 5 + ((x * z) >> 2)) % list.length)];
    const GRASS = ['#6fae4b', '#66a545', '#78b653', '#5f9c40'], STONE = ['#cdc6b6', '#c3bbaa', '#d6cfc0', '#bab2a1'], ROCK = ['#8c8a84', '#7d7b76', '#99968f', '#6f6d69'], SNOW = ['#eef4fb', '#e4edf7', '#f6f9fd'];

    // ---------- plants, houses ----------
    function roundTree(S, x, z, r, leaf, trunk = '#6b4a30') { const y = S.top(x, z); if (y < 0) return; const h = Math.round(r * 1.4 + R() * 2); for (let i = 1; i <= h; i++) S.put(x + (i > h / 2 && r > 3 ? 1 : 0), y + i, z, trunk); S.ball(x, y + h + r * .55, z, r, () => pick(leaf), .82); S.ball(x + (R() - .5) * r, y + h + r * 1.1, z + (R() - .5) * r, r * .66, () => pick(leaf), .85) }
    function pine(S, x, z, h, snow) { const y = S.top(x, z); if (y < 0) return; S.put(x, y + 1, z, '#5a3f2a'); S.put(x, y + 2, z, '#5a3f2a'); const n = h - 2; for (let i = 0; i < n; i++) { const r = Math.max(0, (n - i) / n * h * .34 * (i % 3 === 0 ? 1.1 : i % 3 === 1 ? .8 : .55)); for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (Math.hypot(a, b) <= r + .2) S.put(x + a, y + 3 + i, z + b, snow && (i % 3 === 0 || i === n - 1) && R() < .8 ? pick(SNOW) : pick(['#2f6b46', '#2a6140', '#37784f'])) } S.put(x, y + 3 + n, z, snow ? '#f6f9fd' : '#37784f') }
    function palm(S, x, z) { const y = S.top(x, z), h = ri(6, 8), dx = pick([-1, 1]); let px = x; for (let i = 1; i <= h; i++) { if (i === 4 || i === 6) px += dx; S.put(px, y + i, z, i % 2 ? '#8b6a45' : '#7a5b3a') } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) for (let i = 1; i <= 4; i++) S.put(px + a * i * (a && b ? .75 : 1), y + h + 1 - (i > 2 ? i - 2 : 0), z + b * i * (a && b ? .75 : 1), pick(['#3f9a4a', '#4aa956'])); S.put(px, y + h + 1, z, '#4aa956'); S.put(px + 1, y + h, z, '#6b4326') }
    function cottage(S, x, z, w, d, wall, roof, lit = .7) {
      const y = S.top(x, z) + 1; if (y < 1) return; const hw = 4; S.box(x - w, y - 2, z - d, x + w, y - 1, z + d, '#9a8f80');
      for (let a = -w; a <= w; a++) for (let b = -d; b <= d; b++) for (let j = 0; j < hw; j++) if (Math.abs(a) === w || Math.abs(b) === d) S.put(x + a, y + j, z + b, (Math.abs(a) === w && Math.abs(b) === d) || j === hw - 1 ? '#7a5436' : wall);
      for (let i = 0; i <= d + 1; i++) for (let a = -w - 1; a <= w + 1; a++) for (const s of [-1, 1]) { S.put(x + a, y + hw + i, z + s * (d + 1 - i), roof[i % roof.length]); if (Math.abs(a) <= w && i > 0) for (let q = 0; q < d + 1 - i; q++) if (Math.abs(a) === w) S.put(x + a, y + hw + i - 1, z + s * q, wall) }
      S.put(x, y, z + d, '#5a3a26'); S.put(x, y + 1, z + d, '#5a3a26'); const win = R() < lit ? '#ffd58a' : '#8fc7e6'; for (const a of [-w + 1, w - 1]) if (Math.abs(a) > 0) win === '#ffd58a' ? S.lamp(x + a, y + 1, z + d, win) : S.put(x + a, y + 1, z + d, win); win === '#ffd58a' ? S.lamp(x + w, y + 1, z, win) : S.put(x + w, y + 1, z, win);
      for (let i = 0; i < 4; i++) S.put(x - w + 1, y + hw + 1 + i, z - 1, '#8d6a5a');
    }
    // a hipped roof with lifted corners
    function hipRoof(S, cx, y, cz, rx, rz, c, ridge) { let py = y; for (let i = 0; i <= rz; i++) { const xr = rx - Math.min(i, 3) - (i > 3 ? (i - 3) * .4 : 0) | 0, zr = rz - i, yy = y + Math.round(i * .55 + i * i * .045); for (let j = Math.min(py, yy); j <= yy; j++) { for (let a = -xr; a <= xr; a++) for (const s of [-1, 1]) S.put(cx + a, j, cz + s * zr, c); for (let b = -zr; b <= zr; b++) for (const s of [-1, 1]) S.put(cx + s * xr, j, cz + b, c) } py = yy; if (i === 0) for (const a of [-1, 1]) for (const b of [-1, 1]) { S.put(cx + a * (rx + 1), y + 1, cz + b * (rz + 1), ridge); S.put(cx + a * rx, y + 1, cz + b * rz, ridge) } if (i === rz) for (let a = -xr - 1; a <= xr + 1; a++) S.put(cx + a, yy + 1, cz, Math.abs(a) > xr ? '#e2b44a' : ridge) } return py + 1 }

    // ---------- the worlds ----------
    const WORLDS = {
      shrine() {
        const S = scene(60, 44, 60), c = 29.5, PINK = ['#f7b9ce', '#f3a0bf', '#ffd5e2', '#ee8cb0', '#fbc6d7'];
        for (let x = 0; x < 60; x++) for (let z = 0; z < 60; z++) { const r = Math.hypot(x - c, z - c); if (r > 29.3) continue; const rr = r + (S.fbm(x, z, .13) - .5) * 9, flat = Math.hypot((x - 29.5) / 1.35, z - 20) < 11.5; let h = rr > 23.5 ? 0 : 2 + Math.round(Math.min(5, (23.5 - rr) * .55)); if (flat && h > 3) h = 7;
          S.put(x, 0, z, rr < 26 ? '#d9c48f' : r > 27.5 ? '#2f7d9b' : '#6fb0b5'); if (!h) { S.put(x, 1, z, '#4fb3cf', 150); continue }
          for (let y = 1; y <= h; y++) S.put(x, y, z, y === h ? (h <= 2 ? pick(['#e2cf9b', '#d8c48c']) : pick(GRASS)) : y > h - 2 ? '#8b6a49' : pick(ROCK)) }
        // the approach climbs by one step at most and is level from side to side, so it can always be walked
        { const h = []; for (let z = 56; z >= 26; z--) { h[z] = h[z + 1] || 0; for (let x = 27; x <= 32; x++) if (S.top(x, z) > 1) h[z] = Math.max(h[z], S.top(x, z)) } for (let z = 27; z < 57; z++) if (h[z]) h[z] = Math.max(h[z], h[z - 1] - 1); for (let z = 26; z < 57; z++) for (let x = 27; x <= 32; x++) for (let y = S.top(x, z) + 1; y <= h[z]; y++) S.put(x, y, z, pick(ROCK)) }
        for (let z = 26; z < 57; z++) for (let x = 27; x <= 32; x++) { const y = S.top(x, z); if (y > 0) S.put(x, y, z, x === 27 || x === 32 ? '#aaa498' : pick(['#d2ccbe', '#c6bfb0', '#dbd5c8'])) }
        // torii
        const tz = 48, ty = S.top(29, tz) + 1; for (const x of [23, 35]) { S.box(x, ty - 4, tz, x + 1, ty + 9, tz + 1, '#d8432c'); S.box(x - 1, ty - 4, tz - 1, x + 2, ty, tz + 2, '#33333b') } S.box(22, ty + 6, tz, 37, ty + 6, tz + 1, '#d8432c'); S.box(20, ty + 9, tz, 39, ty + 10, tz + 1, '#d8432c'); S.box(19, ty + 11, tz - 1, 40, ty + 11, tz + 2, '#2c2c34'); for (const x of [18, 19, 40, 41]) S.box(x, ty + 12, tz - 1, x, ty + 12, tz + 2, '#2c2c34'); S.box(29, ty + 7, tz, 30, ty + 8, tz + 1, '#e2b44a');
        // hall
        const hy = 8; S.box(18, hy, 13, 41, hy, 27, (x, y, z) => pick(['#cfc8ba', '#c4bdaf'])); S.box(26, hy, 28, 33, hy, 28, '#c4bdaf'); S.box(20, hy + 1, 15, 39, hy + 1, 25, '#8a5f3c');
        for (let x = 20; x <= 39; x++) for (let y = hy + 2; y <= hy + 7; y++) for (const z of [15, 25]) { const p = (x - 20) % 4 === 0 || x === 39; if (p) S.put(x, y, z, '#cf3f2a'); else if (z === 25 && y >= hy + 2 && y <= hy + 5) (x + y) % 2 && y < hy + 5 ? S.lamp(x, y, z - 1, '#ffdf9e') : S.put(x, y, z - 1, '#7a4a2a'); else S.put(x, y, z === 25 ? 24 : z, '#f3ede0') }
        for (let z = 16; z < 25; z++) for (let y = hy + 2; y <= hy + 7; y++) for (const x of [20, 39]) S.put(x, y, z, (z - 15) % 4 === 0 ? '#cf3f2a' : '#f3ede0'); S.box(19, hy + 8, 14, 40, hy + 8, 26, '#b83827'); hipRoof(S, 29.5, hy + 9, 20, 14, 9, '#46565f', '#2f3b42');
        // lanterns, trees, petals
        const lantern = (x, z) => { const y = S.top(x, z); if (y < 2) return; S.put(x, y + 1, z, '#a8a399'); S.put(x, y + 2, z, '#a8a399'); S.lamp(x, y + 3, z, '#ffc55e'); S.put(x, y + 4, z, '#8b867d') }; for (const z of [31, 36, 41, 52]) { lantern(25, z); lantern(34, z) }
        for (const [x, z, r] of [[12, 28, 5.6], [47, 27, 4.6], [11, 16, 4.6], [48, 14, 4.8], [15, 40, 5], [44, 39, 3.4]]) roundTree(S, x + ri(-1, 1), z + ri(-1, 1), r, PINK, '#5b4437'); for (const [x, z] of [[24, 8], [35, 7], [15, 9]]) pine(S, x, z, ri(9, 12));
        for (let i = 0; i < 90; i++) { const x = ri(6, 53), z = ri(6, 53), y = S.top(x, z), q = S.at(x, y, z); if (q && GRASS.includes(q.c)) S.put(x, y, z, pick(PINK)) } for (let i = 0; i < 9; i++) { const a = R() * 7, r = 24 + R() * 3; S.ball(c + Math.cos(a) * r, 1, c + Math.sin(a) * r, 1 + R() * 1.4, () => pick(ROCK)) }
        return { S, t: 17.75, cam: [.98, 1.14, 1.5, .24], spot: [30, 45.5, 0, .1] };
      },
      keep() {
        const S = scene(64, 60, 64), c = 31.5, stone = shades(STONE), blue = ['#3f64a8', '#36589a', '#4a70b4'];
        for (let x = 0; x < 64; x++) for (let z = 0; z < 64; z++) { const r = Math.hypot(x - c, z - c); if (r > 31.3) continue; const n = S.fbm(x, z, .11), rr = r + (n - .5) * 8, moat = Math.abs(rr - 21.5) < 1.9 && !(Math.abs(x - 32) < 3 && z > c);
          let h = rr < 15 ? 13 : rr < 21 ? 4 + Math.round((21 - rr) * 1.4 + n * 3) : 4 + Math.round(n * 2.4); h = Math.min(h, 13); if (Math.abs(x - 32) <= 2 && z > 44) h = 5; if (moat) h = 2;
          for (let y = 0; y <= h; y++) S.put(x, y, z, y === h ? (moat ? '#5a7a78' : rr >= 15 && rr < 19.5 ? pick(ROCK) : pick(GRASS)) : y > h - 2 && rr > 19 ? '#8b6a49' : pick(ROCK)); if (moat) for (let y = 3; y <= 4; y++) S.put(x, y, z, '#58b7d6', 150) }
        for (let z = 45; z < 64; z++) for (let x = 30; x <= 33; x++) { const y = S.top(x, z); if (y > 0) S.put(x, y, z, pick(['#c7b48e', '#bba77f'])) }
        for (let i = 0; i <= 8; i++) S.box(30, 5, 46 - i, 33, Math.min(13, 5 + i), 46 - i, pick(STONE));   // the stair up the crag
        const wall = (x0, z0, x1, z1, h) => { S.box(Math.min(x0, x1), 12, Math.min(z0, z1), Math.max(x0, x1), 14 + h, Math.max(z0, z1), stone); for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) if ((x + z) % 3 && (x === x0 || x === x1 || z === z0 || z === z1)) S.put(x, 15 + h, z, stone(x, 0, z)) };
        const tower = (x, z, r, h, lit) => { for (let y = 10; y <= 14 + h; y++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const q = Math.hypot(a, b); if (q <= r + .3 && q > r - 1.2) S.put(x + a, y, z + b, stone(x + a, y, z + b)) } for (let a = -r - 1; a <= r + 1; a++) for (let b = -r - 1; b <= r + 1; b++) if (Math.hypot(a, b) <= r + 1.3) S.put(x + a, 15 + h, z + b, '#a89f8d');
          const n = Math.round(r * 2.6 + 2); for (let i = 0; i <= n; i++) { const q = (r + 1.2) * (1 - i / n); for (let a = -r - 1; a <= r + 1; a++) for (let b = -r - 1; b <= r + 1; b++) if (Math.hypot(a, b) <= q + .2) S.put(x + a, 16 + h + i, z + b, blue[(i >> 1) % 3]) } S.put(x, 17 + h + n, z, '#e8c35a');
          for (let y = 18; y < 13 + h; y += 5) for (const [a, b] of [[r, 0], [0, r]]) lit ? S.lamp(x + a, y, z + b, '#ffd27d') : S.put(x + a, y, z + b, '#3a3f4e'); return 18 + h + n };
        wall(21, 21, 42, 22, 5); wall(21, 41, 42, 42, 5); wall(21, 21, 22, 42, 5); wall(41, 21, 42, 42, 5); S.box(23, 13, 23, 40, 13, 40, () => pick(['#bcae90', '#b0a283']));
        for (let x = 30; x <= 33; x++) for (let y = 14; y <= 17; y++) for (let z = 41; z <= 42; z++) S.cut(x, y, z); S.box(29, 14, 42, 29, 18, 43, '#8d7f69'); S.box(34, 14, 42, 34, 18, 43, '#8d7f69'); S.box(29, 18, 42, 34, 19, 43, '#8d7f69'); for (const x of [28, 35]) S.lamp(x, 17, 43, '#ffb347');
        S.box(26, 14, 25, 37, 27, 35, (x, y, z) => stone(x, y, z)); for (let x = 25; x <= 38; x++) for (let z = 24; z <= 36; z++) if (x === 25 || x === 38 || z === 24 || z === 36) { S.put(x, 27, z, '#a89f8d'); if ((x + z) % 2) S.put(x, 28, z, stone(x, 1, z)) } for (const x of [28, 31, 32, 35]) for (const y of [18, 23]) { S.lamp(x, y, 35, '#ffd27d'); S.put(x, y + 1, 35, '#5a4a3a') } for (const z of [27, 30, 33]) for (const y of [18, 23]) S.lamp(37, y, z, '#ffd27d');
        for (const [x, z] of [[21, 21], [42, 21], [21, 42], [42, 42]]) tower(x, z, 3, 9 + ri(0, 3), R() < .7); const ty = tower(31, 29, 3, 21 + ri(0, 3), true); for (let i = 0; i < 4; i++) S.put(31, ty + i, 29, '#d8d8d8'); for (let i = 1; i <= 4; i++) for (let j = 2; j <= 3; j++) S.put(31 + i, ty + j, 29, '#d8432c');
        for (const [x, z, ro] of [[14, 48, ['#c8553d', '#b84a34']], [22, 55, ['#d08a3e', '#c07c34']], [45, 53, ['#c8553d', '#b84a34']], [53, 42, ['#7a8f55', '#6d8149']], [9, 36, ['#d08a3e', '#c07c34']]]) cottage(S, x, z, 3, 2, '#efe3c8', ro);
        for (let i = 0, n = 0; i < 260 && n < 34; i++) { const a = R() * Math.PI * 2, r = 24 + R() * 6, x = Math.round(c + Math.cos(a) * r), z = Math.round(c + Math.sin(a) * r), y = S.top(x, z), q = S.at(x, y, z); if (!q || !GRASS.includes(q.c) || (Math.abs(x - 32) < 5 && z > 40)) continue; n++; R() < .5 ? pine(S, x, z, ri(7, 11)) : roundTree(S, x, z, 2 + R() * 1.2, ['#5d9a45', '#6fae4b', '#528c3c', '#7fbb58']) }
        return { S, t: 9.2, cam: [1.05, 1.2, 1.55, .36] };
      },
      neon() {
        const S = scene(64, 64, 64), NE = ['#ff3fa4', '#21e6ff', '#b45cff', '#ffe14a', '#4dff9a'], WIN = ['#ffd98a', '#ffe9bd', '#9fe6ff'];
        for (let x = 0; x < 64; x++) for (let z = 0; z < 64; z++) { S.put(x, 0, z, '#20242f'); const rx = x % 21, rz = z % 21, road = rx < 6 || rz < 6; S.put(x, 1, z, road ? ((rx === 2 && rz >= 6 && z % 4 < 2) || (rz === 2 && rx >= 6 && x % 4 < 2) ? '#c9ccd6' : (rx < 6 && rz < 6 && (rx + rz) % 2 === 0 && (rx === 0 || rz === 0 || rx === 5 || rz === 5)) ? '#9aa0b0' : pick(['#2a2e3b', '#282c38', '#2c303d'])) : '#4a4f60'); if (!road) S.put(x, 2, z, (x + z) % 2 ? '#5a6074' : '#555b6e') }
        const BC = [['#33395a', '#2b3050'], ['#453a5e', '#3b3152'], ['#28475a', '#223d4e'], ['#50404f', '#463745'], ['#3a4150', '#323846']];
        for (let bx = 0; bx < 3; bx++) for (let bz = 0; bz < 3; bz++) { const x0 = bx * 21 + 7, z0 = bz * 21 + 7, lots = R() < .45 ? [[0, 0, 12, 12]] : R() < .5 ? [[0, 0, 5, 12], [7, 0, 12, 12]] : [[0, 0, 12, 5], [0, 7, 5, 12], [7, 7, 12, 12]];
          for (const [a, b, c, d] of lots) { const back = 2 - (bx + bz) / 2, h = Math.round(9 + back * 13 + R() * 14), [c1, c2] = pick(BC), X0 = x0 + a, X1 = x0 + c, Z0 = z0 + b, Z1 = z0 + d, style = ri(0, 2), lit = .35 + R() * .3;
            for (let y = 3; y < 3 + h; y++) for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) { if (x > X0 && x < X1 && z > Z0 && z < Z1 && y < 2 + h) continue; const u = x === X0 || x === X1 ? z - Z0 : x - X0, corner = (x === X0 || x === X1) && (z === Z0 || z === Z1), fl = (y - 3) % 4, win = !corner && fl > 0 && fl < 3 && y < 1 + h && (style === 0 ? u % 2 === 1 : style === 1 ? u % 3 !== 0 : true); const key = ((x === X0 || x === X1 ? 1 : 2) * 31 + (u >> (style === 1 ? 2 : 1)) * 17 + ((y - 3) >> 2) * 53 + bx * 7 + bz * 11 + a) % 97 / 97;
              if (win && key < lit) S.lamp(x, y, z, WIN[Math.floor(key * 1000) % 3]); else S.put(x, y, z, win ? '#1d2438' : fl === 0 ? c2 : c1) }
            const tp = 3 + h; S.box(X0, tp, Z0, X1, tp, Z1, (x, y, z) => x === X0 || x === X1 || z === Z0 || z === Z1 ? c1 : '#262a38'); S.box(X0 + 1, tp + 1, Z0 + 1, X0 + 3, tp + 2, Z0 + 3, '#6a7084'); if (h > 24) { for (let i = 1; i < 7; i++) S.put(X1 - 1, tp + i, Z1 - 1, '#8a90a4'); S.lamp(X1 - 1, tp + 7, Z1 - 1, '#ff4040') }
            // signs: shop fronts, upright boards, a big screen
            const n1 = pick(NE), n2 = pick(NE); if (R() < .85) for (let z = Z0 + 1; z < Z1; z++) S.lamp(X1 + 1, 6, z, n1); if (R() < .85) for (let x = X0 + 1; x < X1; x++) S.lamp(x, 6, Z1 + 1, n2);
            if (h > 13) { const y0 = ri(8, Math.max(8, h - 11)), len = ri(6, 9), n3 = pick(NE); for (let y = y0; y < y0 + len; y++) { S.put(X1 + 1, y, Z1 - 1, '#171a26'); (y - y0) % 3 === 1 ? S.put(X1 + 2, y, Z1 - 1, '#171a26') : S.lamp(X1 + 2, y, Z1 - 1, n3); S.lamp(X1 + 3, y, Z1 - 1, n3) } }
            if (h > 18 && R() < .6 && X1 - X0 > 4) { const y0 = ri(10, h - 7), g1 = pick(NE), g2 = pick(NE); for (let x = X0 + 1; x < X1; x++) for (let y = y0; y < y0 + 5; y++) { const e = x === X0 + 1 || x === X1 - 1 || y === y0 || y === y0 + 4; S.put(x, y, Z1 + 1, '#171a26'); if (!e) S.lamp(x, y, Z1 + 1, Math.sin(x * .9) + Math.cos(y * 1.3) > .1 ? g1 : g2) } }
          } }
        // an elevated line with a train
        for (let x = 0; x < 64; x++) { S.box(x, 15, 43, x, 15, 46, '#4b5166'); S.put(x, 16, 43, '#6b7288'); S.put(x, 16, 46, '#6b7288') } for (let x = 3; x < 64; x += 12) S.box(x, 2, 44, x + 1, 14, 45, '#3d4357'); const tx = ri(4, 14); for (let k = 0; k < 3; k++) for (let x = tx + k * 13; x < tx + k * 13 + 12; x++) for (let y = 16; y <= 20; y++) for (let z = 43; z <= 46; z++) { const side = z === 43 || z === 46; if (y === 18 && side && x % 3) S.lamp(x, y, z, '#fff0c4'); else S.put(x, y, z, y === 17 ? '#21b6d8' : y === 20 ? '#aeb6c8' : '#e6eaf2') }
        for (let i = 0; i < 16; i++) { const along = R() < .5, lane = pick([1, 4]), k = pick([0, 21, 42]), p = ri(2, 58), col = pick(['#d8432c', '#e8eaf0', '#2f6fd0', '#f0b429', '#30343f']); for (let u = 0; u < 4; u++) for (let v = 0; v < 2; v++) for (let y = 2; y < 4; y++) { if (y === 3 && (u === 0 || u === 3)) continue; const x = along ? p + u : k + lane + v - 1, z = along ? k + lane + v - 1 : p + u; S.put(x, y, z, y === 3 ? '#1b2230' : col) } for (let v = 0; v < 2; v++) { const f = lane === 1 ? 0 : 3; along ? (S.lamp(p + f, 2, k + lane + v - 1, '#fff6d8'), S.lamp(p + 3 - f, 2, k + lane + v - 1, '#ff4040')) : (S.lamp(k + lane + v - 1, 2, p + f, '#fff6d8'), S.lamp(k + lane + v - 1, 2, p + 3 - f, '#ff4040')) } }
        return { S, t: 21.5, cam: [.86, 1.14, 1.6, .3], spot: [44.5, 61.5, 0, .2] };
      },
      volcano() {
        const S = scene(64, 56, 64), cx = 31.5 + R() * 4 - 2, cz = 29.5, DK = ['#443a3c', '#3a3134', '#4f4446', '#332c2f'], hs = []; const HH = 29 + ri(0, 4);
        for (let x = 0; x < 64; x++) for (let z = 0; z < 64; z++) { const R0 = Math.hypot(x - 31.5, z - 31.5); if (R0 > 31.3) continue; const n = S.fbm(x, z, .1), r = Math.hypot(x - cx, z - cz) + (n - .5) * 7; let h = r > 27 ? 0 : r > 20 ? 2 + Math.round((27 - r) * .4) : 4 + Math.round(Math.pow((20 - r) / 20, 1.75) * HH + n * 2); const crater = Math.hypot(x - cx, z - cz) < 4.6; if (crater) h = Math.round(HH * .62) + 2;
          hs[x * 64 + z] = h; S.put(x, 0, z, r < 29 ? '#d9c48f' : R0 > 29 ? '#1f6f94' : '#58a7b4'); if (!h) { S.put(x, 1, z, '#3fa9cc', 150); continue }
          for (let y = 1; y <= h; y++) S.put(x, y, z, y < h - 2 ? pick(DK) : h <= 3 ? pick(['#e4d29d', '#dac78e']) : h < 9 + n * 5 ? (y === h ? pick(['#4f9a48', '#458d40', '#5aa652']) : '#6b5038') : pick(DK)); if (crater) S.lamp(x, h, z, R() < .55 ? '#ff7a1c' : '#ffb22e') }
        // lava finds its way down: from the rim to the sea along the lowest neighbour
        for (let k = 0; k < 5; k++) { const a = (k / 5 + R() * .1) * Math.PI * 2 + .5; let x = cx + Math.cos(a) * 5, z = cz + Math.sin(a) * 5, dx = Math.cos(a), dz = Math.sin(a); for (let i = 0; i < 44; i++) { const wob = Math.sin(i * .5 + k * 2) * .5; x += dx + -dz * wob * .6; z += dz + dx * wob * .6; const X = Math.round(x), Z = Math.round(z), y = S.top(X, Z); if (y < 2 || X < 1 || Z < 1 || X > 62 || Z > 62) break; const w = i < 12 ? 1 : 0; for (let p = -w; p <= w; p++) { const Y = S.top(X + p, Z); if (Y > 1) { S.lamp(X + p, Y, Z, i < 9 ? '#ffb22e' : R() < .7 ? '#ff7a1c' : '#ffb22e'); const Y2 = S.top(X + p, Z + 1); if (Y2 > 1 && Y2 >= Y) S.lamp(X + p, Y2, Z + 1, '#ff5a14') } } } }
        let py = HH + 1; for (let i = 0; i < 7; i++) { S.ball(cx + i * 1.7 + R() * 2, Math.min(52, py), cz - i * .6, 1.8 + i * .9, () => pick(['#8d8791', '#7c7681', '#a09aa4']), .7, true); py += 2.6 }
        for (const k in S.v) { const q = S.v[k]; if (['#8d8791', '#7c7681', '#a09aa4'].includes(q.c)) q.a = 120 }
        for (let i = 0, n = 0; i < 400 && n < 13; i++) { const x = ri(4, 59), z = ri(4, 59), h = hs[x * 64 + z]; if (h === 2 || h === 3) { const q = S.at(x, h, z); if (q && !S.glow.has(q.c)) { palm(S, x, z); n++ } } } for (let i = 0, n = 0; i < 400 && n < 26; i++) { const x = ri(4, 59), z = ri(4, 59), h = hs[x * 64 + z], q = S.at(x, h, z); if (q && ['#4f9a48', '#458d40', '#5aa652'].includes(q.c) && S.top(x, z) === h) { roundTree(S, x, z, 1.7 + R(), ['#3b7f3c', '#4a9446', '#357336']); n++ } }
        for (let i = 0; i < 7; i++) { const a = R() * 7; S.ball(31.5 + Math.cos(a) * 29, 1, 31.5 + Math.sin(a) * 29, 1 + R() * 1.6, () => pick(DK)) }
        return { S, t: 18.7, cam: [.95, 1.2, 1.6, .33] };
      },
      cabin() {
        const S = scene(60, 44, 60), c = 29.5; const hs = (x, z) => { const r = Math.hypot(x - c, z - c), n = S.fbm(x, z, .09); let h = 4 + Math.round(n * 4 + Math.max(0, (Math.hypot(x - 30, z - 34) - 17) * .28)); if (Math.hypot(x - 25, z - 26) < 11) h = 6; return r > 29.3 ? -1 : h };
        for (let x = 0; x < 60; x++) for (let z = 0; z < 60; z++) { const h = hs(x, z); if (h < 0) continue; const ice = Math.hypot((x - 43) / 1.3, z - 41) < 6.5 + S.noise(x, z, .3) * 2; const H2 = ice ? 5 : h; for (let y = 0; y <= H2; y++) S.put(x, y, z, y === H2 ? (ice ? pick(['#9fd3ec', '#aedcf1', '#93c9e6']) : pick(SNOW)) : y > H2 - 2 ? '#dfe8f3' : pick(['#6f6a68', '#7c7673'])) }
        const X0 = 18, X1 = 33, Z0 = 20, Z1 = 31, y0 = 7; S.box(X0 - 1, 6, Z0 - 1, X1 + 1, 6, Z1 + 4, '#6b4a30');
        for (let y = y0; y < y0 + 7; y++) for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) if (x === X0 || x === X1 || z === Z0 || z === Z1) S.put(x, y, z, (y + (x === X0 || x === X1 ? 1 : 0)) % 2 ? '#8d5d38' : '#7a4f2e'); for (const x of [X0, X1]) for (const z of [Z0, Z1]) S.box(x, y0, z, x, y0 + 7, z, '#5b3b23');
        for (let i = 0; i <= 8; i++) for (let x = X0 - 2; x <= X1 + 2; x++) for (const s of [-1, 1]) { const z = 25.5 + s * (8.5 - i), y = y0 + 6 + i; S.put(x, y, z, '#5a3a28'); if (y + 1 < S.h) S.put(x, y + 1, z, pick(SNOW)); if ((x === X0 || x === X1) && i > 0) for (let q = 0; q < 8 - i; q++) S.put(x, y, 25.5 + s * (q + .5), '#7a4f2e') }
        for (const x of [21, 22, 29, 30]) for (const y of [9, 10, 11]) S.lamp(x, y, Z1, '#ffcf78'); for (const z of [23, 24, 27, 28]) for (const y of [9, 10, 11]) S.lamp(X1, y, z, '#ffcf78'); S.box(25, 7, Z1, 26, 10, Z1, '#4a2f1c'); S.lamp(24, 11, Z1 + 1, '#ffb45a'); for (const z of [25, 26]) S.lamp(X1, 15, z, '#ffcf78');
        S.box(20, 14, 22, 22, 25, 23, () => pick(['#8d6f63', '#7f6358'])); S.box(20, 26, 22, 22, 26, 23, '#f6f9fd'); for (let i = 0; i < 5; i++) S.ball(21 - i * 1.1, 28 + i * 2.7, 22 - i * .8, 1.3 + i * .45, '#cfd6e2', .9, true); for (const k in S.v) if (S.v[k].c === '#cfd6e2') S.v[k].a = 110;
        for (let z = 32; z < 58; z++) for (let k = 0; k < 3; k++) { const x = Math.round(25 + Math.sin(z * .22) * 3 + k), y = S.top(x, z); if (y > 0 && y < 9) S.put(x, y, z, pick(['#c9bda9', '#bcb09c'])) }
        // the decorated tree, a fire, a snowman
        const bx = 40, bz = 25; pine(S, bx, bz, 17, true); const by = S.top(bx, bz); for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) S.lamp(bx + a, by + 2, bz + b, '#ffe26a'); S.lamp(bx, by + 1, bz, '#ffe26a'); S.lamp(bx, by + 3, bz, '#ffe26a');
        const BA = ['#ff4b4b', '#4bd0ff', '#ffd84b', '#6bff8f', '#ff7be0']; for (const k of Object.keys(S.v)) { const [x, y, z] = k.split(',').map(Number), q = S.v[k]; if (Math.hypot(x - bx, z - bz) < 7 && y > 8 && y < by && /^#(2f6b46|2a6140|37784f)$/.test(q.c) && (x * 3 + y * 5 + z * 7) % 11 === 0 && !(S.at(x + 1, y, z) && S.at(x, y, z + 1))) S.lamp(x, y, z, BA[(x + y + z) % 5]) }
        const fx = 37, fz = 40, fy = S.top(fx, fz); for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) S.put(fx + a, fy + 1, fz + b, '#5a3d28'); S.lamp(fx, fy + 1, fz, '#ff8a2a'); S.lamp(fx, fy + 2, fz, '#ffb22e'); S.box(fx - 4, fy + 1, fz - 1, fx - 4, fy + 1, fz + 2, '#6b4a30');
        const sx = 17, sz = 41, sy = S.top(sx, sz); S.ball(sx, sy + 2.5, sz, 2.9, '#ffffff'); S.ball(sx, sy + 6, sz, 2, '#ffffff'); S.put(sx + 1, sy + 7, sz + 2, '#222'); S.put(sx - 1, sy + 7, sz + 2, '#222'); S.put(sx, sy + 6, sz + 2, '#ff8a1f'); S.put(sx, sy + 6, sz + 3, '#ff8a1f'); S.box(sx - 1, sy + 4, sz - 1, sx + 1, sy + 4, sz + 2, '#d8432c'); S.box(sx - 2, sy + 8, sz - 2, sx + 2, sy + 8, sz + 2, '#2b2b33'); S.box(sx - 1, sy + 9, sz - 1, sx + 1, sy + 10, sz + 1, '#2b2b33');
        for (let i = 0, n = 0; i < 300 && n < 20; i++) { const x = ri(3, 56), z = ri(3, 56), r = Math.hypot(x - c, z - c); if (r > 27 || r < 15 || Math.hypot(x - 25, z - 27) < 14 || Math.hypot((x - 43) / 1.3, z - 41) < 9 || Math.abs(x - 26) < 6 && z > 30 || Math.hypot(x - bx, z - bz) < 9 || Math.hypot(x - sx, z - sz) < 8 || (x < 24 && z > 38) || (x + z > 78)) continue; pine(S, x, z, ri(9, 15), true); n++ }
        return { S, t: 20.2, cam: [1.02, 1.17, 1.5, .28] };
      },
      skyisle() {
        const S = scene(60, 64, 60), c = 29.5, Y = 30, hAt = (x, z) => { const r = Math.hypot(x - c, z - c) + (S.fbm(x, z, .12) - .5) * 9; return r > 22 ? null : [Y + Math.round(S.fbm(x + 9, z, .09) * 5 - 1 + Math.max(0, 6 - Math.hypot(x - 20, z - 20) * .5)), Y - 2 - Math.round(Math.pow(1 - r / 22, .8) * 19 + S.noise(x, z, .35) * 5)] };
        const stream = (x, z) => Math.abs(x - (34 + Math.sin(z * .18) * 4)) < 1.6 && z > 18;
        for (let x = 0; x < 60; x++) for (let z = 0; z < 60; z++) { const q = hAt(x, z); if (!q) continue; let [h, b] = q; const w = stream(x, z); if (w) h = Y; for (let y = Math.max(1, b); y <= h; y++) S.put(x, y, z, y === h ? (w ? '#d9c48f' : pick(GRASS)) : y > h - 3 ? pick(['#8b6a49', '#7f6042']) : pick(ROCK)); if (w) S.put(x, Y + 1, z, '#6fd0ee', 165) }
        // waterfall over the edge
        let zf = 59; while (zf > 0 && !hAt(Math.round(34 + Math.sin(zf * .18) * 4), zf)) zf--; const xf = Math.round(34 + Math.sin(zf * .18) * 4); for (let y = Y + 1; y >= 0; y--) for (let a = -1; a <= 1; a++) { S.put(xf + a, y, zf + 1, (y + a * 2) % 5 ? '#8fdcf4' : '#e6f8ff', 185); if (y < Y - 4) S.put(xf + a, y, zf + 2, (y * 2 + a) % 5 ? '#a8e6f8' : '#f0fbff', 130) }
        // windmill
        const mx = 21, mz = 22, my = S.top(mx, mz) + 1; for (let y = 0; y < 13; y++) { const r = 3.4 - y * .1; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const q = Math.hypot(a, b); if (q <= r && q > r - 1.2) S.put(mx + a, my + y - 1, mz + b, y % 5 === 4 ? '#c9a978' : '#f2ead8') } } for (let i = 0; i < 5; i++) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (Math.hypot(a, b) <= 3.6 - i * .8) S.put(mx + a, my + 12 + i, mz + b, i % 2 ? '#c8553d' : '#b84a34'); S.put(mx, my, mz + 3, '#5a3a26'); S.put(mx, my + 1, mz + 3, '#5a3a26'); S.lamp(mx, my + 6, mz + 3, '#ffd58a'); S.lamp(mx + 3, my + 4, mz, '#ffd58a');
        const hy = my + 10, hz = mz + 5; S.put(mx, hy, mz + 4, '#5a3a26'); S.put(mx, hy, hz, '#5a3a26'); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (let i = 1; i <= 8; i++) { S.put(mx + a * i, hy + b * i, hz, '#7a5436'); if (i > 2) S.put(mx + a * i - b * a * (b > 0 ? a : -a) * 1, hy + b * i, hz, '#fbf6ea'); if (i > 2) S.put(mx + a * i, hy + b * (i - 1), hz, '#fbf6ea') }
        cottage(S, 42, 24, 3, 2, '#efe3c8', ['#4f7fb8', '#4672a8']); for (const [x, z, r] of [[14, 32, 3.6], [44, 34, 3.2], [28, 13, 3.8], [26, 40, 2.6], [40, 14, 3]]) if (hAt(x, z)) roundTree(S, x, z, r, ['#6fae4b', '#5d9a45', '#86c25c', '#528c3c']); for (let i = 0; i < 46; i++) { const x = ri(8, 50), z = ri(8, 50), y = S.top(x, z), q = S.at(x, y, z); if (q && GRASS.includes(q.c)) S.put(x, y + 1, z, pick(['#ffd84b', '#ff7b9c', '#ffffff', '#c78bff'])) }
        // crystals below, islets around, clouds under
        for (let i = 0; i < 9; i++) { const x = ri(18, 41), z = ri(18, 41); let y = 0; while (y < Y && !S.at(x, y, z)) y++; if (y < Y) { const n = ri(2, 5), col = pick(['#6ff0ff', '#b48bff']); for (let k = 0; k < n; k++) { S.lamp(x, y - k, z, col); if (k < n - 2) { S.lamp(x + 1, y - k, z, col); S.lamp(x, y - k, z + 1, col) } } } }
        for (const [x, y, z, r] of [[6, 40, 44, 4], [53, 44, 40, 3.4], [50, 24, 10, 3]]) { for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const q = Math.hypot(a, b) + R() * .6; if (q > r) continue; const dep = Math.round((1 - q / r) * r * 1.5) + 1; for (let k = 0; k <= dep; k++) S.put(x + a, y - k, z + b, k === 0 ? pick(GRASS) : k === 1 ? '#8b6a49' : pick(ROCK)) } roundTree(S, x, z, 1.8, ['#f3a0bf', '#f7b9ce', '#ffd5e2']) }
        for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + R(), r = 20 + R() * 7, x = c + Math.cos(a) * r, z = c + Math.sin(a) * r, y = 6 + R() * 12; for (let k = 0; k < 3; k++) S.ball(x + (k - 1) * 3.2, y + (k === 1 ? .8 : 0), z + R() * 2, 2.6 + (k === 1 ? 1 : 0), '#ffffff', .55, true) } for (const k in S.v) if (S.v[k].c === '#ffffff' && S.v[k].a === 255 && +k.split(',')[1] < 20) S.v[k].a = 215;
        return { S, t: 14.6, cam: [1.1, 1.28, 1.74, .46] };
      },
    };

    let spot = null;   // where walking starts, as long as this world is the model on the canvas
    const world = (id, quiet) => put(WORLDS[id](), quiet);
    // r: { S: { w, h, d, v, glow }, t: the hour, cam, spot, credit } becomes the project
    function put(r, quiet) {
      const before = quiet ? null : takeSnap(), S = r.S; if (playing) togPlay();
      W = S.w; H = S.h; D = S.d; frames = [{ v: S.v, ws: false, cam: null }]; if (r.credit) frames[0].cr = r.credit; curFrame = 0; $('sW').value = W; $('sH').value = H; $('sD').value = D; $('scXx').value = $('scPx').value = W / 2; $('scYy').value = $('scPy').value = H / 2; $('scZz').value = $('scPz').value = D / 2; sIdx = 0;
      GLOW.clear(); S.glow.forEach(c => GLOW.add(c)); LIGHT.env = 'sky'; LIGHT.t = r.t; applyLight(); if (window.onLight) onLight();
      spot = r.spot ? { v: S.v, at: r.spot } : null; rebMesh(); rebGrid(); uSL(); rs2(); d2D(); uCnt(); uFUI(); frameWorld(r.cam); if (before) { pUSnap(before); snd('gen'); setTimeout(autoSave, 80) }
      return r;
    }
    // stand back far enough for the whole model, whatever the shape of the view
    function frameWorld([th, ph, k, hy] = [1.05, 1.17, 1.7, .32]) { cT = th; cP = ph; const M = Math.max(W, D, H * .9); cD = M * k * Math.max(1, 1.04 / Math.max(.35, viewAsp())); cTgt.set(W / 2, H * hy, D / 2); uCam() }

    // their own section, first on the Make tab
    const ps = document.createElement('div'); ps.className = 'ps'; ps.innerHTML = '<div class="pt" id="ptWd"></div><div class="wdg" id="wdG"></div>'; $('ptGn').closest('.ps').before(ps);
    function relabel() { $('ptWd').textContent = t().cat; const box = $('wdG'); box.innerHTML = ''; Object.keys(WORLDS).forEach(id => { const b = document.createElement('button'); b.className = 'gb wd'; b.dataset.world = id; b.dataset.tip = t().hint; b.innerHTML = `<span class="gi" style="--x:${Object.keys(WORLDS).indexOf(id)}"></span><span class="wn">${t().n[id]}</span>`; b.onclick = () => { world(id); if (matchMedia('(max-width: 900px)').matches) $('rp').classList.remove('on') }; box.appendChild(b) }) }
    const _sl = setLang; setLang = function (l) { _sl(l); relabel() }; relabel();
    window.VoxoBWorlds = { ids: Object.keys(WORLDS), build: (id) => WORLDS[id](), world, put, frameWorld, spot: () => spot && spot.v === V() ? spot.at : null };
  })();
