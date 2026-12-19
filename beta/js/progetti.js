/* Orientis – v51 (fase 2): Progetti.
   Un progetto per luogo: caso dell'intervento, note, stratigrafie e impianti. Tutto resta nel browser.
   - orientis.progetti: [{ id, n, com:{n,p}, lat, lon, cat, caso, note, d, u }]
   - orientis.progettoAttivo: id dell'ultimo progetto usato
   - le stratigrafie (orientis.stratigrafie) e gli impianti (orientis.impianti) portano il campo pj = id del progetto.
   «Salva» mette l'elemento nel progetto del luogo (lo crea se manca) e apre la pagina del progetto.
   Da lì ogni elemento si riapre e, se lo risalvi, si aggiorna invece di farne una copia. */
'use strict';

  const PJ = { open: null, arm: null, noteT: null };
  const PJ_CASI = [['lotto', 'Lotto'], ['nuova', 'Nuova costruzione'], ['ristr', 'Ristrutturazione'], ['fv', 'Fotovoltaico']];
  const pjEsc = (x) => escHtml(String(x == null ? '' : x));
  const pjDate = (d) => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '';
  function pjAll() { return lsGet('orientis.progetti'); }
  function pjPut(a) { return lsSet('orientis.progetti', a); }
  function pjGet(id) { return pjAll().find((x) => x.id === id) || null; }
  function pjUpd(id, f) {
    const a = pjAll(), x = a.find((y) => y.id === id); if (!x) return null;
    f(x); x.u = new Date().toISOString(); pjPut(a); return x;
  }
  function pjActive() { try { return localStorage.getItem('orientis.progettoAttivo'); } catch (e) { return null; } }
  function pjSetActive(id) { try { localStorage.setItem('orientis.progettoAttivo', id); } catch (e) {} }
  function pjDist(a, b) {
    if (a.lat == null || b.lat == null) return Infinity;
    const dy = (a.lat - b.lat) * 111320, dx = (a.lon - b.lon) * 111320 * Math.cos(a.lat * Math.PI / 180);
    return Math.sqrt(dx * dx + dy * dy);
  }
  // il luogo aperto adesso (quello del Luogo e dello Studio)
  function pjHere() {
    const p = PU.view === 'pt' ? PT.cur : null;
    const lat = p ? p.lat : S.lat, lon = p ? p.lon : S.lon;
    const com = p ? p.com : COM.cur;
    const cat = !$('luCat').hidden ? $('luCat').textContent : '';
    const t = $('puTitle').textContent;
    return { lat: lat, lon: lon, com: com ? { n: com.n, p: com.p } : null, cat: /^Fg\./.test(cat) ? cat : '', name: t && t !== 'Luogo' ? t : (com && com.n) || '' };
  }
  // progetto di questo luogo (entro 150 m), se c'è
  function pjForHere() {
    const h = pjHere(), a = pjAll();
    if (h.lat == null) { const act = pjActive(); return a.find((x) => x.id === act) || null; }
    const near = a.filter((x) => pjDist(x, h) < 150);
    if (!near.length) return null;
    const act = pjActive();
    return near.find((x) => x.id === act) || near.sort((x, y) => String(y.u).localeCompare(String(x.u)))[0];
  }
  function pjCreate() {
    const h = pjHere(), now = new Date().toISOString();
    const x = { id: 'p' + Date.now().toString(36), n: (h.name || 'Progetto') + (h.cat ? ' · ' + h.cat : ''), com: h.com, lat: h.lat, lon: h.lon, cat: h.cat,
      caso: (typeof STU !== 'undefined' && STU.caso) || 'nuova', note: '', d: now, u: now };
    const a = pjAll(); a.unshift(x); pjPut(a); return x;
  }
  function pjEnsure() { return pjForHere() || pjCreate(); }
  // salva un elemento (stratigrafia o impianto) nel progetto; se edit è l'id di uno già salvato, lo aggiorna
  function pjSaveItem(key, rec, edit) {
    const arr = lsGet(key);
    let pj = null;
    const old = edit ? arr.find((x) => x.id === edit) : null;
    if (old && old.pj && pjGet(old.pj)) pj = pjGet(old.pj); else pj = pjEnsure();
    rec.pj = pj.id;
    if (old) { rec.id = old.id; arr[arr.indexOf(old)] = rec; } else arr.unshift(rec);
    if (!lsSet(key, arr)) { toast('Non riesco a salvare in questo browser: memoria piena o bloccata.', 3500); return null; }
    pjUpd(pj.id, () => {}); pjSetActive(pj.id);
    toast((old ? 'Modifiche salvate' : 'Salvato') + ' nel progetto «' + pj.n + '».', 3000);
    pjOpen(pj.id, rec.id);
    return rec.id;
  }
  function pjItems(id) {
    return { st: lsGet('orientis.stratigrafie').filter((x) => x.pj === id), im: lsGet('orientis.impianti').filter((x) => x.pj === id), cm: lsGet('orientis.computi').filter((x) => x.pj === id), sc: lsGet('orientis.scarichi').filter((x) => x.pj === id) };
  }

  /* ---------- Pagina del progetto ---------- */
  function pjRender(hl) {
    const x = pjGet(PJ.open);
    if (!x) { $('pjBody').innerHTML = '<p class="arNo">Questo progetto non c’è più.</p>'; return; }
    const it = pjItems(x.id);
    const arm = (k) => PJ.arm === k;
    const del = (k) => '<button type="button" class="del' + (arm(k) ? ' arm' : '') + '" data-pd="' + k + '">' + (arm(k) ? 'Tocca di nuovo per eliminare' : 'Elimina') + '</button>';
    const row = (k, y, sub) => '<div class="arMi' + (y.id === hl ? ' pjHl' : '') + '"><b>' + pjEsc(y.n) + '</b><span>' + pjEsc(sub) + '</span><div class="arAct"><button type="button" data-po="' + k + ':' + y.id + '">Apri e modifica</button>' + del(k + ':' + y.id) + '</div></div>';
    setText('pjBackTx', NAV_NOMI[navPrev('prj')]);
    let h = '<label class="pjName"><span>Nome del progetto</span><input id="pjN" type="text" value="' + pjEsc(x.n) + '" autocomplete="off"></label>' +
      '<p class="stS">' + pjEsc([x.com ? x.com.n + (x.com.p ? ' (' + x.com.p + ')' : '') : 'Senza luogo', 'creato il ' + pjDate(x.d), 'modificato il ' + pjDate(x.u)].join(' · ')) + '</p>' +
      (x.lat != null ? '<button type="button" class="btO" data-pa="luogo">Apri il luogo del progetto ›</button>' : '') +
      '<div class="cd"><div class="cdT">Caso dell’intervento</div><div class="stCasi">' + PJ_CASI.map((c) => '<button type="button" data-pc="' + c[0] + '"' + (c[0] === x.caso ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + c[1] + '</button>').join('') + '</div></div>' +
      '<div class="cd"><div class="cdHr"><span class="cdT">Stratigrafie · ' + it.st.length + '</span></div>' +
        (it.st.length ? it.st.map((y) => row('s', y, [y.el || '', y.tipo === 'A' ? 'Appendice A' : 'Appendice B', pjDate(y.d)].filter(Boolean).join(' · '))).join('') : '<div class="cdTx">Nessuna stratigrafia in questo progetto.</div>') +
        '<button type="button" class="btO stu" data-pa="strat">+ Nuova stratigrafia</button></div>' +
      '<div class="cd"><div class="cdHr"><span class="cdT">Impianto fotovoltaico · ' + it.im.length + '</span></div>' +
        (it.im.length ? it.im.map((y) => row('i', y, [y.kwp ? String(y.kwp).replace('.', ',') + ' kWp' : '', y.moduli || '', y.accumulo ? 'con batteria' : '', pjDate(y.d)].filter(Boolean).join(' · '))).join('') : '<div class="cdTx">Nessun impianto in questo progetto.</div>') +
        '<button type="button" class="btO stu" data-pa="fvi">+ Costruisci l’impianto</button></div>' +
      '<div class="cd"><div class="cdHr"><span class="cdT">Computi sommari · ' + it.cm.length + '</span></div>' +
        (it.cm.length ? it.cm.map((y) => row('c', y, [y.tot != null ? csN(y.tot, 2) + ' €' : '', y.ore != null ? String(Math.round(y.ore / 8 * 10) / 10).replace('.', ',') + ' uomini/giorno' : '', (y.righe || []).length + ' voci', pjDate(y.d)].filter(Boolean).join(' · '))).join('') : '<div class="cdTx">Nessun computo in questo progetto.</div>') +
        '<button type="button" class="btO stu" data-pa="cst">+ Nuovo computo</button></div>' +
      '<div class="cd"><div class="cdHr"><span class="cdT">Scarichi · ' + it.sc.length + '</span></div>' +
        (it.sc.length ? it.sc.map((y) => row('a', y, [y.t === 'm' ? (y.pl ? 'pluviale Ø int. ' + y.pl + ' mm' : '') : y.dn ? 'DN ' + y.dn : '', y.q != null ? String(y.q).replace('.', ',') + ' l/s' : '', y.t === 'm' ? 'acque meteoriche' : y.t === 'c' ? 'colonna' : y.t === 'o' ? 'collettore' : 'diramazione', pjDate(y.d)].filter(Boolean).join(' · '))).join('') : '<div class="cdTx">Nessun calcolo di scarichi in questo progetto.</div>') +
        '<button type="button" class="btO stu" data-pa="sca">+ Nuovo calcolo</button></div>' +
      '<div class="cd"><div class="cdT">Note</div><textarea id="pjNote" rows="5" placeholder="Appunti sul progetto: si salvano da soli.">' + pjEsc(x.note) + '</textarea></div>' +
      '<button type="button" class="del pjDel' + (arm('pj') ? ' arm' : '') + '" data-pd="pj">' + (arm('pj') ? 'Tocca di nuovo: elimino il progetto (stratigrafie, impianti e computi restano salvati)' : 'Elimina il progetto') + '</button>' +
      '<div class="ftN">Il progetto resta in questo browser. Per non perderlo, scarica la copia dei dati dal Profilo.</div>';
    $('pjBody').innerHTML = h;
    if (hl) { const e = $('pjBody').querySelector('.pjHl'); if (e) setTimeout(() => e.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80); }
  }
  function pjOpen(id, hl) {
    if (!id || !pjGet(id)) return;
    PJ.open = id; PJ.arm = null; pjSetActive(id);
    if (TAB.cur !== 'punto') setTab('punto');
    navPush('prj');
    STU_PG.forEach((p) => { if (p !== 'prj') $(p).hidden = true; });
    $('studio').hidden = true;
    $('prj').hidden = false; $('prj').scrollTop = 0;
    pjRender(hl);
  }
  function pjOpenHere(focusNote) {
    const x = pjEnsure();
    pjOpen(x.id);
    if (focusNote) setTimeout(() => { const t = $('pjNote'); if (t) { t.scrollIntoView({ block: 'center' }); t.focus(); } }, 120);
  }
  // riapre una stratigrafia salvata nell'editor, in modifica
  function pjLoadStrat(x) {
    if (!x || !ST.base[x.el]) return false;
    ST.all = stAll(); ST.el = x.el; ST.tipo = x.tipo === 'A' ? 'A' : 'B'; ST.zona = 'ABCDEF'.indexOf(x.zona) >= 0 && x.zona ? x.zona : null; ST.sotto = x.sotto === 'ext' ? 'ext' : null; ST.tpOk = true; ST.gs = 'ris'; if (ST.co) ST.co = { A: x.co && x.co.A || '', posa: x.co && x.co.posa || null, ov: {}, off: {}, sent: '' };
    ST.mat[x.el] = (x.ids || []).filter((id) => ST.all[id]); ST.th[x.el] = (x.th || []).slice(0, ST.mat[x.el].length); ST.sel[x.el] = 0;
    if (!ST.mat[x.el].length) { delete ST.mat[x.el]; delete ST.th[x.el]; }
    ST.edit = x.id;
    return true;
  }
  // riga «stai modificando…» in Stratigrafia e in Costruzione dell'impianto
  function pjEditBar(id, key, editId) {
    const el = $(id); if (!el) return;
    const x = editId ? lsGet(key).find((y) => y.id === editId) : null;
    const pj = x && x.pj ? pjGet(x.pj) : pjForHere();
    if (x) el.innerHTML = '<span>Modifichi «' + pjEsc(x.n) + '»' + (pj ? ' · progetto «' + pjEsc(pj.n) + '»' : '') + '</span><button type="button" data-pe="new">Salva come nuova</button>';
    else el.innerHTML = '<span>' + (pj ? 'Salvando, va nel progetto «' + pjEsc(pj.n) + '».' : 'Salvando, creo il progetto di questo luogo.') + '</span>' + (pj ? '<button type="button" data-pe="open" data-id="' + pj.id + '">Apri ›</button>' : '');
    el.hidden = false;
  }
  $('prj').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pc],[data-pa],[data-po],[data-pd],#pjBack');
    if (!b) return;
    haptic();
    if (b.id === 'pjBack') { navGo(navPrev('prj')); return; }
    const x = pjGet(PJ.open); if (!x) return;
    if (b.dataset.pc) { pjUpd(x.id, (y) => { y.caso = b.dataset.pc; }); if (typeof STU !== 'undefined') { STU.caso = b.dataset.pc; try { localStorage.setItem('orientis.studioCaso', STU.caso); } catch (er) {} } pjRender(); return; }
    if (b.dataset.pa === 'luogo') { $('prj').hidden = true; ptSet(x.lat, x.lon, 'mappa'); PT.showG = false; PU.view = 'pt'; renderPunto(); navPush('punto'); return; }
    if (b.dataset.pa === 'strat') { ST.edit = null; ST.gs = 'el'; ST.tpOk = false; navGo('strat'); return; }
    if (b.dataset.pa === 'fvi') { FV.edit = null; FV.bat = false; FV.gs = 'incl'; FV.supOk = false; FV.tetto = null; FV.ttErr = ''; if (window.ttReset) ttReset(); navGo('fvi'); return; }
    if (b.dataset.pa === 'sca') { SC.g = 'r'; scLoadRec({ t: SC.t, sis: SC.sis, k: SC.k, i: SC.i, hd: SC.hd, br: SC.br, app: {}, rep: 1, qc: 0, n: '', id: null }); navGo('sca'); return; }
    if (b.dataset.pa === 'cst') { if (CS.righe.length && !CS.edit) { toast('C’è un computo in corso non salvato: salvalo o svuotalo per iniziarne uno nuovo.', 3500); csOpen('c'); return; } csLoadRec({ righe: [], sq: 3, n: '', id: null }); csOpen('p'); return; }
    if (b.dataset.po) {
      const p = b.dataset.po.split(':');
      if (p[0] === 's') { const y = lsGet('orientis.stratigrafie').find((z) => z.id === p[1]); if (pjLoadStrat(y)) navGo('strat'); return; }
      if (p[0] === 'a') { const y = lsGet('orientis.scarichi').find((z) => z.id === p[1]); if (!y) return; scLoadRec(y); navGo('sca'); return; }
      if (p[0] === 'c') { const y = lsGet('orientis.computi').find((z) => z.id === p[1]); if (!y) return; csLoadRec(y); csOpen('c'); return; }
      const y = lsGet('orientis.impianti').find((z) => z.id === p[1]); if (!y) return;
      fvLoad(y); navGo('fvi'); return;
    }
    if (b.dataset.pd) {
      if (PJ.arm !== b.dataset.pd) { PJ.arm = b.dataset.pd; pjRender(); return; }
      PJ.arm = null;
      if (b.dataset.pd === 'pj') {
        ['orientis.stratigrafie', 'orientis.impianti', 'orientis.computi', 'orientis.scarichi'].forEach((k) => { const a = lsGet(k); a.forEach((y) => { if (y.pj === x.id) delete y.pj; }); lsSet(k, a); });
        pjPut(pjAll().filter((y) => y.id !== x.id));
        toast('Progetto eliminato. Stratigrafie e impianti sono in Archivio → Miei.', 3000);
        navGo('archivio'); archFilter('Progetti'); return;
      }
      const p = b.dataset.pd.split(':'), k = p[0] === 's' ? 'orientis.stratigrafie' : p[0] === 'c' ? 'orientis.computi' : p[0] === 'a' ? 'orientis.scarichi' : 'orientis.impianti';
      lsSet(k, lsGet(k).filter((y) => y.id !== p[1]));
      if (ST.edit === p[1]) ST.edit = null;
      if (FV.edit === p[1]) FV.edit = null;
      if (typeof SC !== 'undefined' && SC.edit === p[1]) { SC.edit = null; scSave(); }
      if (typeof CS !== 'undefined' && CS.edit === p[1]) { CS.edit = null; try { localStorage.setItem('orientis.computoBozza', JSON.stringify({ righe: CS.righe, sq: CS.sq, n: CS.n, edit: null })); } catch (er) {} }
      pjUpd(x.id, () => {}); pjRender(); return;
    }
  });
  $('prj').addEventListener('input', (e) => {
    if (e.target.id === 'pjNote') { clearTimeout(PJ.noteT); const v = e.target.value; PJ.noteT = setTimeout(() => pjUpd(PJ.open, (y) => { y.note = v; }), 400); }
  });
  $('prj').addEventListener('change', (e) => {
    if (e.target.id === 'pjN') { const v = e.target.value.trim(); if (v) { pjUpd(PJ.open, (y) => { y.n = v; }); toast('Nome del progetto salvato.', 1800); } pjRender(); }
  });
  // «Salva come nuova» e «Apri ›» nelle righe di modifica
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#sPj [data-pe], #fvPj [data-pe]'); if (!b) return;
    haptic();
    if (b.dataset.pe === 'open') { pjOpen(b.dataset.id); return; }
    if (b.closest('#sPj')) { ST.edit = null; $('sSave').textContent = 'Salva nel progetto'; pjEditBar('sPj', 'orientis.stratigrafie', null); }
    else { FV.edit = null; fviRender(); }
  });
  window.pjOpen = pjOpen;
  window.pjOpenHere = pjOpenHere;
