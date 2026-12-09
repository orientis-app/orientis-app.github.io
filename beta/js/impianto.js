/* Orientis – v46: «Obbligo rinnovabili» e «Costruzione dell'impianto» fotovoltaico (schema unifilare e schede).
   Dati in dati/impianto.js (window.ORI_FV), dalle tavole del canvas. Pagine di consultazione e predimensionamento: non sostituiscono il progettista. */
'use strict';

  const OB = { caso: 3, pub: false, sup: 120 };
  const FV = { sel: 'inv', bat: false, edit: null };
  const fvN = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
  const TGL = { ok: ['Verificato', 'ok'], part: ['In parte', 'am'], no: ['Da verificare', 'na'] };
  function pgRows(list) {
    return '<div class="sCard">' + list.map((w) => '<div class="pgW"><em class="sTg ' + (w.st === 'ap' ? 'ok' : w.st === 'cond' ? 'no' : 'na') + '">' + escHtml(w.tag) + '</em><div><b>' + escHtml(w.v) + '</b><span>' + escHtml(w.n) + '</span></div></div>').join('') + '</div>';
  }
  function obbRender() {
    const D = ORI_FV, c = D.CASI[OB.caso], plus = OB.pub ? 5 : 0;
    const P = c.k * OB.sup * (OB.pub ? 1.1 : 1);
    let h = '<h3>Domanda 1 · Che intervento è?</h3><div class="pgSel">' + D.CASI.map((o, i) => '<button type="button" data-caso="' + i + '" class="' + (i === OB.caso ? 'on' : '') + '"><b>' + escHtml(o.t) + '</b><span>' + escHtml(o.s) + '</span></button>').join('') + '</div>' +
      '<p class="sNota">Riqualificazione fino al 25% dell’involucro o sola sostituzione del generatore: l’Allegato III non si applica.</p>' +
      '<h3>Domanda 2 · È un edificio pubblico?</h3><div class="sCard"><label class="pgTg"><span><b>Edificio pubblico</b><small>Quote più alte di 5 punti, potenza più alta del 10%</small></span><input type="checkbox" id="obPub"' + (OB.pub ? ' checked' : '') + '></label></div>' +
      '<h3>Domanda 3 · Quanto misura l’edificio in pianta?</h3><div class="sCard"><div class="pgSup"><button type="button" data-sup="-10" aria-label="Meno 10 metri quadrati">−</button><span><input type="text" inputmode="numeric" id="obSup" value="' + OB.sup + '" aria-label="Superficie in pianta"> m²</span><button type="button" data-sup="10" aria-label="Più 10 metri quadrati">+</button></div>' +
      '<p class="sNota">È la superficie al livello del terreno: la proiezione a terra della sagoma. Cortili e pertinenze non si contano.</p></div>' +
      '<h3>Cosa chiede la legge · ' + escHtml(c.chip + (OB.pub ? ' · pubblico' : '')) + '</h3><div class="sCard"><p class="sNota">Quota dei consumi da coprire con fonti rinnovabili. Le due quote vanno rispettate insieme.</p>' +
      '<div class="sKv"><span>Acqua calda sanitaria</span><b>' + (c.acs === null ? 'non prevista' : (c.acs + plus) + '%') + '</b></div><div class="sKv"><span>' + escHtml(c.totN) + '</span><b>' + (c.tot + plus) + '%</b></div>' +
      '<div class="pgBig"><span>Potenza elettrica minima</span><b>' + fvN(P) + ' <small>kW</small></b><span>' + c.kT + ' × ' + OB.sup + ' m²' + (OB.pub ? ' × 1,1' : '') + ' = ' + fvN(P) + ' kW</span></div>' +
      '<p class="sNota">Potenza = k × superficie in pianta. k vale 0,05 per gli edifici nuovi e 0,025 per quelli esistenti. Con il fotovoltaico sono circa ' + Math.ceil(P / 0.43 - 1e-9) + ' moduli da 430 W.</p></div>' +
      '<h3>Perché l’impianto valga</h3>' + pgRows(D.posa2) + '<h3>Esoneri, deroghe e pratica</h3>' + pgRows(D.vie) +
      '<h3>Note</h3><div class="sCard"><p class="sNota"><b>Fonte.</b> D.Lgs. 199/2021, Allegato III, come modificato dal D.Lgs. 9/1/2026 n. 5 (GU n. 15 del 20/1/2026), letto il 16/11/2026. I casi sono quelli del DM 26/6/2015 aggiornato dal DM 28/10/2025 (Allegato 1, par. 1.3 e 1.4).</p>' +
      '<p class="sNota"><b>Data del 3 agosto 2026.</b> Viene da calcolo e da prassi: nel decreto non è scritta.</p>' +
      '<p class="sNota"><b>Formula.</b> Nella Gazzetta del 2026 la formula non è stampata. Il decreto 5/2026 non la modifica, quindi vale quella del 2021: «potenza = k × superficie» (Gazzetta n. 285 del 30/11/2021, pag. 77, letta in automatico e non a vista). I valori di k sono verificati sulla Gazzetta del 2026.</p>' +
      '<p class="sNota"><b>Potenza.</b> Il punto sulla potenza non distingue tra i casi: qui è applicato a tutti.</p>' +
      '<p class="sNota"><b>Non verificato.</b> Linee guida del CTI, norme regionali della Campania, requisiti tecnici degli impianti.</p>' +
      '<p class="sNota"><b>Avvertenza.</b> Non sostituisce il parere del progettista.</p></div>';
    $('obbBody').innerHTML = h;
  }
  function fviRender() {
    const D = ORI_FV, list = D.ALL.filter((x) => FV.bat || x.id !== 'bat'), sel = list.some((x) => x.id === FV.sel) ? FV.sel : 'inv';
    FV.sel = sel;
    const lk = (prev) => !prev ? null : prev.id === 'inv' ? 'AC 230 V' : prev.c === 'dc' ? 'DC' : 'AC';
    let h = '<div class="sCard"><div class="sKv"><span>Potenza</span><b>6 kWp</b></div><div class="sKv"><span>Moduli</span><b>14 × 430 Wp</b></div><div class="sKv"><span>Inverter</span><b>6 kW</b></div></div>' +
      '<div class="sCard"><label class="pgTg"><span><b>Con accumulo (batteria)</b><small>Aggiunge il componente e i suoi collegamenti</small></span><input type="checkbox" id="fvBat"' + (FV.bat ? ' checked' : '') + '></label></div>' +
      '<h3>Verifiche di stringa</h3><div class="sCard"><p class="sNota">Tre controlli tra moduli e inverter, con 7 moduli per stringa.</p>' + D.checks.map((r) => '<div class="pgChk"><div class="sHd"><b>' + escHtml(r.a) + '</b><em class="sTg ' + (r.v === 'ok' ? 'ok' : 'no') + '">' + escHtml(r.tag) + '</em></div><span>' + escHtml(r.b) + '</span></div>').join('') +
      '<p class="sNota">Tensioni calcolate dalla scheda del modulo d’esempio. Le temperature (−10 °C e 70 °C) sono ipotesi da scegliere per il sito.</p></div>' +
      '<h3>Schema unifilare</h3><div class="sCard pgFlow">' + list.map((x, i) => { const l = lk(list[i - 1]); return (l ? '<div class="pgLk ' + (l === 'DC' ? 'dc' : 'ac') + '">' + l + '</div>' : '') + '<button type="button" data-n="' + x.id + '" class="pgNd' + (x.id === sel ? ' on' : '') + '"><span class="sN">' + (i + 1) + '</span><div><b>' + escHtml(x.t) + '</b><span>' + escHtml(x.s) + '</span></div></button>'; }).join('') +
      '<p class="sLeg"><i class="b" style="border-top-color:#C8902A;border-top-style:solid;margin-left:0"></i>corrente continua (DC) <i class="a" style="border-top-color:var(--acc);margin-left:8px"></i>corrente alternata (AC)</p></div>' +
      '<h3>Posa e titolo edilizio</h3><div class="sCard"><p class="sNota">Come vanno messi i moduli perché l’impianto valga per l’obbligo rinnovabili, e che pratica serve.</p>' + D.posa.map((r) => '<div class="sKv"><span>' + escHtml(r[0]) + '</span><b>' + escHtml(r[1]) + '</b></div>').join('') +
      '<p class="sNota"><b>Verificato.</b> Posa: D.Lgs. 199/2021, Allegato III, Sezione C (GU n. 15 del 20/1/2026). Titolo: D.Lgs. 190/2024, art. 7 e Allegato A, vigente al 16/11/2026: attività libera se l’impianto è integrato nella copertura con la stessa inclinazione, o a servizio di un edificio fuori dalla zona A. Per alcuni vincoli paesaggistici basta l’autorizzazione (art. 7, c. 4–6).</p>' +
      '<button type="button" class="sBtn" id="fvToObb">Quanta potenza chiede la legge</button></div>' +
      '<h3>Le schede dei componenti</h3>' + list.map((x, i) => '<div class="sCard pgSch' + (x.id === sel ? ' on' : '') + '" id="fvc-' + x.id + '"><div class="sHd"><div><b>' + (i + 1) + ' · ' + escHtml(x.t) + '</b><span class="pgZ">' + escHtml(x.zone) + '</span></div><em class="sTg ' + TGL[x.v][1] + '">' + TGL[x.v][0] + '</em></div><p>' + escHtml(x.what) + '</p>' +
        x.rows.map((r) => '<div class="sKv"><span>' + escHtml(r[0]) + '</span><b>' + escHtml(r[1]) + '</b></div>').join('') + '<p class="sNota">' + escHtml(x.norm) + '</p></div>').join('') +
      '<button type="button" class="sBtn pri" id="fvSave">' + (FV.edit ? 'Salva le modifiche' : 'Salva nel progetto') + '</button>' +
      '<p class="sNota">Predimensionamento con un modulo da 430 W e quattro inverter da 6 kW presi come esempio. Fonti lette il 16/11/2026: CEI 0-21 edizione 2026-07, in vigore dal 1/8/2026 (confermati i par. 8.2.1, 8.2.2.3, 8.2.2.4, 8.3, 8.6.2 e 12.4; l’Allegato L tratta la limitazione dell’immissione); TIME di ARERA (delibera 616/2023 come modificata dalla 325/2024: in bassa tensione la misura spetta al distributore); D.Lgs. 190/2024 per il titolo edilizio; quesiti del CEI sulla CEI 64-8:2024; schede dei costruttori. Non ricontrollati: contatore bidirezionale con l’accumulo e casi in cui serve il contatore di produzione. Le voci «Da verificare» dipendono da norme non lette (CEI 64-8 sez. 712, CEI 82-25, CEI 81-10). Il progetto dell’impianto è sempre richiesto (DM 37/2008, art. 5) e questa pagina non lo sostituisce. Negli edifici soggetti a prevenzione incendi valgono le linee guida dei Vigili del fuoco del 1/9/2025.</p>';
    $('fviBody').innerHTML = h;
    pjEditBar('fvPj', 'orientis.impianti', FV.edit);
  }
  function pgOpen(p) {
    navPush(p);
    if (p === 'obb') obbRender(); else fviRender();
    setText(p + 'BackTx', NAV_NOMI[navPrev(p)]);
    studioHidePg(); $(p).hidden = false; $(p).scrollTop = 0;
  }
  ['obb', 'fvi'].forEach((p) => $(p + 'Back').addEventListener('click', () => { haptic(); navGo(navPrev(p)); }));
  $('obbBody').addEventListener('click', (e) => {
    const c = e.target.closest('[data-caso]'); if (c) { OB.caso = +c.dataset.caso; obbRender(); return; }
    const s = e.target.closest('[data-sup]'); if (s) { OB.sup = Math.max(20, Math.min(5000, OB.sup + +s.dataset.sup)); obbRender(); }
  });
  $('obbBody').addEventListener('change', (e) => {
    if (e.target.id === 'obPub') { OB.pub = e.target.checked; obbRender(); }
    if (e.target.id === 'obSup') { const v = parseFloat(String(e.target.value).replace(',', '.')); if (isFinite(v)) OB.sup = Math.max(20, Math.min(5000, Math.round(v))); obbRender(); }
  });
  $('fviBody').addEventListener('click', (e) => {
    const n = e.target.closest('[data-n]'); if (n) { FV.sel = n.dataset.n; fviRender(); const c = $('fvc-' + FV.sel); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (e.target.closest('#fvToObb')) { pgOpen('obb'); return; }
    if (e.target.closest('#fvSave')) {
      const rec = { id: 'i' + Date.now().toString(36), n: 'Impianto 6,0 kWp · schema unifilare' + (FV.bat ? ' con batteria' : ''), kwp: 6.02, moduli: '14 × 430 Wp', accumulo: FV.bat, d: new Date().toISOString().slice(0, 10) };
      const id = pjSaveItem('orientis.impianti', rec, FV.edit);
      if (id) FV.edit = id;
    }
  });
  $('fviBody').addEventListener('change', (e) => { if (e.target.id === 'fvBat') { FV.bat = e.target.checked; fviRender(); } });
