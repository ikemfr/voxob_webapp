  // ===== VoxoB Dock: the big buttons under the 3D view, and the light =====
  // Light (hour of the day, glowing colours) · Photo · Walk · Blast · full view. Modes that take over the view hide everything else.
  (() => {
    const TXT = {
      en: { light: 'Light', photo: 'Photo', walk: 'Walk in', blast: 'Blast', full: 'View only', exit: 'Back to editing', lt: 'LIGHT', morning: 'Morning', noon: 'Noon', evening: 'Evening', night: 'Night', studio: 'Studio', flow: 'Let time pass', gl: 'Make this colour shine', gl0: 'Shining:', more: 'More', gk: 'Glow', q: 'Quality', qs: ['Auto', 'High', 'Light', 'Flat'], tip: { light: 'Sun, night and glowing colours (T)', photo: 'Traces real light through the model (P)', walk: 'Step inside and walk around (W)', blast: 'Blow holes into it; you can always rewind (X)', full: 'Hide the panels (V)' } },
      ja: { light: '光', photo: '写真', walk: '中に入る', blast: 'ドカン', full: '眺める', exit: '編集に戻る', lt: '光', morning: '朝', noon: '昼', evening: '夕', night: '夜', studio: 'スタジオ', flow: '時間を流す', gl: 'この色を光らせる', gl0: '光っている色:', more: '詳しく', gk: '光の強さ', q: '画質', qs: ['自動', 'きれい', '軽い', '影なし'], tip: { light: '太陽・夜・光る色（T）', photo: '本物の光の計算で撮る（P）', walk: '作品の中を歩く（W）', blast: '爆破する。いつでも巻き戻せる（X）', full: 'パネルを隠して眺める（V）' } },
    };
    Object.keys(I18N).forEach(l => { if (I18N[l].DK) TXT[l] = I18N[l].DK }); const t = (k) => (TXT[lang] || TXT.en)[k] ?? TXT.en[k];
    const dock = document.createElement('div'); dock.id = 'dock'; dock.setAttribute('role', 'toolbar'); const ITEMS = [['light', '🌤'], ['photo', '📸'], ['walk', '🚶'], ['blast', '💣'], ['full', '⛶']];
    ITEMS.forEach(([id, ic]) => { const b = document.createElement('button'); b.id = 'dk_' + id; b.innerHTML = `<i>${ic}</i><span></span>`; b.onclick = () => run(id); dock.appendChild(b) }); $('v3').appendChild(dock);
    const pop = document.createElement('div'); pop.id = 'ltP'; pop.hidden = true; pop.innerHTML = `<div class="lth"><b id="ltTt"></b><output id="ltO"></output><button class="phx" id="ltX">✕</button></div><input type="range" id="ltS" min="0" max="24" step=".05"><div class="ltp" id="ltPr"></div><div class="ltg"><button id="ltF"></button><button id="ltG"></button></div><div class="ltc" id="ltC"></div><details><summary id="ltM"></summary><label class="ltk"><span id="ltKl"></span><input type="range" id="ltK" min="0" max="2" step=".05"></label><label class="ltk"><span id="ltQl"></span><select class="hsel" id="ltQ"></select></label></details>`; $('v3').appendChild(pop);
    const PRE = [['morning', 6.7, '🌅'], ['noon', 13, '☀️'], ['evening', 17.7, '🌇'], ['night', 22, '🌙'], ['studio', null, '🎞']]; let flow = false, lastDay = null;
    const later = () => { clearTimeout(later.t); later.t = setTimeout(() => autoSave(), 500) };
    function setHour(h) { LIGHT.env = 'sky'; LIGHT.t = ((h % 24) + 24) % 24; applyLight(); onLight() }
    // the grid lines are light at night and dark by day, so they follow the hour; everything that shows the hour does too
    window.onLight = () => { const d = LIGHT.env + (LU.uHor.value.x + LU.uHor.value.y + LU.uHor.value.z > .7); if (d !== lastDay) { lastDay = d; rebGrid() } if (!pop.hidden) sync(); const p = document.querySelector('[data-ph="time"]'); if (p && document.activeElement !== p) p.value = LIGHT.t };
    // helper lines belong to editing: none of them while a mode has the view
    const showGrid = () => { const s = document.body.classList.contains('stage'); if (gG) gG.visible = !s; LU.uEdge.value = g3d && !s ? .2 : .07; needR = true };
    { const r = rebGrid; rebGrid = function () { r(); showGrid() } }
    function sync() {
      const m = ['photo', 'walk', 'blast'].find(k => document.body.classList.contains(k)); document.body.classList.toggle('stage', !!m || document.body.classList.contains('full')); if (m && !pop.hidden) pop.hidden = true; document.body.classList.toggle('ltO', !pop.hidden); showGrid();
      ITEMS.forEach(([id]) => { const b = $('dk_' + id), on = id === 'light' ? !pop.hidden : document.body.classList.contains(id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.querySelector('span').textContent = id === 'full' && on ? t('exit') : t(id); b.dataset.tip = t('tip')[id]; b.setAttribute('aria-label', t(id)) });
      if (pop.hidden) return; $('ltTt').textContent = '🌤 ' + t('lt'); $('ltS').value = LIGHT.t; $('ltO').textContent = LIGHT.env === 'studio' ? t('studio') : `${LIGHT.t | 0}:${String(Math.floor(LIGHT.t % 1 * 60)).padStart(2, '0')}`; $('ltS').setAttribute('aria-label', t('lt')); $('ltX').setAttribute('aria-label', '✕');
      $('ltPr').innerHTML = ''; PRE.forEach(([k, h, ic]) => { const b = document.createElement('button'), on = h === null ? LIGHT.env === 'studio' : LIGHT.env === 'sky' && Math.abs(LIGHT.t - h) < .3; b.innerHTML = `<i>${ic}</i>${t(k)}`; b.classList.toggle('on', on); b.onclick = () => { flow = false; if (h === null) { LIGHT.env = 'studio'; applyLight(); onLight(); sync() } else glide(h); snd('click'); later() }; $('ltPr').appendChild(b) });
      $('ltF').textContent = '⏳ ' + t('flow'); $('ltF').classList.toggle('on', flow); const c = hex6(color).toLowerCase(), g = GLOW.has(c); $('ltG').innerHTML = `<em style="background:${c}"></em>💡 ${t('gl')}`; $('ltG').classList.toggle('on', g); $('ltG').setAttribute('aria-pressed', String(g));
      $('ltC').innerHTML = GLOW.size ? `<span>${t('gl0')}</span>` : ''; [...GLOW].slice(0, 24).forEach(c => { const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', c); b.onclick = () => shine(c, false); $('ltC').appendChild(b) });
      $('ltM').textContent = t('more'); $('ltKl').textContent = t('gk'); $('ltK').value = LIGHT.glow; $('ltQl').textContent = t('q'); const q = $('ltQ'); q.innerHTML = ''; t('qs').forEach((n, i) => { const o = document.createElement('option'); o.value = i; o.textContent = n; q.appendChild(o) }); q.value = quality;
    }
    // slide to an hour instead of jumping: the shadows sweep across the model
    let gl = 0; function glide(h) { const a = LIGHT.t; let d = h - a; if (Math.abs(d) > 12) d -= 24 * Math.sign(d); if (LIGHT.env === 'studio' || matchMedia('(prefers-reduced-motion: reduce)').matches) { setHour(h); sync(); return } const id = ++gl, t0 = performance.now(), T = 420 + Math.abs(d) * 45; (function f(n) { if (id !== gl) return; const u = Math.min(1, (n - t0) / T), e = u * u * (3 - 2 * u); setHour(a + d * Math.max(0, e)); if (u < 1) requestAnimationFrame(f); else sync() })(t0) }
    function shine(c, on) { c = hex6(c).toLowerCase(); if (on === undefined) on = !GLOW.has(c); if (on) GLOW.add(c); else GLOW.delete(c); rebMesh(); snd(on ? 'gen' : 'click'); sync(); later() }
    $('ltS').oninput = () => { flow = false; gl++; setHour(+$('ltS').value); later() }; $('ltF').onclick = () => { flow = !flow; gl++; if (flow && LIGHT.env !== 'sky') setHour(LIGHT.t); snd('click'); sync() }; $('ltG').onclick = () => shine(color); $('ltK').oninput = () => { LIGHT.glow = +$('ltK').value; LU.uGlowK.value = .9 + .7 * LIGHT.glow; needR = true }; $('ltX').onclick = () => run('light');
    { const u = updCol; updCol = function () { u(); if (!pop.hidden) sync() } }
    // choosing a background colour is asking for the studio
    ['bgTp', 'bgC1', 'bgC2'].forEach(id => $(id).addEventListener('change', () => { LIGHT.env = 'studio'; applyLight(); onLight(); later() }));

    function run(id) {
      const b = document.body.classList;
      if (id === 'light') { pop.hidden = !pop.hidden; if (pop.hidden) flow = false; snd('click') } else { flow = false; if (id === 'photo') VoxoBPhoto.toggle(!VoxoBPhoto.on); else if (id === 'walk') VoxoBWalk.toggle(!VoxoBWalk.on); else if (id === 'blast') VoxoBBlast.toggle(!VoxoBBlast.on); else { b.toggle('full'); pop.hidden = true; clearGhost(); snd('click') } }
      sync(); if (id !== 'light') onR();
    }
    const KEYS = { t: 'light', p: 'photo', w: 'walk', x: 'blast', v: 'full' };   // B, G and the other letters belong to the drawing tools
    addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || !e.key || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.type !== 'range') return; const b = document.body.classList; if (e.key === 'Escape' && b.contains('full')) { run('full'); return } const k = KEYS[e.key.toLowerCase()]; if (!k || document.querySelector('.mbg.on')) return; const m = ['photo', 'walk', 'blast'].find(x => b.contains(x)); if (m && m !== k) return; e.preventDefault(); e.stopImmediatePropagation(); run(k) });

    // ---------- the hint line steps aside once the view has been turned; tool messages always show ----------
    const hint = $('v3hint'), fit = () => hint.classList.toggle('off', moved && hint.textContent === T('v3hint')); let moved = false; try { moved = localStorage.getItem('vs_orb') === '1' } catch (e) { }
    new MutationObserver(fit).observe(hint, { childList: true, characterData: true, subtree: true }); { const a = [cT, cP]; let n = 0; const u = uCam; uCam = function () { u(); if (!moved && (Math.abs(cT - a[0]) > .01 || Math.abs(cP - a[1]) > .01)) { a[0] = cT; a[1] = cP; if (++n > 40) { moved = true; try { localStorage.setItem('vs_orb', '1') } catch (e) { } fit() } } } } fit();

    // ---------- dragging empty space turns the view, so the left button alone is enough to look around ----------
    c3.addEventListener('mousedown', e => { if (e.button === 0 && !e.altKey && !d3 && !pasteMode && !clusterCopyMode && !tAnc && !ray3D(e)) { d3 = true; p3 = e.shiftKey; lm = { x: e.clientX, y: e.clientY }; c3.style.cursor = 'grabbing' } }); addEventListener('mouseup', () => { if (c3.style.cursor) { c3.style.cursor = ''; d3 = false } });

    // ---------- time passing, and a lighter picture when the device cannot keep up ----------
    let quality = '0', slow = 0, fast = 0, lastF = 0, lr = 0, auto = 0; try { quality = localStorage.getItem('vs_q') || '0' } catch (e) { }
    const dprMax = ren.getPixelRatio();
    function setQ(level) { const p = [dprMax, Math.min(1, dprMax), Math.min(1, dprMax), Math.min(1, dprMax)][level]; if (level === 1 && dl1.shadow.mapSize.x !== 1024 || level === 0 && dl1.shadow.mapSize.x !== 2048) { dl1.shadow.mapSize.setScalar(level ? 1024 : 2048); if (dl1.shadow.map) { dl1.shadow.map.dispose(); dl1.shadow.map = null } } LIGHT.q = level < 2 ? 2 : level === 2 ? 1 : 0; if (ren.getPixelRatio() !== p) { ren.setPixelRatio(p); onR() } applyLight(); vMats.forEach(m => m.needsUpdate = true); stage.material.needsUpdate = true; LG.dirty = true }
    const applyQ = () => { auto = 0; setQ(quality === '2' ? 1 : quality === '3' ? 2 : 0) }; $('ltQ').onchange = () => { quality = $('ltQ').value; try { localStorage.setItem('vs_q', quality) } catch (e) { } applyQ(); onLight() };
    let draws = 0; { const r = ren.render; ren.render = (s, c) => { if (s === scn) draws++; r(s, c) } }
    function tick(n) {
      requestAnimationFrame(tick); const dt = n - lastF; lastF = n; if (flow && dt < 500) { setHour(LIGHT.t + dt / 1000 * .62); $('ltS').value = LIGHT.t }
      // only frames that follow one another while something moves say anything about speed
      if (quality === '0' && draws > lr && dt < 400 && !document.hidden && !VoxoBPhoto.on && auto < 3) { slow = dt > 42 ? slow + 1 : Math.max(0, slow - 2); if (slow > 36) { slow = 0; setQ(++auto) } } lr = draws;
    }
    requestAnimationFrame(tick); if (quality !== '0') applyQ();
    const _sl = setLang; setLang = function (l) { _sl(l); sync() }; sync(); onLight();
    window.VoxoBDock = { sync, run, setHour, glide, shine, setQ, get flow() { return flow } };
  })();
