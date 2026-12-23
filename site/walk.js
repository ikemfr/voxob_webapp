  // ===== VoxoB Walk: step into the model =====
  // First person, at the size of a small figure: walk, run, jump, climb single steps, fly. Break and place voxels at the
  // crosshair, throw bombs, carry a torch at night. Mouse and keys on a desktop; on a phone the left thumb walks and the right looks.
  const VoxoBWalk = (() => {
    const TXT = {
      en: { close: 'Leave', keys: 'WASD move · mouse look · Space jump · Shift run · left click break · right click place · B bomb · F fly · L torch · P photo · Esc leave', touch: 'Left thumb walks, right thumb looks · tap to break or place', click: 'Click to look around', jump: 'Jump', dig: 'Break', put: 'Place', bomb: 'Bomb', fly: 'Fly', torch: 'Torch', photo: 'Photo from here' },
      ja: { close: '出る', keys: 'WASD 移動・マウス 見回す・Space ジャンプ・Shift 走る・左クリック こわす・右クリック 置く・B 爆弾・F 飛ぶ・L ライト・P 写真・Esc 出る', touch: '左の親指で歩く・右の親指で見回す・タップで こわす / 置く', click: 'クリックで見回す', jump: 'ジャンプ', dig: 'こわす', put: '置く', bomb: '爆弾', fly: '飛ぶ', torch: 'ライト', photo: 'ここから写真' },
    };
    Object.keys(I18N).forEach(l => { if (I18N[l].WK) TXT[l] = I18N[l].WK }); const t = (k) => (TXT[lang] || TXT.en)[k] ?? TXT.en[k];
    const K = { walk: 5.4, run: 9, fly: 13, acc: 14, air: 3.2, jump: 8.6, up: 24, down: 31, h: 1.8, r: .3, eye: 1.62, reach: 9, fov: 70, fovRun: 78, sens: .0023, touch: .0062 };
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)');
    const P = { on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), yaw: 0, pitch: 0, fly: false, ground: false, lag: 0, dip: 0, bob: 0, amp: 0, put: false, torch: null, intro: 0, hit: null };
    const keys = new Set(), stick = { x: 0, y: 0, id: null }, act = { dig: false, put: false, t: 0 }; let saved = null, fov = K.fov, lt = 0, hot = [], from = null;
    const solid = (x, y, z) => y < 0 || (inB(x, y, z) && occ[x + occW * (y + occH * z)] > 0);
    function blocked(x, y, z) { const a = Math.floor(x - K.r), b = Math.floor(x + K.r), c = Math.floor(z - K.r), d = Math.floor(z + K.r), e = Math.floor(y), f = Math.floor(y + K.h - .001); for (let j = e; j <= f; j++) for (let k = c; k <= d; k++) for (let i = a; i <= b; i++) if (solid(i, j, k)) return true; return false }

    // a good place to start: open ground on the side you are looking from, with a view of the model
    function spawn() {
      // a world may name its best starting point; go on from there until no step blocks the view
      const sp = window.VoxoBWorlds && VoxoBWorlds.spot(), top = (x, z) => { for (let y = H - 1; y >= 0; y--) if (solid(Math.floor(x), y, Math.floor(z))) return y + 1; return 0 };
      if (sp) for (let k = 0; k < 9; k++) { const dx = -Math.sin(sp[2]), dz = -Math.cos(sp[2]), x = sp[0] + dx * k, z = sp[1] + dz * k, y = top(x, z); if (!y || blocked(x, y, z) || [1, 2, 3, 4].some(j => top(x + dx * j, z + dz * j) > y)) continue; P.p.set(x, y, z); P.yaw = sp[2]; P.pitch = sp[3]; return }
      const f = new THREE.Vector3(cam.position.x - W / 2, 0, cam.position.z - D / 2).normalize(), mid = new THREE.Vector3(W / 2, 0, D / 2), R = Math.hypot(W, D) / 2, tops = []; let best = null;
      for (let z = 0; z < D; z += Math.max(1, D >> 5)) for (let x = 0; x < W; x += Math.max(1, W >> 5)) for (let y = 0, run = 0; y <= H; y++) { if (y < H && solid(x, y, z)) { run = 0; continue } if (++run < 3) continue; const g = y - 2; if (!solid(x, g - 1, z) || (g === 0 && !solid(x, 0, z) && occ.length)) { if (g !== 0) continue } tops.push([x + .5, g, z + .5]); break }
      const hs = tops.filter(q => q[1] > 0).map(q => q[1]).sort((a, b) => a - b), med = hs.length ? hs[hs.length >> 1] : 0;
      for (const [x, y, z] of tops) { if (blocked(x, y, z)) continue; const dx = mid.x - x, dz = mid.z - z, l = Math.hypot(dx, dz) || 1; let free = 0; while (free < 16 && free < l && !solid(Math.floor(x + dx / l * free), y + 1, Math.floor(z + dz / l * free))) free++;
        const side = (-dx * f.x - dz * f.z) / R, s = Math.min(free, 10) * 1 + side * 9 - Math.abs(y - med) * .9 - (y === 0 && hs.length ? 6 : 0) - (l > R * .95 ? 4 : 0); if (!best || s > best.s) best = { s, x, y, z } }
      if (!best) best = { x: mid.x + f.x * (R + 3), y: 0, z: mid.z + f.z * (R + 3) }; P.p.set(best.x, best.y, best.z); const dx = mid.x - best.x, dz = mid.z - best.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.min(.35, Math.max(-.1, Math.atan2(H * .35 - best.y, Math.hypot(dx, dz) + 6) * .6));
    }
    const eye = (o = new THREE.Vector3()) => o.set(P.p.x, P.p.y + K.eye - P.lag - P.dip + (calm.matches ? 0 : Math.abs(Math.sin(P.bob)) * .07 * P.amp), P.p.z), dirOf = (o = new THREE.Vector3()) => o.set(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
    const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
    function place() { eye(cam.position); E.set(P.pitch, P.yaw, calm.matches ? 0 : Math.sin(P.bob) * .004 * P.amp); qB.setFromEuler(E); cam.quaternion.copy(qB); if (from) { const u = Math.min(1, P.intro / .55), k = 1 - Math.pow(1 - u, 3); cam.position.lerpVectors(from.p, cam.position, k); cam.quaternion.copy(qA.copy(from.q).slerp(qB, k)); if (u >= 1) from = null } cam.updateMatrixWorld(); needR = true }
    { const u = uCam; uCam = function () { if (P.on) { place(); ren.render(scn, cam) } else u() } }

    function step(dt) {
      const sp = P.fly ? K.fly : keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(stick.x, stick.y) > .97 ? K.run : K.walk; let fx = 0, fz = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) fz++; if (keys.has('KeyS') || keys.has('ArrowDown')) fz--; if (keys.has('KeyA') || keys.has('ArrowLeft')) fx--; if (keys.has('KeyD') || keys.has('ArrowRight')) fx++; fx += stick.x; fz -= stick.y; const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l }
      const s = Math.sin(P.yaw), c = Math.cos(P.yaw), tx = (fx * c - fz * s) * sp, tz = (-fx * s - fz * c) * sp, k = 1 - Math.exp(-(P.ground || P.fly ? K.acc : K.air) * dt); P.v.x += (tx - P.v.x) * k; P.v.z += (tz - P.v.z) * k;
      if (P.fly) { const up = (keys.has('Space') || P.jump ? 1 : 0) - (keys.has('KeyC') || keys.has('ControlLeft') || (keys.has('ShiftLeft') && !l) ? 1 : 0); P.v.y += (up * K.fly * .7 - P.v.y) * k }
      else { P.v.y -= (P.v.y > 0 ? K.up : K.down) * dt; P.coy = P.ground ? .09 : Math.max(0, (P.coy || 0) - dt); if ((keys.has('Space') || P.jump) && P.coy > 0) { P.v.y = K.jump; P.coy = 0; P.ground = false; foot(1.2) } }
      const n = Math.max(1, Math.ceil(P.v.length() * dt / .25)), h = dt / n, vy0 = P.v.y, was = P.ground; let hitY = false;
      for (let i = 0; i < n; i++) {
        for (const ax of ['x', 'z']) { const d = P.v[ax] * h; if (!d) continue; const q = P.p.clone(); q[ax] += d; if (!blocked(q.x, q.y, q.z)) { P.p[ax] = q[ax]; continue } const y1 = Math.floor(P.p.y + 1.001); if ((P.ground || was) && !P.fly && !blocked(q.x, y1, q.z) && !blocked(P.p.x, y1, P.p.z)) { P.lag += P.p.y - y1; P.p.y = y1; P.p[ax] = q[ax]; P.lag = Math.max(-1.1, P.lag) } else P.v[ax] = 0 }
        const y = P.p.y + P.v.y * h; if (!blocked(P.p.x, y, P.p.z)) P.p.y = y; else { if (P.v.y < 0) { P.p.y = Math.max(0, Math.floor(P.p.y + 1e-3)); if (blocked(P.p.x, P.p.y, P.p.z)) P.p.y = Math.ceil(P.p.y + .5); hitY = true } P.v.y = 0 }
      }
      P.ground = hitY || (!P.fly && P.v.y <= 0 && blocked(P.p.x, P.p.y - .05, P.p.z)); if (P.ground && !was && vy0 < -7) { P.dip += Math.min(.5, -vy0 * .022); foot(1.6) }
      P.lag *= Math.exp(-13 * dt); P.dip *= Math.exp(-9 * dt); const R = Math.max(W, D) * 2.2, ox = P.p.x - W / 2, oz = P.p.z - D / 2, o = Math.hypot(ox, oz); if (o > R) { P.p.x = W / 2 + ox / o * R; P.p.z = D / 2 + oz / o * R }
      const g = Math.hypot(P.v.x, P.v.z), on = P.ground && g > .6; P.amp += ((on ? Math.min(1, g / 7) : 0) - P.amp) * (1 - Math.exp(-10 * dt)); if (on) { const b = P.bob; P.bob += dt * (3.4 + g * .92); if (Math.floor(b / Math.PI) !== Math.floor(P.bob / Math.PI)) foot(.55 + g / 14) }
      const f0 = cam.aspect < 1 ? K.fov + 12 : K.fov, tf = !calm.matches && g > K.walk + 1.2 ? f0 + K.fovRun - K.fov : f0; if (Math.abs(tf - fov) > .05) { fov += (tf - fov) * (1 - Math.exp(-8 * dt)); cam.fov = fov; cam.updateProjectionMatrix() }
    }
    const foot = (k) => { const a = snd.au && snd.au(); if (a) { const t0 = a.ctx.currentTime, j = .85 + Math.random() * .3; a.noise(t0, .055, .075 * k * a.v, 900 * j, 260 * j, .9); a.tone(105 * j, t0, .05, .05 * k * a.v, 'sine', .6, false) } };

    // ---------- the voxel in the crosshair ----------
    const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 })); box.visible = false; scn.add(box);
    function target(ndc) { const rc = new THREE.Raycaster(); rc.setFromCamera(ndc || new THREE.Vector2(0, 0), cam); const h = voxRay(rc.ray); if (!h) return null; const c = new THREE.Vector3(h.ex.x + .5, h.ex.y + .5, h.ex.z + .5); return c.distanceTo(cam.position) <= K.reach + (ndc ? 8 : 0) ? h : null }
    function dig(h) { if (!h) return; const e = V()[vk(h.ex.x, h.ex.y, h.ex.z)]; if (!e) return; const a = delV(h.ex.x, h.ex.y, h.ex.z); if (!a) return; pU([a]); VoxoBBlast.chips(h.ex.x, h.ex.y, h.ex.z, rgbI(e.c)); after('erase') }
    function put(h) { if (!h) return; const x = h.ex.x + h.n[0], y = h.ex.y + h.n[1], z = h.ex.z + h.n[2]; if (!inB(x, y, z) || (Math.abs(x + .5 - P.p.x) < .5 + K.r && Math.abs(z + .5 - P.p.z) < .5 + K.r && y + 1 > P.p.y && y < P.p.y + K.h)) return; const a = setV(x, y, z, color); if (a) { pU([a]); after('place') } }
    function after(s) { const m = mode; mode = 'draw'; snd(s); mode = m; d2D(); uCnt(); if (typeof autoSave === 'function') { clearTimeout(P.sv); P.sv = setTimeout(autoSave, 900) } }
    const bomb = () => { const d = dirOf(); VoxoBBlast.throwBomb(eye().addScaledVector(d, .8), d) };

    function tick(now) {
      if (!P.on) return; requestAnimationFrame(tick); const dt = Math.max(0, Math.min(.05, (now - lt) / 1000)) /* the first frame may carry a time from before the start */; lt = now; P.intro += dt; if (!from) { for (let a = dt; a > 0; a -= .0167) step(Math.min(a, .0167)) } place();
      const h = P.hit = coarse.matches ? null : target(); box.visible = !!h; if (h) box.position.set(h.ex.x + .5, h.ex.y + .5, h.ex.z + .5); if ((act.dig || act.put) && now - act.t > 170) { act.t = now; act.dig ? dig(h) : put(h) } ren.render(scn, cam);
    }

    // ---------- controls ----------
    const pad = document.createElement('div'); pad.id = 'wkPad'; pad.innerHTML = '<div id="wkX"></div><div id="wkS"><i></i></div>'; const bar = document.createElement('div'); bar.id = 'wkB'; bar.className = 'stbar'; bar.innerHTML = '<div id="wkH"></div><button data-w="fly">🕊</button><button data-w="torch">🔦</button><button data-w="photo">📸</button><button data-w="close" class="phx">✕</button>';
    const tb = document.createElement('div'); tb.id = 'wkT'; tb.innerHTML = '<button data-w="mode">⛏</button><button data-w="bomb">💣</button><button data-w="jump">⤒</button>'; const tip = document.createElement('div'); tip.id = 'wkTip'; [pad, bar, tb, tip].forEach(e => $('v3').appendChild(e));
    const B = (k) => $('v3').querySelector(`[data-w="${k}"]`);
    pad.addEventListener('contextmenu', e => e.preventDefault());
    const lock = () => { if (coarse.matches || !pad.requestPointerLock) return; try { const r = pad.requestPointerLock(); if (r && r.catch) r.catch(() => { }) } catch (e) { } }, locked = () => document.pointerLockElement === pad;
    const look = (dx, dy, k) => { P.yaw -= dx * k; P.pitch = Math.max(-1.54, Math.min(1.54, P.pitch - dy * k)) }; const ps = new Map();
    pad.addEventListener('pointerdown', e => {
      e.preventDefault(); if (e.pointerType === 'mouse') { if (!locked()) { lock(); ps.set('m', { x: e.clientX, y: e.clientY }) } if (locked() || !pad.requestPointerLock) { act.t = performance.now(); if (e.button === 0) { act.dig = true; dig(target()) } else if (e.button === 2) { act.put = true; put(target()) } else if (e.button === 1) pick() } return }
      try { pad.setPointerCapture(e.pointerId) } catch (x) { } const r = pad.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (stick.id === null && x < r.width * .45 && y > r.height * .35) { stick.id = e.pointerId; stick.ox = x; stick.oy = y; const s = $('wkS'); s.style.left = x + 'px'; s.style.top = y + 'px'; s.classList.add('on') } else ps.set(e.pointerId, { x: e.clientX, y: e.clientY, mv: 0, t: performance.now() });
    });
    pad.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') { if (locked()) look(e.movementX, e.movementY, K.sens); else if (e.buttons && ps.has('m')) { const p = ps.get('m'); look(e.clientX - p.x, e.clientY - p.y, K.sens * 1.6); p.x = e.clientX; p.y = e.clientY } return }
      if (e.pointerId === stick.id) { const r = pad.getBoundingClientRect(); let x = (e.clientX - r.left - stick.ox) / 46, y = (e.clientY - r.top - stick.oy) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } stick.x = x; stick.y = y; $('wkS').firstChild.style.transform = `translate(${x * 34}px,${y * 34}px)`; return }
      const p = ps.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.mv += Math.hypot(dx, dy); p.x = e.clientX; p.y = e.clientY; if (p.mv > 7) look(dx, dy, K.touch);
    });
    const up = (e) => { act.dig = act.put = false; if (e.pointerType === 'mouse') { ps.delete('m'); return } if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('wkS').classList.remove('on'); $('wkS').firstChild.style.transform = ''; return } const p = ps.get(e.pointerId); ps.delete(e.pointerId); if (p && e.type === 'pointerup' && p.mv <= 7 && performance.now() - p.t < 350) { const r = c3.getBoundingClientRect(), h = target(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2)); P.put ? put(h) : dig(h) } };
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    pad.addEventListener('wheel', e => { e.preventDefault(); if (!hot.length) return; const i = Math.max(0, hot.indexOf(color)); useColor(hot[(i + (e.deltaY > 0 ? 1 : hot.length - 1)) % hot.length]) }, { passive: false });
    document.addEventListener('pointerlockchange', () => { pad.classList.toggle('lk', locked()); if (!locked()) { keys.clear(); act.dig = act.put = false } sync() });
    const OWN = /^(Key[A-Z]|Digit[1-9]|Space|Arrow|Shift|Control|Tab|Escape)/;
    addEventListener('keydown', e => {
      if (!P.on || !OWN.test(e.code) || ((e.ctrlKey || e.metaKey) && !/^Control/.test(e.code) && !P.fly) || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; keys.add(e.code);
      if (e.code === 'KeyF') fly(); else if (e.code === 'KeyL') torch(); else if (e.code === 'KeyB') bomb(); else if (e.code === 'KeyE') pick(); else if (e.code === 'KeyP') photo(); else if (e.code === 'Escape') toggle(false); else if (/^Digit/.test(e.code)) { const c = hot[+e.code[5] - 1]; if (c) useColor(c) }
    }, true);
    addEventListener('keyup', e => { if (!P.on) return; keys.delete(e.code); if (OWN.test(e.code)) e.stopImmediatePropagation() }, true); addEventListener('blur', () => { keys.clear(); act.dig = act.put = false });
    const fly = () => { P.fly = !P.fly; if (P.fly) P.v.y = 3; snd('click'); sync() }, torch = () => { P.torch = !lit(); snd('click'); sync() }, lit = () => P.torch ?? (LIGHT.env === 'sky' && LU.uStar.value > .45);
    VoxoBBlast.torch = () => { if (!P.on || !lit()) return null; const e = eye(), d = dirOf(); return { x: e.x + d.x * 1.2 + Math.cos(P.yaw) * .4, y: e.y + d.y * 1.2 - .3, z: e.z + d.z * 1.2 - Math.sin(P.yaw) * .4, w: .75 + (calm.matches ? 0 : Math.sin(performance.now() / 90) * .03) } };
    // a blast pushes whoever stands near it
    VoxoBBlast.kick = (p, r) => { if (!P.on) return; const d = eye().sub(p), l = d.length(), R = r * 2.6; if (l < R) { const k = (1 - l / R) * (9 + r * 1.6); P.v.addScaledVector(d.normalize(), k); P.v.y += k * .55; P.ground = false; P.coy = 0 } };
    function pick() { const h = target(); if (h) { const e = V()[vk(h.ex.x, h.ex.y, h.ex.z)]; if (e) useColor(e.c) } }
    function useColor(c) { sCol(c); color = c; $('cHx').value = c; if (!hot.includes(c)) { hot.unshift(c); hot.length = Math.min(9, hot.length) } sync() }
    function hotbar() { const n = new Map(), v = V(); for (const k in v) n.set(v[k].c, (n.get(v[k].c) || 0) + 1); hot = [color]; for (const [c] of [...n].sort((a, b) => b[1] - a[1])) { if (hot.length >= 9) break; const q = rgbI(c), far = hot.every(h => { const r = rgbI(h); return Math.abs((q >> 16) - (r >> 16)) + Math.abs(((q >> 8) & 255) - ((r >> 8) & 255)) + Math.abs((q & 255) - (r & 255)) > 60 }); if (far) hot.push(c) } }
    function photo() { if (!window.VoxoBPhoto) return; const e = eye(), d = dirOf(); toggle(false, true); const L = 6; cTgt.copy(e).addScaledVector(d, L); cD = L; cP = Math.acos(Math.max(-1, Math.min(1, -d.y))); cT = Math.atan2(-d.z, -d.x); uCam(); VoxoBPhoto.toggle(true) }
    tb.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); const k = b.dataset.w; if (k === 'jump') P.jump = true; else if (k === 'bomb') bomb(); else { P.put = !P.put; sync() } }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => tb.addEventListener(n, () => P.jump = false)); tb.addEventListener('contextmenu', e => e.preventDefault());
    B('fly').onclick = fly; B('torch').onclick = torch; B('photo').onclick = photo; B('close').onclick = () => toggle(false);
    function sync() {
      if (!P.on) return; $('wkH').innerHTML = ''; hot.forEach((c, i) => { const b = document.createElement('button'); b.style.background = c; b.className = c === color ? 'on' : ''; b.setAttribute('aria-label', c); b.title = String(i + 1); b.onclick = () => useColor(c); $('wkH').appendChild(b) });
      B('fly').classList.toggle('on', P.fly); B('torch').classList.toggle('on', lit()); B('mode').textContent = P.put ? '🧱' : '⛏'; [['fly', 'fly'], ['torch', 'torch'], ['photo', 'photo'], ['close', 'close'], ['bomb', 'bomb'], ['jump', 'jump']].forEach(([a, b]) => { B(a).setAttribute('aria-label', t(b)); B(a).title = t(b) }); B('mode').setAttribute('aria-label', t(P.put ? 'put' : 'dig'));
      tip.textContent = coarse.matches ? t('touch') : locked() ? t('keys') : t('click') + ' — ' + t('keys');
    }
    function toggle(v, keepView) {
      if (v === P.on) return; if (v && playing) togPlay(); if (window.VoxoBSmooth) VoxoBSmooth.suspend(v);
      if (v) { flushMesh(); saved = { cT, cP, cD, g: cTgt.clone(), near: cam.near }; from = calm.matches ? null : { p: cam.position.clone(), q: cam.quaternion.clone() }; P.intro = 0; P.v.set(0, 0, 0); P.fly = false; P.torch = null; P.lag = P.dip = P.amp = 0; spawn(); hotbar(); clearGhost(); fov = K.fov; cam.fov = fov; cam.near = .06; cam.updateProjectionMatrix(); P.on = true; lt = performance.now(); requestAnimationFrame(tick); tip.classList.remove('off'); setTimeout(() => tip.classList.add('off'), 9000); snd('gen') }
      else { P.on = false; keys.clear(); act.dig = act.put = false; if (locked()) document.exitPointerLock(); box.visible = false; cam.fov = 45; cam.near = saved.near; cam.updateProjectionMatrix(); if (!keepView) { cT = saved.cT; cP = saved.cP; cD = saved.cD; cTgt.copy(saved.g) } snd('click') }
      document.body.classList.toggle('walk', v); if (window.VoxoBDock) VoxoBDock.sync(); sync(); onR();
    }
    const _sl = setLang; setLang = function (l) { _sl(l); sync() };
    const api = { P, K, keys, toggle, step, blocked, target, dig, put, get on() { return P.on } }; window.VoxoBWalk = api; return api;
  })();
