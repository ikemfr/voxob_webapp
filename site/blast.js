  // ===== VoxoB Blast: blow a hole into the model =====
  // Tap to blast, hold to charge a bigger one. Flash → a held breath → fire, smoke and flying cubes; whatever lost its support
  // comes down and lands. The voxels are changed at once (one undo step), the pieces in the air are only a picture of it,
  // so saving or undoing in the middle of a blast is safe. ⏪ sends every cube back to where it came from.
  const VoxoBBlast = (() => {
    const TXT = {
      en: { hint: 'Tap to blast · hold for a bigger one · drag to look around', back: 'Rewind', close: 'Leave blast mode', broke: 'Broken', no: 'Nothing to rewind' },
      ja: { hint: 'タップで爆破・長押しで大爆発・ドラッグで見回す', back: '巻き戻す', close: '爆破モードを閉じる', broke: 'こわした数', no: '巻き戻すものがありません' },
    };
    Object.keys(I18N).forEach(l => { if (I18N[l].BL) TXT[l] = I18N[l].BL }); const t = (k) => (TXT[lang] || TXT.en)[k] ?? TXT.en[k];
    // everything worth tuning in one place
    const K = { grav: 30, bounce: .34, drag: .985, debris: 900, life: 3.2, stop: .075, stopBig: .14, shake: .55, charge: .95, chargeMul: 2.6, fire: 64, smoke: 54, scorch: 1.5, fallMax: 40000, fallDelay: .16 };
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const S = { on: false, broken: 0, recs: [] };
    const hash = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296 };
    const solid = (x, y, z) => y < 0 || (inB(x, y, z) && occ[x + occW * (y + occH * z)] > 0);

    // ---------- flying cubes: one instanced draw for chips, fire, smoke and dust ----------
    const CAP = 1800, geo = new THREE.BoxGeometry(1, 1, 1), iC = new THREE.InstancedBufferAttribute(new Uint8Array(CAP * 4), 4, true); geo.setAttribute('iC', iC);
    const inst = new THREE.InstancedMesh(geo, litMat({ defines: { INSTV: '' } }), CAP); inst.count = 0; inst.frustumCulled = false; inst.castShadow = true; inst.receiveShadow = true; inst.layers.enable(1); scn.add(inst);
    let bits = [], falls = [], bombs = [], back = null, freeze = 0, shakeA = 0, shakeT = 0, flash = 0, lastT = 0, rings = [];
    const flashP = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = new THREE.Vector3(), SC = new THREE.Vector3(), AX = new THREE.Vector3();
    const FIRE = [0xfff6d8, 0xffd75a, 0xff9a2e, 0xf4511e, 0x7a2412, 0x2b2422];
    const add = (b) => { if (bits.length >= CAP) bits.splice(0, bits.length - CAP + 1); bits.push(b) };
    const chip = (x, y, z, vx, vy, vz, c, gl, size = .9, life = K.life, home = null) => add({ k: 0, x, y, z, vx, vy, vz, ax: Math.random() - .5, ay: Math.random() - .5, az: Math.random() - .5, an: 0, w: (Math.random() - .5) * 16, c, gl, s: size, t: 0, life: life * (.75 + Math.random() * .5), home });
    function puff(k, x, y, z, vx, vy, vz, s, life, delay = 0, c = 0) { add({ k, x, y, z, vx, vy, vz, ax: Math.random(), ay: Math.random(), az: Math.random(), an: Math.random() * 6, w: (Math.random() - .5) * 4, c, gl: 0, s, t: -delay, life }) }

    function move(b, dt) {
      if (b.k === 0) {
        b.vy -= K.grav * dt; const h = b.s / 2, nx = b.x + b.vx * dt, ny = b.y + b.vy * dt, nz = b.z + b.vz * dt, fx = Math.floor(b.x), fy = Math.floor(b.y), fz = Math.floor(b.z);
        if (solid(Math.floor(nx), fy, fz) && !solid(fx, fy, fz)) { b.vx *= -K.bounce; b.w *= .6 } else b.x = nx;
        if (solid(fx, fy, Math.floor(nz)) && !solid(fx, fy, fz)) { b.vz *= -K.bounce; b.w *= .6 } else b.z = nz;
        if (ny - h < 0 || (solid(Math.floor(b.x), Math.floor(ny - h), Math.floor(b.z)) && b.vy < 0 && !solid(fx, fy, fz))) { if (b.vy < -3) { b.vy *= -K.bounce; b.w = -b.w * .7 } else { b.vy = 0; b.w *= .7 } b.vx *= .72; b.vz *= .72; if (ny - h < 0) b.y = h } else b.y = ny;
      } else { const d = Math.pow(b.k === 1 ? .03 : .12, dt); b.vx *= d; b.vz *= d; b.vy = b.vy * d + (b.k === 2 ? 2.2 : .6) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < b.s * .3) b.y = b.s * .3 }
      b.an += b.w * dt;
    }
    function draw() {
      let n = 0, hot = false; const a = iC.array;
      for (const b of bits) {
        if (b.t < 0) continue; const u = b.t / b.life; let s = b.s, c = b.c, gl = b.gl;
        if (b.k === 0) s *= u > .8 ? Math.max(0, 1 - (u - .8) / .2) : 1;
        else if (b.k === 1) { s *= Math.min(1, .5 + u * 4) * (1 - u * u * .8); c = FIRE[Math.min(5, u * 6.4 | 0)]; gl = u < .64 ? 255 : 0 }
        else if (b.k === 4) { s *= 1 - u * .6; c = 0xffffff; gl = 255 }
        else if (b.k === 2) { s *= Math.min(1, .3 + u * 2.5) * (1 - Math.pow(u, 3)); const g = 34 + u * 70 | 0; c = g << 16 | g << 8 | (g + 4) }
        else s *= (1 - u);
        if (s <= .01) continue; if (gl) hot = true;
        AX.set(b.ax, b.ay, b.az).normalize(); M4.compose(V3.set(b.x, b.y, b.z), Q.setFromAxisAngle(AX, b.an), SC.setScalar(s)); inst.setMatrixAt(n, M4); const j = n * 4; a[j] = c >> 16; a[j + 1] = (c >> 8) & 255; a[j + 2] = c & 255; a[j + 3] = gl; n++;
      }
      inst.count = n; inst.instanceMatrix.needsUpdate = true; iC.needsUpdate = true; fxHot = hot || flash > .05 || bombs.length > 0;
    }
    const busy = () => bits.length || falls.length || bombs.length || back || flash > .01 || shakeA > .002 || rings.length;
    function tick(now) {
      requestAnimationFrame(tick); const dt0 = Math.min(.034, (now - lastT) / 1000 || 0); lastT = now; if (!busy()) return;
      let dt = dt0; if (freeze > 0) { freeze -= dt0; dt = 0; shakeA = Math.max(shakeA, .02) } step(dt, dt0); draw(); needR = true; if (LIGHT.q > 1 && occ.length < 3e6) shDirty = true;
    }
    function step(dt, dt0) {
      if (dt0) { flash *= Math.exp(-dt0 * (freeze > 0 ? 1 : 9)); shakeA *= Math.exp(-dt0 * 7); shakeT += dt0 } if (flash < .01) flash = 0; if (shakeA < .002) shakeA = 0; torch();
      if (!dt) return;
      if (back) { rewindStep(dt); return }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t < 0) continue; if (b.t >= b.life) { bits[i] = bits[bits.length - 1]; bits.pop(); continue } move(b, dt) }
      for (const f of [...falls]) { f.t += dt; const q = Math.max(0, f.t), y = Math.min(f.d, .5 * K.grav * q * q), k = Math.min(1, f.t / f.T + 1e-6); f.g.position.set(f.cx, f.cy - y, f.cz); const lean = f.t < 0 ? Math.sin(f.t * 60) * .006 : Math.sin(Math.PI * Math.max(0, k)) * f.lean; f.g.rotation.set(lean * f.lx, 0, lean * f.lz); if (y >= f.d) land(f) }
      for (const b of [...bombs]) { b.t += dt; b.v.y -= K.grav * .75 * dt; const p = b.p.clone().addScaledVector(b.v, dt); if (Math.random() < .8) puff(1, b.p.x, b.p.y + .35, b.p.z, 0, 1, 0, .22, .25);
        if (p.y < .3 || solid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)) || b.t > 5) { bombs.splice(bombs.indexOf(b), 1); scn.remove(b.m); blast(b.p, b.r) } else { b.p.copy(p); b.m.position.copy(p); b.m.rotation.x += dt * 9; b.m.rotation.z += dt * 6 } }
      for (const r of [...rings]) { r.t += dt; const u = r.t / .42; if (u >= 1) { scn.remove(r.m); r.m.material.dispose(); rings.splice(rings.indexOf(r), 1); continue } const s = r.r * (.4 + 2.1 * (1 - Math.pow(1 - u, 3))); r.m.scale.set(s, s, s); r.m.material.opacity = .85 * (1 - u) * (1 - u) }
    }
    // the one moving light is shared: a blast's flash first, else the torch carried while walking
    let torchF = null; function torch() { const p = LU.uPt.value; if (flash > .02) { p.set(flashP.x, flashP.y, flashP.z, flash * 5); LU.uPtC.value.set(1, .66, .32) } else { const q = torchF && torchF(); if (q) { p.set(q.x, q.y, q.z, q.w); LU.uPtC.value.set(1, .78, .5) } else p.w = 0 } }
    { const r0 = ren.render, off = new THREE.Vector3(); ren.render = (s, c) => { if (s !== scn || !shakeA || calm.matches || S.still) return r0(s, c); const a = shakeA, w = shakeT * 62; off.set(Math.sin(w) * a, Math.cos(w * 1.31 + 1) * a, Math.sin(w * .83 + 2) * a * .5).applyQuaternion(c.quaternion); c.position.add(off); c.updateMatrixWorld(); r0(s, c); c.position.sub(off); c.updateMatrixWorld() } }

    // ---------- what lost its support ----------
    // flood fill that dives down first: true as soon as the ground is reached. tag marks what it saw, so later seeds stop early
    let mark = new Uint8Array(0);
    function flood(seed, tag, out) {
      const w = occW, wh = occW * occH, N = occ.length, st = [seed]; mark[seed] = tag; let ground = false;
      while (st.length) { const i = st.pop(); out.push(i); const x = i % w, y = ((i / w) | 0) % occH, z = (i / wh) | 0; if (y === 0) { ground = true; break }
        const go = (j) => { if (!occ[j]) return; const m = mark[j]; if (m === 9) { ground = true; return } if (!m) { mark[j] = tag; st.push(j) } };
        if (y < occH - 1) go(i + w); if (x > 0) go(i - 1); if (x < w - 1) go(i + 1); if (z > 0) go(i - wh); if (z < occD - 1) go(i + wh); if (y > 0) go(i - w); if (ground) break }
      if (ground) { for (const i of out) mark[i] = 9; for (const i of st) mark[i] = 9 } return ground;
    }
    const XYZ = (i) => [i % occW, ((i / occW) | 0) % occH, (i / (occW * occH)) | 0];

    // ---------- the blast ----------
    // p: centre (THREE.Vector3), r: radius in voxels
    function blast(p, r, o = {}) {
      settle(); flushIdx(); if (back) endRewind(); const acts = [], v = V(), gone = [], rec = { homes: [], n: 0 };
      const x0 = Math.floor(p.x - r * K.scorch), x1 = Math.ceil(p.x + r * K.scorch), y0 = Math.floor(p.y - r * K.scorch), y1 = Math.ceil(p.y + r * K.scorch), z0 = Math.floor(p.z - r * K.scorch), z1 = Math.ceil(p.z + r * K.scorch), burn = [];
      for (let z = Math.max(0, z0); z <= Math.min(D - 1, z1); z++) for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
        if (!occ[x + occW * (y + occH * z)]) continue; const d = Math.hypot(x + .5 - p.x, y + .5 - p.y, z + .5 - p.z), n = hash(x >> 1, y >> 1, z >> 1) * .6 + hash(x, y, z) * .4;
        if (d < r * (.76 + .32 * n)) gone.push([x, y, z, d]); else if (d < r * (1.05 + .4 * n)) burn.push([x, y, z, d]) }
      // where the pieces belonged before: standing on the ground, or floating
      const collapse = gone.length && occ.length <= 6.5e6; let grounded = false;
      if (collapse) { if (mark.length !== occ.length) mark = new Uint8Array(occ.length); else mark.fill(0); for (const [x, y, z] of gone) { const i = x + occW * (y + occH * z); if (!mark[i]) { if (flood(i, 1, [])) grounded = true } else if (mark[i] === 9) grounded = true; if (grounded) break } }
      const keep = Math.max(1, gone.length / (coarse() ? K.debris * .55 : K.debris)), big = Math.min(1, r / 9), sp = 9 + r * 1.8; let q = 0;
      for (const [x, y, z, d] of gone) { const c = rgbI(v[vk(x, y, z)].c), a = delV(x, y, z); if (!a) continue; acts.push(a); q++; if (q >= keep) { q -= keep; const dx = x + .5 - p.x, dy = y + .5 - p.y, dz = z + .5 - p.z, l = Math.max(.4, d), s = sp * (.55 + .7 * Math.random()) * (1.25 - .6 * d / r); chip(x + .5, y + .5, z + .5, dx / l * s + (Math.random() - .5) * 3, dy / l * s + 5 + Math.random() * (6 + r), dz / l * s + (Math.random() - .5) * 3, c, glowI.has(c) ? 255 : 0, .5 + Math.random() * .45, K.life, [x + .5, y + .5, z + .5]) } }
      for (const [x, y, z, d] of burn) { const k = Math.max(0, 1 - (d / r - .85) / .6) * (.45 + .5 * hash(x, z, y)), e = v[vk(x, y, z)]; if (!e || k < .08) continue; const c = rgbI(e.c), m = (s, t) => Math.round(((c >> s) & 255) * (1 - k) + t * k); const a = recolV(x, y, z, '#' + (m(16, 30) << 16 | m(8, 24) << 8 | m(0, 22)).toString(16).padStart(6, '0'), e.a || 255); if (a) acts.push(a) }
      // pieces with nothing under them any more
      if (collapse) {
        mark.fill(0); const seeds = [], pcs = []; for (const [x, y, z] of gone) for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (inB(x + a, y + b, z + c)) seeds.push(x + a + occW * (y + b + occH * (z + c)));
        seeds.sort((a, b) => ((a / occW) | 0) % occH - ((b / occW) | 0) % occH); for (const s of seeds) { if (!occ[s] || mark[s]) continue; const cells = []; if (!flood(s, 2, cells)) pcs.push(cells) }
        if (!grounded && pcs.length) { pcs.sort((a, b) => b.length - a.length); pcs.shift() }
        const low = (c) => { let m = 1e9; for (const i of c) m = Math.min(m, ((i / occW) | 0) % occH); return m }; pcs.map(c => [low(c), c]).sort((a, b) => a[0] - b[0]).forEach(([, c]) => drop(c, acts, rec, p));
      }
      if (acts.length) { pU(acts); d2D(); uCnt(); if (typeof autoSave === 'function') { clearTimeout(S.sv); S.sv = setTimeout(autoSave, 900) } }
      rec.depth = undoSt.length; rec.top = undoSt[undoSt.length - 1]; rec.n = gone.length; if (gone.length) { S.recs.push(rec); if (S.recs.length > 40) S.recs.shift() } S.broken += gone.length;
      // light first: a white core that hangs in the air for a moment, then fire, smoke and dust
      flash = 1.6 + big * 1.6; flashP.copy(p).y += .5; const fast = Math.min(K.fire, 14 + r * 5), R = () => { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u); return [Math.cos(a) * s, u, Math.sin(a) * s] };
      for (let i = 0; i < fast; i++) { const [a, b, c] = R(), s = r * (.6 + Math.random() * 3.4); puff(1, p.x + a * r * .4, p.y + b * r * .4, p.z + c * r * .4, a * s * 3.4, b * s * 2.4 + s * 1.5, c * s * 3.4, r * (.34 + Math.random() * .5), .4 + Math.random() * .55, 0) }
      for (let i = 0; i < 3; i++) puff(4, p.x, p.y + .3, p.z, 0, 0, 0, r * (1.5 - i * .1), .07 + i * .015);
      for (let i = 0; i < Math.min(K.smoke, 10 + r * 4); i++) { const [a, b, c] = R(), s = r * (.5 + Math.random() * 1.8); puff(2, p.x + a * r * .5, p.y + b * r * .4, p.z + c * r * .5, a * s * 2, 2 + Math.random() * r * 1.7, c * s * 2, r * (.26 + Math.random() * .42), 1.1 + Math.random() * 1.4, .12 + Math.random() * .25) }
      const ring = new THREE.Mesh(RG, new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false })); ring.position.copy(p); ring.quaternion.copy(cam.quaternion); scn.add(ring); rings.push({ m: ring, r, t: 0 });
      freeze = calm.matches ? 0 : K.stop + (K.stopBig - K.stop) * big; shakeA = Math.max(shakeA, K.shake * (.35 + .9 * big) * Math.max(.6, cam.position.distanceTo(p) / 40)); boom(big);
      if (S.kick) S.kick(p, r); draw(); torch(); needR = true; syncUI(); return gone.length;
    }
    const RG = new THREE.RingGeometry(.9, 1, 48), coarse = () => matchMedia('(pointer: coarse)').matches;
    // one loose piece: the voxels move to where they will land right away, the eye sees them fall
    function drop(cells, acts, rec, p) {
      const inP = new Set(cells), wh = occW * occH; let d = 1e9; for (const i of cells) { const y = ((i / occW) | 0) % occH; if (y > 0 && inP.has(i - occW)) continue; let n = 0, j = i - occW, yy = y - 1; while (yy >= 0 && (!occ[j] || inP.has(j))) { if (inP.has(j)) { n = 1e9; break } n++; yy--; j -= occW } d = Math.min(d, n) }
      if (!(d > 0 && d < 1e9)) return; const v = V(), its = cells.map(i => { const [x, y, z] = XYZ(i), e = v[vk(x, y, z)]; return [x, y, z, e.c, e.a || 255] }); let ymin = 1e9, cx = 0, cz = 0; for (const [x, y, z] of its) { ymin = Math.min(ymin, y); cx += x + .5; cz += z + .5 } cx /= its.length; cz /= its.length;
      for (const [x, y, z] of its) { const a = delV(x, y, z); if (a) acts.push(a) }
      const crumb = Math.min(.55, d / 22), land = [], chips = []; for (const [x, y, z, c, a] of its) { if (y - ymin < 2 && Math.random() < crumb) { chips.push([x, y - d, z, rgbI(c)]); continue } const s = setV(x, y - d, z, c, a); if (s) acts.push(s); land.push([x, y - d, z, c, a]) }
      if (its.length > K.fallMax) return; for (const [x, y, z] of land) remM(x, y, z);
      const g = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), inst.material, its.length), col = new Uint8Array(its.length * 4), cy = ymin; its.forEach(([x, y, z, c], i) => { g.setMatrixAt(i, M4.makeTranslation(x + .5 - cx, y + .5 - cy, z + .5 - cz)); const n = rgbI(c); col[i * 4] = n >> 16; col[i * 4 + 1] = (n >> 8) & 255; col[i * 4 + 2] = n & 255; col[i * 4 + 3] = glowI.has(n) ? 255 : 0 }); g.geometry.setAttribute('iC', new THREE.InstancedBufferAttribute(col, 4, true)); g.frustumCulled = false; g.castShadow = g.receiveShadow = true; g.layers.enable(1); g.position.set(cx, cy, cz); scn.add(g);
      falls.push({ g, land, chips, d, t: -K.fallDelay - Math.random() * .08, T: Math.sqrt(2 * d / K.grav), cx, cy, cz, lean: Math.min(.13, .03 + d * .008), lx: Math.sign(cz - p.z) || 1, lz: -(Math.sign(cx - p.x) || 1), v, n: its.length });
    }
    function land(f, quiet) {
      falls.splice(falls.indexOf(f), 1); scn.remove(f.g); f.g.geometry.dispose(); f.g.dispose(); const cur = V(); if (f.v === cur) for (const [x, y, z, c, a] of f.land) if (cur[vk(x, y, z)]) addM(x, y, z, c, a); needR = true; if (quiet) return;
      for (const [x, y, z, c] of f.chips) chip(x + .5, y + .6, z + .5, (Math.random() - .5) * 9, 3 + Math.random() * 6, (Math.random() - .5) * 9, c, 0, .4 + Math.random() * .4);
      const base = f.land.filter(([, y]) => y <= f.cy - f.d + 1); for (let i = 0; i < Math.min(26, base.length); i++) { const [x, y, z] = base[Math.random() * base.length | 0], a = Math.random() * 6.283; puff(3, x + .5, y + .4, z + .5, Math.cos(a) * 6, 1.5 + Math.random() * 2, Math.sin(a) * 6, .5 + Math.random() * .8, .4 + Math.random() * .4, 0, 0xb8ada0) }
      const m = Math.min(1, f.n / 900) * Math.min(1, f.d / 8); shakeA = Math.max(shakeA, K.shake * (.12 + .6 * m)); thud(.3 + .7 * m);
    }
    const settle = () => { while (falls.length) land(falls[0], true) }, flushIdx = () => { if (occW !== W || occH !== H || occD !== D) rebMesh() };
    // anything that redraws the whole model (undo, another frame, a new project) ends the show
    { const b = rebMesh; rebMesh = function (...a) { falls.splice(0).forEach(f => { scn.remove(f.g); f.g.geometry.dispose() }); return b.apply(this, a) }; const u = undo, rd = redo; undo = function () { if (back) endRewind(); settle(); return u() }; redo = function () { if (back) endRewind(); settle(); return rd() } }

    // ---------- rewind: every cube flies home, then the step is undone ----------
    const last = () => { while (S.recs.length) { const r = S.recs[S.recs.length - 1]; if (undoSt.includes(r.top)) return r; S.recs.pop() } return null };
    function rewind() {
      if (back) { endRewind() } const r = last(); if (!r || undoSt[undoSt.length - 1] !== r.top) { if (!r) return false; if (undoSt[undoSt.length - 1] !== r.top) return false }
      settle(); S.recs.pop(); S.broken = Math.max(0, S.broken - r.n); const cells = r.top.a.filter(s => s.p && !s.n), keep = Math.max(1, cells.length / 900); let q = 0; const fl = bits.filter(b => b.home); bits = [];
      for (const s of cells) { q++; if (q < keep) continue; q -= keep; const f = fl.length ? fl.splice(Math.random() * fl.length | 0, 1)[0] : null, a = Math.random() * 6.283, d = 4 + Math.random() * 14; const c = rgbI(s.p.c), hx = s.x + .5, hy = s.y + .5, hz = s.z + .5; add({ k: 0, x: f ? f.x : hx + Math.cos(a) * d, y: f ? f.y : .4, z: f ? f.z : hz + Math.sin(a) * d, vx: 0, vy: 0, vz: 0, ax: Math.random() - .5, ay: 1, az: Math.random() - .5, an: Math.random() * 6, w: 0, c, gl: glowI.has(c) ? 255 : 0, s: .85, t: 0, life: 1e3, home: [hx, hy, hz], from: null, lag: Math.random() * .22 }) }
      bits.forEach(b => b.from = [b.x, b.y, b.z, b.an]); back = { t: 0, T: calm.matches ? .05 : .72 }; whoosh(); syncUI(); return true;
    }
    function rewindStep(dt) { back.t += dt; const T = back.T; for (const b of bits) { const u = Math.max(0, Math.min(1, (back.t - b.lag * T) / (T * .78))), e = u * u * (3 - 2 * u), k = e * e, up = Math.sin(Math.PI * k) * 3; b.x = b.from[0] + (b.home[0] - b.from[0]) * k; b.y = b.from[1] + (b.home[1] - b.from[1]) * k + up; b.z = b.from[2] + (b.home[2] - b.from[2]) * k; b.an = b.from[3] * (1 - k) } if (back.t >= T) endRewind() }
    function endRewind() { if (!back) return; back = null; bits = []; undo(); draw(); needR = true; syncUI() }

    // ---------- sound: a hard front, a low body, little tail ----------
    function boom(big) { const a = snd.au && snd.au(); if (!a) return; const { ctx, noise, tone, v } = a, t0 = ctx.currentTime; noise(t0, .05, .5 * v, 5200, 1400, .6); tone(150 - 60 * big, t0, .32 + .35 * big, .55 * v, 'sine', .3, false); tone(74 - 20 * big, t0 + .01, .5 + .5 * big, .5 * v, 'triangle', .5, false); noise(t0 + .02, .38 + .5 * big, .4 * v, 900, 90, .5); for (let i = 0; i < 6; i++) noise(t0 + .22 + Math.random() * .7, .05, .06 * v, 1800 + Math.random() * 1600, 700, 2) }
    function thud(k) { const a = snd.au && snd.au(); if (!a) return; const { ctx, noise, tone, v } = a, t0 = ctx.currentTime; tone(92, t0, .24, .4 * k * v, 'sine', .45, false); noise(t0, .16, .28 * k * v, 700, 140, .6) }
    function whoosh() { const a = snd.au && snd.au(); if (!a) return; const { ctx, noise, tone, v } = a, t0 = ctx.currentTime; noise(t0, .62, .16 * v, 260, 4600, .9); tone(180, t0, .66, .08 * v, 'sine', 4) }

    // ---------- in the orbit view: tap, hold, drag ----------
    const pad = document.createElement('div'); pad.id = 'blPad'; const box = document.createElement('div'); box.id = 'blB'; box.className = 'stbar'; box.innerHTML = '<span class="blh" id="blH"></span><b id="blN"></b><button id="blR"></button><button class="phx" id="blX">✕</button>'; $('v3').appendChild(pad); $('v3').appendChild(box);
    const aim = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: 0xffb020, wireframe: true, transparent: true, opacity: .45, depthTest: false })); aim.visible = false; aim.renderOrder = 5; scn.add(aim);
    const base = () => Math.max(1.6, Math.min(5, Math.cbrt(W * H * D) * .075)); let hold = null;
    function hitAt(e) { const r = c3.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const h = voxRay(rc.ray); return h ? new THREE.Vector3(h.ex.x + .5 + h.n[0] * .3, h.ex.y + .5 + h.n[1] * .3, h.ex.z + .5 + h.n[2] * .3) : null }
    const radius = () => hold ? base() * (1 + Math.min(1, Math.max(0, (performance.now() - hold.t) / 1000 - .14) / K.charge) * (K.chargeMul - 1)) : base();
    VoxoBPhoto.lookPad(pad, (e) => { const h = hold; if (!h || !h.p) return; const r = radius(); hold = null; aim.visible = false; blast(h.p, r) });
    pad.addEventListener('pointerdown', (e) => { if (hold) { hold = null; aim.visible = false; return } if (e.button) return; settle(); hold = { t: performance.now(), p: hitAt(e), x: e.clientX, y: e.clientY }; grow() });
    pad.addEventListener('pointermove', (e) => { if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 6) { hold = null; aim.visible = false; needR = true } });
    ['pointerup', 'pointercancel'].forEach(n => pad.addEventListener(n, () => { hold = null; aim.visible = false; needR = true }));
    function grow() { if (!hold || !hold.p) return; requestAnimationFrame(grow); const r = radius(), full = r >= base() * K.chargeMul - .01; aim.visible = performance.now() - hold.t > 120; aim.position.copy(hold.p); aim.scale.setScalar(r * (full ? 1 + .04 * Math.sin(performance.now() / 28) : 1)); aim.material.color.set(full ? 0xff4422 : 0xffb020); needR = true }
    function syncUI() { $('blH').textContent = t('hint'); $('blN').textContent = S.broken ? '💥 ' + S.broken.toLocaleString() : ''; $('blN').title = t('broke'); $('blR').textContent = '⏪ ' + t('back'); $('blR').disabled = !last(); $('blX').setAttribute('aria-label', t('close')) }
    $('blR').onclick = () => { if (!rewind()) snd('click') }; $('blX').onclick = () => toggle(false);
    function toggle(v) { if (v === S.on) return; if (v && playing) togPlay(); if (window.VoxoBSmooth) VoxoBSmooth.suspend(v); if (!v) settle(); S.on = v; document.body.classList.toggle('blast', v); hold = null; aim.visible = false; if (v) { S.broken = 0; clearGhost() } syncUI(); if (window.VoxoBDock) VoxoBDock.sync(); snd('click'); onR() }
    document.addEventListener('keydown', e => { if (!S.on) return; if (e.key === 'Escape') toggle(false); else if ((e.key === 'r' || e.key === 'R' || e.key === 'Backspace') && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); rewind() } }, true);
    const _sl = setLang; setLang = function (l) { _sl(l); syncUI() }; syncUI(); requestAnimationFrame(tick);

    // a bomb in the hand: it flies in an arc and goes off where it lands
    const bombM = litMat({ defines: { INSTV: '' } });
    function throwBomb(from, dir, r = base() * 1.35) { const g = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .5, .5), bombM, 1); g.setMatrixAt(0, new THREE.Matrix4()); g.geometry.setAttribute('iC', new THREE.InstancedBufferAttribute(new Uint8Array([40, 40, 48, 0]), 4, true)); g.frustumCulled = false; g.castShadow = true; g.position.copy(from); scn.add(g); bombs.push({ m: g, p: from.clone(), v: dir.clone().multiplyScalar(19).add(new THREE.Vector3(0, 4.5, 0)), t: 0, r }); snd('place') }
    const chips = (x, y, z, c, n = 9) => { for (let i = 0; i < n; i++) chip(x + .2 + Math.random() * .6, y + .2 + Math.random() * .6, z + .2 + Math.random() * .6, (Math.random() - .5) * 5, 2 + Math.random() * 4, (Math.random() - .5) * 5, c, 0, .12 + Math.random() * .16, .7) };
    const api = { S, K, blast, rewind, toggle, throwBomb, chips, settle, base, step: (dt) => { step(dt, dt); draw() }, busy, get on() { return S.on }, set kick(f) { S.kick = f }, set torch(f) { torchF = f; torch() } }; window.VoxoBBlast = api; return api;
  })();
