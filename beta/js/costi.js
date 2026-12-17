/* Orientis – v64: sezione «Costi» dello Studio.
   Tre parti: Prezzi (cerca e sfoglia), Analisi del prezzo (risorse × quantità, SG e utile), Computo sommario
   (importi, manodopera in € e ore, uomini/giorno, giorni con la squadra). Si salva nel Progetto del luogo.
   Dati: dati/prezzi-campania-2026.json, estratto dal Prezzario Regione Campania 2026 (E01–E23, R02, R03, P01–P04,
   impianti I01–I03, L01, L03, L05, L07, L20, M07, M11, M12, C08),
   caricato solo quando si apre la pagina. Formato:
   voci: [codice, nome breve, descrizione, unità, prezzo, costo tecnico netto, manodopera netta, incidenza sicurezza %, [[indice risorsa, quantità]…]]
   ris:  [codice, descrizione, unità, prezzo netto]
   - orientis.computi: [{ id, n, righe:[{c,q}], sq, tot, mo, ore, d, pj }]
   - orientis.computoBozza: il computo in corso, per non perderlo chiudendo l'app.
   v110: «nuovi prezzi» (NP) per ciò che il prezzario non ha o ha superato: righe { c: 'NP.n', q, np: { d, u, p, rif, k } }
   con descrizione, unità e prezzo scritti da chi fa il computo; rif = voce del prezzario mostrata solo come riferimento;
   k = chi l'ha proposta (es. 'fv'). Entrano nell'importo, non nelle ore di manodopera. */
'use strict';

  /* categorie: raggruppano i capitoli del prezzario per tipo di lavoro (nome, esempi, codici dei capitoli) */
  const CS_GRP = [
    ['Demolizioni e scavi', 'rimozioni, tagli, scavi, rinterri', ['R02', 'E01']],
    ['Fondazioni e strutture', 'pali, calcestruzzo, solai, legno, consolidamenti', ['E02', 'E03', 'E04', 'E05', 'E06', 'R03']],
    ['Murature e divisori', 'sottofondi, malte, murature, pareti a secco', ['E07', 'E08', 'E09', 'E22']],
    ['Isolamenti, coperture e impermeabilizzazioni', 'cappotto, tetti, lattoneria, guaine', ['E10', 'E11', 'E12']],
    ['Pavimenti, intonaci e finiture', 'pavimenti, rivestimenti, intonaci, tinte', ['E13', 'E14', 'E15', 'E16', 'E17', 'E21', 'E23']],
    ['Infissi, opere metalliche e vetri', 'porte, finestre, ferro, vetrate', ['E18', 'E19', 'E20']],
    ['Impianto idrico-sanitario', 'sanitari, acqua, scarichi', ['I01', 'I02', 'I03']],
    ['Impianto elettrico e fotovoltaico', 'prese, luci, terra, citofoni, pannelli', ['L01', 'L03', 'L05', 'L07', 'L20']],
    ['Riscaldamento e climatizzazione', 'radiatori, aria, condizionatori, scaldacqua', ['M07', 'M11', 'M12', 'C08']],
    ['Sicurezza e opere provvisionali', 'recinzioni, ponteggi, DPI', ['P01', 'P02', 'P03', 'P04']]
  ];
  const CS = { ord: (function () { try { return localStorage.getItem('orientis.costiOrdine') === 'c' ? 'c' : 'a'; } catch (e) { return 'a'; } })(), tab: 'p', q: '', grp: null, cap: null, sub: null, sel: null, righe: [], sq: 3, n: '', edit: null, D: null, busy: false, err: '', idx: null };
  try {
    const b = JSON.parse(localStorage.getItem('orientis.computoBozza') || 'null');
    if (b && Array.isArray(b.righe)) { CS.righe = b.righe.filter((r) => r && r.c); CS.sq = b.sq > 0 ? b.sq : 3; CS.n = b.n || ''; CS.edit = b.edit || null; }
  } catch (e) {}
  const CS_URL = 'dati/prezzi-campania-2026.json?v=65';
  const CS_K = 1.17 * 1.10;   // spese generali 17% e utile 10% sul costo tecnico (Avvertenze generali 2026)
  const csE = (x) => escHtml(String(x == null ? '' : x));
  // numeri all'italiana con il punto delle migliaia anche a 4 cifre (5.186,05)
  function csN(x, d) {
    const k = Math.pow(10, d), neg = x < 0, s = (Math.round(Math.abs(x) * k + 1e-7) / k).toFixed(d).split('.');
    return (neg ? '−' : '') + s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + s[1] : '');
  }
  const csP = (x) => csN(x, Math.abs(x * 100 - Math.round(x * 100)) > 1e-6 ? 4 : 2);   // prezzi unitari: i decimali che ci sono
  const csEu = (x) => csN(x, 2) + ' €';
  const CS_U = { mq: 'm²', mc: 'm³', ml: 'm', dmc: 'dm³', dm3: 'dm³', 'mq/cm': 'm²/cm', 'mq/30 gg': 'm² per 30 gg', 'm/30 gg': 'm per 30 gg' };
  const csU = (u) => CS_U[u] || u;
  const csCap = (t) => { t = String(t).toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };
  const csNorm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function csBozza() { try { localStorage.setItem('orientis.computoBozza', JSON.stringify({ righe: CS.righe, sq: CS.sq, n: CS.n, edit: CS.edit })); } catch (e) {} }

  async function csLoad() {
    if (CS.D || CS.busy) return;
    CS.busy = true; CS.err = ''; csRender();
    try {
      const r = await fetch(CS_URL);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const D = await r.json();
      D.byC = {}; D.voci.forEach((v, i) => { D.byC[v[0]] = i; });
      D.cerca = D.voci.map((v) => csNorm(v[0] + ' ' + v[1] + ' ' + v[2]));
      CS.D = D;
    } catch (e) { CS.err = 'Non riesco a caricare il prezzario: ' + (typeof describeError === 'function' ? describeError(e) : e.message) + '.'; }
    CS.busy = false; csRender();
    if (typeof skAfter === 'function') skAfter();
    if (typeof fvCoAfter === 'function') fvCoAfter();
  }
  const csV = (c) => CS.D && CS.D.byC[c] !== undefined ? CS.D.voci[CS.D.byC[c]] : null;
  // nuovi prezzi: codice NP.1, NP.2… (il primo libero)
  function csNpCode() { let n = 0; CS.righe.forEach((r) => { const m = /^NP\.(\d+)$/.exec(r.c); if (m) n = Math.max(n, +m[1]); }); return 'NP.' + (n + 1); }
  function csNpAdd(np, q) { const r = { c: csNpCode(), q: q > 0 ? q : 0, np: { d: np.d || '', u: np.u || 'cad', p: np.p > 0 ? np.p : 0, rif: np.rif || '', k: np.k || '' } }; CS.righe.push(r); return r; }
  const csNpRiga = (r) => ({ c: r.c, q: r.q > 0 ? r.q : 0, np: { d: r.np.d || '', u: r.np.u || 'cad', p: r.np.p > 0 ? r.np.p : 0, rif: r.np.rif || '', k: r.np.k || '' } });
  window.csNpAdd = csNpAdd;
  // ore di manodopera per unità, per qualifica (solo le risorse RU in ore), dall'analisi della voce
  function csOre(v) {
    const o = {}; let t = 0;
    v[8].forEach((x) => { const r = CS.D.ris[x[0]]; if (/^RU\./.test(r[0]) && r[2] === 'h') { o[r[1]] = (o[r[1]] || 0) + x[1]; t += x[1]; } });
    return { per: o, tot: t };
  }

  /* ---------- Prezzi ---------- */
  function csRowVoce(v) {
    const inc = v[4] ? v[6] / v[4] * 100 : 0;
    const inC = CS.righe.some((r) => r.c === v[0]);
    return '<div class="csV"><button type="button" class="csVb" data-cv="' + csE(v[0]) + '"><b>' + csE(v[1] || v[2].slice(0, 90)) + '</b>' +
      '<span>' + csE(v[0]) + ' · <strong>' + csEu(v[4]) + '/' + csE(csU(v[3])) + '</strong> · manodopera ' + csN(inc, 0) + '%</span></button>' +
      '<button type="button" class="csAdd' + (inC ? ' on' : '') + '" data-ca="' + csE(v[0]) + '" aria-label="' + (inC ? 'Già nel computo' : 'Aggiungi al computo') + '">' + (inC ? '✓' : '+') + '</button></div>';
  }
  // v99: le voci si possono mettere in ordine alfabetico, con la lettera fissa in alto; «Codice» è l'ordine del prezzario
  function csOrdine(L) {
    const az = CS.ord !== 'c';
    let h = '<div class="stBar csOrd" role="group" aria-label="Ordine delle voci"><button type="button" data-co="a"' + (az ? ' class="on"' : '') + ' aria-pressed="' + az + '">A–Z</button><button type="button" data-co="c"' + (az ? '' : ' class="on"') + ' aria-pressed="' + !az + '">Codice</button></div>';
    if (!az) return h + '<div class="csList">' + L.map(csRowVoce).join('') + '</div>';
    const V = L.slice().sort((x, y) => (x[1] || x[2]).localeCompare(y[1] || y[2], 'it', { sensitivity: 'base', numeric: true }));
    let cur = ''; h += '<div class="csList">';
    V.forEach((v) => {
      const t = (v[1] || v[2]).trim(), l = (t.charAt(0).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[A-Z]/) || ['#'])[0];
      if (l !== cur) { cur = l; h += '<div class="stLt csLt">' + l + '</div>'; }
      h += csRowVoce(v);
    });
    return h + '</div>';
  }
  function csPrezzi() {
    const D = CS.D;
    let h = '<div class="sPickHd csQ"><input id="csQ" type="search" placeholder="Cerca: intonaco, cappotto, E16.040…" aria-label="Cerca una voce" autocomplete="off" value="' + csE(CS.q) + '"></div>';
    const q = csNorm(CS.q.trim());
    if (q.length >= 2) {
      const w = q.split(/\s+/).filter(Boolean), out = [];
      for (let i = 0; i < D.voci.length && out.length < 60; i++) if (w.every((x) => D.cerca[i].indexOf(x) >= 0)) out.push(D.voci[i]);
      h += '<h3>Risultati · ' + (out.length >= 60 ? 'primi 60' : out.length) + '</h3>' + (out.length ? '<div class="csList">' + out.map(csRowVoce).join('') + '</div>' : '<p class="sNota">Nessuna voce trovata. Prova con meno parole o con l’inizio del codice.</p>');
      return h;
    }
    const n = (pre) => D.voci.reduce((s, v) => s + (v[0].indexOf(pre + '.') === 0 ? 1 : 0), 0);
    const nG = (g) => g[2].reduce((s, c) => s + n(c), 0);
    if (CS.cap && CS.grp === null) { const gi = CS_GRP.findIndex((g) => g[2].indexOf(CS.cap) >= 0); CS.grp = gi >= 0 ? gi : null; }
    if (CS.grp === null) {
      h += '<h3>Categorie</h3><div class="lst">' + CS_GRP.map((g, i) => '<button type="button" class="csCat" data-cg="' + i + '"><b>' + csE(g[0]) + '</b><span>' + csE(g[1]) + ' · ' + nG(g) + ' voci</span><i aria-hidden="true">›</i></button>').join('') + '</div>';
      return h;
    }
    const G0 = CS_GRP[CS.grp];
    if (!CS.cap) {
      h += '<button type="button" class="csCrumb" data-cg="">‹ Tutte le categorie</button><h3>' + csE(G0[0]) + '</h3><div class="lst">' +
        G0[2].map((k) => D.cap.find((c) => c[0] === k)).filter(Boolean).map((c) => '<button type="button" data-cc="' + c[0] + '"><b>' + csE(csCap(c[1])) + '</b><span>' + c[0] + ' · ' + n(c[0]) + '</span><i aria-hidden="true">›</i></button>').join('') + '</div>';
      return h;
    }
    const cap = D.cap.find((c) => c[0] === CS.cap);
    if (!CS.sub) {
      const subs = D.sub.filter((s) => s[0].indexOf(CS.cap + '.') === 0);
      h += '<button type="button" class="csCrumb" data-cc="">‹ ' + csE(G0[0]) + '</button>' +
        '<h3>' + csE(CS.cap + ' · ' + csCap(cap ? cap[1] : '')) + '</h3><div class="lst">' + subs.map((s) => '<button type="button" data-cs="' + s[0] + '"><b>' + csE(csCap(s[1])) + '</b><span>' + n(s[0]) + '</span><i aria-hidden="true">›</i></button>').join('') + '</div>';
      return h;
    }
    const sub = D.sub.find((s) => s[0] === CS.sub);
    h += '<button type="button" class="csCrumb" data-cs="">‹ ' + csE(CS.cap + ' · ' + csCap(cap ? cap[1] : '')) + '</button>' +
      '<h3>' + csE(CS.sub + ' · ' + csCap(sub ? sub[1] : '')) + '</h3>' + csOrdine(D.voci.filter((v) => v[0].indexOf(CS.sub + '.') === 0));
    return h;
  }

  /* ---------- Analisi del prezzo ---------- */
  function csAnalisi() {
    const v = CS.sel ? csV(CS.sel) : null;
    if (!v) return '<div class="sCard"><p>Scegli una voce in <b>Prezzi</b>: qui vedi come è fatto il suo prezzo.</p><button type="button" class="btO stu" data-ct="p">Vai ai prezzi ›</button></div>';
    const R = CS.D.ris, G = { RU: ['Manodopera', []], MT: ['Materiali', []], AT: ['Noli e attrezzature', []] };
    let ct = 0;
    v[8].forEach((x) => { const r = R[x[0]], imp = x[1] * r[3]; ct += imp; (G[r[0].slice(0, 2)] || G.MT)[1].push([r, x[1], imp]); });
    const ore = csOre(v), u = csU(v[3]);
    let h = '<div class="sCard"><span class="csCode">' + csE(v[0]) + '</span><p><b>' + csE(v[1] || '') + '</b></p>' +
      '<details class="csDesc"><summary>Descrizione completa</summary><p>' + csE(v[2]) + '</p></details>' +
      '<div class="pgBig"><span>Prezzo</span><b>' + csN(v[4], 2) + ' <small>€/' + csE(u) + '</small></b></div>' +
      '<button type="button" class="btP stu" data-ca="' + csE(v[0]) + '">' + (CS.righe.some((r) => r.c === v[0]) ? 'Già nel computo · vai al computo' : 'Aggiungi al computo') + '</button></div>';
    ['RU', 'MT', 'AT'].forEach((k) => {
      const g = G[k]; if (!g[1].length) return;
      const s = g[1].reduce((a, x) => a + x[2], 0);
      h += '<h3>' + g[0] + ' · ' + csEu(s) + '</h3><div class="sCard">' + g[1].map((x) => '<div class="csR"><span>' + csE(x[0][1]) + '<small>' + (x[0][2] === '%' ? csN(x[0][3] * 100, 0) + '% di ' + csEu(x[1]) : csN(x[1], x[1] < 0.1 ? 4 : 3) + ' ' + csE(csU(x[0][2])) + ' × ' + csP(x[0][3]) + ' €') + '</small></span><b>' + csEu(x[2]) + '</b></div>').join('') + '</div>';
    });
    if (!v[8].length) return h + '<div class="sCard"><p>Per questa voce il prezzario pubblica solo il prezzo, senza analisi: non ci sono ore di manodopera da contare negli uomini/giorno.</p></div>';
    const sg = ct * 0.17, ut = (ct + sg) * 0.10, pz = ct + sg + ut;
    h += '<h3>Dal costo al prezzo</h3><div class="sCard">' +
      '<div class="sKv"><span>Costo tecnico (somma)</span><b>' + csEu(ct) + '</b></div>' +
      '<div class="sKv"><span>Spese generali 17%</span><b>' + csEu(sg) + '</b></div>' +
      '<div class="sKv"><span>Utile d’impresa 10% su costo + spese</span><b>' + csEu(ut) + '</b></div>' +
      '<div class="sKv"><span><b>Prezzo calcolato</b></span><b>' + csEu(pz) + '</b></div>' +
      (Math.abs(pz - v[4]) > 0.01 ? '<p class="sNota">Il prezzario pubblica ' + csEu(v[4]) + ': la differenza viene dagli arrotondamenti.</p>' : '<p class="sNota">Uguale al prezzo pubblicato nel prezzario.</p>') + '</div>';
    h += '<h3>Manodopera per ' + csE(u) + '</h3><div class="sCard">' +
      Object.keys(ore.per).map((k) => '<div class="sKv"><span>' + csE(k) + '</span><b>' + csN(ore.per[k], 3) + ' h</b></div>').join('') +
      '<div class="sKv"><span>Ore in tutto</span><b>' + csN(ore.tot, 3) + ' h</b></div>' +
      '<div class="sKv"><span>Costo netto</span><b>' + csEu(v[6]) + '</b></div>' +
      '<div class="sKv"><span>Con spese generali e utile</span><b>' + csEu(v[6] * CS_K) + '</b></div>' +
      '<div class="sKv"><span>Incidenza sul prezzo</span><b>' + csN(v[4] ? v[6] / v[4] * 100 : 0, 2) + '%</b></div>' +
      '<div class="sKv"><span>Incidenza della sicurezza</span><b>' + csN(v[7], 2) + '%</b></div></div>';
    return h;
  }

  /* ---------- Computo sommario ---------- */
  function csTot() {
    let tot = 0, mo = 0, ore = 0; const per = {};
    let np = 0, npV = 0;
    CS.righe.forEach((r) => {
      if (r.np) { const qn = r.q > 0 ? r.q : 0; np++; if (r.np.p > 0) tot += r.np.p * qn; else npV++; return; }
      const v = csV(r.c); if (!v) return;
      const q = r.q > 0 ? r.q : 0, o = csOre(v);
      tot += v[4] * q; mo += v[6] * q; ore += o.tot * q;
      Object.keys(o.per).forEach((k) => { per[k] = (per[k] || 0) + o.per[k] * q; });
    });
    return { tot: tot, mo: mo, ore: ore, per: per, ug: ore / 8, np: np, npV: npV };
  }
  function csComputo() {
    const D = CS.D;
    let h = '<div id="csPj" class="pjBar"></div>';
    if (!CS.righe.length) return h + '<div class="sCard"><p>Il computo è vuoto. In <b>Prezzi</b> tocca <b>+</b> accanto a una voce per aggiungerla.</p><button type="button" class="btO stu" data-ct="p">Vai ai prezzi ›</button>' +
      '<button type="button" class="sBtn" id="csNp">+ Nuovo prezzo (voce che non c’è nel prezzario)</button></div>';
    h += '<h3>Lavorazioni · ' + CS.righe.length + '</h3>' + CS.righe.map((r, i) => {
      if (r.np) return csNpCard(r, i);
      const v = csV(r.c);
      if (!v) return '<div class="sCard"><p>' + csE(r.c) + ': voce non più nel prezzario.</p><button type="button" class="csDel" data-cd="' + i + '">Togli</button></div>';
      const u = csU(v[3]), q = r.q > 0 ? r.q : 0;
      return '<div class="sCard csRow"><div class="csRowT"><button type="button" class="csVb" data-cv="' + csE(v[0]) + '"><b>' + csE(v[1] || v[2].slice(0, 90)) + '</b><span>' + csE(v[0]) + ' · ' + csEu(v[4]) + '/' + csE(u) + '</span></button></div>' +
        '<div class="csQty"><label><input type="text" inputmode="decimal" data-cq="' + i + '" value="' + (q ? csN(q, q % 1 ? 2 : 0) : '') + '" placeholder="0" aria-label="Quantità in ' + csE(u) + '"><span>' + csE(u) + '</span></label><b>' + csEu(v[4] * q) + '</b></div>' +
        '<div class="csRowF"><span>' + (!v[8].length ? 'Senza analisi: ore non contate' : q ? csN(csOre(v).tot * q, 1) + ' h di manodopera' : 'Scrivi la quantità') + '</span><button type="button" class="csDel" data-cd="' + i + '">Togli</button></div></div>';
    }).join('');
    h += '<button type="button" class="sBtn" id="csNp">+ Nuovo prezzo (voce che non c’è nel prezzario)</button>';
    const t = csTot();
    h += '<h3>Totali</h3><div class="pgBig pgBox"><span>Importo dei lavori</span><b>' + csN(t.tot, 2) + ' <small>€</small></b><span>' + (t.np ? 'prezzi del prezzario e nuovi prezzi scritti da te' : 'prezzi del prezzario') + ', con spese generali e utile; IVA esclusa</span></div>' +
      (t.npV ? '<p class="psWhy">' + (t.npV === 1 ? 'Un nuovo prezzo è' : t.npV + ' nuovi prezzi sono') + ' ancora senza prezzo: l’importo è incompleto.</p>' : '') + '<div class="sCard">' +
      '<div class="sKv"><span>Manodopera netta</span><b>' + csEu(t.mo) + '</b></div>' +
      '<div class="sKv"><span>Manodopera con spese generali e utile</span><b>' + csEu(t.mo * CS_K) + '</b></div>' +
      '<div class="sKv"><span>Incidenza della manodopera</span><b>' + csN(t.tot ? t.mo / t.tot * 100 : 0, 1) + '%</b></div></div>';
    const gg = CS.sq ? t.ug / CS.sq : 0;
    h += '<h3>Uomini/giorno e durata</h3><div class="sCard">' +
      Object.keys(t.per).map((k) => '<div class="sKv"><span>' + csE(k) + '</span><b>' + csN(t.per[k], 1) + ' h</b></div>').join('') +
      '<div class="sKv"><span>Ore di manodopera in tutto</span><b>' + csN(t.ore, 1) + ' h</b></div>' +
      '<div class="pgBig"><span>Uomini/giorno</span><b>' + csN(t.ug, 1) + '</b><span>ore ÷ 8 ore di lavoro al giorno</span></div>' +
      '<p class="sNota">Operai in squadra</p><div class="pgSup"><button type="button" data-csq="-1" aria-label="Un operaio in meno">−</button><span><input type="text" inputmode="numeric" id="csSq" value="' + CS.sq + '" aria-label="Operai in squadra"> operai</span><button type="button" data-csq="1" aria-label="Un operaio in più">+</button></div>' +
      '<div class="pgBig"><span>Giorni lavorativi indicativi</span><b>' + csN(gg, 1) + '</b><span>' + csN(t.ug, 1) + ' uomini/giorno ÷ ' + CS.sq + (CS.sq === 1 ? ' operaio' : ' operai') + ' · circa ' + Math.ceil(gg / 5 - 1e-9) + (Math.ceil(gg / 5 - 1e-9) === 1 ? ' settimana' : ' settimane') + ' da 5 giorni</span></div>' +
      (t.np ? '<p class="sNota">I nuovi prezzi non hanno un’analisi: le loro ore non sono contate.</p>' : '') +
      '<p class="sNota">Le ore vengono dalle analisi del prezzario (ore di operaio per unità × quantità). Non contano tempi di attesa, asciugature, meteo, forniture e lavori in sequenza: la durata vera del cantiere è più lunga.</p></div>';
    h += '<h3>Salva</h3><div class="sCard"><label class="pjName"><span>Nome del computo</span><input id="csN" type="text" value="' + csE(CS.n) + '" placeholder="Computo sommario" autocomplete="off"></label>' +
      '<button type="button" class="sBtn pri" id="csSave">' + (CS.edit ? 'Salva le modifiche' : 'Salva nel progetto') + '</button>' +
      '<button type="button" class="sBtn' + (CS.arm ? ' csArm' : '') + '" id="csNew">' + (CS.arm ? 'Tocca di nuovo: svuoto il computo' + (CS.edit ? ' (quello salvato resta nel progetto)' : '') : 'Svuota e inizia un nuovo computo') + '</button></div>';
    return h;
  }

  // riga di un nuovo prezzo: descrizione, unità e prezzo si scrivono qui
  function csNpCard(r, i) {
    const n = r.np, q = r.q > 0 ? r.q : 0, rv = n.rif ? csV(n.rif) : null;
    return '<div class="sCard csRow csNpR"><div class="csRowT"><span class="csNpB">' + csE(r.c) + ' · nuovo prezzo</span>' +
      '<label class="csNpL"><span>Descrizione</span><textarea rows="4" data-cnpd="' + i + '" placeholder="Che cosa: fornitura e posa di…" aria-label="Descrizione del nuovo prezzo">' + csE(n.d) + '</textarea></label>' +
      '<div class="csNpG"><label class="csNpL"><span>Unità</span><input type="text" data-cnpu="' + i + '" value="' + csE(n.u) + '" maxlength="12" autocomplete="off"></label>' +
      '<label class="csNpL"><span>Prezzo per ' + csE(csU(n.u)) + '</span><span class="csNpE"><input type="text" inputmode="decimal" data-cnpp="' + i + '" value="' + (n.p > 0 ? csN(n.p, 2) : '') + '" placeholder="da scrivere"> €</span></label></div>' +
      (rv ? '<small class="sNota">Nel prezzario c’è solo ' + csE(rv[0]) + ' · ' + csE((rv[1] || '').slice(0, 90)) + ' · ' + csEu(rv[4]) + '/' + csE(csU(rv[3])) + ': voce superata, solo come riferimento.</small>' : '') + '</div>' +
      '<div class="csQty"><label><input type="text" inputmode="decimal" data-cq="' + i + '" value="' + (q ? csN(q, q % 1 ? 2 : 0) : '') + '" placeholder="0" aria-label="Quantità in ' + csE(csU(n.u)) + '"><span>' + csE(csU(n.u)) + '</span></label><b>' + (n.p > 0 ? csEu(n.p * q) : '—') + '</b></div>' +
      '<div class="csRowF"><span>' + (n.p > 0 ? 'Prezzo tuo: comprendi spese generali e utile, come le voci del prezzario' : 'Scrivi il prezzo da un preventivo o da un listino') + '</span><button type="button" class="csDel" data-cd="' + i + '">Togli</button></div></div>';
  }
  function csRender() {
    const T = [['p', 'Prezzi'], ['a', 'Analisi'], ['c', 'Computo' + (CS.righe.length ? ' · ' + CS.righe.length : '')]];
    let h = '<div class="stCasi csSeg" role="group" aria-label="Parte">' + T.map((x) => '<button type="button" data-ct="' + x[0] + '"' + (x[0] === CS.tab ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[1] + '</button>').join('') + '</div>';
    if (CS.err) h += '<div class="sCard"><p>' + csE(CS.err) + '</p><button type="button" class="btO stu" id="csRetry">Riprova</button></div>';
    else if (!CS.D) h += '<p class="sNota">Carico il prezzario (circa 400 kB)…</p>';
    else h += CS.tab === 'p' ? csPrezzi() : CS.tab === 'a' ? csAnalisi() : csComputo();
    h += '<h3>Fonte</h3><div class="sCard"><p class="sNota"><b>Prezzario Regione Campania 2026</b>, approvato con DGR n. 14 del 29/01/2026 (BURC n. 6 del 02/02/2026): valido fino al 31/12/2026, e fino al 30/06/2027 per i progetti approvati entro quella data. ' +
      'In app: opere edili (E01–E23), demolizioni e ripristini (R02, R03), opere provvisionali e sicurezza (P01–P04), impianti idrico-sanitari (I01–I03), elettrici civili, illuminazione, messa a terra, citofoni e fotovoltaico (L01, L03, L05, L07, L20), corpi scaldanti, riscaldamento e condizionatori (M07, M11, M12), bollitori (C08)' + (CS.D ? '; ' + csN(CS.D.voci.length, 0) + ' voci, ' + csN(CS.D.voci.filter((v) => v[8].length).length, 0) + ' con analisi' : '') + '. Dati scaricati il 10/12/2026.</p>' +
      '<p class="sNota"><b>Prezzi.</b> Comprendono spese generali (17%) e utile d’impresa (10%), non l’IVA. I materiali sono «franco cantiere». La manodopera è quella del prezzario: per le opere edili media ponderata della Campania (DD Ministero del Lavoro n. 5 del 29/01/2025); per gli impianti le qualifiche metalmeccaniche indicate nelle analisi.</p>' +
      '<p class="sNota"><b>Avvertenza.</b> È il riferimento per le opere pubbliche in Campania; per i lavori privati è un’indicazione. Non sostituisce il computo metrico del progetto.</p></div>';
    const q = document.activeElement && document.activeElement.id === 'csQ' ? document.activeElement.selectionStart : null;
    $('cstBody').innerHTML = h;
    if (q !== null) { const e = $('csQ'); if (e) { e.focus(); try { e.setSelectionRange(q, q); } catch (er) {} } }
    if (CS.tab === 'c' && CS.D && $('csPj')) { if (typeof pjEditBar === 'function') pjEditBar('csPj', 'orientis.computi', CS.edit); }
    setText('cstBackTx', NAV_NOMI[navPrev('cst')]);
  }
  function csOpen(tab) {
    navPush('cst');
    if (tab) CS.tab = tab;
    studioHidePg(); $('studio').hidden = true;
    $('cst').hidden = false; $('cst').scrollTop = 0;
    csRender(); csLoad();
  }
  function csAdd(c) {
    if (!CS.righe.some((r) => r.c === c)) { CS.righe.push({ c: c, q: 0 }); csBozza(); toast('Aggiunta al computo: scrivi la quantità nella parte «Computo».', 2400); }
    else { CS.tab = 'c'; }
    csRender();
  }
  function csLoadRec(x) {
    CS.righe = (x.righe || []).map((r) => r.np ? csNpRiga(r) : ({ c: r.c, q: r.q })); CS.sq = x.sq > 0 ? x.sq : 3; CS.n = x.n || ''; CS.edit = x.id; if (CS.righe.length) CS.tab = 'c'; csBozza();
  }
  window.csLoadRec = csLoadRec;
  window.csOpen = csOpen;

  $('cstBack').addEventListener('click', () => { haptic(); navGo(navPrev('cst')); });
  $('cstBody').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    haptic();
    if (b.id !== 'csNew') CS.arm = false;
    if (d.ct) { CS.tab = d.ct; csRender(); $('cst').scrollTop = 0; return; }
    if (d.co) { CS.ord = d.co; try { localStorage.setItem('orientis.costiOrdine', d.co); } catch (e) {} csRender(); return; }
    if (b.id === 'csRetry') { csLoad(); return; }
    if (d.cg !== undefined) { CS.grp = d.cg === '' ? null : +d.cg; CS.cap = null; CS.sub = null; csRender(); $('cst').scrollTop = 0; return; }
    if (d.cc !== undefined) { CS.cap = d.cc || null; CS.sub = null; csRender(); $('cst').scrollTop = 0; return; }
    if (d.cs !== undefined) { CS.sub = d.cs || null; csRender(); $('cst').scrollTop = 0; return; }
    if (d.cv) { CS.sel = d.cv; CS.tab = 'a'; csRender(); $('cst').scrollTop = 0; return; }
    if (d.ca) { const was = CS.righe.some((r) => r.c === d.ca); csAdd(d.ca); if (was) $('cst').scrollTop = 0; return; }
    if (d.cd !== undefined) { CS.righe.splice(+d.cd, 1); csBozza(); csRender(); return; }
    if (b.id === 'csNp') { csNpAdd({ d: '', u: 'cad' }, 1); csBozza(); csRender(); const t = document.querySelectorAll('[data-cnpd]'); if (t.length) t[t.length - 1].focus(); return; }
    if (d.csq) { CS.sq = Math.max(1, Math.min(50, CS.sq + +d.csq)); csBozza(); csRender(); return; }
    if (b.id === 'csNew') { if (!CS.arm) { CS.arm = true; csRender(); return; } CS.arm = false; CS.righe = []; CS.n = ''; CS.edit = null; csBozza(); csRender(); return; }
    if (b.id === 'csSave') {
      const t = csTot();
      if (!CS.righe.length) return;
      const rec = { id: 'c' + Date.now().toString(36), n: CS.n.trim() || 'Computo sommario', righe: CS.righe.map((r) => r.np ? csNpRiga(r) : ({ c: r.c, q: r.q > 0 ? r.q : 0 })), sq: CS.sq,
        tot: Math.round(t.tot * 100) / 100, mo: Math.round(t.mo * 100) / 100, ore: Math.round(t.ore * 10) / 10, fonte: 'Prezzario Campania 2026', d: new Date().toISOString().slice(0, 10) };
      const id = pjSaveItem('orientis.computi', rec, CS.edit);
      if (id) { CS.edit = id; CS.n = rec.n; csBozza(); }
      return;
    }
  });
  $('cstBody').addEventListener('input', (e) => {
    if (e.target.id === 'csQ') { CS.q = e.target.value; clearTimeout(CS.qT); CS.qT = setTimeout(csRender, 180); return; }
    if (e.target.id === 'csN') { CS.n = e.target.value; csBozza(); return; }
    const t = e.target.dataset;
    if (t.cnpd !== undefined) { CS.righe[+t.cnpd].np.d = String(e.target.value).slice(0, 400); csBozza(); return; }
    if (t.cnpu !== undefined) { CS.righe[+t.cnpu].np.u = String(e.target.value).trim().slice(0, 12) || 'cad'; csBozza(); }
  });
  $('cstBody').addEventListener('change', (e) => {
    const i = e.target.dataset.cq;
    if (i !== undefined) {
      const s = String(e.target.value).trim(), v = parseFloat(s.indexOf(',') >= 0 ? s.replace(/\./g, '').replace(',', '.') : s);
      CS.righe[+i].q = isFinite(v) && v > 0 ? Math.round(v * 1000) / 1000 : 0; csBozza(); csRender(); return;
    }
    if (e.target.dataset.cnpu !== undefined) { csRender(); return; }
    const ip = e.target.dataset.cnpp;
    if (ip !== undefined) {
      const s = String(e.target.value).trim(), v = parseFloat(s.indexOf(',') >= 0 ? s.replace(/\./g, '').replace(',', '.') : s);
      CS.righe[+ip].np.p = isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0; csBozza(); csRender(); return;
    }
    if (e.target.id === 'csSq') { const v = parseInt(e.target.value, 10); if (isFinite(v)) CS.sq = Math.max(1, Math.min(50, v)); csBozza(); csRender(); }
  });
  // «Salva come nuovo» e «Apri ›» nella riga del progetto
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#csPj [data-pe]'); if (!b) return;
    haptic();
    if (b.dataset.pe === 'open') { pjOpen(b.dataset.id); return; }
    CS.edit = null; csBozza(); csRender();
  });
