'use strict';
/* ====== VERSIONE TELEFONO / WEB (PWA) ======
   - su schermi stretti la pagina si adatta alla larghezza; zoom a pizzico e doppio tocco; pannello condizioni a cassetto
   - barra di formattazione sopra la tastiera; menu scheda con un tocco sulla linguetta attiva
   - installazione come app (Android: «Installa app»; iPhone: «Aggiungi alla schermata Home») e uso senza connessione */
(function () {
  const root = document.documentElement;
  const apply = () => { root.classList.toggle('mob', detectMob()); root.classList.toggle('web', !window.api); };
  apply(); addEventListener('resize', () => { const was = isMob(); apply(); if (was !== isMob() && typeof renderSide === 'function') { try { renderSide(); } catch {} } });

  // ---- installazione e uso offline (solo da http/https; non dentro Electron)
  if (!window.api && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__installEvt = e; });

  const ready = () => typeof S !== 'undefined' && S.app && S.app.tabs && S.app.tabs.length && document.querySelector('#scroll .page');
  let tries = 0; const wait = setInterval(() => { if (ready() || ++tries > 100) { clearInterval(wait); if (ready()) start(); } }, 100);

  function zoomAt(nz, cx, cy) {   // cx, cy: punto (coordinate dentro #scroll) che resta fermo sotto le dita
    const sc = document.querySelector('#scroll'), z0 = S.app.zoom, px = (sc.scrollLeft + cx) / z0, py = (sc.scrollTop + cy) / z0;
    setZoom(nz); nz = S.app.zoom; sc.scrollLeft = px * nz - cx; sc.scrollTop = py * nz - cy;
  }
  function start() {
    if (!isMob()) return;
    const sc = document.querySelector('#scroll');
    // primo avvio e rotazione: la scheda occupa tutta la larghezza
    if (S.app.fit !== false) fitZoom();
    let lastW = innerWidth; addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; if (isMob() && S.app.fit !== false) fitZoom(); } });
    // pizzico con due dita
    let pin = null; const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    sc.addEventListener('touchstart', (e) => { if (e.touches.length === 2) { const [a, b] = e.touches; pin = { d: dist(a, b), z: S.app.zoom }; } else pin = null; }, { passive: true });
    sc.addEventListener('touchmove', (e) => {
      if (!pin || e.touches.length !== 2) return; e.preventDefault(); const [a, b] = e.touches, r = sc.getBoundingClientRect();
      S.app.fit = false; zoomAt(pin.z * dist(a, b) / pin.d, (a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top);
    }, { passive: false });
    sc.addEventListener('touchend', () => { if (pin) { pin = null; dirty(); } }, { passive: true });
    // doppio tocco su una zona libera: ingrandisce / torna a tutta larghezza
    let tap = null;
    sc.addEventListener('touchend', (e) => {
      if (e.touches.length || e.changedTouches.length !== 1 || pin) return; const t = e.changedTouches[0], now = Date.now();
      if (e.target.closest('input,textarea,select,button,[contenteditable],.fxv,[data-act],.scl')) { tap = null; return; }
      if (tap && now - tap.t < 320 && Math.hypot(t.clientX - tap.x, t.clientY - tap.y) < 30) {
        const r = sc.getBoundingClientRect(), small = S.app.zoom < 0.85;
        if (small) { S.app.fit = false; zoomAt(1.25, t.clientX - r.left, t.clientY - r.top); } else { zoomAt((sc.clientWidth - 12) / 794, 0, 0); S.app.fit = true; sc.scrollLeft = 0; }
        tap = null; return;
      }
      tap = { t: now, x: t.clientX, y: t.clientY };
    }, { passive: true });
    // toccando un campo quando la scheda è piccola: si ingrandisce intorno al campo
    document.addEventListener('focusin', (e) => {
      const el = e.target; if (!isMob() || !el.closest || !el.closest('#pages') || !el.matches('input,textarea,select,[contenteditable]')) return;
      if (S.app.zoom < 0.85) { const r = el.getBoundingClientRect(), s = sc.getBoundingClientRect(); S.app.fit = false; zoomAt(1.1, Math.min(Math.max(r.left + r.width / 2 - s.left, 40), sc.clientWidth - 40), Math.min(Math.max(r.top - s.top, 30), sc.clientHeight / 3)); }
      setTimeout(() => { try { el.scrollIntoView({ block: 'center', inline: 'center' }); } catch {} }, 320);
    });
    // la linguetta attiva, toccata di nuovo, apre il menu (rinomina, duplica, esporta, elimina)
    document.querySelector('#tabs').addEventListener('click', (e) => {
      if (!isMob()) return; const tb = e.target.closest('.tab'); if (!tb || e.target.closest('.tx') || !tb.classList.contains('active')) return;
      const r = tb.getBoundingClientRect(); tabMenu(tb.dataset.id, r.left, r.bottom);
    }, true);
    // barra di formattazione: sopra la tastiera
    const place = () => {
      const tb = document.querySelector('#fonttb'); if (!isMob() || !tb.classList.contains('show') || !window.visualViewport) return; const v = visualViewport;
      tb.style.left = Math.max(4, v.offsetLeft + (v.width - tb.offsetWidth) / 2) + 'px'; tb.style.top = Math.max(0, v.offsetTop + v.height - tb.offsetHeight - 6) + 'px';
    };
    const _show = showTB; showTB = function (el) { _show(el); place(); };
    if (window.visualViewport) { visualViewport.addEventListener('resize', place); visualViewport.addEventListener('scroll', place); }
  }
})();
