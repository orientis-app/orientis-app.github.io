/* Orientis – v76: schede «i» («Come funziona»), foglio dal basso come la tavola 20 del canvas.
   Si apre da qualsiasi tasto .iBtn con aria-label «Come funziona: chiave» (chiavi in dati/schede-i.js). */
'use strict';

(function () {
  const IS = { el: null, last: null };
  function isBuild(k) {
    const c = (window.ORI_SCHEDE || {})[k];
    if (!c) return null;
    const rows = c.rows.map((r) => '<div class="isRw ' + r[3] + '"><b>' + escHtml(r[0]) + '</b><span>' + escHtml(r[1]) + '</span>' + (r[2] ? '<em>' + escHtml(r[2]) + '</em>' : '') + '</div>').join('');
    return '<div class="isDim" data-isx="1"></div><div class="isSh ' + (c.m === 'S' ? 's' : 'e') + '" role="dialog" aria-modal="true" aria-labelledby="isT">' +
      '<div class="isGrab" aria-hidden="true"></div>' +
      '<div class="isHd"><span class="isK"><i aria-hidden="true">i</i>Come funziona</span><button type="button" class="isX" data-isx="1" aria-label="Chiudi">×</button></div>' +
      '<div class="isBody"><h2 id="isT">' + escHtml(c.t) + '</h2><p class="isIn">' + escHtml(c.intro) + '</p>' +
      '<div class="isRows' + (c.rows.length > 5 ? ' dense' : '') + '">' + rows + (c.note ? '<p class="isNt">' + escHtml(c.note) + '</p>' : '') + '</div>' +
      '<h3>Come si legge</h3><p>' + escHtml(c.read) + '</p>' +
      '<h3>Perché conta per il progetto</h3><p>' + escHtml(c.why) + '</p>' +
      '<button type="button" class="isTu" data-istu="' + (c.m === 'S' ? 'Studio' : 'Esplora') + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M9.6 9.4 A2.5 2.5 0 1 1 12.7 11.8 C12.1 12.2 12 12.6 12 13.4 M12 16.6 V16.7"></path></svg><span>Rivedi come funziona ' + (c.m === 'S' ? 'Studio' : 'Esplora') + '</span><i aria-hidden="true">›</i></button>' +
      '<div class="isSrc"><span>Fonte</span><p>' + escHtml(c.src) + '</p>' + (c.url ? '<a href="' + escHtml(c.url) + '" target="_blank" rel="noopener">Apri la fonte ›</a>' : '') + '</div></div></div>';
  }
  function isClose() {
    if (!IS.el || IS.el.hidden) return;
    IS.el.hidden = true; IS.el.innerHTML = '';
    if (IS.last && document.contains(IS.last)) { try { IS.last.focus({ preventScroll: true }); } catch (e) {} }
  }
  function isOpen(k, from) {
    const h = isBuild(k);
    if (!h) { toast('Scheda «Come funziona» non ancora scritta.', 2200); return; }
    if (!IS.el) {
      IS.el = document.createElement('div'); IS.el.id = 'iSheet'; IS.el.hidden = true; document.body.appendChild(IS.el);
      IS.el.addEventListener('click', (e) => {
        if (e.target.closest('[data-isx]')) { haptic(); isClose(); return; }
        const t = e.target.closest('[data-istu]');
        if (t && typeof tuOpen === 'function') { haptic(); isClose(); tuOpen(t.dataset.istu); }
      });
    }
    IS.last = from || null;
    IS.el.innerHTML = h; IS.el.hidden = false;
    const x = IS.el.querySelector('.isX'); if (x) x.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') isClose(); });
  // tutti i tasto «i»: la chiave è nell'etichetta «Come funziona: …»
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.iBtn');
    if (!b) return;
    const m = /Come funziona: (.+)$/.exec(b.getAttribute('aria-label') || '');
    if (!m) return;
    e.preventDefault(); e.stopPropagation(); haptic();
    isOpen(m[1], b);
  }, true);
  window.isOpen = isOpen; window.isClose = isClose;
})();
