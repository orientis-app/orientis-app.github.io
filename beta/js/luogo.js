/* Orientis – v47: Home e Luogo come nelle tavole «Orientis – nuova veste».
   Home: Esplora (Guarda, Mappa, Luogo) e Studio; ultimo luogo; Come funziona; Archivio e Profilo.
   Luogo: intestazione, switch Esplora | Studio, «In breve» a semafori, quattro righe-pagina (Vincoli, Sito, Energia, Storia e cultura).
   I semafori usano solo dati già nell'app (tabelle del Sito, servizi ISPRA): nessun valore nuovo. */
'use strict';

  // Sigle delle province (ISTAT, confini usati dall'app) → nome per il sottotitolo del Luogo
  const PROV_N = {
    AG: 'Agrigento', AL: 'Alessandria', AN: 'Ancona', AO: 'Aosta', AP: 'Ascoli Piceno', AQ: 'L’Aquila', AR: 'Arezzo', AT: 'Asti', AV: 'Avellino',
    BA: 'Bari', BG: 'Bergamo', BI: 'Biella', BL: 'Belluno', BN: 'Benevento', BO: 'Bologna', BR: 'Brindisi', BS: 'Brescia', BT: 'Barletta-Andria-Trani', BZ: 'Bolzano',
    CA: 'Cagliari', CB: 'Campobasso', CE: 'Caserta', CH: 'Chieti', CI: 'Sulcis Iglesiente', CL: 'Caltanissetta', CN: 'Cuneo', CO: 'Como', CR: 'Cremona', CS: 'Cosenza', CT: 'Catania', CZ: 'Catanzaro',
    EN: 'Enna', FC: 'Forlì-Cesena', FE: 'Ferrara', FG: 'Foggia', FI: 'Firenze', FM: 'Fermo', FR: 'Frosinone', GE: 'Genova', GO: 'Gorizia', GR: 'Grosseto',
    IM: 'Imperia', IS: 'Isernia', KR: 'Crotone', LC: 'Lecco', LE: 'Lecce', LI: 'Livorno', LO: 'Lodi', LT: 'Latina', LU: 'Lucca',
    MB: 'Monza e della Brianza', MC: 'Macerata', ME: 'Messina', MI: 'Milano', MN: 'Mantova', MO: 'Modena', MS: 'Massa-Carrara', MT: 'Matera',
    NA: 'Napoli', NO: 'Novara', NU: 'Nuoro', OG: 'Ogliastra', OR: 'Oristano', OT: 'Gallura Nord-Est Sardegna',
    PA: 'Palermo', PC: 'Piacenza', PD: 'Padova', PE: 'Pescara', PG: 'Perugia', PI: 'Pisa', PN: 'Pordenone', PO: 'Prato', PR: 'Parma', PT: 'Pistoia', PU: 'Pesaro e Urbino', PV: 'Pavia', PZ: 'Potenza',
    RA: 'Ravenna', RC: 'Reggio Calabria', RE: 'Reggio Emilia', RG: 'Ragusa', RI: 'Rieti', RM: 'Roma', RN: 'Rimini', RO: 'Rovigo',
    SA: 'Salerno', SI: 'Siena', SO: 'Sondrio', SP: 'La Spezia', SR: 'Siracusa', SS: 'Sassari', SV: 'Savona',
    TA: 'Taranto', TE: 'Teramo', TN: 'Trento', TO: 'Torino', TP: 'Trapani', TR: 'Terni', TS: 'Trieste', TV: 'Treviso',
    UD: 'Udine', VA: 'Varese', VB: 'Verbano-Cusio-Ossola', VC: 'Vercelli', VE: 'Venezia', VI: 'Vicenza', VR: 'Verona', VS: 'Medio Campidano', VT: 'Viterbo', VV: 'Vibo Valentia'
  };
  const MESE3 = { gennaio: 'gen', febbraio: 'feb', marzo: 'mar', aprile: 'apr', maggio: 'mag', giugno: 'giu', luglio: 'lug', agosto: 'ago', settembre: 'set', ottobre: 'ott', novembre: 'nov', dicembre: 'dic' };
  const d3 = (t) => t.replace(/(\d+) (\w+)/, (m, g, n) => g + ' ' + (MESE3[n] || n));
  const coord4 = (lat, lon) => {
    const f = (v) => Math.abs(v).toLocaleString('it-IT', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
    return f(lat) + (lat >= 0 ? ' N' : ' S') + ' · ' + f(lon) + (lon >= 0 ? ' E' : ' O');
  };

  /* ---------- Home ---------- */
  /* v77: blocco «Riprendi» della Home: ultimo luogo, ultimo progetto e pagine di Studio usate di recente.
     Si vede solo se c'è almeno una di queste cose. */
  const HM_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="';
  function hmRow(go, cls, d, small, big) {
    return '<button type="button" class="hmRow ' + cls + '" data-go="' + go + '">' + HM_SVG + d + '"></path></svg><span class="hmRt"><small>' + small + '</small><b>' + escHtml(big) + '</b></span><i aria-hidden="true">›</i></button>';
  }
  function hmLast() {
    let h = '';
    const L = HIST[0];
    if (L) {
      const name = L.nm || (L.com ? L.com.n + (L.com.p ? ' (' + L.com.p + ')' : '') : fmtCoord(L.lat, L.lon));
      h += hmRow('last', 'e', 'M12 21 C12 21 5 14.5 5 9.5 A7 7 0 0 1 19 9.5 C19 14.5 12 21 12 21 Z M12 7.1 A2.4 2.4 0 1 0 12 11.9 A2.4 2.4 0 1 0 12 7.1', 'Ultimo luogo', name + (L.cat ? ' · fg. ' + L.cat.f + ' part. ' + L.cat.p : ''));
    }
    if (typeof pjAll === 'function') {
      const a = pjAll(), act = pjActive();
      const x = a.find((y) => y.id === act) || a.slice().sort((y, z) => String(z.u).localeCompare(String(y.u)))[0];
      if (x) h += hmRow('pj:' + x.id, 's', 'M3 7 H9 L11 9 H21 V19 H3 Z', 'Ultimo progetto', x.n || 'Progetto');
    }
    $('hmResL').innerHTML = h;
    const rec = typeof NAV !== 'undefined' ? NAV.rec.filter((r) => STU_PG.indexOf(r.p) >= 0 && r.p !== 'prj').slice(0, 2) : [];
    $('hmRec').hidden = !rec.length;
    $('hmRec').innerHTML = rec.length ? '<span>Di recente</span>' + rec.map((r) => '<button type="button" data-go="pg:' + r.p + '">' + NAV_NOMI[r.p] + '</button>').join('') : '';
    $('hmRes').hidden = !h && !rec.length;
  }
  document.addEventListener('DOMContentLoaded', hmLast);
  // Ogni scelta della Home avvia l'app (i permessi si chiedono dopo un tocco) e poi apre la sezione scelta
  document.querySelector('#start .hmIn').addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    const go = b.dataset.go;
    if (go === 'profilo') { prOpen(); return; }
    startApp(go);
  });
  function hmAfterStart(go) {
    if (go === 'studio') { setTab('punto'); studioOpen(); return; }
    if (go === 'progetti') { setTab('archivio'); archFilter('Progetti'); return; }
    if (go.indexOf('pj:') === 0) { if (pjGet(go.slice(3))) pjOpen(go.slice(3)); else { setTab('punto'); studioOpen(); } return; }
    if (go.indexOf('pg:') === 0) { navGo(go.slice(3)); return; }
    if (go === 'last') {
      const h = HIST[0];
      setTab('punto');
      if (h) { ptSet(h.lat, h.lon, h.src, { hist: h }); PT.showG = false; PU.view = 'pt'; renderPunto(); }
      return;
    }
    if (go === 'archivio' || go === 'guarda' || go === 'mappa' || go === 'punto') setTab(go);
  }

  /* ---------- Luogo: intestazione ---------- */
  const LU = { lat: null, lon: null, name: '' };
  function luHead(p, sit, gq) {
    const com = p ? p.com : COM.cur;
    const lat = p ? p.lat : S.lat, lon = p ? p.lon : S.lon;
    let title, sub = [];
    if (p && p.nm) { title = p.nm; sub.push(comOf(p)); }
    else if (com) { title = com.n; sub.push(PROV_N[com.p] || com.p || ''); }
    else { title = p ? 'Punto scelto' : 'Qui'; sub.push(p ? comOf(p) : comuneText()); }
    if (gq !== null && gq !== undefined) sub.push(gq + ' m s.l.m.');
    if (p && p.d !== null) sub.push(fmtDist(p.d) + ' da te');
    setText('puTitle', title);
    setText('puSub', sub.filter(Boolean).join(' · '));
    LU.lat = lat; LU.lon = lon; LU.name = title;
    // chip: foglio e particella, coordinate, Copia
    const cat = p ? catOf(p) : catShort();
    const okCat = /^foglio /.test(cat);
    $('luCat').hidden = lat === null || !com;
    setText('luCat', okCat ? cat.replace(/^foglio /, 'Fg. ').replace(' (vicino al confine)', ' · vicino al confine') : 'Catasto: ' + cat);
    $('luCo').hidden = lat === null;
    $('luCopy').hidden = lat === null;
    if (lat !== null) setText('luCo', coord4(lat, lon));
    setText('lsBackTx', title);
  }
  $('luCat').addEventListener('click', () => { if (LU.lat !== null) openCatMap(LU.lat, LU.lon); });
  $('luCopy').addEventListener('click', async () => {
    if (LU.lat === null) return;
    const txt = LU.lat.toFixed(6) + ', ' + LU.lon.toFixed(6);
    let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = txt; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove();
      } catch (e2) { ok = false; }
    }
    toast(ok ? 'Coordinate copiate: ' + txt : 'Copia non riuscita. Coordinate: ' + txt, 4000);
  });
  $('luShare').addEventListener('click', async () => {
    if (LU.lat === null) { toast('Posizione non ancora disponibile.', 2500); return; }
    const url = 'https://www.openstreetmap.org/?mlat=' + LU.lat.toFixed(6) + '&mlon=' + LU.lon.toFixed(6) + '#map=16/' + LU.lat.toFixed(5) + '/' + LU.lon.toFixed(5);
    const text = LU.name + ' · ' + coord4(LU.lat, LU.lon);
    if (navigator.share) { try { await navigator.share({ title: LU.name, text: text, url: url }); } catch (e) {} return; }
    try { await navigator.clipboard.writeText(text + '\n' + url); toast('Posizione copiata, pronta da incollare.', 3000); } catch (e) { toast(text, 4000); }
  });
  $('luProf').addEventListener('click', () => toast('Profilo: in arrivo nelle prossime versioni.', 2500));
  $('puSheet').addEventListener('click', () => toast('Scheda PDF del luogo: in arrivo nelle prossime versioni.', 2500));
  $('luStudio').addEventListener('click', () => { haptic(); studioOpen(); });
  // switch Esplora | Studio (nel Luogo e nello Studio)
  $('luSw').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b && b.dataset.m === 's') { haptic(); studioOpen(); } });
  $('stSw').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b && b.dataset.m === 'e') { haptic(); studioClose(); } });

  /* ---------- Luogo: «In breve» a semafori ---------- */
  function luBrief(o, v, lat) {
    const R = [];
    const add = (tag, t, s, sub) => R.push({ tag, t, s, sub });
    if (lat === null) add('verifica', 'In attesa del GPS', 'I dati compaiono appena si conosce la posizione', null);
    else {
      const D = (typeof SITO !== 'undefined' && SITO.d) || {};
      const r = o && o.row;
      // Sismica
      if (r && r[0]) {
        const zz = String(r[0]).split('-'), n = Math.min(...zz.map((x) => parseInt(x, 10)));
        add(n === 1 ? 'alta' : n === 2 ? 'media' : 'info', 'Zona sismica ' + zz.join(', '), 'Deposito o autorizzazione al Genio civile secondo la Regione', 'sit');
      } else add('verifica', 'Zona sismica', o ? (SITO.state === 'ok' ? 'Comune non trovato nelle tabelle' : 'in caricamento…') : 'in attesa del Comune', 'sit');
      // Frane e alluvioni (ISPRA, PAI)
      if (!v || v.state === 'loading') add('verifica', 'Frane e alluvioni (PAI)', 'in caricamento…', 'vin');
      else if (v.state === 'err') add('verifica', 'Frane e alluvioni (PAI)', v.err, 'vin');
      else {
        if (v.fr) add(v.fr.cls === 'P4' || v.fr.cls === 'P3' ? 'alta' : 'media', v.fr.cls === 'AA' ? 'Frana: area di attenzione (PAI)' : 'Frana ' + v.fr.cls + ' (PAI)', 'Pericolosità ' + (PCLS[v.fr.cls] || v.fr.cls) + ' · fanno fede le norme del PAI', 'vin');
        if (v.al) add(v.al.cls === 'P3' ? 'alta' : 'media', 'Alluvione ' + v.al.cls + ' (PAI)', 'Pericolosità ' + (ACLS[v.al.cls] || v.al.cls), 'vin');
        if (!v.fr && !v.al) add('info', 'Frane e alluvioni (PAI)', 'Fuori dalle aree a pericolosità', 'vin');
      }
      // Zona climatica
      const fx = o && D.fx && D.fx[o.com.i];
      if (r && r[1]) {
        const P = CLI_PER[r[1]];
        add('info', 'Zona climatica ' + r[1], (r[2] ? fmtInt(r[2]) + ' gradi giorno' : 'gradi giorno non in tabella') + (P ? ' · ' + d3(P[0]) + ' – ' + d3(P[1]) : ' · nessun limite di accensione'), 'ene');
      } else if (fx) add('verifica', 'Zona climatica ' + [...new Set(fx.map((x) => x[1]))].sort().join(' / '), 'Comune nato da fusione: valore da verificare col Comune', 'ene');
      else if (o && o.row) add('verifica', 'Zona climatica', 'Non in Tabella A: da chiedere al Comune', 'ene');
      // Neve e vento
      if (o && o.neve && o.neve.q) {
        const vv = o.vento && o.vento.v && !isNaN(o.vento.v) ? ' · vento ' + nf(o.vento.v, 1) + ' m/s' : '';
        add('info', isNaN(o.neve.q) ? 'Neve: dati locali' : 'Neve ' + nf(o.neve.q, 2) + ' kN/m²', 'Zona ' + String(o.neve.z).split(' – ')[0] + vv, 'sit');
      } else if (o && o.neve) add('verifica', 'Neve e vento', 'Serve la quota del terreno', 'sit');
      // Radon
      if (o && o.row) {
        const st = D.rad && o.reg ? D.rad[o.reg] : null;
        if (r[3] === 1) add('media', 'Radon: area prioritaria', 'Comune nell’elenco della Regione', 'sit');
        else if (st === 'pub' || st === 'zero') add('info', 'Radon', 'Non in area prioritaria', 'sit');
        else add('verifica', 'Radon', 'Elenco regionale non ancora pubblicato', 'sit');
      }
    }
    const TG = { alta: 'Alta', media: 'Media', info: 'Info', verifica: 'Verifica' };
    const h = R.map((x) => '<button type="button" class="ibRow"' + (x.sub ? ' data-sub="' + x.sub + '"' : ' disabled') + '><em class="tg ' + x.tag + '">' + TG[x.tag] + '</em>' +
      '<span class="ibT"><b>' + escHtml(x.t) + '</b><span>' + escHtml(x.s) + '</span></span>' + (x.sub ? '<i aria-hidden="true">›</i>' : '') + '</button>').join('');
    if ($('luRows').dataset.h !== h) { $('luRows').innerHTML = h; $('luRows').dataset.h = h; }
  }

  /* ---------- Sottopagine del Luogo: Vincoli, Sito, Energia, Storia e cultura ---------- */
  const LU_SUB = {
    vin: ['Vincoli', 'Frane, alluvioni e altri vincoli'],
    sit: ['Sito', 'Com’è fatto il posto'],
    ene: ['Energia', 'Per l’edificio'],
    sto: ['Storia e cultura', 'Il paese, i monumenti, le curiosità']
  };
  let luSubKey = null;
  function luSubIsOpen() { return !$('lsub').hidden; }
  // sottotitolo che cambia col luogo: quota per il Sito, zona climatica per l'Energia
  function luSubTxt(o, gq) {
    if (!luSubIsOpen() || !luSubKey) return;
    let t = LU_SUB[luSubKey][1];
    if (luSubKey === 'sit') t = 'Com’è fatto il posto' + (gq !== null && gq !== undefined ? ' · ' + gq + ' m s.l.m.' : '');
    else if (luSubKey === 'ene') t = 'Per l’edificio' + (o && o.row && o.row[1] ? ' · zona climatica ' + o.row[1] : '');
    setText('lsSub', t);
  }
  function luSubOpen(k) {
    if (!LU_SUB[k]) return;
    luSubKey = k;
    if (tabNow() !== 'punto') setTab('punto');
    setText('lsT', LU_SUB[k][0]);
    setText('lsSub', LU_SUB[k][1]);
    document.querySelectorAll('#lsub .lsP').forEach((el) => { el.hidden = el.dataset.sub !== k; });
    $('lsub').hidden = false;
    $('lsub').scrollTop = 0;
    luTabsMark();
    renderPunto();
  }
  // schede fisse in alto: la scheda attiva è evidenziata e portata in vista
  function luTabsMark() {
    document.querySelectorAll('#lsTabs button').forEach((b) => {
      const on = b.dataset.k === luSubKey;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && b.scrollIntoView) { try { b.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (_) { /* ok */ } }
    });
  }
  const LU_ORD = ['vin', 'sit', 'ene', 'sto'];
  $('lsTabs').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; haptic();
    if (b.dataset.k === 'brief') luSubClose(); else luSubOpen(b.dataset.k);
  });
  // scorrimento di lato: pagina successiva o precedente (non da tabelle o dai campi di testo)
  let swX = null, swY = null;
  $('lsub').addEventListener('touchstart', (e) => {
    const t = e.touches[0]; swX = t.clientX; swY = t.clientY;
    if (e.target.closest('input, select, textarea, table, svg, .tls, #lsTabs')) swX = null;
  }, { passive: true });
  $('lsub').addEventListener('touchend', (e) => {
    if (swX === null) return;
    const t = e.changedTouches[0], dx = t.clientX - swX, dy = t.clientY - swY; swX = null;
    if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(dy)) return;
    const i = LU_ORD.indexOf(luSubKey) + (dx < 0 ? 1 : -1);
    if (i < 0) { luSubClose(); return; }
    if (i < LU_ORD.length) { haptic(); luSubOpen(LU_ORD[i]); }
  }, { passive: true });
  function luSubClose() {
    if ($('lsub').hidden) return;
    $('lsub').hidden = true;
  }
  $('pvToFvi').addEventListener('click', () => { haptic();
    // porta nel progetto dell'impianto inclinazione e orientamento scritti nel calcolo PVGIS
    const a = parseFloat(String($('pvAng').value).replace(',', '.')), z = parseFloat(String($('pvAsp').value).replace(',', '.'));
    if (isFinite(a) && !$('pvOptAll').checked && !$('pvOptInc').checked) FV.ang = Math.round(Math.max(0, Math.min(90, a)));
    if (isFinite(z) && !$('pvOptAll').checked) FV.asp = Math.round(Math.max(-180, Math.min(180, z)));
    FV.edit = null; luSubClose(); navGo('fvi'); });
  $('lsBack').addEventListener('click', () => { haptic(); luSubClose(); });
  $('luSecs').addEventListener('click', (e) => { const b = e.target.closest('[data-sub]'); if (b) { haptic(); luSubOpen(b.dataset.sub); } });
  $('luRows').addEventListener('click', (e) => { const b = e.target.closest('[data-sub]'); if (b) { haptic(); luSubOpen(b.dataset.sub); } });

  /* ---------- v47 – Passo 3: mattoncini per le schede delle sottopagine (come nelle tavole) ---------- */
  const CD_CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9 L12 15 L18 9"></path></svg>';
  const CD_TG = { alta: 'Alta', media: 'Media', info: 'Info', verifica: 'Verifica' };
  // scheda richiudibile: titolo in maiuscoletto, tasto «i» (opzionale), freccia; o.closed = chiusa all'inizio
  function cdCard(title, body, o) {
    o = o || {};
    return '<details class="cd"' + (o.closed ? '' : ' open') + '><summary><span class="cdT">' + title + '</span><span class="cdR">' +
      (o.i ? '<button type="button" class="iBtn" aria-label="Come funziona: ' + escHtml(o.i) + '">i</button>' : '') + CD_CHEV + '</span></summary><div class="cdB">' + body + '</div></details>';
  }
  function cdTag(tag, txt) { return '<em class="tg ' + tag + '">' + (txt || CD_TG[tag]) + '</em>'; }
  // numero grande + frase + semaforo
  function cdBig(big, line, tag, tagTxt) { return '<div class="bigN"><b>' + big + '</b><span>' + line + '</span>' + (tag ? cdTag(tag, tagTxt) : '') + '</div>'; }
  // semaforo + frase (senza numero grande)
  function cdStat(tag, line, tagTxt) { return '<div class="bigN stt">' + cdTag(tag, tagTxt) + '<span>' + line + '</span></div>'; }
  function cdTx(t) { return '<div class="cdTx">' + t + '</div>'; }
  function cdFt(t) { return '<div class="ftN">' + t + '</div>'; }
  function cdSrc(t) { return '<div class="src">' + t + '</div>'; }
  function cdNote(t) { return '<div class="cd"><div class="cdTx">' + t + '</div></div>'; }
  // riquadri con valore (come «Zona / Gradi giorno / Ore al giorno»)
  function cdTiles(a) {
    return '<div class="tls c' + a.length + '">' + a.map((x) => '<div class="tl"><span>' + x[0] + '</span><b>' + x[1] + '</b></div>').join('') + '</div>';
  }
  // «In breve» di una sottopagina: righe con semaforo, titolo e riga sotto
  function cdBrief(rows) {
    return '<div class="cd list"><div class="cdH">In breve</div>' + rows.map((x) => '<div class="ibRow">' + cdTag(x[0]) +
      '<span class="ibT"><b>' + escHtml(x[1]) + '</b><span>' + escHtml(x[2]) + '</span></span></div>').join('') + '</div>';
  }
  // interruttore a segmenti (scenari, tipo di intervento…): a = [[chiave, etichetta, riga sotto (opz.)]]
  function cdSeg(attr, sel, a) {
    return '<div class="sg3" style="--n:' + a.length + '" role="group">' + a.map((x) => '<button type="button" data-' + attr + '="' + x[0] + '"' + (x[0] === sel ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><span>' + x[1] + '</span>' + (x[2] ? '<small>' + x[2] + '</small>' : '') + '</button>').join('') + '</div>';
  }
  // scrive l'HTML in un contenitore solo se è cambiato, ricordando quali schede erano aperte o chiuse
  function luSet(id, h) {
    const el = $(id);
    if (el.dataset.h === h) return;
    const st = [...el.querySelectorAll('details.cd')].map((d) => d.open);
    el.innerHTML = h; el.dataset.h = h;
    el.querySelectorAll('details.cd').forEach((d, i) => { if (st[i] !== undefined) d.open = st[i]; });
  }
  // tasto «i»: dal v76 le schede «Come funziona» sono in js/schede-i.js

  // interruttori: tipo di intervento (requisiti minimi) e scenario climatico
  const DMV = { k: 'riq' };
  $('eneBox').addEventListener('click', (e) => { const b = e.target.closest('[data-dm]'); if (!b) return; haptic(); DMV.k = b.dataset.dm; renderPunto(); });
  $('sitBox').addEventListener('click', (e) => { const b = e.target.closest('[data-sc]'); if (!b) return; haptic(); CLIMA.sel = b.dataset.sc; renderPunto(); });
