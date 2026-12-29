  // ===== VoxoB UI layout =====
  // Re-arranges the existing controls (ids and handlers unchanged) into:
  //  header  : undo / redo / ✨ Next move … view toggles · Export (primary) · ⚙ menu (theme, language, sound, wire, share, BG, About)
  //  left    : draw / delete / colour switch, tools in a 2-column grid, brush · snap · symmetry
  //  right   : five tabs instead of one long scroll — Make · Colour · Motion · Edit · File (last tab remembered)
  //  phones  : a bottom bar in thumb reach opens the tools or a tab as a bottom sheet; the header keeps undo / redo / next / export
  (() => {
    const U = {
      en: { make: 'Make', color: 'Color', anim: 'Motion', edit: 'Edit', file: 'File', tools: 'Tools', menu: 'Settings', close: 'Close', view: 'View' },
      ja: { make: '作る', color: '色', anim: '動き', edit: '編集', file: 'ファイル', tools: 'ツール', menu: '設定', close: '閉じる', view: '表示' },
    };
    Object.keys(I18N).forEach(l => U[l] = I18N[l].UI);
    const u = (k) => (U[lang] || U.en)[k];
    const TABS = [['make', 'add', ['ptWd', 'ptCv', 'ptGn']], ['color', 'palette', ['ptCl', 'ptSty']], ['anim', 'film', ['ptAG']], ['edit', 'cut', ['ptAc', 'ptCP']], ['file', 'folder', ['ptPj', 'ptSz', 'ptMd']]];
    const mobile = () => matchMedia('(max-width: 900px)').matches;
    document.body.classList.add('ui2');

    // ---------- header ----------
    const hd = $('hd'), copy = hd.querySelector('.m-hide');
    const sp = document.createElement('div'); sp.className = 'hsp';
    const gear = document.createElement('button'); gear.className = 'hb'; gear.id = 'hGear'; gear.setAttribute('aria-haspopup', 'true'); gear.setAttribute('aria-expanded', 'false');
    const menu = document.createElement('div'); menu.id = 'gearM'; menu.setAttribute('role', 'menu');
    menu.appendChild($('mxR')); if (copy) { copy.classList.remove('m-hide'); copy.className = 'gcopy'; menu.appendChild(copy) }
    $('mExtra').remove();
    document.body.appendChild(menu);
    // small groups floating over the picture: name · undo/redo · next move … views · clear, settings · export
    const grp = (cls, ...els) => { const g = document.createElement('div'); g.className = 'grp ' + cls; els.forEach(e => e && g.appendChild(e)); hd.appendChild(g); return g }, h1 = hd.querySelector('h1');
    h1.innerHTML = '<svg viewBox="0 0 22 24" aria-hidden="true"><path fill="#ffd23f" d="M11 1l10 5.7-10 5.7L1 6.7z"/><path fill="#ff7a4d" d="M1 6.7l10 5.7v11L1 17.7z"/><path fill="#d8472f" d="M21 6.7l-10 5.7v11l10-5.7z"/></svg>VoxoB';
    grp('', h1); grp('', $('hU'), $('hR')); grp('', $('hNx')); hd.appendChild(sp); grp('', $('hMV'), $('hTog2D')); grp('', $('hClr'), gear); grp('pri', $('hEx'));
    hd.querySelectorAll('.hs').forEach(e => e.remove());
    const placeMenu = () => { const r = gear.getBoundingClientRect(); menu.style.top = (r.bottom + 6) + 'px'; menu.style.right = Math.max(8, innerWidth - r.right) + 'px' };
    const setMenu = (on) => { menu.classList.toggle('on', on); gear.setAttribute('aria-expanded', String(on)); if (on) placeMenu() };
    gear.onclick = (e) => { e.stopPropagation(); setMenu(!menu.classList.contains('on')) };
    document.addEventListener('pointerdown', (e) => { if (menu.classList.contains('on') && !menu.contains(e.target) && e.target !== gear) setMenu(false) });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setMenu(false); closeSheets() } });
    menu.addEventListener('click', (e) => { if (e.target.closest('button')) setTimeout(() => setMenu(false), 0) });

    // ---------- left: tools in two columns, the switch on top ----------
    $('lp').classList.add('ui2lp');
    // snapping and symmetry are for later: one fold keeps the card short
    const more = document.createElement('details'); more.className = 'lpm'; const ms = document.createElement('summary'); more.appendChild(ms); const sn = document.createElement('div'); sn.className = 'lps'; sn.append($('ltSn'), $('snSel')); more.append(sn, $('ltSym').closest('.lps')); $('lp').appendChild(more);

    // ---------- right: tabs ----------
    const rp = $('rp'), bar = document.createElement('div'); bar.className = 'rtabs'; bar.setAttribute('role', 'tablist'); rp.before(bar);
    const secOf = {}; rp.querySelectorAll(':scope > .ps').forEach(ps => { const t = ps.querySelector('.pt'); const tab = t && TABS.find(([, , ids]) => ids.includes(t.id)); ps.dataset.tab = tab ? tab[0] : 'make'; secOf[ps.dataset.tab] = (secOf[ps.dataset.tab] || 0) + 1 });
    // keep each tab's sections in the listed order
    TABS.forEach(([id, , ids]) => ids.forEach(pid => { const p = $(pid) && $(pid).closest('.ps'); if (p) rp.appendChild(p) }));
    let cur = 'make', seen = false; try { const s = localStorage.getItem('vs_tab'); seen = s !== null; if (TABS.some(t => t[0] === s)) cur = s } catch (e) { }
    function showTab(id) {
      cur = id; try { localStorage.setItem('vs_tab', id) } catch (e) { }
      document.body.classList.toggle('tab-anim', id === 'anim'); xR.nextSibling && (xR.parentNode.querySelector('b').textContent = u(id));
      rp.querySelectorAll(':scope > .ps').forEach(ps => ps.hidden = ps.dataset.tab !== id);
      bar.querySelectorAll('button').forEach(b => { const on = b.dataset.tab === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)) });
      bnav.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === id && rp.classList.contains('on')));
      rp.scrollTop = 0;
    }

    // ---------- phones: bottom bar + bottom sheets ----------
    const bnav = document.createElement('nav'); bnav.id = 'bnav'; $('app').appendChild(bnav);
    const grab = (el) => { const g = document.createElement('div'); g.className = 'sgrab'; const x = document.createElement('button'), n = document.createElement('b'); x.className = 'sclose'; x.textContent = '✕'; x.onclick = closeSheets; g.append(x, n); el.prepend(g); pull(g, el); return x };
    // a sheet follows the finger and closes when it is pushed down
    function pull(g, el) { let y0 = null, d = 0; g.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; y0 = e.clientY; d = 0; g.setPointerCapture(e.pointerId); el.style.transition = 'none' }); g.addEventListener('pointermove', e => { if (y0 === null) return; d = Math.max(0, e.clientY - y0); el.style.setProperty('--drag', d + 'px') }); const end = () => { if (y0 === null) return; y0 = null; el.style.transition = ''; el.style.removeProperty('--drag'); if (d > 70) closeSheets() }; g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end) }
    const xL = grab($('lp')), xR = grab(rp);
    function closeSheets() { $('lp').classList.remove('on'); rp.classList.remove('on'); syncNav() }
    function syncNav() { document.body.classList.toggle('sheet', mobile() && (rp.classList.contains('on') || $('lp').classList.contains('on'))); bnav.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab ? (rp.classList.contains('on') && b.dataset.tab === cur) : $('lp').classList.contains('on'))) }
    function openTab(id) { const same = rp.classList.contains('on') && cur === id; $('lp').classList.remove('on'); if (same) { rp.classList.remove('on') } else { showTab(id); rp.classList.add('on') } syncNav() }
    function openTools() { const on = !$('lp').classList.contains('on'); rp.classList.remove('on'); $('lp').classList.toggle('on', on); syncNav() }

    function build() {
      bar.innerHTML = ''; TABS.forEach(([id, ic]) => { const b = document.createElement('button'); b.dataset.tab = id; b.setAttribute('role', 'tab'); b.innerHTML = `<span>${VoxoBIcons.svg(ic)}</span>${u(id)}`; b.onclick = () => showTab(id); bar.appendChild(b) });
      bnav.innerHTML = ''; const tb = document.createElement('button'); tb.innerHTML = `<span>${VoxoBIcons.svg('pencil')}</span>${u('tools')}`; tb.onclick = openTools; bnav.appendChild(tb);
      TABS.forEach(([id, ic]) => { const b = document.createElement('button'); b.dataset.tab = id; b.innerHTML = `<span>${VoxoBIcons.svg(ic)}</span>${u(id)}`; b.onclick = () => openTab(id); bnav.appendChild(b) });
      gear.innerHTML = VoxoBIcons.svg('gear'); gear.dataset.tip = u('menu'); ms.textContent = `${T('snap')} · ${T('symmetry')}`; xL.parentNode.querySelector('b').textContent = u('tools'); gear.setAttribute('aria-label', u('menu')); xL.setAttribute('aria-label', u('close')); xR.setAttribute('aria-label', u('close'));
      showTab(cur); syncNav();
    }
    // the old header drawer buttons are replaced by the bottom bar
    ['hMT', 'hMS'].forEach(id => $(id) && ($(id).style.display = 'none'));
    // tapping the canvas closes a sheet (the main script already does this for touch)
    const _sl = setLang; setLang = function (l) { _sl(l); build() };
    matchMedia('(max-width: 900px)').addEventListener('change', () => { closeSheets(); build() });
    build();

    // ---------- the timeline comes once there are frames to play, or on the Motion tab ----------
    const tl = () => document.body.classList.toggle('tl', !/\/1$/.test($('flbl').textContent.trim()) || cur === 'anim' && (!mobile() || rp.classList.contains('on')));
    new MutationObserver(tl).observe($('flbl'), { childList: true, characterData: true, subtree: true }); { const s = showTab; showTab = function (id) { s(id); tl() }; const n = syncNav; syncNav = function () { n(); tl() } } tl();

    // ---------- the view: the picture is centred in the part of the window the cards leave free ----------
    const v3 = $('v3'), calm = matchMedia('(prefers-reduced-motion: reduce)'), V2 = new THREE.Vector2(), now = [0, 0, 0, 0]; let off = false, goal = [0, 0, 0, 0], raf = 0;
    const shown = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    function measure() {
      const b = document.body.classList, w = innerWidth, h = innerHeight; if (b.contains('stage') || b.contains('hello')) return [0, 0, 0, 0];
      if (mobile()) { const s = rp.classList.contains('on') ? rp : $('lp').classList.contains('on') ? $('lp') : null; return [0, 0, 52, s ? s.offsetHeight + 74 : b.contains('tl') ? (w < 576 ? 216 : 176) : 124] }
      let l = 0, r = 0; for (const id of ['lp', 'e2']) if (shown($(id))) l = Math.max(l, $(id).getBoundingClientRect().right); if (shown(rp)) r = Math.max(0, w - rp.getBoundingClientRect().left); return [l, r, 56, b.contains('tl') ? (b.contains('tl2') ? 168 : 128) : 76];
    }
    const put = () => { cam.updateProjectionMatrix(); needR = true };
    function relay(jump) {
      goal = measure(); const s = document.documentElement.style; document.body.style.setProperty('--fl', Math.round(goal[0]) + 'px'); document.body.style.setProperty('--fr', Math.round(goal[1]) + 'px'); document.body.classList.toggle('tight', innerWidth - goal[0] - goal[1] < 700);
      { const b = document.body.classList, free = innerWidth - goal[0] - goal[1] - (mobile() ? 16 : 24), under = !mobile() && show2D && free < 360; b.toggle('tlw', under); b.toggle('tl2', (under ? innerWidth - 184 - goal[1] : free) < 560) }
      cancelAnimationFrame(raf); if (jump || calm.matches || document.hidden) { goal.forEach((v, i) => now[i] = v); put(); return }
      const from = now.slice(), t0 = performance.now(); (function step(t) { const k = Math.min(1, Math.max(0, (t - t0) / 260)), e = 1 - Math.pow(1 - k, 3); for (let i = 0; i < 4; i++) now[i] = from[i] + (goal[i] - from[i]) * e; put(); if (k < 1) raf = requestAnimationFrame(step) })(t0);
    }
    // pictures and films set their own size, so the shift only applies while the canvas has the size of the window
    { const up = cam.updateProjectionMatrix; cam.updateProjectionMatrix = function () { const s = ren.getSize(V2), w = v3.clientWidth, h = v3.clientHeight, [l, r, t, b] = now, on = !off && l + r + t + b > 0 && Math.abs(s.x - w) < 2 && Math.abs(s.y - h) < 2 && Math.abs(this.aspect - w / h) < .02; if (on) { const k = Math.max(.3, (h - t - b) / h), cx = l + (w - l - r) / 2, cy = t + (h - t - b) / 2; this.view = { enabled: true, fullWidth: w, fullHeight: h, offsetX: w / 2 - cx / k, offsetY: h / 2 - cy / k, width: w / k, height: h / k } } else this.view = null; up.call(this) } }
    window.VoxoBView = { relay, aspect: () => { const [l, r, t, b] = goal, w = v3.clientWidth || 1, h = v3.clientHeight || 1; return Math.abs(cam.aspect - w / h) > .02 ? cam.aspect : Math.max(.2, (w - l - r) / Math.max(1, h - t - b)) }, whole: (f) => { off = true; cam.updateProjectionMatrix(); try { return f() } finally { off = false; put() } } };
    { const r = onR; onR = function () { r(); relay() } } let q = 0; const soon = () => { cancelAnimationFrame(q); q = requestAnimationFrame(() => relay()) };
    new MutationObserver(soon).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-mview'] }); for (const id of ['lp', 'rp', 'e2']) { new MutationObserver(soon).observe($(id), { attributes: true, attributeFilter: ['class', 'style'] }); new ResizeObserver(soon).observe($(id)) }

    // ---------- the slice editor opens when it is wanted; who has used VoxoB before keeps it as it was ----------
    { let want = null; try { want = localStorage.getItem('vs_2d') } catch (e) { } if (want === null) want = seen ? '1' : '0'; if (want === '0' && show2D) tog2D(); const t2 = tog2D, mark = () => { $('hTog2D').style.color = ''; $('hTog2D').classList.toggle('on', show2D) }; tog2D = function () { t2(); mark(); try { localStorage.setItem('vs_2d', show2D ? '1' : '0') } catch (e) { } }; mark() }
    relay(true); resetCam();
  })();
