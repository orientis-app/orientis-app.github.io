/* Orientis – v43: pagina Studio, tasto «‹» indietro e «Pagine recenti».
   La cronologia sta solo nel browser (chiave orientis.cronologia): le ultime 5 pagine visitate, ognuna una volta sola. */
'use strict';

  const NAV_NOMI = { mappa: 'Mappa', guarda: 'Guarda', punto: 'Luogo', archivio: 'Archivio', studio: 'Studio', strat: 'Stratigrafia', miei: 'Miei', obb: 'Obbligo rinnovabili', fvi: 'Fotovoltaico', guida: 'Guida all’intervento', prj: 'Progetto', cst: 'Costi', sca: 'Scarichi', adz: 'Adduzione', dxf: 'Disegno DXF' };
  const NAV = { sess: [], rec: [] };
  try {
    const r = JSON.parse(localStorage.getItem('orientis.cronologia') || '[]');
    if (Array.isArray(r)) NAV.rec = r.filter((x) => x && NAV_NOMI[x.p] && typeof x.t === 'number').slice(0, 5);
  } catch (e) {}
  function navSave() { try { localStorage.setItem('orientis.cronologia', JSON.stringify(NAV.rec)); } catch (e) {} }
  function navPush(p) {
    if (!NAV_NOMI[p]) return;
    if (NAV.sess[NAV.sess.length - 1] !== p) NAV.sess.push(p);
    if (NAV.sess.length > 30) NAV.sess.shift();
    NAV.rec = [{ p: p, t: Date.now() }].concat(NAV.rec.filter((x) => x.p !== p)).slice(0, 5);
    navSave();
  }
  function navAgo(t) {
    const m = Math.floor((Date.now() - t) / 60000);
    if (m < 1) return 'ora';
    if (m < 60) return m + ' min fa';
    const h = Math.floor(m / 60);
    if (h < 24) return h + (h === 1 ? ' ora fa' : ' ore fa');
    const d = Math.floor(h / 24);
    return d === 1 ? 'ieri' : d + ' giorni fa';
  }
  // pagina da cui si è arrivati (l'ultima diversa da Studio nella sessione), altrimenti Luogo
  function navPrev(cur) {
    cur = cur || 'studio';
    for (let i = NAV.sess.length - 1; i >= 0; i--) if (NAV.sess[i] !== cur && !(cur === 'studio' && STU_PG.indexOf(NAV.sess[i]) >= 0)) return NAV.sess[i];
    return cur !== 'studio' ? 'studio' : 'punto';
  }
  const STU_PG = ['strat', 'obb', 'fvi', 'guida', 'prj', 'cst', 'sca', 'adz', 'dxf'];
  function studioHidePg() { STU_PG.forEach((p) => { $(p).hidden = true; }); }
  function studioIsOpen() { return !$('studio').hidden || STU_PG.some((p) => !$(p).hidden); }
  function studioClose(silent) {
    if (!studioIsOpen()) return;
    $('studio').hidden = true;
    studioHidePg();
    if (!silent) navPush('punto');
  }
  /* ---------- v48 – Passo 4: pagina Studio come nella tavola ----------
     Scheda Progetto (Guida all'intervento, caso, righe a semafori dai dati del luogo, strumenti) e scheda Documenti.
     Le righe usano solo dati già nell'app (Sito, Vincoli, DM 28/10/2025); dove manca il dato: «Verifica». */
  const STU = { sch: 'p', caso: 'nuova' };
  try { const c = localStorage.getItem('orientis.studioCaso'); if (c) STU.caso = c; } catch (e) {}
  const STU_IC = {
    fv: 'M12 3 V5 M12 19 V21 M3 12 H5 M19 12 H21 M5.6 5.6 L7 7 M17 17 L18.4 18.4 M5.6 18.4 L7 17 M17 7 L18.4 5.6 M12 8 A4 4 0 1 0 12 16 A4 4 0 1 0 12 8',
    strat: 'M4 6 H20 M4 10 H20 M4 14 H20 M4 18 H20',
    rinn: 'M13 3 L5 13.5 H11.5 L10.5 21 L19 10 H12.5 Z',
    fvi: 'M4 18 H20 M6 18 V9 H18 V18 M9 9 V5 H15 V9 M9 13 H15',
    imp: 'M4 14 C8 6 12 6 12 12 C12 18 16 18 20 10',
    osc: 'M5 4 H19 V20 H5 Z M5 9 H19 M5 14 H19',
    calc: 'M5 4 H19 V20 H5 Z M8 8 H16 M8 12 H10 M13 12 H16 M8 16 H10 M13 16 H16',
    doc: 'M6 3 H15 L19 7 V21 H6 Z M9 12 H16 M9 16 H16',
    let: 'M7 3 H14 L18 7 V21 H7 Z M10 13 H15 M10 17 H15 M10 9 H12',
    tab: 'M4 5 H20 V19 H4 Z M4 10 H20 M10 5 V19',
    sca: 'M8 3 V12 A5 5 0 0 0 13 17 H21 M14 3 V10 A1 1 0 0 0 15 11 H21',
    dxf: 'M4 4 H20 V20 H4 Z M4 14 H11 V4 M11 10 H15 M15 20 V14 H20',
    eur: 'M17 6.5 A7 7 0 1 0 17 17.5 M4 10.5 H13 M4 13.5 H13'
  };
  function stuIc(k) { return '<span class="pgIc"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + STU_IC[k] + '"></path></svg></span>'; }
  // righe a semafori del caso scelto, con i dati del luogo
  function stuRows(sit, vin) {
    const r = sit && sit.row, zz = r && r[0] ? String(r[0]).split('-') : null;
    const zn = zz ? Math.min(...zz.map((x) => parseInt(x, 10))) : null;
    const sisTg = zn === null ? 'verifica' : zn === 1 ? 'alta' : zn === 2 ? 'media' : 'info';
    const zc = r && r[1] ? r[1] : null;
    const vOk = vin && vin.state === 'ok';
    const fr = vOk && vin.fr ? vin.fr : null;
    const frRow = (what) => !vOk ? ['verifica', 'Frane e alluvioni (PAI)', vin && vin.state === 'err' ? vin.err : 'in caricamento…', 'vin']
      : fr ? [fr.cls === 'P4' || fr.cls === 'P3' ? 'alta' : 'media', what + ' · frana ' + fr.cls, 'Secondo le norme del PAI', 'vin']
      : vin.al ? [vin.al.cls === 'P3' ? 'alta' : 'media', what + ' · alluvione ' + vin.al.cls, 'Secondo le norme del PAI', 'vin']
      : ['info', 'Frane e alluvioni (PAI)', 'Fuori dalle aree a pericolosità', 'vin'];
    const sis = (t, s) => [sisTg, zn === null ? 'Zona sismica' : t, zn === null ? 'Non ancora nota per questo punto' : s, 'sit'];
    const pae = ['verifica', 'Paesaggio', 'Vincoli D.Lgs 42/2004: in arrivo', null];
    const c = STU.caso;
    if (c === 'lotto') return [
      sis('Zona sismica ' + (zz ? zz.join(', ') : ''), 'Da valutare prima di edificare'),
      frRow('Compatibilità geologica'),
      ['verifica', 'Zona urbanistica', 'Indici e destinazioni dal PUC: in arrivo', null], pae];
    if (c === 'ristr') return [
      sis('Zona sismica ' + (zz ? zz.join(', ') : ''), 'Se cambia la struttura, pratica sismica'),
      zc && DM_U.riq[zc] ? ['info', 'Riqualificazione energetica', 'DM 28/10/2025 · zona ' + zc + ' · U pareti max ' + nf(DM_U.riq[zc][0], 2), 'ene'] : ['verifica', 'Riqualificazione energetica', 'Zona climatica da verificare', 'ene'],
      ['verifica', 'Titolo edilizio', 'CILA, SCIA o permesso: lo dice la Guida', 'guida'], pae];
    if (c === 'fv') return [
      ['info', 'Produzione stimata', 'Calcolo PVGIS 5.3 nel punto', 'fv'],
      ['info', 'Orizzonte', 'Calcolato dal rilievo, ombre vicine escluse', 'fv'],
      ['verifica', 'Obbligo rinnovabili', 'D.Lgs 199/2021 All. III, per le nuove opere', 'rinn'],
      ['verifica', 'Titolo e vincoli', 'Dipende da tetto e paesaggio', null]];
    return [   // nuova costruzione
      sis('Pratica sismica', 'Deposito; autorizzazione per gli interventi «rilevanti» (art. 94-bis)'),
      frRow('Studio di compatibilità'),
      zc ? ['info', 'Requisiti energetici', 'DM 28/10/2025 · zona ' + zc + ' · H′T entro la Tab. 10', 'ene'] : ['verifica', 'Requisiti energetici', 'Zona climatica da verificare', 'ene'],
      ['verifica', 'Urbanistica e paesaggio', 'PUC e vincoli: in arrivo', null]];
  }
  function studioRender() {
    const p = PU.view === 'pt' ? PT.cur : null;
    const lat = p ? p.lat : S.lat, lon = p ? p.lon : S.lon;
    const g = groundOf(p);
    const q = g !== null ? g : (!p && S.alt !== null && (S.altAcc === null || S.altAcc <= 25) ? Math.round(S.alt) : null);
    // intestazione: la stessa del Luogo
    renderPunto();
    // v79: senza posizione non si mostra «Qui, in attesa del GPS» (è roba di Esplora): il luogo dell'ultimo progetto, o niente
    const tt = $('stTitle').closest('.luTit');
    if (lat === null) {
      const a = typeof pjAll === 'function' ? pjAll() : [], act = typeof pjActive === 'function' ? pjActive() : null;
      const x = a.find((y) => y.id === act) || a[0] || null;
      if (tt) tt.style.display = x ? '' : 'none';
      if (x) { setText('stTitle', x.n || 'Progetto'); setText('stSub', x.com && x.com.n ? x.com.n : ''); }
    } else {
      if (tt) tt.style.display = '';
      setText('stTitle', $('puTitle').textContent);
      setText('stSub', $('puSub').textContent);
    }
    const ch = (['luCat', 'luCo'].filter((id) => !$(id).hidden).map((id) => '<span class="chp">' + escHtml($(id).textContent) + '</span>').join('')) +
      (lat !== null ? '<button type="button" class="chp a" data-st="copy">Copia</button>' : '');
    if ($('stChips').dataset.h !== ch) { $('stChips').innerHTML = ch; $('stChips').dataset.h = ch; }
    setText('stBackTx', NAV_NOMI[navPrev()]);
    document.querySelectorAll('#stSch button').forEach((b) => { const on = b.dataset.sch === STU.sch; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    const sit = lat !== null ? sitoFor(p ? p.com : COM.cur, lat, lon, q) : null;
    const vin = lat !== null ? vinFor(lat, lon) : null;
    const TG = { alta: 'Alta', media: 'Media', info: 'Info', verifica: 'Verifica' };
    let h = '', t = '', d = '';
    if (STU.sch === 'p') {
      const CASI = [['lotto', 'Lotto'], ['nuova', 'Nuova costruzione'], ['ristr', 'Ristrutturazione'], ['fv', 'Fotovoltaico']];
      const rows = stuRows(sit, vin);
      const gc = typeof gdCaso === 'function' ? gdCaso() : null;
      // v79: ultimo progetto in cima alla scheda (la scorciatoia «Riprendi» non è più in Home)
      let lastPj = '';
      if (typeof pjAll === 'function') {
        const a = pjAll(), act = pjActive();
        const x = a.find((y) => y.id === act) || a.slice().sort((y, z) => String(z.u).localeCompare(String(y.u)))[0];
        if (x) {
          const dt = x.u ? new Date(x.u).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) : '';
          lastPj = '<button type="button" class="stLast" data-st="pj" data-id="' + x.id + '"><span class="stLastIc"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7 H9 L11 9 H21 V19 H3 Z"></path></svg></span><span class="ibT"><b>' + escHtml(x.n || 'Progetto') + '</b><span>Ultimo progetto' + (dt ? ' · ' + dt : '') + '</span></span><i aria-hidden="true">›</i></button>';
        }
      }
      h = '<div class="cd stPj"><div class="cdHr"><span class="cdT">Progetto</span><button type="button" class="iBtn" aria-label="Come funziona: progetto">i</button></div>' + lastPj +
        '<div class="stQ"><b>Che intervento stai valutando?</b><span>Rispondi a poche domande: ti dico che caso è e cosa serve.</span></div>' +
        '<button type="button" class="stBig" data-st="guida"><span class="stBigIc"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 9 A3 3 0 1 1 12 12 V14 M12 17.5 V17.6 M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3"></path></svg></span><span class="stBigT"><b>Guida all’intervento</b><span>' + (gc ? 'Il tuo caso: ' + escHtml(gc) : 'Energetico ed edilizio, passo per passo') + '</span></span><i aria-hidden="true">›</i></button>' +
        '<div class="stSk">Oppure salta la guida e scegli il caso</div>' +
        '<div class="stCasi stCasiR">' + CASI.map((c) => '<button type="button" data-caso="' + c[0] + '"' + (c[0] === STU.caso ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + c[1] + '</button>').join('') + '</div>' +
        '<div class="lst stRows">' + rows.map((x) => '<button type="button" class="stRw"' + (x[3] ? ' data-go="' + x[3] + '"' : ' disabled') + '><em class="tg ' + x[0] + '">' + TG[x[0]] + '</em><span class="ibT"><b>' + escHtml(x[1]) + '</b><span>' + escHtml(x[2]) + '</span></span>' + (x[3] ? '<i aria-hidden="true">›</i>' : '') + '</button>').join('') + '</div>' +
        '<div class="btRow"><button type="button" class="btP" data-st="pdf">Resoconto PDF</button><button type="button" class="btO" data-st="note">Aggiungi note ›</button></div>' +
        '<div class="ftN">Promemoria con fonte e data di verifica: non sostituiscono il parere dell’ente competente.</div></div>';
      const tools = [
        ['fvi', 'fv', 'Fotovoltaico', 'Tetto, moduli, inverter, produzione e schema in una pagina', true],
        ['strat', 'strat', 'Stratigrafie e trasmittanza', 'U in tempo reale e limiti di legge', true],
        ['rinn', 'rinn', 'Obbligo rinnovabili', 'Quote da coprire e potenza minima', true],
        ['sca', 'sca', 'Scarichi', 'Tubi, pluviali e gronde · UNI EN 12056-2 e 12056-3', true],
        ['adz', 'imp', 'Adduzione idrica', 'Diametro dei tubi · UNI EN 806-3', true],
        ['dxf', 'dxf', 'Disegno DXF', 'Apri una pianta dal CAD: livelli, scala ed elementi', true],
        ['imp', 'imp', 'Riscaldamento', 'Impianto termico e radiatori', false],
        ['osc', 'osc', 'Chiusure oscuranti', 'Tapparelle, persiane, schermature', false],
        ['calc', 'calc', 'Calcoli rapidi', 'Superfici, volumi, pendenze, conversioni', false],
        ['cst', 'eur', 'Costi', 'Prezzi, analisi, computo e uomini/giorno · Prezzario Campania 2026', true]];
      t = '<div class="cdT pad">Strumenti</div>' + tools.map((x) => '<button type="button" class="pgRow stu" data-t="' + x[0] + '">' + stuIc(x[1]) + '<span class="pgT"><b>' + x[2] + '</b><span>' + x[3] + '</span></span>' + (x[4] ? '' : '<em class="tg verifica pr0">Presto</em>') + '<i aria-hidden="true">›</i></button>').join('');
      // il progetto di questo luogo e gli altri progetti recenti
      const here = pjForHere(), all = pjAll().filter((x) => !here || x.id !== here.id).sort((x, y) => String(y.u).localeCompare(String(x.u))).slice(0, 3);
      const cnt = (x) => { const it = pjItems(x.id); return [it.st.length ? it.st.length + (it.st.length === 1 ? ' stratigrafia' : ' stratigrafie') : '', it.im.length ? it.im.length + (it.im.length === 1 ? ' impianto' : ' impianti') : '', it.cm.length ? it.cm.length + (it.cm.length === 1 ? ' computo' : ' computi') : '', it.sc.length ? it.sc.length + (it.sc.length === 1 ? ' calcolo scarichi' : ' calcoli scarichi') : '', x.note ? 'note' : ''].filter(Boolean).join(' · ') || 'vuoto'; };
      d = '<div class="cdT">Progetto di questo luogo</div>' + (here ? '<div class="lst"><button type="button" data-st="pj" data-id="' + here.id + '"><b>' + escHtml(here.n) + '</b><span>' + escHtml(cnt(here)) + '</span><i aria-hidden="true">›</i></button></div>'
        : '<div class="cdTx">Nessuno ancora. Si crea da solo quando salvi una stratigrafia o un impianto, o quando aggiungi una nota.</div>') +
        (all.length ? '<div class="cdT">Altri progetti</div><div class="lst">' + all.map((x) => '<button type="button" data-st="pj" data-id="' + x.id + '"><b>' + escHtml(x.n) + '</b><span>' + escHtml(cnt(x)) + '</span><i aria-hidden="true">›</i></button>').join('') + '</div>' : '');
    } else {
      const docs = [['doc', 'Parcella e preventivo', 'Compenso con il DM 17/06/2016, parametri cliccabili'], ['let', 'Lettera d’incarico', 'Compilata con i tuoi dati e quelli del luogo'],
        ['let', 'Atti notori e dichiarazioni', 'DPR 445/2000, artt. 46-47'], ['tab', 'Tabelle', 'Tavola Z-1 e categorie SOA']];
      t = '<div class="cdT pad">Documenti</div>' + docs.map((x) => '<button type="button" class="pgRow stu" data-t="doc">' + stuIc(x[0]) + '<span class="pgT"><b>' + x[1] + '</b><span>' + x[2] + '</span></span><em class="tg verifica pr0">Presto</em><i aria-hidden="true">›</i></button>').join('');
      d = '<div class="cdT">Fatti per questo luogo</div><div class="cdTx">Nessun documento ancora: arriveranno con gli strumenti qui sopra.</div>';
    }
    const setH = (id, x) => { if ($(id).dataset.h !== x) { $(id).innerHTML = x; $(id).dataset.h = x; } };
    setH('stProj', h); $('stProj').hidden = !h;
    setH('stTools', t);
    setH('stDone', d);
    const cur = NAV.sess[NAV.sess.length - 1];
    const rec = STU.sch === 'p' ? NAV.rec.filter((x) => x.p !== cur && x.p !== 'studio').slice(0, 3) : [];
    $('stRecWrap').hidden = !rec.length;
    $('stRec').innerHTML = rec.map((x) => '<button type="button" data-p="' + x.p + '"><b>' + NAV_NOMI[x.p] + '</b><span>' + navAgo(x.t) + '</span><i aria-hidden="true">›</i></button>').join('');
  }
  function studioOpen() {
    studioHidePg();
    navPush('studio');
    studioRender();
    $('studio').hidden = false;
    $('studio').scrollTop = 0;
  }
  function navGo(p) {
    if (p === 'miei') { studioClose(true); setTab('archivio'); archFilter('Miei'); return; }
    if (p === 'obb' || p === 'fvi') {
      if (TAB.cur !== 'punto') setTab('punto');
      pgOpen(p);
    } else if (p === 'strat') {
      if (TAB.cur !== 'punto') setTab('punto');
      stOpen();
    } else if (p === 'guida') {
      if (TAB.cur !== 'punto') setTab('punto');
      gdOpen();
    } else if (p === 'cst') {
      if (TAB.cur !== 'punto') setTab('punto');
      csOpen();
    } else if (p === 'sca') {
      if (TAB.cur !== 'punto') setTab('punto');
      scOpen();
    } else if (p === 'adz') {
      if (TAB.cur !== 'punto') setTab('punto');
      adOpen();
    } else if (p === 'dxf') {
      if (TAB.cur !== 'punto') setTab('punto');
      dxOpen();
    } else if (p === 'prj') {
      if (PJ.open) pjOpen(PJ.open); else pjOpenHere();
    } else if (p === 'studio') {
      if (TAB.cur !== 'punto') setTab('punto');
      studioOpen();
    } else setTab(p);
  }
  $('stBack').addEventListener('click', () => { haptic(); navGo(navPrev()); });
  $('stRec').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { haptic(); navGo(b.dataset.p); } });
  function stuGo(k) {
    if (k === 'strat') { ST.edit = null; stOpen(); return; }
    if (k === 'rinn') { pgOpen('obb'); return; }
    if (k === 'fvi') { FV.edit = null; pgOpen('fvi'); return; }
    if (k === 'prj') { pjOpenHere(); return; }
    if (k === 'guida') { gdOpen(); return; }
    if (k === 'cst') { csOpen(); return; }
    if (k === 'sca') { scOpen(); return; }
    if (k === 'adz') { adOpen(); return; }
    if (k === 'dxf') { dxOpen(); return; }
    if (k === 'miei') { navGo('miei'); return; }
    if (k === 'fv') { FV.edit = null; pgOpen('fvi'); setTimeout(() => { const t = $('fs-p'); if (t) t.scrollIntoView({ block: 'start' }); }, 80); return; }
    if (k === 'vin' || k === 'sit' || k === 'ene') { studioClose(); luSubOpen(k); return; }
  }
  $('stTools').addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]');
    if (!b) return;
    haptic();
    if (['strat', 'rinn', 'fvi', 'fv', 'cst', 'sca', 'adz', 'dxf'].indexOf(b.dataset.t) >= 0) { stuGo(b.dataset.t); return; }
    toast(b.querySelector('b').textContent + ': in arrivo nelle prossime versioni.', 2500);
  });
  $('studio').addEventListener('click', (e) => {
    const c = e.target.closest('[data-caso]');
    if (c) { haptic(); STU.caso = c.dataset.caso; try { localStorage.setItem('orientis.studioCaso', STU.caso); } catch (er) {} studioRender(); return; }
    const sc = e.target.closest('[data-sch]');
    if (sc) { haptic(); STU.sch = sc.dataset.sch; studioRender(); return; }
    const g = e.target.closest('#stProj [data-go]');
    if (g) { haptic(); stuGo(g.dataset.go); return; }
    const a = e.target.closest('[data-st]');
    if (a) {
      haptic();
      const k = a.dataset.st;
      if (k === 'copy') { $('luCopy').click(); return; }
      if (k === 'guida' || k === 'miei') { stuGo(k); return; }
      if (k === 'pdf') { toast('Resoconto PDF: in arrivo nelle prossime versioni.', 2500); return; }
      if (k === 'note') { pjOpenHere(true); return; }
      if (k === 'pj') { pjOpen(a.dataset.id); return; }
    }
  });
  $('stShare').addEventListener('click', () => $('luShare').click());
  $('stProf').addEventListener('click', () => toast('Profilo: in arrivo nelle prossime versioni.', 2500));
  // i dati del luogo (ISPRA, tabelle) arrivano dopo: lo Studio aperto si aggiorna da solo
  setInterval(() => { if (!$('studio').hidden) studioRender(); }, 1500);

/* v62: altezza reale della finestra (--apph) e spazio fantasma dei fissi (--gap), per il difetto di iOS 26
   nelle web app sulla schermata Home. Riga di misure in Home: finestra, schermo, margine, fissi, spazio. */
(function () {
  const root = document.documentElement, el = document.getElementById('verDim');
  let probe = null;
  function upd() {
    let sb = '?', fh = 0, gap = 0;
    const H = Math.max(window.innerHeight || 0, root.clientHeight || 0);
    try {
      if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:0;top:0;bottom:0;width:1px;padding-bottom:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none;z-index:-1'; document.body.appendChild(probe); }
      const cs = getComputedStyle(probe); sb = Math.round(parseFloat(cs.paddingBottom) || 0);
      fh = Math.round(probe.getBoundingClientRect().height - (parseFloat(cs.paddingBottom) || 0));
      if (fh > 300 && H - fh > 4) gap = H - fh;
    } catch (e) {}
    root.style.setProperty('--apph', H + 'px');
    root.style.setProperty('--gap', gap + 'px');
    if (el) {
      const st = (window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)) ? 'app' : 'browser';
      el.textContent = ' · ' + innerWidth + '×' + innerHeight + ' di ' + screen.width + '×' + screen.height + ' · margine ' + sb + ' · fissi ' + fh + ' · spazio ' + gap + ' · ' + st;
    }
  }
  const later = () => { upd(); setTimeout(upd, 150); setTimeout(upd, 600); };
  upd(); window.addEventListener('load', later);
  addEventListener('resize', later); addEventListener('orientationchange', later); addEventListener('pageshow', later);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) later(); });
  if (window.visualViewport) { visualViewport.addEventListener('resize', later); visualViewport.addEventListener('scroll', later); }
  // dopo la tastiera iOS 26 lascia la pagina spostata: la riporto in cima e rimisuro
  document.addEventListener('focusout', () => setTimeout(() => { try { window.scrollTo(0, 0); } catch (e) {} later(); }, 50));
})();
