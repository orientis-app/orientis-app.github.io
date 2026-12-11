/* Orientis – v48 (passo 4): Archivio come nella tavola «Archivio» del canvas.
   Ricerca, filtri (Tutto, Foto, Luoghi, Progetti, Documenti, Miei) e i luoghi con le loro foto.
   Dati: foto della galleria (memoria del browser), punti recenti del Luogo (pano.ptHist), «Miei» (orientis.*).
   Le foto si aprono nella galleria a tutto schermo di prima; «‹ Archivio» torna qui. */
'use strict';
(function () {
  const AR = { f: 'Tutto', q: '', arm: null, photos: [] };
  const FIL = ['Tutto', 'Foto', 'Luoghi', 'Progetti', 'Documenti', 'Miei'];
  const esc = (x) => escHtml(String(x == null ? '' : x));
  function ago(t) {
    const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    const d = Math.floor((d0.getTime() - new Date(t).setHours(0, 0, 0, 0)) / 86400000);
    return d <= 0 ? 'oggi' : d === 1 ? 'ieri' : d < 30 ? d + ' giorni fa' : new Date(t).toLocaleDateString('it-IT');
  }
  // luoghi: foto e punti recenti raggruppati per Comune
  function places() {
    const M = new Map();
    const get = (n, p) => { const k = (n || '') + '|' + (p || ''); if (!M.has(k)) M.set(k, { n: n || 'Senza Comune', p: p || '', ph: [], pts: [], t: 0, cat: null, lat: null, lon: null, src: null, hist: null }); return M.get(k); };
    AR.photos.forEach((r) => {
      const m = r.meta || {}, x = get(m.comune, m.prov);
      x.ph.push(r);
      if (r.time > x.t) { x.t = r.time; if (m.lat !== null && m.lat !== undefined && !x.hist) { x.lat = m.lat; x.lon = m.lon; x.src = 'foto'; } }
      if (!x.cat && m.catasto && m.catasto.f) x.cat = m.catasto;
    });
    HIST.forEach((h) => {
      const x = get(h.com && h.com.n, h.com && h.com.p);
      x.pts.push(h);
      if (!x.hist || h.t > x.hist.t) { x.hist = h; x.lat = h.lat; x.lon = h.lon; x.src = h.src; }
      if ((h.t || 0) > x.t) x.t = h.t || 0;
      if (h.cat && h.cat.f) x.cat = h.cat;
    });
    const q = AR.q.trim().toLowerCase();
    return [...M.values()].map((x) => Object.assign(x, { name: x.n + (x.p ? ' (' + x.p + ')' : ''), sub: [x.cat ? 'fg. ' + x.cat.f + ' part. ' + x.cat.p : '', x.t ? ago(x.t) : ''].filter(Boolean).join(' · ') }))
      .filter((x) => !q || (x.name + ' ' + x.sub + ' ' + x.pts.map((h) => h.nm || '').join(' ')).toLowerCase().includes(q))
      .sort((a, b) => b.t - a.t);
  }
  const TH = (r) => '<button type="button" class="arTh" data-ph="' + r.id + '"' + (r.thumb ? ' style="background-image:url(' + thumbUrl(r) + ')"' : '') + ' aria-label="Apri la foto"></button>';
  const empty = (t) => '<p class="arNo">' + t + '</p>';
  const emptyGo = (t) => empty(t) + '<button type="button" class="btP arGo" data-ar="guarda">Apri Guarda</button>';
  function mieiHtml() {
    const fm = (v, d) => String(Math.round(v * d) / d).replace('.', ',');
    const sez = [
      ['orientis.materiali', 'Materiali', 'Nessun materiale creato. In Stratigrafia scegli uno strato e tocca «Duplica e modifica».', (m) => ['λ ' + fm(m.lam, 10000) + ' W/mK · ρ ' + fm(m.r, 10) + ' · c ' + fm(m.c, 10) + ' · μ ' + (m.m >= 100000 ? 'barriera' : fm(m.m, 100))], false],
      ['orientis.stratigrafie', 'Stratigrafie', 'Nessuna stratigrafia salvata. In Stratigrafia tocca «Salva nel progetto».', (x) => [[x.d ? String(x.d).split('-').reverse().join('/') : '', x.tipo === 'B' ? 'Appendice B' : x.tipo === 'A' ? 'Appendice A' : '', (x.strati || []).join(', '), x.pj && pjGet(x.pj) ? 'progetto «' + pjGet(x.pj).n + '»' : ''].filter(Boolean).join(' · ')], true],
      ['orientis.impianti', 'Impianti', 'Nessun impianto salvato. Lo salverai dal Fotovoltaico.', (x) => [[x.d || '', x.kwp ? String(x.kwp).replace('.', ',') + ' kWp' : '', x.prod ? x.prod + ' kWh/anno' : ''].filter(Boolean).join(' · ')], false],
      ['orientis.computi', 'Computi sommari', 'Nessun computo salvato. Lo salverai da Studio → Costi.', (x) => [[x.d ? String(x.d).split('-').reverse().join('/') : '', x.tot != null ? csN(x.tot, 2) + ' €' : '', x.ore != null ? String(Math.round(x.ore / 8 * 10) / 10).replace('.', ',') + ' uomini/giorno' : '', x.pj && pjGet(x.pj) ? 'progetto «' + pjGet(x.pj).n + '»' : ''].filter(Boolean).join(' · ')], true, true],
      ['orientis.scarichi', 'Scarichi', 'Nessun calcolo salvato. Lo salverai da Studio → Scarichi.', (x) => [[x.d ? String(x.d).split('-').reverse().join('/') : '', x.t === 'm' ? (x.pl ? 'pluviale Ø int. ' + x.pl + ' mm' : '') : x.dn ? 'DN ' + x.dn : '', x.q != null ? String(x.q).replace('.', ',') + ' l/s' : '', x.pj && pjGet(x.pj) ? 'progetto «' + pjGet(x.pj).n + '»' : ''].filter(Boolean).join(' · ')], true]];
    return sez.map((s, si) => {
      const a = lsGet(s[0]);
      return '<div class="cd"><div class="cdHr"><span class="cdT">' + s[1] + ' · ' + a.length + '</span><em class="arTag s">Studio</em></div>' +
        (a.length ? a.map((x, i) => '<div class="arMi"><b>' + esc(x.n || s[1]) + '</b><span>' + esc(s[3](x)[0]) + '</span><div class="arAct">' + (s[4] ? '<button type="button" data-mo="' + si + ':' + i + '">Apri</button>' : '') +
          '<button type="button" class="del' + (AR.arm === si + ':' + i ? ' arm' : '') + '" data-md="' + si + ':' + i + '">' + (AR.arm === si + ':' + i ? 'Tocca di nuovo per eliminare' : 'Elimina') + '</button></div></div>').join('') + (si === 0 ? '<div class="ftN">Per modificarli, apri Stratigrafia e tocca «Modifica materiale» sullo strato che li usa.</div>' : '')
          : '<div class="cdTx">' + s[2] + '</div>') + '</div>';
    }).join('') +
      '<div class="cd"><div class="cdT">Dati e profilo</div><div class="lst"><button type="button" data-ar="prof"><b>Il tuo profilo</b><i aria-hidden="true">›</i></button><button type="button" data-ar="dati"><b>I tuoi dati e l’immagine del profilo</b><i aria-hidden="true">›</i></button></div></div>';
  }
  function archRender() {
    $('arF').innerHTML = FIL.map((n) => '<button type="button" data-af="' + n + '"' + (n === AR.f ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + n + '</button>').join('');
    const P = places(), f = AR.f, qt = AR.q.trim() ? ' per «' + esc(AR.q.trim()) + '»' : '';
    const none = 'Nessun risultato' + qt + '. Prova con un altro Comune o togli la ricerca.';
    let h = '';
    if (f === 'Tutto') {
      h = P.length ? P.map((x, i) => '<div class="cd arPl"><button type="button" class="arPh" data-pl="' + i + '"><span class="ibT"><b>' + esc(x.name) + '</b><span>' + esc(x.sub) + '</span></span><i aria-hidden="true">›</i></button>' +
        (x.ph.length ? '<div class="arG4">' + x.ph.slice(0, 4).map(TH).join('') + '</div>' : '') +
        '<div class="arTags">' + (x.ph.length ? '<em class="arTag e">' + x.ph.length + ' foto</em>' : '') + (x.pts.length ? '<em class="arTag e">' + x.pts.length + (x.pts.length === 1 ? ' punto' : ' punti') + '</em>' : '') + '</div></div>').join('')
        : (AR.q.trim() ? empty(none) : emptyGo('L’archivio è vuoto: qui compaiono le foto e i luoghi che apri.'));
      if (P.length) h += '<p class="ftN arLeg">Verde: cose di Esplora (foto, luoghi). Petrolio: cose di Studio (progetti, documenti). Nel filtro «Miei» trovi quello che hai creato tu.</p>';
    } else if (f === 'Foto') {
      const F = P.filter((x) => x.ph.length);
      h = F.length ? F.map((x) => '<div class="cd arPl"><div class="cdHr"><b class="arN">' + esc(x.name) + '</b><em class="arTag e">' + x.ph.length + ' foto</em></div><div class="arG3">' + x.ph.map(TH).join('') + '</div></div>').join('')
        : empty(AR.q.trim() ? none : 'Nessuna foto per ora. Vai su Guarda e tocca «Scatta».');
    } else if (f === 'Luoghi') {
      h = P.length ? '<div class="luSecs">' + P.map((x, i) => '<button type="button" class="pgRow" data-pl="' + i + '"><span class="pgT"><b>' + esc(x.name) + '</b><span>' + esc(x.sub) + '</span></span><i aria-hidden="true">›</i></button>').join('') + '</div>'
        : empty(AR.q.trim() ? none : 'Nessun luogo ancora. I punti aperti nel Luogo e le foto compaiono qui.');
    } else if (f === 'Progetti') {
      const q = AR.q.trim().toLowerCase();
      const PP = pjAll().filter((x) => !q || (x.n + ' ' + (x.com ? x.com.n : '') + ' ' + (x.note || '')).toLowerCase().includes(q)).sort((x, y) => String(y.u).localeCompare(String(x.u)));
      h = PP.length ? '<div class="luSecs">' + PP.map((x) => { const it = pjItems(x.id); return '<button type="button" class="pgRow" data-pj="' + x.id + '"><span class="pgT"><b>' + esc(x.n) + '</b><span>' + esc([x.com ? x.com.n : '', it.st.length + ' strat.', it.im.length + ' imp.', it.cm.length ? it.cm.length + ' comp.' : '', it.sc.length ? it.sc.length + ' scar.' : '', 'modificato ' + ago(x.u)].filter(Boolean).join(' · ')) + '</span></span><em class="arTag s">Studio</em><i aria-hidden="true">›</i></button>'; }).join('') + '</div>'
        : empty(AR.q.trim() ? none : 'Nessun progetto. Si crea da solo quando salvi una stratigrafia o un impianto, oppure dallo Studio con «Aggiungi note».');
      const loose = lsGet('orientis.stratigrafie').filter((x) => !x.pj).length + lsGet('orientis.impianti').filter((x) => !x.pj).length;
      if (loose) h += '<p class="ftN arLeg">' + loose + (loose === 1 ? ' elemento salvato prima dei progetti è' : ' elementi salvati prima dei progetti sono') + ' in «Miei».</p>';
    } else if (f === 'Documenti') {
      h = empty('Nessun documento. La scheda PDF del luogo e i documenti dello Studio sono in arrivo.');
    } else h = mieiHtml();
    $('arBody').innerHTML = h;
    AR.list = P;
  }
  async function archLoad() {
    try { AR.photos = (await galLoad()).slice(); } catch (e) { AR.photos = []; }
    if (!$('arch').hidden) archRender();
  }
  function archOpen() { AR.arm = null; $('arch').hidden = false; archRender(); archLoad(); }
  function archClose() { $('arch').hidden = true; }
  function archFilter(f) { AR.f = f; AR.arm = null; archRender(); $('arch').scrollTop = 0; }
  $('arQ').addEventListener('input', () => { AR.q = $('arQ').value; archRender(); });
  $('arch').addEventListener('click', (e) => {
    const b = e.target.closest('[data-af],[data-ph],[data-pl],[data-mo],[data-md],[data-ar],[data-pj]');
    if (!b) return;
    haptic();
    if (b.dataset.af) { archFilter(b.dataset.af); return; }
    if (b.dataset.pj) { pjOpen(b.dataset.pj); return; }
    if (b.dataset.ph) { openGallery(+b.dataset.ph); return; }
    if (b.dataset.pl !== undefined) {
      const x = AR.list[+b.dataset.pl];
      if (!x || x.lat === null) return;
      setTab('punto');
      ptSet(x.lat, x.lon, x.src || 'mappa', x.hist ? { hist: x.hist } : undefined); PT.showG = false; PU.view = 'pt'; renderPunto();
      return;
    }
    if (b.dataset.mo !== undefined) {
      const m = b.dataset.mo.split(':');
      if (m[0] === '3') { const y = lsGet('orientis.computi')[+m[1]]; if (!y) return; csLoadRec(y); navGo('cst'); return; }
      if (m[0] === '4') { const y = lsGet('orientis.scarichi')[+m[1]]; if (!y) return; scLoadRec(y); navGo('sca'); return; }
      if (!pjLoadStrat(lsGet('orientis.stratigrafie')[+m[1]])) return;
      navGo('strat'); return;
    }
    if (b.dataset.md) {
      if (AR.arm !== b.dataset.md) { AR.arm = b.dataset.md; archRender(); return; }
      const p = b.dataset.md.split(':'), key = ['orientis.materiali', 'orientis.stratigrafie', 'orientis.impianti', 'orientis.computi', 'orientis.scarichi'][+p[0]], a = lsGet(key);
      a.splice(+p[1], 1); lsSet(key, a); AR.arm = null;
      if (key === 'orientis.materiali' && typeof stAll === 'function') ST.all = stAll();
      archRender(); return;
    }
    if (b.dataset.ar === 'guarda') { setTab('guarda'); return; }
    if (b.dataset.ar === 'prof') prOpen(); else if (b.dataset.ar) daOpen();
  });
  window.archOpen = archOpen;
  window.archClose = archClose;
  window.archFilter = archFilter;
  window.archLoad = archLoad;
})();
