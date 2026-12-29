  // ===== VoxoB dialogs: Export, Background and About as real dialogs, the privacy note, the page title =====
  (() => {
    const L = {
      en: { doc: 'VoxoB — Free voxel editor in your browser', pvT: 'Privacy', maps: 'Maps', bld: 'Buildings in Japan', src: '3D city models by Project PLATEAU (MLIT, Japan), converted to voxels. ', lic: 'Full license texts',
        pv: ['Your work is kept only in your browser (localStorage and IndexedDB). Your models, pictures and videos are never sent anywhere.', 'Visits are counted with Vercel Web Analytics, without cookies: page viewed, referring link, country and kind of device. The model inside a share link is cut off before counting.', 'While the map is open, or a real place is being made, map data is loaded from AWS and PLATEAU, who then see your IP address.'] },
      ja: { doc: 'VoxoB — ブラウザで動く無料ボクセルエディタ・自動生成ツール', pvT: 'プライバシー', maps: '地図', bld: '日本の建物', src: '', lic: 'ライセンス全文',
        pv: ['作品は、お使いのブラウザの中（localStorage と IndexedDB）にだけ保存されます。作品・画像・動画が外に送られることはありません。', '訪問数は Vercel Web Analytics で数えています。Cookie は使わず、見たページ・リンク元・国・端末の種類を集計します。共有リンクに入っている作品データは、数える前に取り除きます。', '地図を開いている間と、実在の場所を作るときは、地図データを AWS と PLATEAU から読み込みます。このとき相手に IP アドレスが伝わります。'] },
    };
    Object.keys(I18N).forEach(l => L[l] = I18N[l].AB);
    const CLOSE = { en: 'Close', ja: '閉じる' }; Object.keys(I18N).forEach(l => CLOSE[l] = I18N[l].UI.close);
    const all = [...document.querySelectorAll('.mbg')], open = () => all.find(m => m.classList.contains('on'));
    function relabel() {
      const t = L[lang] || L.en; document.title = t.doc; all.forEach(m => m.querySelector('.mc').setAttribute('aria-label', CLOSE[lang] || CLOSE.en));
      $('abtPvT').textContent = t.pvT; $('abtPv').innerHTML = ''; t.pv.forEach(s => { const p = document.createElement('p'); p.textContent = s; $('abtPv').appendChild(p) }); $('abtMpT').textContent = t.maps; $('abtBdT').textContent = t.bld; $('abtBdS').textContent = t.src; $('abtLic').textContent = t.lic;
      if (!$('welcT').textContent) $('welcT').textContent = T('welcT');
      const n = $('vxToast'); if (n) n.classList.remove('on');   // a message in the language before
    }
    all.forEach(m => {
      const d = m.querySelector('.mod'), h = d.querySelector('h2'); if (!h.id) h.id = m.id + 'T'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', h.id); d.tabIndex = -1;
      let was = false, from = null; new MutationObserver(() => { const on = m.classList.contains('on'); if (on === was) return; was = on; if (on) { from = document.activeElement; d.scrollTop = 0; d.focus({ preventScroll: true }) } else if (from && from.isConnected && from.getClientRects().length) from.focus({ preventScroll: true }) }).observe(m, { attributes: true, attributeFilter: ['class'] });
    });
    // Esc closes, Tab stays inside, and the keys of the editor rest while a dialog is open
    addEventListener('keydown', e => {
      const m = open(); if (!m) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); m.querySelector('.mc').click(); return }
      if (e.key === 'Tab') { const f = [...m.querySelectorAll('button, a[href], input, select, textarea')].filter(x => x.getClientRects().length && !x.disabled), i = f.indexOf(document.activeElement), z = f.length - 1; if (e.shiftKey ? i <= 0 : i === z) { e.preventDefault(); f[e.shiftKey ? z : 0].focus() } }
      e.stopImmediatePropagation();
    }, true);
    { const s = setLang; setLang = function (l) { s(l); relabel() } }
    // About stands further down the page than this script on some paths: label it when everything is there
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', relabel, { once: true }); relabel();
    // the hint follows a window that becomes as narrow as a phone, or the first touch
    TOUCH.addEventListener('change', () => { const h = $('v3hint'); if (!tAnc && !pasteMode && !clusterCopyMode) h.textContent = T('v3hint') });
  })();
