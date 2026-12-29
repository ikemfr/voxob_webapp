  // ===== VoxoB .vox: read and write MagicaVoxel files =====
  // Reading: every model in the scene with its position and rotation, animation frames, the palette, glass (see-through) and
  // emissive materials (they shine here too). Writing: the same way round, with the frames as an animation.
  const VoxoBVox = (() => {
    const TXT = {
      en: { ex: 'Export VOX (MagicaVoxel)', bad: 'This is not a MagicaVoxel file, or it is empty.', done: (n, f) => `${n.toLocaleString()} voxels${f > 1 ? `, ${f} frames` : ''}`, cut: 'It was larger than 256 on a side, so the rest was cut off.', imp: 'Opened the .vox file' },
      ja: { ex: 'VOX（MagicaVoxel）エクスポート', bad: 'MagicaVoxel のファイルではないか、中身が空です。', done: (n, f) => `${n.toLocaleString()} ボクセル${f > 1 ? `・${f} フレーム` : ''}`, cut: '1辺 256 を超える部分は切り取りました。', imp: '.vox を読み込みました' },
    };
    Object.keys(I18N).forEach(l => { if (I18N[l].VX) TXT[l] = I18N[l].VX }); const t = (k) => (TXT[lang] || TXT.en)[k] ?? TXT.en[k];
    // MagicaVoxel's own default colours: a 6×6×6 cube without black, then ramps of red, green, blue and grey
    const DEF = (() => { const p = [], L = [255, 204, 153, 102, 51, 0], R = [238, 221, 187, 170, 136, 119, 85, 68, 34, 17]; for (const r of L) for (const g of L) for (const b of L) if (r || g || b) p.push([r, g, b, 255]); for (const c of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1]]) for (const v of R) p.push([c[0] * v, c[1] * v, c[2] * v, 255]); while (p.length < 256) p.push([0, 0, 0, 255]); return p })();
    function parse(buf) {
      const d = new DataView(buf), u8 = new Uint8Array(buf), id = (o) => String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3]); if (buf.byteLength < 20 || id(0) !== 'VOX ') return null;
      const models = [], nodes = new Map(), mats = new Map(); let pal = DEF, size = null, p = 8;
      const i32 = () => { const v = d.getInt32(p, true); p += 4; return v }, str = () => { const n = i32(); let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(u8[p + i]); p += n; return s }, dict = () => { const o = {}; for (let n = i32(); n > 0; n--) { const k = str(); o[k] = str() } return o };
      while (p + 12 <= buf.byteLength) {
        const c = id(p), n = d.getInt32(p + 4, true), end = p + 12 + n; if (n < 0 || end > buf.byteLength) break; p += 12;
        if (c === 'SIZE') size = [i32(), i32(), i32()]; else if (c === 'XYZI') { const k = Math.min(i32(), (n - 4) / 4 | 0); models.push({ size, vox: u8.subarray(p, p + k * 4) }) }
        else if (c === 'RGBA') { pal = []; for (let i = 0; i < 256; i++) pal.push([u8[p + i * 4], u8[p + i * 4 + 1], u8[p + i * 4 + 2], u8[p + i * 4 + 3]]) }
        else if (c === 'nTRN') { const nid = i32(), at = dict(), ch = i32(); i32(); i32(); const nf = i32(), fr = []; for (let i = 0; i < nf; i++) fr.push(dict()); nodes.set(nid, { k: 't', ch, fr, hide: at._hidden === '1' }) }
        else if (c === 'nGRP') { const nid = i32(), at = dict(), ch = []; for (let k = i32(); k > 0; k--) ch.push(i32()); nodes.set(nid, { k: 'g', ch, hide: at._hidden === '1' }) }
        else if (c === 'nSHP') { const nid = i32(); dict(); const ms = []; for (let k = i32(); k > 0; k--) { const m = i32(), a = dict(); ms.push({ m, f: +(a._f || 0) }) } nodes.set(nid, { k: 's', ms }) }
        else if (c === 'MATL') { const m = i32(); mats.set(m & 255, dict()) }
        p = c === 'MAIN' ? p : end;
      }
      return models.length ? { models, nodes, mats, pal } : null;
    }
    const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1], rot = (b) => { const a = b & 3, c = (b >> 2) & 3, m = new Array(9).fill(0); if (a === c || a > 2 || c > 2) return ID; m[a] = b & 16 ? -1 : 1; m[3 + c] = b & 32 ? -1 : 1; m[6 + 3 - a - c] = b & 64 ? -1 : 1; return m }, mul = (a, b) => a.map((_, i) => { const r = (i / 3 | 0) * 3, c = i % 3; return a[r] * b[c] + a[r + 1] * b[3 + c] + a[r + 2] * b[6 + c] }), app = (m, v) => [0, 3, 6].map(r => m[r] * v[0] + m[r + 1] * v[1] + m[r + 2] * v[2]);
    // the scene as frames of [x, y, z, palette index] in MagicaVoxel's axes
    function scene(f) {
      const put = (out, m, R, T) => { const S = m.size, c = S.map(s => s >> 1); for (let i = 0; i < m.vox.length; i += 4) { const q = app(R, [m.vox[i] + .5 - c[0], m.vox[i + 1] + .5 - c[1], m.vox[i + 2] + .5 - c[2]]); out.push([Math.floor(q[0] + T[0]), Math.floor(q[1] + T[1]), Math.floor(q[2] + T[2]), m.vox[i + 3]]) } };
      if (!f.nodes.has(0)) return f.models.map(m => { const o = []; put(o, m, ID, [0, 0, 0]); return o });   // old files: every model is one frame
      const times = new Set([0]); f.nodes.forEach(n => { if (n.k === 's') n.ms.forEach(m => times.add(m.f)); if (n.k === 't') n.fr.forEach(a => times.add(+(a._f || 0))) }); const T = [...times].sort((a, b) => a - b).slice(0, 240), pick = (l, now) => l.reduce((b, a) => a.f <= now && (!b || a.f >= b.f) ? a : b, null) || l[0];
      return T.map(now => { const out = []; (function go(i, R, P, dep) { const n = f.nodes.get(i); if (!n || n.hide || dep > 64) return; if (n.k === 't') { const a = pick(n.fr.map(a => ({ a, f: +(a._f || 0) })), now); let R1 = R, P1 = P; if (a) { if (a.a._t) { const v = app(R, a.a._t.split(' ').map(Number)); P1 = P.map((q, j) => q + v[j]) } if (a.a._r) R1 = mul(R, rot(+a.a._r)) } go(n.ch, R1, P1, dep + 1) } else if (n.k === 'g') n.ch.forEach(c => go(c, R, P, dep + 1)); else if (n.ms.length) { const m = f.models[pick(n.ms, now).m]; if (m) put(out, m, R, P) } })(0, ID, [0, 0, 0], 0); return out });
    }
    function open(buf) {
      const f = parse(buf), fs = f && scene(f).filter((o, i, a) => o.length || a.length > 1); if (!fs || !fs.some(o => o.length)) { alert(t('bad')); return false }
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const o of fs) for (const q of o) for (let i = 0; i < 3; i++) { if (q[i] < lo[i]) lo[i] = q[i]; if (q[i] > hi[i]) hi[i] = q[i] } const size = hi.map((h, i) => h - lo[i] + 1), cut = size.some(s => s > 256), [w, d, h] = size.map(s => Math.max(4, Math.min(256, s)));
      const before = takeSnap(); if (playing) togPlay(); const css = f.pal.map(c => '#' + (c[0] << 16 | c[1] << 8 | c[2]).toString(16).padStart(6, '0')), al = new Array(256).fill(255); GLOW.clear();
      f.mats.forEach((m, i) => { const c = (i + 255) & 255; if (m._type === '_glass' || m._type === '_blend' || m._media_type) al[c] = Math.max(40, Math.round(255 * (1 - Math.min(.8, +(m._alpha || m._trans || .5))))); if (m._type === '_emit' && +(m._emit || 0) > 0) GLOW.add(css[c]) });
      W = w; H = h; D = d; $('sW').value = W; $('sH').value = H; $('sD').value = D; let n = 0; const ox = Math.max(0, w - size[0]) >> 1, oz = Math.max(0, d - size[1]) >> 1;
      frames = fs.map(o => { const v = {}; for (const [x, y, z, c] of o) { const X = x - lo[0] + ox, Y = z - lo[2], Z = d - 1 - (y - lo[1]) - oz; if (X >= W || Y >= H || Z < 0 || !c) continue; v[vk(X, Y, Z)] = { c: css[c - 1], a: al[c - 1] }; n++ } return { v, ws: false, cam: null } }); curFrame = 0; sIdx = 0;
      rebMesh(); rebGrid(); uSL(); rs2(); d2D(); uCnt(); uFUI(); resetCam(); pUSnap(before); snd('done'); setTimeout(autoSave, 80); if (window.vxToast) vxToast('🧊 ' + t('imp'), t('done')(n, frames.length) + (cut ? ' ' + t('cut') : '')); return true;
    }

    // ---------- writing ----------
    // up to 255 colours; when there are more, the rare ones move to the nearest common one
    function palette(fs) {
      const n = new Map(); for (const f of fs) for (const k in f.v) { const e = f.v[k], key = rgbI(e.c) + ((e.a || 255) < 255 ? (e.a >> 4 << 28 >>> 0) + .5 : 0); n.set(key, (n.get(key) || 0) + 1) } const all = [...n].sort((a, b) => b[1] - a[1]).map(q => q[0]), rgb = (k) => Math.floor(k) & 0xffffff, sp = (a, b) => { const x = rgb(a), y = rgb(b), dr = (x >> 16) - (y >> 16), dg = ((x >> 8) & 255) - ((y >> 8) & 255), db = (x & 255) - (y & 255); return dr * dr * 3 + dg * dg * 6 + db * db + (a % 1 !== b % 1 ? 1e5 : 0) };
      const keep = []; if (all.length <= 255) keep.push(...all); else { for (let th = 60; keep.length < 255 && th >= 0; th = th > 4 ? th / 2.2 : -1) for (const k of all) { if (keep.length >= 255) break; if (!keep.includes(k) && (th <= 4 || keep.every(q => sp(k, q) > th * th))) keep.push(k) } }
      const ix = new Map(); keep.forEach((k, i) => ix.set(k, i + 1)); for (const k of all) if (!ix.has(k)) { let b = 0, bd = Infinity; for (let i = 0; i < keep.length; i++) { const s = sp(k, keep[i]); if (s < bd) { bd = s; b = i } } ix.set(k, b + 1) } return { keep, ix, rgb };
    }
    function write() {
      const fs = frames.filter(f => !f.ws), use = fs.length ? fs : [frames[curFrame]], { keep, ix, rgb } = palette(use), S = (s) => { const b = new TextEncoder().encode(s), o = new Uint8Array(4 + b.length); new DataView(o.buffer).setInt32(0, b.length, true); o.set(b, 4); return o }, I = (...a) => new Uint8Array(new Int32Array(a).buffer), cat = (l) => { const o = new Uint8Array(l.reduce((s, a) => s + a.length, 0)); let p = 0; for (const a of l) { o.set(a, p); p += a.length } return o }, DI = (o = {}) => cat([I(Object.keys(o).length), ...Object.entries(o).flatMap(([k, v]) => [S(k), S(String(v))])]), CH = (id, ...parts) => { const c = cat(parts); return cat([new TextEncoder().encode(id), I(c.length, 0), c]) };
      const out = []; for (const f of use) { const ks = Object.keys(f.v), b = new Uint8Array(ks.length * 4); let n = 0; for (const k of ks) { const [x, y, z] = pv_(k); if (x >= W || y >= H || z >= D || x < 0 || y < 0 || z < 0) continue; const e = f.v[k], key = rgbI(e.c) + ((e.a || 255) < 255 ? (e.a >> 4 << 28 >>> 0) + .5 : 0); b[n * 4] = x; b[n * 4 + 1] = D - 1 - z; b[n * 4 + 2] = y; b[n * 4 + 3] = ix.get(key); n++ } out.push(CH('SIZE', I(W, D, H)), CH('XYZI', I(n), b.subarray(0, n * 4))) }
      const by = creditOf(); out.push(CH('nTRN', I(0), DI(by ? { _name: by.en } : {}), I(1, -1, -1, 1), DI()), CH('nGRP', I(1), DI(), I(1, 2)), CH('nTRN', I(2), DI(), I(3, -1, 0, 1), DI({ _t: `0 0 ${H >> 1}` })), CH('nSHP', I(3), DI(use.length > 1 ? { _loop: 1 } : {}), I(use.length), ...use.flatMap((_, i) => [I(i), DI(use.length > 1 ? { _f: i } : {})])));
      const pal = new Uint8Array(1024); keep.forEach((k, i) => { const c = rgb(k); pal.set([c >> 16, (c >> 8) & 255, c & 255, 255], i * 4) }); out.push(CH('RGBA', pal));
      keep.forEach((k, i) => { const c = rgb(k), al = k % 1 ? ((Math.floor(k) / 2 ** 28 | 0) * 16 + 8) / 255 : 1; if (glowI.has(c)) out.push(CH('MATL', I(i + 1), DI({ _type: '_emit', _emit: '0.7', _flux: '2', _rough: '0.1' }))); else if (al < 1) out.push(CH('MATL', I(i + 1), DI({ _type: '_glass', _alpha: (1 - al).toFixed(3), _trans: (1 - al).toFixed(3), _rough: '0.05', _ior: '0.3' }))) });
      const kids = cat(out); return cat([new TextEncoder().encode('VOX '), I(200), new TextEncoder().encode('MAIN'), I(0, kids.length), kids]);
    }
    const xVOX = () => { dlF(exFn() + '.vox', write(), 'application/octet-stream'); hideExp(); snd('done') };

    // ---------- where to find it: a line in Export, the 3D-model button, and dropping a file ----------
    const row = document.createElement('button'); row.type = 'button'; row.className = 'eo'; row.id = 'exVoxR'; row.innerHTML = '<span class="ei">🧊</span><span id="exVox"></span>'; row.onclick = xVOX; const g = $('exGlb').closest('.eo'); g.after(row); const rl = () => $('exVox').textContent = t('ex'); { const s = setLang; setLang = function (l) { s(l); rl() } } rl();
    $('imgIn').accept = '.vox,' + $('imgIn').accept; const isVox = (f) => f && /\.vox$/i.test(f.name);
    { const l = loadMedia; loadMedia = async function (e) { const f = e && e.target && e.target.files && [...e.target.files].find(isVox); if (f) { open(await f.arrayBuffer()); e.target.value = ''; return } return l(e) } }
    { const m = $('cvMoF'), c = m.onchange; m.accept = '.vox,' + (m.accept || ''); m.onchange = async (e) => { const f = [...e.target.files].find(isVox); if (!f) return c(e); e.target.value = ''; open(await f.arrayBuffer()) } }
    // drop anything on the window: .vox and saved projects open, pictures, videos and 3D models are converted right away
    const files = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files'); let depth = 0; const mark = (v) => document.body.classList.toggle('dropping', v);
    addEventListener('dragenter', e => { if (files(e)) { depth++; mark(true) } }); addEventListener('dragleave', e => { if (files(e) && --depth <= 0) { depth = 0; mark(false) } }); addEventListener('dragover', e => { if (files(e)) e.preventDefault() });
    addEventListener('drop', async (e) => {
      if (!files(e)) return; e.preventDefault(); depth = 0; mark(false); const fs = [...e.dataTransfer.files], f = fs.find(isVox); if (f) { open(await f.arrayBuffer()); return } const js = fs.find(q => /\.json$/i.test(q.name)); if (js) { mJSON({ target: { files: [js] } }); return }
      const md = fs.some(q => /\.(obj|stl|glb|gltf)$/i.test(q.name)), inp = $(md ? 'cvMoF' : 'cvFile'), one = md ? fs : fs.filter(q => /^(image|video)\//.test(q.type)).slice(0, 1); if (!one.length) return; const dt = new DataTransfer(); one.forEach(q => dt.items.add(q)); $('cvName').textContent = ''; inp.files = dt.files; inp.dispatchEvent(new Event('change'));
      for (let i = 0; i < 80 && !$('cvName').textContent; i++) await new Promise(r => setTimeout(r, 60)); if ($('cvName').textContent) $('cvGo').click();
    });
    const api = { open, write, parse, scene, xVOX }; window.VoxoBVox = api; return api;
  })();
