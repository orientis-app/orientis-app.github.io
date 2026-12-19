/* Orientis – v43: Stratigrafia (parte A): strati, libreria materiali, trasmittanza U, limite di legge, salvataggio.
   Materiali in dati/materiali.js (window.ORI_MAT). Calcolo: U = 1 / (Rsi + Rse + Σ spessore / λ), UNI EN ISO 6946 semplificata (strati omogenei). */
'use strict';

  const ST = {
    el: 'Parete', tipo: 'B', edit: null, th: {}, mat: {}, sel: {}, pk: null, pg: 'Isolanti', pq: '', cap: false, all: null,
    base: {
      Parete: { lato: ['Esterno', 'Interno'], selDef: 1, rsi: 0.13, rse: 0.04, l: [['ie', 1.5], ['epsg', 8], ['alv', 30], ['ii', 1.5]] },
      Solaio: { lato: ['Sopra · pavimento', 'Sotto · soffitto'], selDef: 2, rsi: 0.17, rse: 0.17, l: [['cer', 1.2], ['mas', 5], ['eps', 12], ['lat', 24], ['ii', 1.5]] },
      Copertura: { lato: ['Esterno · pendenza circa 12°', 'Interno'], selDef: 1, rsi: 0.10, rse: 0.04, l: [['leg', 2.5], ['lmin', 16], ['bvap', 0.1], ['lat', 24], ['ii', 1.5]] },
      Controterra: { lato: ['Interno', 'Terreno'], selDef: 2, rsi: 0.17, rse: 0.0, l: [['cer', 1.2], ['mas', 5], ['xps', 8], ['cls', 15]] }
    },
    // v111: limiti di U di tutte le zone, dalle tabelle del DM 28/10/2025 già usate nella pagina Energia del Luogo (ORI_DATI.DM_U:
    // [pareti, coperture, pavimenti, finestre]); solaio e contro terra usano il limite dei pavimenti. zona: null = dal Luogo, oppure scelta a mano.
    limI: { Parete: 0, Copertura: 1, Solaio: 2, Controterra: 2 }, zona: null,
    tipi: [['A', 'Appendice A', 'Nuova costruzione · 1° livello'], ['B', 'Appendice B', '2° livello · riqualificazione']],
    src: { X: 'c e μ da riscontrare', U: 'materiale tuo' }
  };
  const stF = (n, d) => n.toFixed(d).replace('.', ',');
  function stMine() { try { const a = JSON.parse(localStorage.getItem('orientis.materiali') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function stAll() {
    const A = {};
    const B = window.ORI_MAT.base;
    Object.keys(B).forEach((id) => { A[id] = Object.assign({ id: id, g: 'Base', fl: '', R0: 0, t0: 0 }, B[id]); });
    window.ORI_MAT.lib.forEach((a) => {
      const R0 = a[10], t0 = a[11];
      A[a[0]] = { id: a[0], g: a[1], n: a[2], lam: R0 > 0 ? t0 / 100 / R0 : a[3], r: a[4], c: a[5], m: a[6], pat: a[7], f: a[8], fl: a[9], R0: R0, t0: t0 };
    });
    stMine().forEach((x) => { if (x && x.id && isFinite(x.lam)) A[x.id] = Object.assign({ g: 'Miei', fl: '', R0: 0, t0: 0, f: 'U', pat: 'screed', r: 0, c: 0, m: 1 }, x, { g: 'Miei' }); });
    return A;
  }
  function stState() {
    const el = ST.el, b0 = ST.base[el], b = el === 'Solaio' && ST.sotto === 'ext' ? Object.assign({}, b0, { rse: 0.04 }) : b0;
    if (!ST.mat[el]) { ST.mat[el] = b0.l.map((x) => x[0]); ST.th[el] = b0.l.map((x) => x[1]); ST.sel[el] = b0.selDef; }
    const A = ST.all, ids = ST.mat[el], th = ST.th[el];
    const layers = ids.map((id, i) => { const m = A[id] || A.ie; return Object.assign({}, m, { t: m.R0 > 0 ? m.t0 : th[i] }); });
    const rTot = b.rsi + b.rse + layers.reduce((s, x) => s + x.t / 100 / x.lam, 0);
    return { el: el, b: b, layers: layers, ids: ids, th: th, sel: ST.sel[el], rTot: rTot, U: 1 / rTot };
  }
  // v111: zona climatica del punto del Luogo (DPR 412/93, Tabella A), oppure scelta a mano; senza dati si propone la E
  function stZona() {
    if (ST.zona) return { z: ST.zona, txt: 'Zona scelta a mano.' };
    const p = typeof PU !== 'undefined' && PU.view === 'pt' ? PT.cur : null, com = p ? p.com : (typeof COM !== 'undefined' ? COM.cur : null);
    const D = typeof SITO !== 'undefined' ? SITO.d : null, row = D && D.c && com ? D.c[com.i] : null, fx = D && D.fx && com ? D.fx[com.i] : null;
    if (row && row[1] && 'ABCDEF'.indexOf(row[1]) >= 0) return { z: row[1], txt: 'Zona ' + row[1] + ' del Comune di ' + escHtml(com.n) + ', dal Luogo.' };
    if (fx) return { z: 'E', txt: 'Il Comune ha più zone (nato da una fusione): scegli quella giusta. Per ora uso la E.' };
    return { z: 'E', txt: 'Zona del luogo non nota (serve il punto nel Luogo): scegli la zona. Per ora uso la E.' };
  }
  function stRender() {
    ST.all = stAll();
    const s = stState();
    stClimaLoad();
    const B = stRenderB(s), U = B.uCheck;
    const Z = stZona(), lim = window.ORI_DATI.DM_U[ST.tipo === 'A' ? 'ref' : 'riq'][Z.z][ST.limI[ST.el]];
    const ok = U <= lim + 0.0005;
    const insI = s.layers.findIndex((x) => x.pat === 'ins');
    let hint;
    if (ok) hint = 'Rispetta il limite con un margine di ' + stF(lim - U, 2) + ' W/m²K.';
    else {
      const lamI = insI >= 0 ? s.layers[insI].lam : 0.035;
      const extra = Math.ceil(((1 / lim - 1 / U) * lamI * 100) - 1e-9);
      hint = 'Supera il limite di ' + stF(U - lim, 2) + ' W/m²K. ' + (insI >= 0 ? 'Servono circa ' + extra + ' cm di isolante in più.' : 'Manca uno strato isolante: ne servirebbero circa ' + extra + ' cm (con λ 0,035).');
    }
    setText('sSub', 'Quanto isola un elemento: trasmittanza U e limite di legge.');
    setText('sSave', ST.edit ? 'Salva le modifiche' : 'Salva nel progetto');
    pjEditBar('sPj', 'orientis.stratigrafie', ST.edit);
    $('sEl').innerHTML = Object.keys(ST.base).map((k) => '<button type="button" data-el="' + k + '" class="' + (k === ST.el ? 'on' : '') + '">' + k + '</button>').join('');
    $('sTipo').innerHTML = ST.tipi.map((t) => '<button type="button" data-tp="' + t[0] + '" class="' + (t[0] === ST.tipo ? 'on' : '') + '">' + t[1] + '<small>' + t[2] + '</small></button>').join('');
    $('sDraw').innerHTML = stDrawHtml(s);
    $('sRes').className = ok ? 'ok' : 'no';
    $('sRes').innerHTML = (ST.el === 'Controterra' && B.ct ? '<div class="sL">U equivalente contro terra</div>' : '') + '<div class="sU"><b>' + stF(U, 2) + '</b><span>W/m²K</span><em>' + (ok ? 'Rispettato' : 'Da migliorare') + '</em></div>' +
      '<div class="sL">Limite · zona ' + Z.z + '<b>' + stF(lim, 2) + '</b> · R totale ' + stF(s.rTot, 2) + ' m²K/W</div><p>' + hint + '</p>' +
      (ST.el === 'Solaio' ? '<div class="sZn"><span>Sotto il solaio c’è…</span><button type="button" data-ssot="nr" class="' + (ST.sotto === 'ext' ? '' : 'on') + '">Un locale chiuso</button><button type="button" data-ssot="ext" class="' + (ST.sotto === 'ext' ? 'on' : '') + '">L’aria aperta</button></div><p class="sNota">' + (ST.sotto === 'ext' ? 'Aria aperta (porticato, sbalzo): resistenza esterna 0,04 m²K/W.' : 'Locale chiuso non riscaldato (garage, cantina): resistenza esterna 0,17 m²K/W, come per l’interno. Il limite di legge qui è quello dei pavimenti.') + '</p>' : '') + '<div class="sZn"><span>Zona climatica</span>' + ['A', 'B', 'C', 'D', 'E', 'F'].map((z) => '<button type="button" data-szn="' + z + '"' + (z === Z.z ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + z + '</button>').join('') + '</div>' +
      '<p class="sNota">' + Z.txt + (ST.zona ? ' <button type="button" class="sZnL" data-szn="luogo">Usa la zona del Luogo</button>' : '') + ' Limiti del DM 28/10/2025, Appendice ' + ST.tipo + ', tabelle 1–3' + (ST.el === 'Solaio' || ST.el === 'Controterra' ? ' (per ' + ST.el.toLowerCase().replace('controterra', 'il contro terra').replace('solaio', 'il solaio') + ' vale il limite dei pavimenti)' : '') + '.</p>';
    const totCm = s.layers.reduce((a, x) => a + x.t, 0);
    $('sLayHead').textContent = 'Strati · da ' + s.b.lato[0].toLowerCase() + ' a ' + s.b.lato[1].toLowerCase() + ' · ' + (Number.isInteger(totCm) ? totCm : stF(totCm, 1)) + ' cm';
    $('sLay').innerHTML = s.layers.map((x, i) => {
      const on = i === s.sel;
      const flag = x.fl ? '<small class="amb">' + escHtml(x.fl) + '</small>' : (x.f === 'X' || x.f === 'U') ? '<small class="amb">' + ST.src[x.f] + '</small>' : '';
      const fx = x.R0 > 0;
      const det = '<div class="sDet"><span>λ ' + stF(x.lam, x.lam < 0.1 ? 3 : 2) + ' W/mK</span><span>ρ ' + Math.round(x.r) + ' kg/m³</span><span>μ ' + (x.m >= 100000 ? 'barriera' : stF(x.m, Number.isInteger(x.m) ? 0 : 1)) + '</span></div>' +
        (on ? '<div class="sAct">' + (fx ? '<span class="sFix">Spessore fisso: ' + stF(x.t0, 1) + ' cm</span>' : '<div class="sTh"><button type="button" data-th="-1" aria-label="Meno">−</button><input type="text" inputmode="decimal" value="' + String(x.t).replace('.', ',') + '" aria-label="Spessore in cm"><span>cm</span><button type="button" data-th="1" aria-label="Più">+</button></div>') +
          '<button type="button" data-a="cambia">Cambia materiale</button><button type="button" data-a="dup">' + (x.f === 'U' ? 'Modifica materiale' : 'Duplica e modifica') + '</button>' + (s.layers.length > 1 ? '<button type="button" data-a="togli">Togli strato</button>' : '') + '</div>' : '');
      return '<div class="sRow' + (on ? ' on' : '') + '" data-i="' + i + '"><div class="sTop">' + (on ? '<svg width="9" height="5" viewBox="0 0 12 6" aria-hidden="true"><path d="M0 6 A6 6 0 0 1 12 6 Z" fill="#FFC000"></path></svg>' : '') +
        '<span class="sN">' + (i + 1) + '</span><b>' + escHtml(x.n) + '</b><em>' + (x.t < 1 ? stF(x.t, 1) : String(Math.round(x.t * 10) / 10).replace('.', ',')) + ' cm</em></div>' + flag + (on ? det : '') + '</div>';
    }).join('');
    $('sAdd').hidden = false;
    setText('sCap', ST.cap ? 'Massimo 6 strati per questo elemento. Togline uno prima di aggiungerne altri.' : '');
    $('sCap').hidden = !ST.cap;
    stGuide(U, lim, ok, s);
    if (typeof stCosti === 'function') stCosti(s);
  }

  /* ---------- v52 (fase 3): sezione in scala, interattiva (dalla tavola «Stratigrafia») ----------
     Pareti: strati verticali, da sinistra (esterno) a destra (interno). Solai, coperture e controterra: strati orizzontali, dall'alto.
     Tocchi uno strato nel disegno: diventa quello scelto, e lo spessore si cambia subito sotto il disegno. */
  function stDark() { const v = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toLowerCase(); return v === '#000' || v === '#000000' || v === 'black'; }
  function stPat(dark) {
    const d = dark ? { line: '#98989F', fill: '#1C1C1E', ins: '#E0B56A' } : { line: '#6B747E', fill: '#F6F7F6', ins: '#C8902A' };
    const uri = (w, h, body) => "url('data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='" + w + "' height='" + h + "'>" + body + "</svg>").replace(/'/g, '%27') + "')";
    const c = d.line, ci = d.ins;
    d.P = {
      plaster: [uri(12, 12, "<circle cx='3' cy='3' r='0.9' fill='" + c + "'/><circle cx='9' cy='9' r='0.9' fill='" + c + "'/>"), '12px 12px'],
      brick: [uri(8, 8, "<path d='M0 8 L8 0 M-2 2 L2 -2 M6 10 L10 6' stroke='" + c + "' stroke-width='1' fill='none'/>"), '8px 8px'],
      ins: [uri(10, 8, "<path d='M0 6 L2.5 2 L5 6 L7.5 2 L10 6' stroke='" + ci + "' stroke-width='1.1' fill='none'/>"), '10px 8px'],
      conc: [uri(10, 10, "<circle cx='2' cy='2' r='1' fill='" + c + "'/><circle cx='7' cy='6' r='1.3' fill='" + c + "'/><circle cx='3' cy='8.5' r='0.7' fill='" + c + "'/>"), '10px 10px'],
      screed: [uri(6, 6, "<circle cx='3' cy='3' r='0.7' fill='" + c + "'/>"), '6px 6px'],
      wood: [uri(10, 8, "<path d='M0 2 C3 0 7 4 10 2 M0 6 C3 4 7 8 10 6' stroke='" + c + "' stroke-width='0.9' fill='none'/>"), '10px 8px'],
      lat: [uri(12, 12, "<rect x='1' y='1' width='10' height='10' fill='none' stroke='" + c + "' stroke-width='0.9'/>"), '12px 12px'],
      tile: [uri(8, 8, "<rect x='0.5' y='0.5' width='7' height='7' fill='none' stroke='" + c + "' stroke-width='0.8'/>"), '8px 8px'],
      air: [uri(14, 8, "<path d='M0 4 C3 1 5 7 7 4 S11 1 14 4' stroke='" + c + "' stroke-width='0.8' fill='none' stroke-dasharray='2 2'/>"), '14px 8px']
    };
    return d;
  }
  function stDrawHtml(s) {
    const d = stPat(stDark()), L = s.layers, el = s.el, vert = el === 'Parete';
    const tot = L.reduce((a, x) => a + x.t, 0);
    const avail = vert ? 312 : 250;
    const px = Math.max(1.4, Math.min(vert ? 6.5 : 5.5, avail / Math.max(tot, 1)));
    const st = (x, i, sz) => { const p = d.P[x.pat] || d.P.screed; const on = i === s.sel;
      const tone = x.pat === 'ins' ? d.ins : d.line;
      return 'background-color:color-mix(in srgb,' + tone + ' ' + (x.pat === 'ins' ? 26 : 18) + '%,transparent);background-image:' + p[0] + ';background-size:' + p[1] + ';border-color:' + d.line + ';' + (vert ? 'width' : 'height') + ':' + sz + 'px' + (on ? ';outline:2.5px solid var(--s-acc);outline-offset:-2px;z-index:2' : ''); };
    const num = (i, sz) => sz >= (vert ? 14 : 18) ? '<span class="sDn' + (i === s.sel ? ' on' : '') + '">' + (i + 1) + '</span>' : '';
    const lab = (x, i) => '<button type="button" class="sDl' + (i === s.sel ? ' on' : '') + '" data-li="' + i + '" aria-label="Strato ' + (i + 1) + ': ' + escHtml(x.n) + ', ' + stF(x.t, 1) + ' cm"';
    let g;
    if (vert) {
      const sz = L.map((x) => Math.max(6, Math.round(x.t * px)));
      g = '<div class="sDside"><span>‹ ' + escHtml(s.b.lato[0]) + '</span><span>' + escHtml(s.b.lato[1]) + ' ›</span></div>' +
        '<div class="sDnums">' + L.map((x, i) => '<span style="width:' + sz[i] + 'px">' + num(i, sz[i]) + '</span>').join('') + '</div>' +
        '<div class="sDv" style="border-color:' + d.line + '">' + L.map((x, i) => lab(x, i) + ' style="' + st(x, i, sz[i]) + '"></button>').join('') + '</div>';
    } else {
      const sz = L.map((x) => Math.max(5, Math.round(x.t * px)));
      const h = sz.reduce((a, b) => a + b, 0);
      const roof = el === 'Copertura';
      g = '<span class="sDtop">' + escHtml(s.b.lato[0]) + '</span><div class="sDhw" style="height:' + (h + (roof ? 60 : 6)) + 'px"><div class="sDh' + (roof ? ' roof' : '') + '" style="border-color:' + d.line + '">' +
        L.map((x, i) => lab(x, i) + ' style="' + st(x, i, sz[i]) + '">' + num(i, sz[i]) + '</button>').join('') + '</div></div><span class="sDtop">' + escHtml(s.b.lato[1]) + '</span>';
    }
    const x = L[s.sel], fx = x.R0 > 0;
    const ctl = '<div class="sDsel"><div><b>' + (s.sel + 1) + ' · ' + escHtml(x.n) + '</b><span>λ ' + stF(x.lam, x.lam < 0.1 ? 3 : 2) + ' W/mK · R ' + stF(x.t / 100 / x.lam, 2) + ' m²K/W</span></div>' +
      (fx ? '<em>spessore fisso ' + stF(x.t0, 1) + ' cm</em>' : '<div class="sTh"><button type="button" data-dth="-1" aria-label="Meno">−</button><b>' + stF(x.t, x.t < 1 ? 1 : (Number.isInteger(x.t) ? 0 : 1)) + ' cm</b><button type="button" data-dth="1" aria-label="Più">+</button></div>') + '</div>';
    return '<div class="sDhd"><span class="cdT">Sezione in scala</span><span class="sDhint">Tocca uno strato</span></div>' + g +
      '<div class="sDtot">' + (Number.isInteger(tot) ? tot : stF(tot, 1)) + ' cm in totale</div>' + ctl;
  }
  $('sDraw').addEventListener('click', (e) => {
    const l = e.target.closest('[data-li]');
    if (l) { haptic(); ST.sel[ST.el] = +l.dataset.li; ST.cap = false; stRender(); return; }
    const t = e.target.closest('[data-dth]');
    if (t) { haptic(); const s = stState(), v0 = s.th[s.sel], dd = +t.dataset.dth;
      const step = dd < 0 ? (v0 <= 1 ? 0.1 : v0 <= 5 ? 0.5 : 1) : (v0 < 1 ? 0.1 : v0 < 5 ? 0.5 : 1); stSetTh(v0 + dd * step); }
  });
  /* v99: selettore dei materiali ad elenco alfabetico con lettere fisse, indice delle lettere a destra e pastiglia flottante in basso (Categorie / Tutti) */
  const stGN = (g) => (g === 'Base' ? 'Usati finora' : g === '*' ? 'Tutti i materiali' : g);
  function stPickRender() {
    const A = ST.all, q = ST.pq.trim().toLowerCase(), tutti = Object.keys(A).map((id) => A[id]);
    const groups = [];
    tutti.forEach((m) => { if (groups.indexOf(m.g) < 0) groups.push(m.g); });
    const gOrder = ['Base'].concat(groups.filter((g) => g !== 'Base' && g !== 'Miei'), groups.indexOf('Miei') >= 0 ? ['Miei'] : []);
    if (ST.pg !== '*' && gOrder.indexOf(ST.pg) < 0) ST.pg = gOrder[0];
    const nG = (g) => (g === '*' ? tutti.length : tutti.filter((m) => m.g === g).length);
    const gr = $('sPickGr'), ls = $('sPickList'), ix = $('sPickIdx');
    gr.hidden = !ST.cat; ls.hidden = !!ST.cat;
    if (ST.cat) {
      gr.innerHTML = '<p class="stCatT">Categorie</p><div class="stCats">' + ['*'].concat(gOrder).map((g) => '<button type="button" data-g="' + escHtml(g) + '" class="' + (g === ST.pg && !q ? 'on' : '') + '"><b>' + escHtml(stGN(g)) + '</b><span>' + nG(g) + '</span></button>').join('') + '</div>';
      ix.innerHTML = ''; ix.hidden = true;
    } else {
      const items = tutti.filter((m) => q ? m.n.toLowerCase().indexOf(q) >= 0 : (ST.pg === '*' || m.g === ST.pg)).sort((a, b) => a.n.localeCompare(b.n, 'it', { sensitivity: 'base', numeric: true }));
      const mostraG = q || ST.pg === '*', lett = [];
      let h = '', cur = '';
      items.forEach((m) => {
        const L = (m.n.trim().charAt(0).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[A-Z]/) || ['#'])[0];
        if (L !== cur) { cur = L; lett.push(L); h += '<div class="stLt" data-l="' + L + '">' + L + '</div>'; }
        h += '<button type="button" class="stRow" data-id="' + escHtml(m.id) + '"><b>' + escHtml(m.n) + '</b><span>λ ' + stF(m.lam, m.lam < 0.1 ? 3 : 2) + ' · ρ ' + Math.round(m.r) + (m.R0 > 0 ? ' · spessore fisso ' + stF(m.t0, 1) + ' cm' : '') + (mostraG ? ' · ' + escHtml(stGN(m.g)) : '') + '</span>' + (m.fl || m.f === 'X' ? '<small class="amb">da riscontrare</small>' : '') + '</button>';
      });
      ls.innerHTML = items.length ? h : '<p class="phNone">Nessun materiale trovato.</p>';
      ix.hidden = items.length < 12;
      ix.innerHTML = lett.map((L) => '<button type="button" data-l="' + L + '" aria-label="Vai alla ' + L + '">' + L + '</button>').join('');
    }
    $('sPickBar').innerHTML = '<div class="stBar"><button type="button" data-bar="cat"' + (ST.cat ? ' class="on"' : '') + '>' + (ST.cat ? 'Chiudi le categorie' : 'Categorie · ' + escHtml(q ? 'ricerca' : stGN(ST.pg))) + '</button>' +
      (!ST.cat && (q || ST.pg !== '*') ? '<button type="button" data-bar="all">Tutti A–Z</button>' : '') + '</div>';
  }
  function stOpen() {
    navPush('strat');
    ST.pk = null; ST.cap = false;
    stRender();
    setText('sBackTx', NAV_NOMI[navPrev('strat')]);
    $('strat').hidden = false; $('strat').scrollTop = 0;
  }
  function stSave() {
    const s = stState();
    const u = stF(s.U, 2);
    const rec = { id: 's' + Date.now().toString(36), n: s.el + ' · ' + u + ' W/m²K', el: s.el, tipo: ST.tipo, zona: ST.zona, sotto: ST.sotto, ids: s.ids.slice(), th: s.layers.map((x) => x.t), strati: s.layers.map((x) => x.n), u: u, d: new Date().toISOString().slice(0, 10), co: ST.co ? { A: ST.co.A, posa: ST.co.posa } : null };
    const id = pjSaveItem('orientis.stratigrafie', rec, ST.edit);
    if (id) ST.edit = id;
  }
  function stSetTh(v) {
    const s = stState();
    if (!isFinite(v)) return;
    ST.th[ST.el][s.sel] = Math.round(Math.max(0.1, Math.min(60, v)) * 10) / 10;
    stRender();
  }
  $('sBack').addEventListener('click', () => { haptic(); navGo(navPrev('strat')); });
  $('sEl').addEventListener('click', (e) => { const b = e.target.closest('[data-el]'); if (!b) return; ST.el = b.dataset.el; ST.cap = false; stRender(); });
  $('sTipo').addEventListener('click', (e) => { const b = e.target.closest('[data-tp]'); if (!b) return; ST.tipo = b.dataset.tp; stRender(); });
  $('sRes').addEventListener('click', (e) => { const q = e.target.closest('[data-ssot]'); if (q) { haptic(); ST.sotto = q.dataset.ssot === 'ext' ? 'ext' : null; stRender(); return; } const b = e.target.closest('[data-szn]'); if (!b) return; haptic(); ST.zona = b.dataset.szn === 'luogo' ? null : b.dataset.szn; stRender(); });
  $('sLay').addEventListener('click', (e) => {
    const row = e.target.closest('.sRow'); if (!row) return;
    const i = +row.dataset.i, s = stState();
    const th = e.target.closest('[data-th]');
    if (th) {
      const v0 = s.th[s.sel], d = +th.dataset.th;
      const step = d < 0 ? (v0 <= 1 ? 0.1 : v0 <= 5 ? 0.5 : 1) : (v0 < 1 ? 0.1 : v0 < 5 ? 0.5 : 1);
      stSetTh(v0 + d * step); return;
    }
    const a = e.target.closest('[data-a]');
    if (a && a.dataset.a === 'cambia') { ST.pk = s.sel; ST.pg = s.layers[s.sel].g; ST.cat = false; ST.pq = ''; $('sPickQ').value = ''; stPickRender(); $('sPick').hidden = false; return; }
    if (a && a.dataset.a === 'togli') {
      if (s.ids.length < 2) return;
      ST.mat[ST.el].splice(s.sel, 1); ST.th[ST.el].splice(s.sel, 1);
      ST.sel[ST.el] = Math.min(s.sel, ST.mat[ST.el].length - 1); ST.cap = false; stRender(); return;
    }
    if (a && a.dataset.a === 'dup') { if (window.mtEdOpen) mtEdOpen(s.sel); return; }
    if (e.target.closest('input')) return;
    ST.sel[ST.el] = i; stRender();
  });
  $('sLay').addEventListener('change', (e) => { if (e.target.matches('.sTh input')) stSetTh(parseFloat(String(e.target.value).replace(',', '.'))); });
  $('sAdd').addEventListener('click', () => {
    if (ST.mat[ST.el].length >= 6) { ST.cap = true; stRender(); return; }
    ST.cap = false; ST.pk = -1; ST.pg = 'Isolanti'; ST.cat = false; ST.pq = ''; $('sPickQ').value = ''; stPickRender(); $('sPick').hidden = false;
  });
  $('sPickX').addEventListener('click', () => { $('sPick').hidden = true; ST.pk = null; });
  $('sPickQ').addEventListener('input', (e) => { ST.pq = e.target.value; ST.cat = false; stPickRender(); });
  $('sPickGr').addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; ST.pg = b.dataset.g; ST.pq = ''; ST.cat = false; $('sPickQ').value = ''; stPickRender(); $('sPick').scrollTop = 0; });
  $('sPickBar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-bar]'); if (!b) return;
    if (b.dataset.bar === 'cat') ST.cat = !ST.cat; else { ST.pg = '*'; ST.pq = ''; ST.cat = false; $('sPickQ').value = ''; }
    stPickRender(); $('sPick').scrollTop = 0;
  });
  $('sPickIdx').addEventListener('click', (e) => {
    const b = e.target.closest('[data-l]'); if (!b) return;
    const t = $('sPickList').querySelector('.stLt[data-l="' + b.dataset.l + '"]'); if (!t) return;
    const hd = document.querySelector('#sPick .sPickHd').getBoundingClientRect().bottom;
    $('sPick').scrollTop += t.getBoundingClientRect().top - hd - 2; haptic();
  });
  $('sPickList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]'); if (!b || ST.pk === null) return;
    const m = ST.all[b.dataset.id], el = ST.el, s = stState();
    const t = m.R0 > 0 ? m.t0 : (ST.pk === -1 ? 5 : s.th[ST.pk]);
    if (ST.pk === -1) { const at = s.sel + 1; ST.mat[el].splice(at, 0, m.id); ST.th[el].splice(at, 0, t); ST.sel[el] = at; }
    else { ST.mat[el][ST.pk] = m.id; ST.th[el][ST.pk] = t; }
    $('sPick').hidden = true; ST.pk = null; stRender();
  });
  $('sSave').addEventListener('click', () => { haptic(); stSave(); });

  /* ---------- v45: Stratigrafia parte B ----------
     Controterra: U equivalente (UNI EN ISO 13370). Inerzia: Ms e YIE (UNI EN ISO 13786, 24 h), condizioni del DM 28/10/2025
     All. 1 par. 3.3 c. 4. Condensa interstiziale: Glaser (UNI EN ISO 13788) con clima mensile del luogo.
     Clima: medie 2014–2023 da Open-Meteo (archivio ERA5, con correzione di quota del servizio) per le coordinate del punto; si possono
     scrivere a mano i 12 valori. Interno: 20 °C (fino a 24 d'estate); pressione interna = esterna + sovrappressione di classe media
     (807 − 35,4·te Pa, minimo 0, ricavata dalla relazione TerMus di Dolcè, come nel canvas). Stima: da confrontare con la UNI 10349. */
  const STB = { ct: { A: '', P: '', w: '', lg: '2,0' }, esp: 'S', cl: null, clKey: '', clState: 'idle', clErr: '', man: null, useMan: false, ims: null, imsKey: '', imsState: 'idle' };
  const MESI_C = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
  const MESI_L = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const GGM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const psatC = (t) => t >= 0 ? 610.5 * Math.exp(17.269 * t / (237.3 + t)) : 610.5 * Math.exp(21.875 * t / (265.5 + t));
  function stPlace() {
    const p = PU.view === 'pt' ? PT.cur : null;
    const lat = p ? p.lat : S.lat, lon = p ? p.lon : S.lon;
    const g = groundOf(p);
    const q = g !== null ? g : (!p && S.alt !== null && (S.altAcc === null || S.altAcc <= 25) ? Math.round(S.alt) : null);
    return { lat: lat, lon: lon, q: q, nm: lat === null ? '' : (p ? comOf(p) : comuneText()) };
  }
  /* v75: Im,s = irradianza media mensile sul piano orizzontale nel mese di massima insolazione (DM 28/10/2025, All. 1, par. 3.3, c. 4).
     Stima da PVGIS 5.3 (SARAH3, 2005–2023, orizzonte dal rilievo) con un piano a 0°: H(i)_m del mese più alto, in kWh/m², × 1000 / (giorni × 24 h).
     Per Ariano Irpino (41,153 N · 15,089 E): luglio 227,2 kWh/m² → 305 W/m². Da riscontrare sulla UNI 10349-1. */
  async function stImsLoad(pl) {
    const key = pl.lat.toFixed(2) + ',' + pl.lon.toFixed(2);
    if (key === STB.imsKey && STB.imsState !== 'err') return;
    if (key === STB.imsKey && Date.now() - (STB.imsT || 0) < 60000) return;
    STB.imsKey = key; STB.imsT = Date.now();
    try { const c = JSON.parse(localStorage.getItem('orientis.ims.' + key) || 'null'); if (c && c.v) { STB.ims = c; STB.imsState = 'ok'; return; } } catch (e) {}
    if (typeof CAT_BASE === 'undefined') { STB.imsState = 'err'; return; }
    STB.ims = null; STB.imsState = 'loading';
    try {
      const q = new URLSearchParams({ lat: pl.lat.toFixed(4), lon: pl.lon.toFixed(4), peakpower: '1', loss: '14', angle: '0', aspect: '0' });
      const r = await fetch(CAT_BASE + '/pvgis?' + q.toString());
      const j = await r.json();
      const M = j && j.outputs && j.outputs.monthly && j.outputs.monthly.fixed;
      if (!r.ok || !M || M.length !== 12) throw new Error('risposta non valida');
      let best = null;
      M.forEach((x) => { const w = x['H(i)_m'] * 1000 / (GGM[x.month - 1] * 24); if (!best || w > best.v) best = { v: Math.round(w), m: x.month - 1, h: x['H(i)_m'] }; });
      STB.ims = best; STB.imsState = 'ok';
      try { localStorage.setItem('orientis.ims.' + key, JSON.stringify(best)); } catch (e) {}
    } catch (e) { STB.imsState = 'err'; }
    if (!$('strat').hidden) stRender();
  }
  async function stClimaLoad() {
    const pl = stPlace();
    if (pl.lat === null) { STB.clState = 'nogps'; return; }
    stImsLoad(pl);
    const key = pl.lat.toFixed(2) + ',' + pl.lon.toFixed(2) + (pl.q !== null ? ',' + Math.round(pl.q / 10) * 10 : '');
    if (key === STB.clKey && (STB.clState === 'ok' || STB.clState === 'loading' || (STB.clState === 'err' && Date.now() - (STB.clT || 0) < 60000))) return;
    STB.clT = Date.now();
    STB.clKey = key;
    try {
      const c = JSON.parse(localStorage.getItem('orientis.clima.' + key) || 'null');
      if (c && c.te && c.te.length === 12) { STB.cl = c; STB.clState = 'ok'; return; }
    } catch (e) {}
    STB.clState = 'loading'; STB.cl = null;
    const url = 'https://archive-api.open-meteo.com/v1/archive?latitude=' + pl.lat.toFixed(4) + '&longitude=' + pl.lon.toFixed(4) +
      (pl.q !== null ? '&elevation=' + Math.round(pl.q) : '') + '&start_date=2014-01-01&end_date=2023-12-31&daily=temperature_2m_mean,dew_point_2m_mean&timezone=UTC';
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      const T = d.daily.time, ta = d.daily.temperature_2m_mean, dp = d.daily.dew_point_2m_mean;
      const sT = new Array(12).fill(0), sP = new Array(12).fill(0), n = new Array(12).fill(0);
      for (let i = 0; i < T.length; i++) {
        if (ta[i] === null || dp[i] === null) continue;
        const m = +T[i].slice(5, 7) - 1;
        sT[m] += ta[i]; sP[m] += psatC(dp[i]); n[m]++;
      }
      if (n.some((x) => x < 200)) throw new Error('dati incompleti');
      const c = { te: sT.map((v, m) => Math.round(v / n[m] * 10) / 10), pe: sP.map((v, m) => Math.round(v / n[m])), q: d.elevation, lat: pl.lat, lon: pl.lon, nm: pl.nm };
      STB.cl = c; STB.clState = 'ok';
      try { localStorage.setItem('orientis.clima.' + key, JSON.stringify(c)); } catch (e) {}
    } catch (e) { STB.clState = 'err'; STB.clErr = String(e.message || e); }
    if (!$('strat').hidden) stRender();
  }
  function stClima() {
    const src = STB.useMan && STB.man ? STB.man : STB.cl;
    if (!src) return null;
    return { te: src.te, pe: src.pe, ti: src.te.map((t) => Math.max(20, Math.min(24, t))), pi: src.te.map((t, i) => src.pe[i] + Math.max(0, 807 - 35.4 * t)) };
  }
  function stNum(x) { const v = parseFloat(String(x).replace(',', '.')); return isFinite(v) && v > 0 ? v : NaN; }
  function stCalcB(s) {
    const el = s.el, b = s.b, L = s.layers, out = {};
    const Rl = L.map((x) => x.t / 100 / x.lam);
    // controterra
    out.uCheck = s.U;
    if (el === 'Controterra') {
      const A = stNum(STB.ct.A), P = stNum(STB.ct.P), w = stNum(STB.ct.w) / 100, lg = stNum(STB.ct.lg);
      if (A && P && w && lg) {
        const Rf = Rl.reduce((a, v) => a + v, 0), B = A / (0.5 * P), dt = w + lg * (b.rsi + Rf + b.rse);
        out.uCheck = dt < B ? 2 * lg / (Math.PI * B + dt) * Math.log(Math.PI * B / dt + 1) : lg / (0.457 * B + dt);
        out.ct = { B: B, dt: dt, caso: dt < B ? 'dt < B′ · pavimento poco isolato' : 'dt ≥ B′ · pavimento ben isolato' };
      } else out.ct = null;
    }
    // inerzia
    if (el === 'Parete' || el === 'Copertura') {
      const C = (re, im) => ({ re: re, im: im });
      const mul = (a, c) => C(a.re * c.re - a.im * c.im, a.re * c.im + a.im * c.re), add = (a, c) => C(a.re + c.re, a.im + c.im);
      const mm = (P, Q) => [[add(mul(P[0][0], Q[0][0]), mul(P[0][1], Q[1][0])), add(mul(P[0][0], Q[0][1]), mul(P[0][1], Q[1][1]))],
        [add(mul(P[1][0], Q[0][0]), mul(P[1][1], Q[1][0])), add(mul(P[1][0], Q[0][1]), mul(P[1][1], Q[1][1]))]];
      const surf = (Rs) => [[C(1, 0), C(-Rs, 0)], [C(0, 0), C(1, 0)]];
      const layZ = (x) => {
        const d = x.t / 100, dl = Math.sqrt(x.lam * 86400 / (Math.PI * Math.max(1, x.r) * Math.max(1, x.c))), q = d / dl;
        const ch = Math.cosh(q), sh = Math.sinh(q), co = Math.cos(q), si = Math.sin(q);
        const z11 = C(ch * co, sh * si);
        return [[z11, C(-dl / (2 * x.lam) * (sh * co + ch * si), -dl / (2 * x.lam) * (ch * si - sh * co))],
          [C(-x.lam / dl * (sh * co - ch * si), -x.lam / dl * (sh * co + ch * si)), z11]];
      };
      let Z = surf(b.rsi);
      L.slice().reverse().forEach((x) => { Z = mm(layZ(x), Z); });
      Z = mm(surf(b.rse), Z);
      const z = Z[0][1], den = z.re * z.re + z.im * z.im, yRe = -z.re / den, yIm = z.im / den;
      const Y = Math.hypot(yRe, yIm);
      let ph = Math.atan2(yIm, yRe); if (ph < 0) ph += 2 * Math.PI;
      const lag = ((24 - ph * 12 / Math.PI) % 24 + 24) % 24;
      const Ms = L.filter((x) => x.pat !== 'plaster').reduce((a, x) => a + x.r * x.t / 100, 0);
      const ok = el === 'Parete' ? (Ms > 230 || Y < 0.10) : Y < 0.18;
      const nord = el === 'Parete' && STB.esp === 'N';
      const bassa = STB.ims && STB.ims.v < 290;
      const req = ST.tipo === 'A' && !nord && !bassa;
      out.ine = { Ms: Ms, Y: Y, fa: Y / s.U, lag: lag, ok: ok, req: req,
        mot: ST.tipo !== 'A' ? 'Non richiesta: per le ristrutturazioni di 2° livello e le riqualificazioni il DM non chiede questa verifica. I valori restano come informazione.' : nord ? 'Non richiesta: le pareti esposte a nord-ovest, nord e nord-est sono escluse. I valori restano come informazione.' : bassa ? 'Non richiesta: qui l’irradianza Im,s del mese più soleggiato è sotto 290 W/m². I valori restano come informazione.' : '' };
    }
    // condensa
    const CL = stClima();
    if ((el === 'Parete' || el === 'Copertura') && CL) {
      const inn = L.slice().reverse(), n = inn.length;
      const sd = [0]; inn.forEach((x) => sd.push(sd[sd.length - 1] + x.m * x.t / 100));
      const rc = [b.rsi]; inn.forEach((x) => rc.push(rc[rc.length - 1] + x.t / 100 / x.lam));
      const rT = rc[n] + b.rse, D0 = 2e-10;
      const month = (mi, Ma) => {
        const ti = CL.ti[mi], te = CL.te[mi];
        const ps = rc.map((r) => psatC(ti - (ti - te) * r / rT));
        const P = sd.map((x, j) => ({ j: j, x: x, y: j === 0 ? CL.pi[mi] : j === n ? CL.pe[mi] : ps[j] }));
        const fixed = [0]; for (let j = 1; j < n; j++) if (Ma[j] > 0) fixed.push(j); fixed.push(n);
        const hull = [0];
        for (let f = 0; f < fixed.length - 1; f++) {
          const seg = [];
          for (let j = fixed[f]; j <= fixed[f + 1]; j++) {
            const p = P[j];
            while (seg.length >= 2) { const a = seg[seg.length - 2], c = seg[seg.length - 1]; if ((c.x - a.x) * (p.y - a.y) - (c.y - a.y) * (p.x - a.x) <= 0) seg.pop(); else break; }
            seg.push(p);
          }
          seg.slice(1).forEach((p) => hull.push(p.j));
        }
        const g = new Array(n + 1).fill(0);
        for (let h = 1; h < hull.length - 1; h++) {
          const a = P[hull[h - 1]], c = P[hull[h]], e = P[hull[h + 1]];
          g[c.j] = D0 * ((a.y - c.y) / (c.x - a.x) - (c.y - e.y) / (e.x - c.x));
        }
        const pv = sd.map((x) => {
          for (let h = 0; h < hull.length - 1; h++) { const a = P[hull[h]], c = P[hull[h + 1]]; if (x >= a.x - 1e-9 && x <= c.x + 1e-9) return c.x > a.x ? a.y + (c.y - a.y) * (x - a.x) / (c.x - a.x) : a.y; }
          return P[n].y;
        });
        return { g: g, ps: ps, pv: pv };
      };
      const zero = new Array(n + 1).fill(0);
      const forms = MESI_L.map((_, mi) => month(mi, zero).g.some((v) => v > 1e-12));
      if (!forms.some(Boolean)) out.gl = { ok: true, tag: 'Nessuna condensa', txt: 'In nessun mese la pressione del vapore raggiunge quella di saturazione tra gli strati.', max: 0, end: 0 };
      else {
        let m0 = forms.findIndex((f, i) => f && !forms[(i + 11) % 12]); if (m0 < 0) m0 = 9;
        let Ma = zero.slice(), max = 0;
        for (let k = 0; k < 12; k++) { const mi = (m0 + k) % 12, r = month(mi, Ma); Ma = Ma.map((v, j) => Math.max(0, v + r.g[j] * GGM[mi] * 86400)); max = Math.max(max, Ma.reduce((a, v) => a + v, 0)); }
        const end = Ma.reduce((a, v) => a + v, 0), ok = end < 1e-6 && max <= 0.5;
        out.gl = { ok: ok, max: Math.round(max * 1000), end: Math.round(end * 1000), tag: end > 1e-6 ? 'Resta a fine anno' : max > 0.5 ? 'Oltre 500 g/m²' : 'Rievapora',
          txt: end > 1e-6 ? 'La condensa che si forma d’inverno non rievapora entro l’anno: la verifica non è soddisfatta.' : 'Si forma condensa tra gli strati da ' + MESI_L[m0] + ', ma rievapora entro l’anno.' };
      }
      // diagramma di gennaio: a sinistra l'esterno, a destra l'interno
      const jan = month(0, zero), W = 300, H = 120, totT = L.reduce((a, x) => a + x.t, 0);
      const wl = inn.map((x) => Math.max(x.t, totT * 0.05)), wT = wl.reduce((a, v) => a + v, 0);
      const xs = [0]; wl.forEach((w) => xs.push(xs[xs.length - 1] + w / wT * W));
      const X = (j) => (W - xs[j]).toFixed(1), pMax = Math.max.apply(null, jan.ps.concat([CL.pi[0]])) * 1.08, Yp = (p) => (H - p / pMax * H).toFixed(1);
      out.gl.svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="sGl" role="img" aria-label="Pressione del vapore e di saturazione a gennaio"><path d="' + xs.map((x, j) => 'M' + X(j) + ' 0 V' + H).join(' ') + '" stroke="var(--line)" stroke-width="1"></path>' +
        '<polyline points="' + jan.ps.map((p, j) => X(j) + ',' + Yp(p)).join(' ') + '" fill="none" stroke="#e8590c" stroke-width="2"></polyline>' +
        '<polyline points="' + jan.pv.map((p, j) => X(j) + ',' + Yp(p)).join(' ') + '" fill="none" stroke="var(--acc)" stroke-width="2" stroke-dasharray="5 3"></polyline></svg>';
    }
    return out;
  }
  function stRenderB(s) {
    const B = stCalcB(s), el = s.el, F = stF;
    let h = '';
    if (el === 'Controterra') {
      h += '<h3>Contro terra · UNI EN ISO 13370</h3><div class="sCard"><div class="sGrid">' +
        [['A', 'Area del pavimento', 'm²'], ['P', 'Perimetro esposto', 'm'], ['w', 'Spessore pareti esterne', 'cm'], ['lg', 'λ del terreno', 'W/mK']].map((f) => '<label>' + f[1] + '<span><input type="text" inputmode="decimal" data-ct="' + f[0] + '" value="' + escHtml(STB.ct[f[0]]) + '"> ' + f[2] + '</span></label>').join('') + '</div>' +
        (B.ct ? '<p>B′ ' + F(B.ct.B, 2) + ' m · dt ' + F(B.ct.dt, 2) + ' m · ' + B.ct.caso + '</p><p>U equivalente <b>' + F(B.uCheck, 2) + ' W/m²K</b> (la sola stratigrafia dà ' + F(s.U, 2) + ').</p>' : '<p>Dati mancanti: scrivi i quattro valori.</p>') +
        '<p class="sNota">Il limite si confronta con la U equivalente. λ del terreno 2,0 W/mK se non si conosce (argilla o limo).</p></div>';
    }
    if (B.ine) {
      const I = B.ine;
      h += '<h3>Inerzia · estate</h3><div class="sCard"><div class="sHd"><b>Massa e trasmittanza periodica</b>' + (I.req ? '<em class="sTg ' + (I.ok ? 'ok' : 'no') + '">' + (I.ok ? 'Rispettata' : 'Da migliorare') + '</em>' : '<em class="sTg na">Non richiesta</em>') + '</div>' +
        (el === 'Parete' && ST.tipo === 'A' ? '<div class="sEsp">' + [['S', 'Sud, est o ovest'], ['N', 'Nord-ovest, nord, nord-est']].map((e) => '<button type="button" data-esp="' + e[0] + '" class="' + (STB.esp === e[0] ? 'on' : '') + '">' + e[1] + '</button>').join('') + '</div>' : '') +
        '<div class="sKv"><span>Massa superficiale (senza intonaci)</span><b>' + Math.round(I.Ms) + ' kg/m²</b></div><div class="sKv"><span>Trasmittanza periodica YIE</span><b>' + F(I.Y, 3) + ' W/m²K</b></div>' +
        stImsRow() + '<div class="sKv"><span>Fattore di attenuazione</span><b>' + F(I.fa, 2) + '</b></div><div class="sKv"><span>Sfasamento</span><b>' + F(I.lag, 1) + ' h</b></div>' +
        (I.mot ? '<p>' + I.mot + '</p>' : '') +
        '<p class="sNota">' + (el === 'Parete' ? 'Pareti: massa oltre 230 kg/m² oppure YIE sotto 0,10 W/m²K.' : 'Coperture e strutture inclinate: YIE sotto 0,18 W/m²K.') + ' Vale per nuove costruzioni e 1° livello, tranne zona F, edifici E.6 ed E.8 e dove l’irradianza Im,s del mese più soleggiato è sotto 290 W/m². Im,s stimata con PVGIS 5.3 (dati satellitari 2005–2023, piano orizzontale): da riscontrare sulla UNI 10349-1. DM 28/10/2025, All. 1, par. 3.3, c. 4. Calcolo UNI EN ISO 13786.</p></div>';
    }
    if (el === 'Parete' || el === 'Copertura') {
      h += '<h3>Condensa tra gli strati · Glaser</h3><div class="sCard">';
      if (B.gl) {
        const G = B.gl;
        h += '<div class="sHd"><b>Verifica annuale</b><em class="sTg ' + (G.ok ? 'ok' : 'no') + '">' + G.tag + '</em></div><p>' + G.txt + '</p>' +
          '<div class="sKv"><span>Massimo accumulo</span><b>' + G.max + ' g/m²</b></div><div class="sKv"><span>A fine anno</span><b>' + G.end + ' g/m²</b></div>' + G.svg +
          '<p class="sLeg"><i class="a"></i>Saturazione <i class="b"></i>Pressione del vapore · gennaio, da esterno (sinistra) a interno</p>';
      } else h += '<p>' + (STB.clState === 'loading' ? 'Carico il clima mensile del luogo…' : STB.clState === 'nogps' ? 'Serve la posizione (o un punto scelto) per leggere il clima.' : STB.clState === 'err' ? 'Clima del luogo non disponibile ora (serve la rete). Puoi scrivere i 12 valori a mano qui sotto.' : 'Carico il clima…') + '</p>';
      h += stClimaHtml() + '</div>';
    }
    if (el === 'Solaio') h += '<p class="sNota">Solaio tra ambienti climatizzati: inerzia e condensa interstiziale non servono.</p>';
    $('sB').innerHTML = h;
    return B;
  }
  function stImsRow() {
    const I = STB.ims;
    const v = STB.imsState === 'ok' && I ? '≈ ' + I.v + ' W/m² (' + MESI_L[I.m] + ')' : STB.imsState === 'loading' ? 'la sto leggendo…' : STB.imsState === 'err' ? 'non letta (serve la rete)' : 'serve la posizione';
    return '<div class="sKv"><span>Irradianza Im,s, mese più soleggiato</span><b>' + v + '</b></div>';
  }
  function stClimaHtml() {
    const c = STB.cl, src = STB.useMan && STB.man ? STB.man : c;
    let h = '<details class="sCl"' + (STB.useMan ? ' open' : '') + '><summary>Clima usato: ' + (STB.useMan && STB.man ? 'valori scritti a mano' : c ? 'Open-Meteo 2014–2023, ' + escHtml(c.nm || '') + (c.q !== undefined && c.q !== null ? ', ' + Math.round(c.q) + ' m' : '') : 'non ancora disponibile') + '</summary>';
    h += '<p class="sNota">Medie mensili 2014–2023 (archivio ERA5 di Open-Meteo, con la quota del punto). Interno 20 °C (fino a 24 d’estate), umidità interna di classe media. È una stima: per la relazione vanno confrontati con la UNI 10349.</p>';
    h += '<label class="pvChk"><input type="checkbox" id="sMan"' + (STB.useMan ? ' checked' : '') + '> Usa valori scritti a mano</label>';
    if (STB.useMan) {
      const m = STB.man || (c ? { te: c.te.slice(), pe: c.pe.slice() } : { te: new Array(12).fill(''), pe: new Array(12).fill('') });
      if (!STB.man) STB.man = m;
      h += '<table class="sClT"><tr><th>Mese</th><th>Temperatura °C</th><th>Pressione vapore Pa</th></tr>' + MESI_C.map((n, i) => '<tr><td>' + n + '</td><td><input type="text" inputmode="decimal" data-mt="' + i + '" value="' + String(m.te[i]).replace('.', ',') + '"></td><td><input type="text" inputmode="decimal" data-mp="' + i + '" value="' + m.pe[i] + '"></td></tr>').join('') + '</table>';
    } else if (src) {
      h += '<table class="sClT"><tr><th>Mese</th><th>°C</th><th>Pa</th></tr>' + MESI_C.map((n, i) => '<tr><td>' + n + '</td><td>' + String(src.te[i]).replace('.', ',') + '</td><td>' + src.pe[i] + '</td></tr>').join('') + '</table>';
    }
    return h + '</details>';
  }
  $('sB').addEventListener('click', (e) => {
    const b = e.target.closest('[data-esp]'); if (b) { STB.esp = b.dataset.esp; stRender(); }
  });
  $('sB').addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.ct) { STB.ct[t.dataset.ct] = t.value; if (PS.esp || ST.gs !== 'terra') stRender(); return; }
    if (t.id === 'sMan') { STB.useMan = t.checked; stRender(); return; }
    if (t.dataset.mt !== undefined || t.dataset.mp !== undefined) {
      const v = parseFloat(String(t.value).replace(',', '.'));
      if (!isFinite(v)) return;
      if (t.dataset.mt !== undefined) STB.man.te[+t.dataset.mt] = v; else STB.man.pe[+t.dataset.mp] = Math.round(v);
      if (STB.man.te.every((x) => isFinite(+x)) && STB.man.pe.every((x) => isFinite(+x) && +x > 0)) stRender();
    }
  });

  /* ---------- v70: Stratigrafia passo passo (js/passi.js) ----------
     Una domanda per schermata: elemento → che lavoro → strati → (terreno, per il controterra) → (esposizione, per le pareti nuove) → risultato.
     Le parti della pagina restano quelle del modo esperto: a ogni passo se ne mostrano solo alcune. Stessi calcoli. */
  Object.assign(ST, { gs: 'el', tpOk: false });
  const SG_EL = { Parete: ['Una parete esterna', 'Il muro che separa l’interno dall’esterno'], Solaio: ['Un solaio', 'Orizzontale: sopra il pavimento, sotto il soffitto'],
    Copertura: ['Il tetto', 'La copertura sopra l’ultimo piano, a falde o piana'], Controterra: ['Il pavimento contro terra', 'Il pavimento appoggiato sul terreno'] };
  const SG_PARTI = ['sPj', 'sEl', 'sTipo', 'sDraw', 'sRes', 'sLayHead', 'sLay', 'sCap', 'sAdd', 'sB', 'sCo', 'sSave', 'sNote'];
  function stSteps() {
    return ['el', 'tipo', 'strati'].concat(ST.el === 'Controterra' ? ['terra'] : [], ST.el === 'Parete' && ST.tipo === 'A' ? ['esp'] : [], ['ris']);
  }
  function stOk(st) {
    if (st === 'tipo') return [ST.tpOk, 'Scegli che lavoro stai facendo.'];
    if (st === 'terra') return [['A', 'P', 'w', 'lg'].every((k) => stNum(STB.ct[k]) > 0), 'Scrivi le quattro misure del pavimento.'];
    return [true, ''];
  }
  function stGuide(U, lim, ok, s) {
    const esp = PS.esp;
    if (esp) {
      SG_PARTI.forEach((id) => $(id).classList.remove('gdOff'));
      psPaint($('sGq'), psModo()); $('sGn').innerHTML = ''; $('sGn').dataset.k = '';
      return;
    }
    const L = stSteps();
    if (L.indexOf(ST.gs) < 0) ST.gs = 'el';
    const st = ST.gs, i = L.indexOf(st);
    const vis = { strati: ['sDraw', 'sLayHead', 'sLay', 'sCap', 'sAdd'], terra: ['sB'], ris: ['sPj', 'sRes', 'sCo', 'sSave', 'sNote'].concat(ST.el === 'Parete' || ST.el === 'Copertura' ? ['sB'] : []) }[st] || [];
    SG_PARTI.forEach((id) => $(id).classList.toggle('gdOff', vis.indexOf(id) < 0));
    let h = psModo() + (st === 'el' ? psTop(1, 0, '') : psTop(i + 1, L.length, SG_EL[ST.el][0]));
    if (st === 'el') {
      h += psQ('Che cosa vuoi calcolare?', 'Scegli la parte dell’edificio. Ti dico quanto isola (la trasmittanza U) e se rispetta il limite di legge.') +
        '<div class="gdOpts">' + Object.keys(SG_EL).map((k) => psOpt('data-gel="' + k + '"', SG_EL[k][0], SG_EL[k][1], k === ST.el)).join('') + '</div>';
    } else if (st === 'tipo') {
      h += psQ('Che lavoro stai facendo?', 'Il limite di legge cambia secondo il tipo di intervento.') +
        '<div class="gdOpts">' + psOpt('data-gtp="A"', 'Costruisco nuovo, o ristrutturazione importante di 1° livello', 'Limiti dell’Appendice A del DM 28/10/2025', ST.tpOk && ST.tipo === 'A') +
        psOpt('data-gtp="B"', 'Ristrutturazione di 2° livello, o riqualificazione', 'Limiti dell’Appendice B: rifaccio una parte dell’involucro', ST.tpOk && ST.tipo === 'B') + '</div>' +
        psCos('tp', 'Non so quale scegliere', 'Il 1° livello è quando lavori su più della metà dell’involucro e rifai anche l’impianto di tutto l’edificio. Il 2° livello è quando lavori su più di un quarto dell’involucro. Sotto il quarto è una riqualificazione. Per avere la risposta con le domande, apri la Guida all’intervento.<button type="button" class="sBtn" data-gga="1">Apri la Guida all’intervento ›</button>');
    } else if (st === 'strati') {
      const ct = ST.el === 'Controterra';
      h += psQ('Com’è fatto, strato per strato?', 'Ti propongo una stratigrafia di partenza: cambiala con la tua. Tocca uno strato nel disegno o nell’elenco per cambiare spessore o materiale. Puoi aggiungere o togliere strati.') +
        '<div class="sGLive ' + (ct ? 'na' : ok ? 'ok' : 'no') + '"><span>' + (ct ? 'U della sola stratigrafia' : 'U adesso') + '</span><b>' + stF(ct ? s.U : U, 2) + ' <small>W/m²K</small></b><span>' + (ct ? 'Il terreno lo aggiungi al passo dopo' : 'limite ' + stF(lim, 2) + ' · ' + (ok ? 'rispettato' : 'da migliorare')) + '</span></div>' +
        psCos('lam', 'Cosa vogliono dire λ e U?', 'λ (lambda) dice quanto un materiale lascia passare il calore: più è basso, più isola. U è il risultato di tutti gli strati insieme: più è bassa, meno calore esce. Il modo più semplice per abbassare U è aumentare lo strato di isolante.');
    } else if (st === 'terra') {
      h += psQ('Quanto è grande il pavimento?', 'Sotto il pavimento c’è il terreno, che isola un po’ anche lui. Per tenerne conto servono quattro misure: le scrivi qui sotto.') +
        psCos('ter', 'Cosa sono queste misure?', 'Area: la superficie del pavimento contro terra. Perimetro esposto: la lunghezza dei muri che lo separano dall’esterno (non quelli verso un altro edificio). Spessore delle pareti esterne. λ del terreno: se non lo conosci lascia 2,0 (argilla o limo).');
    } else if (st === 'esp') {
      h += psQ('Verso dove guarda la parete?', 'D’estate serve una parete pesante o che rallenti il caldo. Le pareti verso nord sono escluse da questa verifica.') +
        '<div class="gdOpts">' + psOpt('data-gesp="S"', 'Sud, est o ovest', 'Prende il sole: la verifica d’estate serve', STB.esp === 'S') + psOpt('data-gesp="N"', 'Nord-ovest, nord o nord-est', 'Esclusa dalla verifica d’estate', STB.esp === 'N') + '</div>';
    } else {
      h += psQ('Ecco il risultato', ST.el === 'Parete' || ST.el === 'Copertura' ? 'La trasmittanza U con il limite di legge, e sotto le verifiche d’estate e della condensa.' : 'La trasmittanza U con il limite di legge.');
    }
    psPaint($('sGq'), h);
    const o = stOk(st), k = st + '|' + (i > 0) + '|' + L.length;
    if ($('sGn').dataset.k === k) psNavSet($('sGn'), o[0], o[1]);
    else { $('sGn').innerHTML = psNav({ back: i > 0, next: o[0], why: o[1], nextTx: st === 'ris' ? 'Calcola un altro elemento' : 'Avanti' }); $('sGn').dataset.k = k; }
  }
  function stGo(d) {
    const L = stSteps(), i = Math.max(0, L.indexOf(ST.gs));
    if (d > 0) {
      if (ST.gs === 'ris') { ST.gs = 'el'; ST.edit = null; ST.tpOk = false; }
      else { if (!stOk(ST.gs)[0]) return; ST.gs = L[Math.min(L.length - 1, i + 1)]; }
    } else ST.gs = L[Math.max(0, i - 1)];
    stRender(); $('strat').scrollTop = 0;
  }
  ['sGq', 'sGn'].forEach((id) => $(id).addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.psesp) { haptic(); psSetEsp(d.psesp === '1'); stRender(); $('strat').scrollTop = 0; return; }
    if (d.psgo) { haptic(); stGo(+d.psgo); return; }
    if (d.gel) { haptic(); ST.el = d.gel; ST.cap = false; stRender(); return; }   // v80: si va avanti con «Avanti»
    if (d.gtp) { haptic(); ST.tipo = d.gtp; ST.tpOk = true; stRender(); return; }
    if (d.gesp) { haptic(); STB.esp = d.gesp; stRender(); return; }
    if (d.gga) { haptic(); navGo('guida'); }
  }));
  // controterra: scrivendo le misure Avanti si accende subito, senza ridisegnare
  $('sB').addEventListener('input', (e) => {
    const t = e.target; if (!t.dataset.ct || PS.esp) return;
    STB.ct[t.dataset.ct] = t.value;
    const o = stOk(ST.gs); psNavSet($('sGn'), o[0], o[1]);
  });
