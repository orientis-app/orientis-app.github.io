/* Orientis – v86: «Adduzione idrica», dimensionamento semplificato delle tubazioni con la UNI EN 806-3.
   Si sommano le unità di carico (UC) del tratto, si guarda l'apparecchio più grande e la lunghezza, e si legge il diametro nei prospetti del materiale.
   Valori da fonti pubbliche che riportano la norma (tesi del Politecnico di Torino, seminario Valsir): da riscontrare sulla norma originale.
   Predimensionamento: non sostituisce il progetto dell'impianto. */
'use strict';

  // [chiave, nome, unità di carico, rarità]
  const AD_APP = [
    ['lav', 'Lavabo', 1], ['bid', 'Bidè', 1], ['wc', 'WC con cassetta', 1],
    ['dcc', 'Doccia', 2], ['lvc', 'Lavello di cucina', 2], ['lvt', 'Lavatrice di casa', 2], ['lvs', 'Lavastoviglie di casa', 2],
    ['ori', 'Orinatoio', 3], ['vas', 'Vasca da bagno di casa', 4], ['gia', 'Rubinetto da giardino o garage', 5],
    ['lnd', 'Lavello o vasca non di casa (DN 20)', 8], ['scr', 'Scarico DN 20', 15]];
  const AD_RARI = ['ori', 'gia', 'lnd', 'scr'];
  // per ogni materiale: colonne [ΣUC massima, UC massima del singolo apparecchio (o null), tubo (esterno × spessore), diametro interno mm, lunghezza massima m (o null)]
  const AD_MAT = {
    pex: { n: 'Multistrato (PEX/AL/PE-HD)', s: 'Il più usato in casa: tubo di plastica con anima di alluminio.', ok: 2,
      c: [[3, null, '16×2,25 / 16×2', '11,5 / 12', 9], [4, null, '16×2,25 / 16×2', '11,5 / 12', 5], [5, 4, '16×2,25 / 16×2', '11,5 / 12', 4], [6, 5, '18×2', '14', null], [10, 5, '20×2,5', '15', null], [20, 8, '26×3', '20', null],
        [55, null, '32×3', '26', null], [180, null, '40×3,5', '33', null], [540, null, '50×4', '42', null], [1300, null, '63×4,5', '54', null]] },
    cu: { n: 'Rame', s: 'Tubo di rame, per acqua fredda e calda.', ok: 1,
      c: [[1, null, '12×1', '10', 20], [2, null, '12×1', '10', 7], [3, 2, '12×1', '10', 5], [3, null, '15×1', '13', 15], [4, null, '15×1', '13', 9], [6, 4, '15×1', '13', 7], [10, 5, '18×1', '16', null], [20, 8, '22×1', '20', null],
        [50, null, '28×1,5', '25', null], [165, null, '35×1,5', '32', null], [430, null, '42×1,5', '39', null], [1050, null, '54×2', '50', null], [2100, null, '76,1×2', '72,1', null]] },
    pp: { n: 'Polipropilene (PP)', s: 'Tubo di plastica che si salda a caldo.', ok: 1,
      c: [[1, null, '16×2,7', '10,6', 20], [2, null, '16×2,7', '10,6', 12], [3, 2, '16×2,7', '10,6', 8], [3, null, '20×3,4', '13,2', 15], [4, null, '20×3,4', '13,2', 9], [6, 4, '20×3,4', '13,2', 7], [13, 5, '25×4,2', '16,6', null],
        [30, 8, '32×5,4', '21,2', null], [70, null, '40×6,7', '26,6', null], [200, null, '50×8,4', '33,2', null], [540, null, '63×10,5', '42', null], [970, null, '75×12,5', '50', null]] },
    zn: { n: 'Acciaio zincato', s: 'Il vecchio tubo «di ferro» zincato, filettato.', ok: 1,
      c: [[6, 4, 'DN 15', '16', 10], [16, 15, 'DN 20', '21,6', 6], [40, null, 'DN 25', '27,2', null], [160, null, 'DN 32', '35,9', null], [300, null, 'DN 40', '41,8', null], [600, null, 'DN 50', '53', null], [1600, null, 'DN 65', '68,8', null]] }
  };
  const AD = { n: {}, len: 5, mat: 'pex', uso: 'n', gs: 'cosa', met: 's', ed: 'a', fl: 'f', nd: {}, cont: 0, tr: 'd', rc: { t: 40, l: 15, k: 0 } };
  try { const s = JSON.parse(localStorage.getItem('orientis.adduzioneBozza') || 'null'); if (s && typeof s === 'object') { if (s.n && typeof s.n === 'object') AD.n = s.n; if (s.len > 0) AD.len = s.len; if (AD_MAT[s.mat]) AD.mat = s.mat; if (s.uso === 'n' || s.uso === 'p') AD.uso = s.uso; if (s.met === 'd' || s.met === 'p') AD.met = s.met; if (['a', 'c', 'u'].indexOf(s.ed) >= 0) AD.ed = s.ed; if (['f', 'c', 't'].indexOf(s.fl) >= 0) AD.fl = s.fl; if (s.nd && typeof s.nd === 'object') AD.nd = s.nd; if (s.cont >= 0 && s.cont <= 50) AD.cont = s.cont; if (s.tr === 'a') AD.tr = 'a'; if (s.rc && s.rc.t > 0) AD.rc = { t: s.rc.t, l: s.rc.l > 0 ? s.rc.l : 15, k: s.rc.k >= 0 ? s.rc.k : 0 }; } } catch (e) {}
  const adSave = () => { try { localStorage.setItem('orientis.adduzioneBozza', JSON.stringify({ n: AD.n, len: AD.len, mat: AD.mat, uso: AD.uso, met: AD.met, ed: AD.ed, fl: AD.fl, nd: AD.nd, cont: AD.cont, tr: AD.tr, rc: AD.rc, p: AD_P })); } catch (e) {} };
  const adN = (x, d) => (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d).replace('.', ',');
  function adCalc() {
    let sum = 0, max = 0, cnt = 0;
    AD_APP.forEach((a) => { const c = AD.n[a[0]] || 0; if (c > 0) { sum += c * a[2]; cnt += c; if (a[2] > max) max = a[2]; } });
    return { sum, max, cnt };
  }
  // sceglie la prima colonna che regge somma, apparecchio più grande e lunghezza; se nessuna, dice perché
  function adPick(r) {
    const M = AD_MAT[AD.mat];
    for (let i = 0; i < M.c.length; i++) {
      const c = M.c[i];
      if (r.sum <= c[0] && (c[1] === null || r.max <= c[1]) && (c[4] === null || AD.len <= c[4])) return { c, i, no: null };
    }
    const top = M.c[M.c.length - 1];
    return { c: null, i: -1, no: r.sum > top[0] ? 'somma' : 'altro' };
  }
  /* ---------- UNI 9182, metodo dettagliato (palestre, alberghi, uffici, acqua calda) ----------
     Fonte: tesi del Politecnico di Torino (tabelle 3.2.1-3.2.5): UC per apparecchio, portate per UC, portate minime. Da riscontrare sulla norma. */
  // [chiave, nome, UC freddo, UC caldo, UC totale, portata minima l/s (tab. 3.2.3), flussometro/passo rapido]
  const AD_UA = [
    ['lav', 'Lavabo', 0.75, 0.75, 1, 0.1], ['bid', 'Bidè', 0.75, 0.75, 1, 0.1], ['vas', 'Vasca da bagno', 1.5, 1.5, 2, 0.3], ['dcc', 'Doccia', 1.5, 1.5, 2, 0.15],
    ['vcs', 'WC con cassetta', 3, null, 3, 0.1], ['vfl', 'WC con flussometro o passo rapido', 6, null, 6, 1.0, 1], ['lvl', 'Lavello di cucina', 1.5, 1.5, 2, 0.15],
    ['lvb', 'Lavatrice', 2, null, 2, 0.15], ['lvg', 'Lavastoviglie', 2, null, 2, null], ['pil', 'Pilozzo', 1.5, 1.5, 2, null],
    ['i38', 'Rubinetto da giardino 3/8"', 1, null, 1, 0.4], ['i12', 'Rubinetto da giardino 1/2"', 2, null, 2, 0.4], ['i34', 'Rubinetto da giardino 3/4"', 3, null, 3, 0.4], ['i1', 'Rubinetto da giardino 1"', 6, null, 6, 0.4]];
  const AD_UC = [
    ['lav', 'Lavabo', 1.5, 1.5, 2, 0.1], ['bid', 'Bidè', 1.5, 1.5, 2, 0.1], ['vas', 'Vasca da bagno', 3, 3, 4, 0.3], ['dcc', 'Doccia (anche di spogliatoio)', 3, 3, 4, 0.15],
    ['vcs', 'WC con cassetta', 5, null, 5, 0.1], ['vfl', 'WC con flussometro o passo rapido', 10, null, 10, 1.0, 1],
    ['orv', 'Orinatoio con rubinetto', 0.75, null, 0.75, 0.15], ['orf', 'Orinatoio con flussometro', 10, null, 10, 0.15, 1],
    ['lvl', 'Lavello', 2, 2, 3, 0.15], ['lvc', 'Lavatoio di cucina', 3, 3, 4, null], ['pil', 'Pilozzo', 2, 2, 3, null],
    ['vuc', 'Vuotatoio con cassetta', 5, null, 5, null], ['vuf', 'Vuotatoio con flussometro', 10, null, 10, null, 1],
    ['lac', 'Lavabo a canale (per posto)', 1.5, 1.5, 2, 0.1], ['lpi', 'Lavapiedi', 1.5, 1.5, 2, null], ['lpa', 'Lavapadelle', 2, 2, 3, null], ['lcl', 'Lavabo clinico', 1.5, 1.5, 2, 0.1],
    ['bev', 'Beverino', 0.75, null, 0.75, null], ['dem', 'Doccia di emergenza', 3, null, 3, null],
    ['i38', 'Rubinetto da giardino 3/8"', 2, null, 2, 0.4], ['i12', 'Rubinetto da giardino 1/2"', 4, null, 4, 0.4], ['i34', 'Rubinetto da giardino 3/4"', 6, null, 6, 0.4], ['i1', 'Rubinetto da giardino 1"', 10, null, 10, 0.4]];
  const AD_ED = { a: ['Abitazione', AD_UA], c: ['Edificio collettivo', AD_UC], u: ['Ufficio', AD_UC] };
  // UC → portata di progetto l/s: tabelle 3.2.4 (abitazioni e collettivi) e 3.2.5 (uffici), coppie UC, l/s
  const AD_Q = {
    ac: [6, .30, 8, .40, 10, .50, 12, .60, 14, .68, 16, .78, 18, .85, 20, .93, 25, 1.13, 30, 1.30, 35, 1.46, 40, 1.62, 50, 1.90, 60, 2.20, 70, 2.40, 80, 2.65, 90, 2.90, 100, 3.15,
      120, 3.65, 140, 3.90, 160, 4.25, 180, 4.60, 200, 4.95, 225, 5.35, 250, 5.75, 275, 6.10, 300, 6.45, 400, 7.80, 500, 9.00, 600, 10.00, 700, 11.00, 800, 11.90, 900, 12.90, 1000, 13.80,
      1250, 15.5, 1500, 17.5, 1750, 18.8, 2000, 20.5, 2250, 22, 2500, 23.5, 2750, 24.5, 3000, 26, 3500, 28, 4000, 30.5, 4500, 32.5, 5000, 34.5, 6000, 38, 7000, 41, 8000, 44, 9000, 47, 10000, 50],
    af: [10, 1.70, 12, 1.90, 14, 2.10, 16, 2.27, 18, 2.45, 20, 2.60, 25, 2.95, 30, 3.25, 35, 3.55, 40, 3.80, 50, 4.30, 60, 4.80, 70, 5.25, 80, 5.60, 90, 6.00, 100, 6.35,
      120, 7.15, 140, 7.50, 160, 8.00, 180, 8.50, 200, 9.00, 225, 9.50, 250, 10.0, 275, 10.5, 300, 11.0, 400, 12.7, 500, 14.0, 600, 15.1, 700, 16.3, 800, 17.3, 900, 18.2, 1000, 19.0,
      1250, 21, 1500, 23, 1750, 24.5, 2000, 26, 2250, 27.5, 2500, 28.5, 2750, 29.5, 3000, 30.5, 3500, 33, 4000, 35, 4500, 36.5, 5000, 37.5, 6000, 40.5, 7000, 44, 8000, 46, 9000, 48, 10000, 50],
    uc: [6, .30, 8, .40, 10, .50, 12, .60, 14, .67, 16, .75, 18, .82, 20, .89, 25, 1.05, 30, 1.18, 35, 1.35, 40, 1.45, 50, 1.65, 60, 1.90, 70, 2.10, 80, 2.25, 90, 2.45, 100, 2.60,
      120, 2.90, 140, 3.20, 160, 3.50, 180, 3.75, 200, 3.95, 225, 4.25, 250, 4.50, 275, 4.80, 300, 5.05, 400, 6.00, 500, 6.90, 600, 7.55, 700, 8.30, 800, 8.80, 900, 9.50, 1000, 10.0,
      1250, 11.3, 1500, 12.4, 1750, 13.6, 2000, 14.5, 2250, 15.4, 2500, 16.2, 2750, 17, 3000, 18, 3500, 19.5, 4000, 21, 4500, 22, 5000, 23.5, 6000, 25.5, 7000, 27.5, 8000, 29, 9000, 30.5, 10000, 32],
    uf: [10, 1.70, 12, 1.87, 14, 2.03, 16, 2.17, 18, 2.32, 20, 2.45, 25, 2.75, 30, 3.00, 35, 3.25, 40, 3.55, 50, 3.90, 60, 4.20, 70, 4.50, 80, 4.80, 90, 5.15, 100, 5.35,
      120, 5.80, 140, 6.20, 160, 6.60, 180, 7.10, 200, 7.45, 225, 7.80, 250, 8.10, 275, 8.40, 300, 8.70, 400, 9.80, 500, 10.8, 600, 11.6, 700, 12.4, 800, 13.0, 900, 13.7, 1000, 14.2,
      1250, 15.5, 1500, 16.5, 1750, 17.5, 2000, 18.5, 2250, 19.2, 2500, 20, 2750, 20.7, 3000, 21.4, 3500, 22.5, 4000, 24, 4500, 25, 5000, 26.2, 6000, 28, 7000, 29, 8000, 30, 9000, 31.5, 10000, 32]
  };
  function adInterp(t, x) {   // interpolazione lineare tra due righe; null se fuori tabella
    if (x < t[0] || x > t[t.length - 2]) return null;
    for (let i = 0; i < t.length - 2; i += 2) if (x <= t[i + 2]) return t[i + 1] + (t[i + 3] - t[i + 1]) * (x - t[i]) / (t[i + 2] - t[i]);
    return t[t.length - 1];
  }
  const adColF = () => (AD.fl === 'f' ? 2 : AD.fl === 'c' ? 3 : 4);
  function adListD() { return AD_ED[AD.ed][1].filter((a) => a[adColF()] !== null); }
  function adCalcD() {
    let uc = 0, cnt = 0, flus = false, qmin = 0, senzaQ = 0;
    adListD().forEach((a) => {
      const c = AD.nd[a[0]] || 0; if (!c) return;
      uc += c * a[adColF()]; cnt += c; if (a[6]) flus = true;
      if (a[5] !== null) qmin += c * a[5]; else senzaQ += c;
    });
    const tab = AD_Q[(AD.ed === 'u' ? 'u' : 'a') + (flus ? 'f' : 'c')];
    const qt = uc > 0 ? adInterp(tab, uc) : null;
    const sotto = uc > 0 && uc < tab[0], sopra = uc > tab[tab.length - 2];
    let q = 0;
    if (sotto) q = qmin; else if (qt !== null) q = qt;
    q += AD.cont;
    return { uc, cnt, flus, qmin, senzaQ, qt, q, sotto, sopra };
  }
  // primo tubo del materiale con diametro interno almeno uguale al minimo
  function adPipe(dimin) {
    const M = AD_MAT[AD.mat];
    for (let i = 0; i < M.c.length; i++) { const di = parseFloat(String(M.c[i][3]).replace(',', '.')); if (di >= dimin) return { c: M.c[i], di }; }
    return null;
  }
  const adDi = (qls, v) => Math.sqrt(4 * (qls / 1000) / (Math.PI * v)) * 1000;   // mm, da Q = A·v
  function adRowD(a) {
    const c = AD.nd[a[0]] || 0, u = a[adColF()];
    return '<div class="scRw' + (c ? ' on' : '') + '"><span><b>' + a[1] + '</b><small>' + adN(u, u % 1 ? 2 : 0) + ' UC</small></span><div class="scSt"><button type="button" data-adq="' + a[0] + '" data-adqd="-1" aria-label="Uno in meno: ' + a[1] + '"' + (c ? '' : ' disabled') + '>−</button><b>' + c + '</b><button type="button" data-adq="' + a[0] + '" data-adqd="1" aria-label="Uno in più: ' + a[1] + '">+</button></div></div>';
  }
  const adStp = (att, v, lab, min, max, sub) => '<div class="scRw on"><span><b>' + lab + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><div class="scSt"><button type="button" ' + att + '="-1" aria-label="Meno: ' + lab + '"' + (v <= min ? ' disabled' : '') + '>−</button><b>' + v + '</b><button type="button" ' + att + '="1" aria-label="Più: ' + lab + '"' + (v >= max ? ' disabled' : '') + '>+</button></div></div>';
  function adStepD(st) {
    let h = '';
    if (st === 'met') return null;
    if (st === 'ed') {
      h += psQ('Che tipo di edificio è?', 'La norma italiana dà numeri diversi per le case, per gli edifici aperti a più persone e per gli uffici.');
      h += '<div class="gdOpts">' + [['a', 'Abitazione', 'Casa o appartamento privato'], ['c', 'Edificio collettivo', 'Albergo, ospedale, scuola, caserma, palestra e centro sportivo: tanta gente che usa gli stessi apparecchi'], ['u', 'Ufficio', 'Uffici e simili: si usa meno acqua in contemporanea']]
        .map((x) => psOpt('data-aded="' + x[0] + '"', x[1], x[2], x[0] === AD.ed)).join('') + '</div>';
      h += psCos('adedc', 'Dove va una palestra?', 'Le tabelle della norma elencano i «centri sportivi» tra gli edifici collettivi: scegli «Edificio collettivo». Le docce di uno spogliatoio contano come docce di un edificio collettivo (4 unità di carico invece di 2).');
      return h;
    }
    if (st === 'fl') {
      h += psQ('Di quale acqua parli?', 'Le unità di carico sono diverse per l’acqua fredda e per quella calda.');
      h += '<div class="gdOpts">' + [['f', 'Acqua fredda', 'Il tubo che porta l’acqua dal contatore ai rubinetti'], ['c', 'Acqua calda sanitaria (ACS)', 'Il tubo che esce dal bollitore o dallo scambiatore. Poi ti chiedo del ricircolo'], ['t', 'Tubo a monte del produttore di acqua calda', 'Il tubo che porta l’acqua fredda al bollitore: deve bastare per fredda e calda insieme']]
        .map((x) => psOpt('data-adfl="' + x[0] + '"', x[1], x[2], x[0] === AD.fl)).join('') + '</div>';
      h += psCos('adflc', 'Perché tre scelte?', 'Un rubinetto con miscelatore prende acqua fredda e calda insieme. Il tubo dell’acqua fredda serve la parte fredda, quello dell’acqua calda la parte calda. Il tubo che alimenta il bollitore deve invece portare tutta l’acqua che serve alle due reti: per questo la norma ha una terza colonna, il «totale».');
      return h;
    }
    if (st === 'app') {
      const r = adCalcD(), L = adListD(), RARI = ['i38', 'i12', 'i34', 'i1', 'vuc', 'vuf', 'lpa', 'lpi', 'lac', 'lcl', 'bev', 'dem', 'orv', 'orf', 'lvc', 'pil', 'lvg'];
      h += psQ('Quali apparecchi servono da questo tratto?', 'Conta tutti i rubinetti che prendono ' + (AD.fl === 'c' ? 'acqua calda' : AD.fl === 't' ? 'acqua da questo tubo (fredda e calda)' : 'acqua fredda') + ' da questo tratto e da quelli più a valle. Tocca + per aggiungerne uno.');
      h += '<div class="sCard scApp">' + L.filter((a) => RARI.indexOf(a[0]) < 0).map(adRowD).join('') + '</div>';
      const rari = L.filter((a) => RARI.indexOf(a[0]) >= 0);
      if (rari.length) h += '<details class="psCos" data-k="adrd"' + (rari.some((a) => AD.nd[a[0]] > 0) ? ' open' : '') + '><summary>Altri apparecchi</summary><div class="scApp">' + rari.map(adRowD).join('') + '</div></details>';
      h += '<p class="psCnt">' + (r.cnt ? 'Hai contato ' + r.cnt + (r.cnt === 1 ? ' apparecchio' : ' apparecchi') + ' · ' + adN(r.uc, 2) + ' unità di carico.' : 'Ancora nessun apparecchio.') + '</p>';
      h += psCos('adud', 'Cos’è l’unità di carico (UC)?', 'Un numero che dice quanta acqua chiede un apparecchio. Qui è diverso da quello del metodo semplificato: la norma italiana dà valori più alti per un WC (3 invece di 1) e dà numeri diversi tra casa ed edifici pubblici. La somma si trasforma poi in litri al secondo con la tabella della norma, che tiene conto che i rubinetti non sono tutti aperti insieme.');
      h += psCos('adfx', 'Cassetta o flussometro?', 'Il WC con flussometro (o passo rapido) chiede molta più acqua in pochi secondi. Se ne conti anche solo uno, l’app usa la tabella dei flussometri, che dà portate più alte.');
      return h;
    }
    if (st === 'cont') {
      h += psQ('Ci sono usi continui di acqua?', 'Sono usi che restano aperti a lungo, senza fermarsi: per esempio l’irrigazione del giardino, il riempimento di una vasca, il raffreddamento di una macchina. Gli apparecchi normali (lavabo, WC, doccia) si aprono ogni tanto e non tutti insieme: per questo il calcolo ne conta solo una parte. Un uso continuo invece va contato per intero.');
      h += '<div class="sCard">' + adStp('data-adc', adN(AD.cont, 1) + ' l/s', 'Portata continua', 0, 50, 'È l’acqua che l’uso continuo prende, in litri al secondo. Si somma a quella degli apparecchi. Lascia 0 se non ce n’è') + '</div>';
      h += '<details class="psCos" data-k="adcv"><summary>Che valore metto?</summary><div>' +
        '<p><b>Meglio il dato di targa.</b> Per una macchina (raffreddamento, lavaggio, caldaia di processo) usa la portata scritta sulla scheda tecnica o chiedila al fornitore. Per l’irrigazione, quella dell’impianto: somma gli irrigatori che lavorano nello stesso momento.</p>' +
        '<p><b>Per fare un conto.</b> 1 l/s sono 3,6 m³ all’ora, cioè 60 litri al minuto. Se hai il dato in litri al minuto, dividilo per 60; se è in m³/h, dividilo per 3,6.</p>' +
        '<p><b>Valori guida.</b> Rubinetto da giardino da 1/2 pollice aperto: 0,4 l/s (è il valore minimo che la UNI 9182 dà per questo apparecchio). Rubinetto da 3/4 di pollice: più alto, ma il valore non è nell’app, chiedilo al fornitore. Irrigatori e altri usi: nessun valore standard, ti servono i dati dell’impianto.</p>' +
        '<p class="sNota">Valori da riscontrare sulla norma originale. Se non c’è un uso continuo, lascia 0.</p></div></details>';
      return h;
    }
    if (st === 'tr') {
      h += psQ('Che tipo di tubo è?', 'La norma fissa una velocità massima dell’acqua, per evitare rumori e colpi d’ariete.');
      h += '<div class="gdOpts">' + [['d', 'Distribuzione, colonna o tubo al piano', 'Tubi che servono più apparecchi · velocità massima 2 m/s'], ['a', 'Solo l’ultimo pezzo verso un apparecchio', 'Il tubo corto che porta l’acqua a un solo rubinetto · velocità massima 4 m/s']]
        .map((x) => psOpt('data-adtr="' + x[0] + '"', x[1], x[2], x[0] === AD.tr)).join('') + '</div>';
      h += psCos('adtc', 'Perché una velocità massima?', 'Se l’acqua corre troppo nel tubo fa rumore e, quando si chiude un rubinetto di colpo, dà il «colpo d’ariete». Con la portata e la velocità massima si calcola il diametro minimo del tubo.');
      return h;
    }
    if (st === 'ric') {
      const R = AD.rc, A = R.t < 30 && R.l < 20;
      h += psQ('Il ricircolo dell’acqua calda', 'Un tubo che fa tornare l’acqua calda al bollitore perché non resti ferma: serve a avere acqua calda entro 30 secondi.');
      h += '<div class="sCard">' + adStp('data-adr="t"  data-add2', R.t, 'Lunghezza di tutti i tubi di acqua calda', 1, 500, 'In metri, ricircolo escluso') +
        adStp('data-adr="l" data-add2', R.l, 'Tratto di ricircolo più lungo', 1, 300, 'In metri') +
        adStp('data-adr="k" data-add2', R.k, 'Di questi, in centrale termica', 0, 500, 'In metri; il resto è in cavedio') + '</div>';
      h += '<div class="sCard"><p class="sNota"><b>Quando non serve:</b> se si consuma acqua calda di continuo (pause non oltre 15 minuti); negli impianti autonomi di casa o ufficio con produzione istantanea sotto 35 kW senza serbatoio; con un serbatoio fino a 100 litri o con serbatoio che tiene da solo la temperatura; nel tratto al piano di un impianto centralizzato se l’acqua contenuta nei tubi, fino a ogni rubinetto, non supera 3 litri (più 10%).</p></div>';
      if (A) h += '<div class="sCard psRis"><p class="sNota"><b>Procedura breve.</b> I tubi di acqua calda sono meno di 30 m e il tratto di ricircolo più lungo è meno di 20 m: basta ricircolo con tubi di diametro interno almeno 10 mm e una pompa DN 15 da almeno 200 l/h con 10 kPa (10000 Pa) di prevalenza.</p></div>';
      else {
        const vp = (R.k * 11 + Math.max(0, R.t - R.k) * 7) / (1 * 1.163 * 2);
        h += '<div class="sCard psRis"><p class="sNota"><b>Procedura dettagliata.</b> La portata della pompa copre le perdite di calore dei tubi, con un salto di 2 °C tra uscita del bollitore e punto più lontano. Si calcolano 11 W/m per i tubi in centrale termica e 7 W/m in cavedio.</p>' +
          '<div class="sKv"><span>Portata della pompa di ricircolo</span><b>' + adN(vp, 0) + ' l/h</b></div>' +
          '<div class="sKv"><span>Diametro interno vicino alla pompa (0,5 m/s)</span><b>' + adN(Math.max(10, adDi(vp / 3600, 0.5)), 1) + ' mm</b></div>' +
          '<div class="sKv"><span>Diametro interno nei tratti lontani (0,3 m/s)</span><b>' + adN(Math.max(10, adDi(vp / 3600, 0.3)), 1) + ' mm</b></div>' +
          '<p class="sNota">Il diametro non scende mai sotto 10 mm. La portata va poi divisa tra le diramazioni in proporzione alle loro perdite di calore (qui calcolo solo il totale).</p></div>';
      }
      h += psCos('adrc', 'Come si calcola?', 'Portata pompa in l/h = (lunghezza in centrale × 11 W/m + lunghezza in cavedio × 7 W/m) ÷ (1 kg/l × 1,163 Wh/kg·K × 2 K). Vale per impianti con ricircolo; velocità consigliate da 0,2 a 0,5 m/s, fino a 1 m/s con pompe ad alta prevalenza.');
      return h;
    }
    return null;
  }
  function adRisD() {
    const r = adCalcD(), M = AD_MAT[AD.mat], v = AD.tr === 'a' ? 4 : 2;
    if (!r.cnt) return psQ('Manca qualcosa', 'Torna indietro e aggiungi almeno un apparecchio.');
    let h = psQ('Ecco il risultato', 'Portata e tubo per questo tratto con il metodo dettagliato della UNI 9182.');
    if (r.sopra) return h + '<div class="sCard psRis"><p class="sNota">Oltre 10000 unità di carico: fuori dalla tabella della norma.</p></div>';
    const di = adDi(r.q, v), pk = adPipe(di);
    h += '<div class="pgBig pgBox"><span>Portata di progetto</span><b>' + adN(r.q, 2) + ' <small>l/s</small></b><span>' + adN(r.uc, 2) + ' UC · ' + AD_ED[AD.ed][0] + ' · ' + (AD.fl === 'f' ? 'acqua fredda' : AD.fl === 'c' ? 'acqua calda' : 'fredda e calda insieme') + '</span>' +
      (pk ? '<span class="pgBoxQ">Tubo <b>' + pk.c[2] + ' mm</b></span>' : '') + '</div><div class="sCard psRis">' +
      '<div class="sKv"><span>Diametro interno minimo (a ' + v + ' m/s)</span><b>' + adN(di, 1) + ' mm</b></div>' +
      (pk ? '<div class="sKv"><span>Primo tubo in ' + M.n.toLowerCase() + ' che lo regge</span><b>' + pk.c[2] + '</b></div><div class="sKv"><span>Diametro interno di quel tubo</span><b>' + pk.c[3] + ' mm</b></div><div class="sKv"><span>Velocità reale</span><b>' + adN(r.q / 1000 / (Math.PI * Math.pow(pk.di / 1000, 2) / 4), 2) + ' m/s</b></div>'
        : '<p class="sNota">Nessun tubo di questa tabella ha un diametro interno così grande. Scegli un altro materiale o dividi la rete.</p>') + '</div>';
    if (r.sotto) h += '<p class="sNota"><b>Pochi apparecchi.</b> La tabella della norma parte da ' + AD_Q[(AD.ed === 'u' ? 'u' : 'a') + (r.flus ? 'f' : 'c')][0] + ' unità di carico. Sotto quel valore ho usato la somma delle portate minime degli apparecchi (' + adN(r.qmin, 2) + ' l/s), cioè come se fossero aperti tutti insieme: è una mia scelta prudente, non un valore della norma.' + (r.senzaQ ? ' Per ' + r.senzaQ + (r.senzaQ === 1 ? ' apparecchio' : ' apparecchi') + ' la norma non dà la portata minima e non li ho contati.' : '') + '</p>';
    h += adTabQ(r);
    h += '<p class="psSub">Regole da rispettare</p><div class="sCard"><div class="sKv"><span>Velocità massima di questo tratto</span><b>' + v + ' m/s</b></div>' +
      '<div class="sKv"><span>Pressione in flusso al rubinetto più sfavorito</span><b>almeno 100 kPa</b></div><div class="sKv"><span>Pressione a rubinetto chiuso</span><b>al massimo 500 kPa</b></div>' +
      '<p class="sNota">Le perdite di carico (cadute di pressione lungo il tubo, con la quota e la temperatura dell’acqua) si verificano con il metodo «Perdite di carico e pressione» (primo passo, «Metodo»). Se la pressione non basta, si ingrandiscono i tubi o si aggiunge un sistema di sopraelevazione.</p></div>';
    h += '<details class="psCos" data-k="adcd"><summary>Come l’ho calcolato</summary><div>' +
      adListD().filter((a) => AD.nd[a[0]] > 0).map((a) => '<div class="sKv"><span>' + AD.nd[a[0]] + ' × ' + a[1] + ' (' + adN(a[adColF()], 2) + ' UC)</span><b>' + adN(AD.nd[a[0]] * a[adColF()], 2) + ' UC</b></div>').join('') +
      '<div class="sKv"><span>Somma UC</span><b>' + adN(r.uc, 2) + '</b></div>' +
      '<div class="sKv"><span>Portata dalla tabella (' + (AD.ed === 'u' ? 'uffici' : 'abitazioni e collettivi') + ', WC ' + (r.flus ? 'con flussometro' : 'a cassetta') + ')</span><b>' + (r.qt !== null ? adN(r.qt, 2) + ' l/s' : 'sotto tabella') + '</b></div>' +
      (AD.cont ? '<div class="sKv"><span>Più portata continua</span><b>' + adN(AD.cont, 1) + ' l/s</b></div>' : '') +
      '<p>Tra due righe della tabella si interpola. Il diametro interno minimo viene da Q = A × v, con v la velocità massima ammessa; poi si prende il primo tubo del materiale scelto con diametro interno almeno uguale. I diametri interni dei tubi in commercio cambiano da un produttore all’altro: per il progetto usa quello del fabbricante.</p></div></details>';
    h += '<details class="psCos" data-k="adfd"><summary>Da dove vengono i numeri</summary><div>' + adFontiD() + '</div></details>';
    return h;
  }
  function adFontiD() {
    return '<p class="sNota"><b>Norma.</b> UNI 9182, metodo dettagliato: unità di carico per apparecchio (abitazioni ed edifici collettivi), portate per unità di carico (tabelle per cassetta e flussometro, edifici abitativi e collettivi, uffici), portate minime, velocità massime come nella UNI EN 806-3 (2 e 4 m/s), ricircolo dell’acqua calda (procedura breve e dettagliata).</p>' +
      '<p class="sNota"><b>Da dove vengono i valori.</b> Tutti dalla tesi del Politecnico di Torino già citata (tabelle 3.2.1-3.2.5, paragrafo 3.3), letta il 12/12/2026: da <b>riscontrare sulla norma originale</b>. Un controllo: l’esempio della tesi (279 unità di carico con cassetta) dà circa 6 l/s e la tabella dà 6,1-6,45 l/s tra 275 e 300 UC. Il passaggio a 120 UC della tabella dei flussometri (7,15 l/s) mi sembra alto rispetto ai valori vicini: da verificare. Per gli uffici ho usato le unità di carico degli edifici collettivi: la tesi non dice esplicitamente quale tabella vale.</p>' +
      '<p class="sNota"><b>Cosa manca.</b> Ripartizione della portata di ricircolo tra le diramazioni, sopraelevazione dimensionata, WC e rubinetti con portate diverse dal fabbricante, acciaio inox, PE-X, PB e PVC-C.</p>';
  }
  /* ---------- v89: perdite di carico, pressione al rubinetto più sfavorito, pompa di ricircolo ----------
     Fonti pubbliche (Caleffi: formule, viscosità, rugosità, coefficienti ξ; tesi Politecnico di Torino §4.2; cataloghi di contatori e riduttori): da riscontrare sulla norma e sui cataloghi. */
  const AD_G = 9.81;
  // rugosità assoluta ε in mm per materiale (Caleffi: classe bassa 0,001-0,007 per rame, multistrato, plastica; classe media 0,020-0,090 per zincato)
  const AD_EPS = { pex: 0.007, cu: 0.007, pp: 0.007, zn: 0.03 };
  // coefficienti ξ per fascia di diametro interno (Caleffi, quaderno 1, tab. 1a e 1b): [8-16, 18-28, 30-54, >54]
  const AD_XI = { cv: [1.5, 1.0, 0.5, 0.4], t: [1, 1, 1, 1], vs: [0.2, 0.2, 0.1, 0.1], vr: [3, 2, 1, 1] };
  const AD_CO = { 15: 2.5, 20: 4, 25: 6.3 };   // portata permanente Q3 in m³/h dei contatori (catalogo Integra)
  const AD_P = { pf: 'f', pa: 300, dz: 6, tr: [{ l: 10, q: 0.5, di: 16, cv: 2, t: 1, vs: 1, vr: 0 }], co: { dn: 15, dp: 63 }, rd: { on: 0, tar: 300, dp: 50 }, lr: 30 };
  try {
    const s = JSON.parse(localStorage.getItem('orientis.adduzioneBozza') || 'null');
    if (s && s.p && typeof s.p === 'object') {
      const p = s.p, num = (x, a, b, d) => (typeof x === 'number' && x >= a && x <= b ? x : d);
      if (p.pf === 'c') AD_P.pf = 'c';
      AD_P.pa = num(p.pa, 100, 1000, AD_P.pa); AD_P.dz = num(p.dz, 0, 60, AD_P.dz); AD_P.lr = num(p.lr, 5, 300, AD_P.lr);
      if (Array.isArray(p.tr) && p.tr.length && p.tr.length <= 8) AD_P.tr = p.tr.map((t) => ({ l: num(t.l, 1, 200, 10), q: num(t.q, 0.05, 20, 0.5), di: num(t.di, 5, 200, 16), cv: num(t.cv, 0, 30, 0), t: num(t.t, 0, 30, 0), vs: num(t.vs, 0, 30, 0), vr: num(t.vr, 0, 30, 0) }));
      if (p.co) { AD_P.co.dn = AD_CO[p.co.dn] ? p.co.dn : (p.co.dn === 0 ? 0 : 15); AD_P.co.dp = num(p.co.dp, 10, 100, 63); }
      if (p.rd) { AD_P.rd.on = p.rd.on ? 1 : 0; AD_P.rd.tar = num(p.rd.tar, 100, 600, 300); AD_P.rd.dp = num(p.rd.dp, 10, 150, 50); }
    }
  } catch (e) {}
  // viscosità cinematica dell'acqua in m²/s (formula Caleffi; a 20 °C dà 1,015 mm²/s come la tabella)
  const adNu = (t) => (1.67952 - 0.042328 * t + 0.000499 * t * t - 0.00000214 * t * t * t) * 1e-6;
  function adLam(re, e, d) {   // fattore di attrito: laminare 64/Re sotto 2000, altrimenti Colebrook per iterazione
    if (re < 2000) return 64 / re;
    let l = 0.02;
    for (let i = 0; i < 60; i++) l = Math.pow(-2 * Math.log10(e / (3.7 * d) + 2.51 / (re * Math.sqrt(l))), -2);
    return l;
  }
  const adFascia = (di) => (di < 17 ? 0 : di < 29 ? 1 : di < 55 ? 2 : 3);
  function adListDi() {   // diametri interni del materiale scelto, dal più piccolo
    const seen = {}, out = [];
    AD_MAT[AD.mat].c.forEach((c) => { const d = parseFloat(String(c[3]).replace(',', '.')); if (!seen[d]) { seen[d] = 1; out.push(d); } });
    return out.sort((a, b) => a - b);
  }
  function adPTr(t, di) {   // perdite di un tratto
    const d = di / 1000, q = t.q / 1000, v = q / (Math.PI * d * d / 4), tc = AD_P.pf === 'c' ? 50 : 15, nu = adNu(tc);
    const re = v * d / nu, lam = adLam(re, AD_EPS[AD.mat] / 1000, d), J = lam * v * v / (2 * AD_G * d), hd = J * t.l;
    const f = adFascia(di), xi = t.cv * AD_XI.cv[f] + t.t * AD_XI.t[f] + t.vs * AD_XI.vs[f] + t.vr * AD_XI.vr[f], hc = xi * v * v / (2 * AD_G);
    return { v, re, lam, J, hd, xi, hc, di };
  }
  function adPCalc(bump) {
    const L = adListDi(), P = AD_P;
    const tr = P.tr.map((t) => {
      let di = t.di;
      if (bump) { const nx = L.filter((x) => x > di + 0.01)[0]; if (nx) di = nx; }
      return adPTr(t, di);
    });
    const qmax = Math.max.apply(null, P.tr.map((t) => t.q));
    const dpc = P.co.dn ? P.co.dp * Math.pow(qmax / (AD_CO[P.co.dn] / 3.6), 2) : 0;
    const pin = P.pa - dpc;
    const pset = P.rd.on ? Math.min(pin, P.rd.tar) : pin;
    const pflow = pset - (P.rd.on ? P.rd.dp : 0);
    const h = tr.reduce((s, x) => s + x.hd + x.hc, 0), hd = tr.reduce((s, x) => s + x.hd, 0), hc = tr.reduce((s, x) => s + x.hc, 0);
    const pres = pflow - AD_G * P.dz - AD_G * h;
    return { tr, dpc, pin, pset, pflow, h, hd, hc, pres, pstat: pset, qmax, cmax: P.co.dn ? 1.25 * AD_CO[P.co.dn] / 3.6 : 0, cav: P.rd.on && P.pa / P.rd.tar > 3 };
  }
  function adPEsito() {
    const r = adPCalc(false);
    if (r.pres >= 100 && r.pstat <= 500) return { k: 'ok', r };
    if (r.pres >= 100) return { k: 'stat', r };
    const b = adPCalc(true);
    if (b.pres >= 100 && b.pstat <= 500) return { k: 'grosso', r, b };
    return { k: 'auto', r, b, hm: (100 - r.pres) / AD_G };
  }
  const adPst = (attr, vTx, lab, sub, dm, dp) => '<div class="scRw on"><span><b>' + lab + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><div class="scSt"><button type="button" ' + attr + ' data-ppd="-1" aria-label="Meno: ' + lab + '"' + (dm ? ' disabled' : '') + '>−</button><b>' + vTx + '</b><button type="button" ' + attr + ' data-ppd="1" aria-label="Più: ' + lab + '"' + (dp ? ' disabled' : '') + '>+</button></div></div>';
  const adPSteps = () => ['cosa', 'met', 'pw', 'mat', 'pt', 'pd'].concat(AD_P.pf === 'c' ? ['pr'] : [], ['ris']);
  function adStepP(st) {
    const P = AD_P;
    let h = '';
    if (st === 'cosa') {
      h += psQ('La pressione arriva al rubinetto?', 'Controllo che l’acqua arrivi al rubinetto più lontano con abbastanza pressione, dopo le perdite lungo il tubo, i raccordi, il contatore e il riduttore.');
      h += '<div class="sCard"><p class="sNota">Il tubo e i raccordi frenano l’acqua: più è lungo, stretto e veloce il flusso, più pressione si perde. La norma vuole almeno <b>100 kPa</b> (1 bar) al rubinetto più sfavorito mentre scorre l’acqua e non più di <b>500 kPa</b> a rubinetto chiuso.</p>' +
        '<p class="sNota">Servono la pressione della rete, il dislivello fino al rubinetto più alto e lontano, e i tratti del percorso con lunghezza, portata e diametro. Per i tratti puoi usare la portata già calcolata dal metodo dettagliato.</p></div>';
      h += psCos('adpm', 'Come funziona in breve', 'Si parte dalla pressione che c’è all’ingresso. Si toglie quella persa nel contatore e nel riduttore, quella che serve per salire in quota (circa 10 kPa per ogni metro) e quella persa nei tratti di tubo. Quello che resta deve essere almeno 100 kPa. Se non basta, prima si prova a ingrandire i tubi; se non basta ancora, serve un’autoclave (gruppo di pressione).');
      return h;
    }
    if (st === 'pw') {
      h += psQ('Acqua e pressione', 'L’acqua calda è meno «appiccicosa» di quella fredda, quindi scorre con meno perdite di quanto si pensi, ma i numeri cambiano.');
      h += '<div class="gdOpts">' + [['f', 'Acqua fredda', 'Calcolo con l’acqua a 15 °C'], ['c', 'Acqua calda sanitaria', 'Calcolo con l’acqua a 50 °C. Poi ti chiedo del ricircolo']].map((x) => psOpt('data-pw="' + x[0] + '"', x[1], x[2], x[0] === P.pf)).join('') + '</div>';
      h += '<div class="sCard">' + adPst('data-ppf="pa"', P.pa + ' kPa', 'Pressione della rete', 'Quella all’ingresso, prima del contatore. 100 kPa = 1 bar', P.pa <= 100, P.pa >= 1000) +
        adPst('data-ppf="dz"', P.dz + ' m', 'Dislivello al rubinetto più sfavorito', 'Di quanto sale il tubo dall’ingresso al rubinetto più alto e lontano', P.dz <= 0, P.dz >= 60) + '</div>';
      h += psCos('adpp', 'Come trovo la pressione della rete?', 'Chiedila al gestore dell’acquedotto, oppure misurala con un manometro attaccato a un rubinetto vicino al contatore. In molte zone è tra 200 e 500 kPa: un dato vero vale più di una stima.');
      h += psCos('adpz', 'Perché il dislivello?', 'Per spingere l’acqua in alto serve pressione: circa 10 kPa (0,1 bar) per ogni metro di salita. Un rubinetto al terzo piano, 9 metri sopra l’ingresso, «costa» circa 90 kPa.');
      return h;
    }
    if (st === 'pt') {
      const calc = adCalcD(), have = calc.cnt > 0 && !calc.sopra && calc.q > 0;
      const L = adListDi();
      h += psQ('I tratti del percorso', 'Prendi il percorso più lungo e sfavorito, dall’ingresso al rubinetto più lontano, e dividilo in tratti. Un tratto ha la stessa portata e lo stesso diametro dall’inizio alla fine.');
      h += '<div class="sCard">' + adSchemaP() + '</div>';
      P.tr.forEach((t, i) => {
        const ix = L.findIndex((x) => Math.abs(x - t.di) < 0.01), dm = ix <= 0, dpl = ix >= L.length - 1 || ix < 0;
        h += '<p class="psSub">Tratto ' + (i + 1) + '</p><div class="sCard">' +
          adPst('data-pt="' + i + '" data-ptf="l"', t.l + ' m', 'Lunghezza', '', t.l <= 1, t.l >= 200) +
          adPst('data-pt="' + i + '" data-ptf="q"', adN(t.q, 2) + ' l/s', 'Portata', '', t.q <= 0.05, t.q >= 20) +
          adPst('data-pt="' + i + '" data-ptf="di"', adN(t.di, 1) + ' mm', 'Diametro interno', 'Del tubo scelto (' + AD_MAT[AD.mat].n.toLowerCase() + ')', dm, dpl) +
          adPst('data-pt="' + i + '" data-ptf="cv"', t.cv, 'Curve a 90°', 'Quante ne conti in questo tratto', t.cv <= 0, t.cv >= 30) +
          adPst('data-pt="' + i + '" data-ptf="t"', t.t, 'Derivazioni a T', 'Dove una diramazione si stacca dal tratto', t.t <= 0, t.t >= 30) +
          adPst('data-pt="' + i + '" data-ptf="vs"', t.vs, 'Valvole a sfera', 'Passaggio totale, aperte', t.vs <= 0, t.vs >= 30) +
          adPst('data-pt="' + i + '" data-ptf="vr"', t.vr, 'Valvole di ritegno', '', t.vr <= 0, t.vr >= 30) +
          (have ? '<button type="button" class="sBtn" data-ptq="' + i + '">Usa la portata calcolata (' + adN(calc.q, 2) + ' l/s)</button>' : '') +
          '<button type="button" class="sBtn" data-ptdi="' + i + '">Proponi il diametro (2 m/s)</button></div>';
      });
      h += '<div class="sCard">' + (P.tr.length < 8 ? '<button type="button" class="sBtn" data-ptadd="1">Aggiungi un tratto</button>' : '') + (P.tr.length > 1 ? '<button type="button" class="sBtn" data-ptdel="1">Togli l’ultimo tratto</button>' : '') + '</div>';
      h += psCos('adpq', 'Da dove prendo la portata?', 'Dal calcolo del metodo dettagliato (UNI 9182), che trova la portata di progetto di un tratto a partire dagli apparecchi: se l’hai già fatto, trovi qui il tasto per usarla. Altrimenti scrivila tu. Più si va verso il contatore, più apparecchi servono e più alta è la portata.');
      h += psCos('adpr', 'Come conto curve e valvole?', 'Conta quelle che vedi sul disegno del tratto. Ogni curva, T o valvola frena un po’ l’acqua: la norma non le calcola una per una, ma le tabelle dei costruttori danno per ciascuna un coefficiente (ξ, «csi»). Per i raccordi a pressare e a saldare il coefficiente reale è dato dal fabbricante.');
      return h;
    }
    if (st === 'pd') {
      h += psQ('Contatore e riduttore di pressione', 'Anche loro frenano l’acqua. Il dato esatto sta nella scheda del modello che hai: qui ti propongo valori tipici.');
      h += '<div class="gdOpts">' + [[0, 'Nessun contatore nel percorso', 'Per esempio se il contatore è già prima del punto di pressione che hai misurato'], [15, 'Contatore DN 15', 'Portata permanente 2,5 m³/h: il più comune nelle case'], [20, 'Contatore DN 20', 'Portata permanente 4 m³/h'], [25, 'Contatore DN 25', 'Portata permanente 6,3 m³/h']].map((x) => psOpt('data-pco="' + x[0] + '"', x[1], x[2], x[0] === P.co.dn)).join('') + '</div>';
      if (P.co.dn) h += '<div class="sCard">' + adPst('data-ppf="cdp"', P.co.dp + ' kPa', 'Perdita del contatore alla portata permanente', 'I contatori hanno di solito al massimo 63 kPa (0,63 bar); alcuni modelli 25 o 40 kPa', P.co.dp <= 10, P.co.dp >= 100) + '</div>';
      h += '<div class="gdOpts">' + [[0, 'Senza riduttore di pressione', ''], [1, 'Con riduttore di pressione', 'Abbassa e stabilizza la pressione: serve se quella della rete è alta']].map((x) => psOpt('data-prd="' + x[0] + '"', x[1], x[2], x[0] === P.rd.on)).join('') + '</div>';
      if (P.rd.on) h += '<div class="sCard">' + adPst('data-ppf="rtar"', P.rd.tar + ' kPa', 'Pressione a cui è tarato', 'Quella che vuoi avere a valle quando l’acqua non scorre', P.rd.tar <= 100, P.rd.tar >= 600) +
        adPst('data-ppf="rdp"', P.rd.dp + ' kPa', 'Perdita con l’acqua che scorre', 'Un riduttore da 3/4" con circa 0,55 l/s perde circa 55 kPa (0,55 bar): guarda la tua scheda', P.rd.dp <= 10, P.rd.dp >= 150) + '</div>';
      h += psCos('adpc', 'Perché il riduttore si «abbassa» quando apro?', 'Un riduttore è regolato per una pressione a rubinetto chiuso. Quando l’acqua scorre, la pressione a valle scende un po’ sotto il valore regolato: è la perdita che inserisci qui.');
      return h;
    }
    if (st === 'pr') {
      const R = AD.rc, vp = (R.k * 11 + Math.max(0, R.t - R.k) * 7) / (1 * 1.163 * 2), brev = R.t < 30 && R.l < 20;
      h += psQ('La pompa di ricircolo', 'Per calcolare la prevalenza (la «spinta» della pompa) serve la lunghezza del circuito più lungo: dal bollitore al punto più lontano e ritorno.');
      h += '<div class="sCard">' + adPst('data-ppf="lr"', P.lr + ' m', 'Circuito di ricircolo più lungo', 'Tubo di andata e tubo di ritorno insieme', P.lr <= 5, P.lr >= 300) + '</div>';
      const a = 1.2 * P.lr * 0.02, b = 1.4 * P.lr * 0.02;
      h += '<div class="sCard psRis"><div class="sKv"><span>Prevalenza della pompa</span><b>' + adN(a, 2) + ' – ' + adN(b, 2) + ' m</b></div><div class="sKv"><span>In kPa</span><b>' + adN(a * AD_G, 1) + ' – ' + adN(b * AD_G, 1) + ' kPa</b></div>' +
        '<div class="sKv"><span>Portata della pompa</span><b>' + (brev ? 'almeno 200 l/h' : adN(vp, 0) + ' l/h') + '</b></div>' +
        '<p class="sNota">' + (brev ? 'Con tubi di acqua calda sotto i 30 m e ricircolo più lungo sotto i 20 m la norma ammette la procedura breve (pompa DN 15, almeno 200 l/h con 10 kPa).' : 'La portata viene dai dati del ricircolo del metodo dettagliato (lunghezze: ' + R.t + ' m di tubi, ' + R.k + ' m in centrale termica). Se non li hai ancora inseriti, torna a quel metodo e compilali.') + '</p></div>';
      h += psCos('adpl', 'Come si calcola la prevalenza?', 'Si assume che il tubo perda 20 mm di colonna d’acqua per ogni metro (r = 20 mm/m). Si moltiplica per la lunghezza del circuito e si aggiunge il 20-40% per curve, valvole e raccordi: prevalenza = da 1,2 a 1,4 × lunghezza × 0,02 m. Per la pompa la portata è quella che copre le perdite di calore dei tubi.');
      return h;
    }
    return null;
  }
  function adRisP() {
    const e = adPEsito(), r = e.r, P = AD_P;
    const tit = { ok: 'La pressione basta', stat: 'Pressione troppo alta a rubinetto chiuso', grosso: 'Ingrandisci il tubo', auto: 'Serve un’autoclave' }[e.k];
    let h = psQ(tit, 'Pressione al rubinetto più sfavorito, mentre l’acqua scorre.');
    h += '<div class="pgBig pgBox"><span>Pressione rimasta al rubinetto</span><b>' + adN(r.pres, 0) + ' <small>kPa</small></b><span>' + (r.pres >= 100 ? 'almeno 100 kPa: va bene' : 'sotto i 100 kPa richiesti') + '</span></div>';
    if (e.k === 'grosso') h += '<div class="sCard psRis"><p class="sNota"><b>Cosa fare:</b> passa a un diametro più grande in tutti i tratti. Con un diametro in più per ogni tratto la pressione rimasta sale a <b>' + adN(e.b.pres, 0) + ' kPa</b>. Prova e riguarda il risultato.</p></div>';
    if (e.k === 'auto') h += '<div class="sCard psRis"><p class="sNota"><b>Cosa fare:</b> anche con un diametro più grande resterebbe sotto soglia (' + adN(e.b.pres, 0) + ' kPa): la rete non basta. Serve un gruppo di pressione con una prevalenza di almeno <b>' + adN(100 - r.pres, 0) + ' kPa</b> (circa ' + adN(e.hm, 1) + ' m). Oppure si può ridurre il dislivello o le perdite.</p></div>';
    if (e.k === 'stat') h += '<div class="sCard psRis"><p class="sNota"><b>Cosa fare:</b> a rubinetto chiuso la pressione sale a ' + adN(r.pstat, 0) + ' kPa, oltre i 500 kPa. Metti un riduttore di pressione, tarato a 300-400 kPa.</p></div>';
    if (P.rd.on && r.pstat > 500) h += '<p class="sNota">Anche con il riduttore la pressione statica supera i 500 kPa: abbassa la taratura.</p>';
    if (r.cmax && r.qmax > r.cmax) h += '<p class="sNota"><b>Il contatore è troppo piccolo.</b> Il contatore DN ' + P.co.dn + ' regge al massimo ' + adN(r.cmax, 2) + ' l/s (1,25 volte la portata permanente) e qui passano ' + adN(r.qmax, 2) + ' l/s: la perdita calcolata (' + adN(r.dpc, 0) + ' kPa) è solo indicativa. Scegli un contatore più grande.</p>';
    if (r.cav) h += '<p class="sNota"><b>Attenzione al riduttore.</b> Il rapporto tra pressione a monte e a valle supera 3 a 1: c’è rischio di rumore e di cavitazione. Il costruttore consiglia 2 a 1, mai oltre 3 a 1; con una riduzione così forte si usa un riduttore a due stadi.</p>';
    h += '<p class="psSub">Il bilancio della pressione</p><div class="sCard psRis">' +
      '<div class="sKv"><span>Pressione della rete</span><b>' + P.pa + ' kPa</b></div>' +
      (P.co.dn ? '<div class="sKv"><span>Perdita nel contatore</span><b>− ' + adN(r.dpc, 1) + ' kPa</b></div>' : '') +
      (P.rd.on ? '<div class="sKv"><span>Pressione dopo il riduttore (a rubinetto chiuso)</span><b>' + adN(r.pset, 0) + ' kPa</b></div><div class="sKv"><span>Perdita nel riduttore con l’acqua che scorre</span><b>− ' + adN(P.rd.dp, 0) + ' kPa</b></div>' : '') +
      '<div class="sKv"><span>Salita di ' + P.dz + ' m</span><b>− ' + adN(AD_G * P.dz, 1) + ' kPa</b></div>' +
      '<div class="sKv"><span>Perdite lungo il tubo (continue)</span><b>− ' + adN(AD_G * r.hd, 1) + ' kPa</b></div>' +
      '<div class="sKv"><span>Perdite nei raccordi e valvole (localizzate)</span><b>− ' + adN(AD_G * r.hc, 1) + ' kPa</b></div>' +
      '<div class="sKv"><span>Rimane al rubinetto</span><b>' + adN(r.pres, 0) + ' kPa</b></div>' +
      '<div class="sKv"><span>Pressione a rubinetto chiuso (massimo 500)</span><b>' + adN(r.pstat, 0) + ' kPa</b></div></div>';
    h += '<p class="psSub">Tratto per tratto</p><div class="sCard psRis">' + r.tr.map((x, i) => {
      const t = P.tr[i];
      return '<div class="sKv"><span><b>Tratto ' + (i + 1) + '</b> · ' + t.l + ' m · ' + adN(t.q, 2) + ' l/s · Ø ' + adN(x.di, 1) + ' mm</span><b>' + adN(AD_G * (x.hd + x.hc), 1) + ' kPa</b></div>' +
        '<p class="sNota">Velocità ' + adN(x.v, 2) + ' m/s' + (x.v > 4 ? ' · <b>oltre 4 m/s: troppo veloce, ingrandisci il tubo</b>' : x.v > 2 ? ' · oltre 2 m/s: ammesso solo nell’ultimo pezzo verso il rubinetto (fino a 4 m/s)' : '') + ' · perdita ' + adN(x.J * 1000, 0) + ' mm per metro</p>';
    }).join('') + '</div>';
    if (P.pf === 'c') {
      const a = 1.2 * P.lr * 0.02, b = 1.4 * P.lr * 0.02;
      h += '<p class="psSub">Pompa di ricircolo</p><div class="sCard psRis"><div class="sKv"><span>Prevalenza (circuito di ' + P.lr + ' m)</span><b>' + adN(a, 2) + ' – ' + adN(b, 2) + ' m</b></div><div class="sKv"><span>In kPa</span><b>' + adN(a * AD_G, 1) + ' – ' + adN(b * AD_G, 1) + ' kPa</b></div></div>';
    }
    h += '<details class="psCos" data-k="adpcd"><summary>Come l’ho calcolato</summary><div><p>Per ogni tratto: velocità v = Q ÷ area; numero di Reynolds Re = v × D ÷ ν, con ν la viscosità dell’acqua a ' + (P.pf === 'c' ? '50' : '15') + ' °C (' + adN(adNu(P.pf === 'c' ? 50 : 15) * 1e6, 3) + ' mm²/s); fattore d’attrito λ con l’equazione di Colebrook e rugosità ε = ' + adN(AD_EPS[AD.mat], 3) + ' mm; perdita continua = λ × L × v² ÷ (2 × g × D); perdita localizzata = Σξ × v² ÷ (2 × g). Poi si somma tutto e si converte in kPa (1 m di colonna d’acqua = 9,81 kPa).</p>' +
      '<p>Le temperature (15 e 50 °C) sono una mia scelta. Il contatore perde in proporzione al quadrato della portata: perdita alla portata permanente × (portata ÷ portata permanente)². La portata del contatore è la più alta fra i tratti.</p></div></details>';
    h += '<details class="psCos" data-k="adpfn"><summary>Da dove vengono i numeri</summary><div>' + adFontiP() + '</div></details>';
    return h;
  }
  function adFontiP() {
    return '<p class="sNota"><b>Norma.</b> UNI EN 806-3 e UNI 9182: pressione minima di 100 kPa in flusso al rubinetto più sfavorito, massima 500 kPa a rubinetto chiuso, verifica con perdite continue e localizzate, ricircolo dell’acqua calda.</p>' +
      '<p class="sNota"><b>Da dove vengono i valori.</b> Non dalla norma originale. Formule (Darcy, Colebrook), viscosità e rugosità dalla guida Caleffi «Le perdite di carico nei tubi che convogliano acqua»; coefficienti ξ di curve, T e valvole dal Quaderno Caleffi «Le reti di distribuzione» (tab. 1a e 1b); procedura di verifica e prevalenza del ricircolo (1,2-1,4 × 20 mm/m × lunghezza) dalla tesi del Politecnico di Torino; contatori dal catalogo Integra (perdita massima di 63 kPa al Q3 per la maggior parte dei modelli); riduttore da un solo dato Caleffi (3/4", 0,55 l/s, circa 55 kPa). Tutto da <b>riscontrare sulla norma e sulle schede dei prodotti</b>.</p>' +
      '<p class="sNota"><b>Rugosità usata.</b> 0,007 mm per multistrato, rame e PP (confermato per multistrato e PP da due fonti); 0,03 mm per l’acciaio zincato: la fonte dà un intervallo da 0,02 a 0,09 mm.</p>' +
      '<p class="sNota"><b>Cosa manca.</b> Ripartizione della portata di ricircolo tra le diramazioni e perdite dell’impianto di ricircolo nel dettaglio (qui solo la prevalenza della pompa), sopraelevazione (autoclave) dimensionata, perdite di contatori e riduttori dai cataloghi reali, raccordi con coefficienti del costruttore.</p>';
  }
  function adPAct(d) {   // azioni dei passi delle perdite di carico
    const P = AD_P;
    if (d.pw) { P.pf = d.pw; adSave(); adRender(); return true; }
    if (d.pco !== undefined) { P.co.dn = +d.pco; adSave(); adRender(); return true; }
    if (d.prd !== undefined) { P.rd.on = +d.prd; adSave(); adRender(); return true; }
    if (d.ppf && d.ppd) {
      const k = d.ppf, s = +d.ppd, m = { pa: [P, 'pa', 25, 100, 1000], dz: [P, 'dz', 1, 0, 60], lr: [P, 'lr', 5, 5, 300], cdp: [P.co, 'dp', 5, 10, 100], rtar: [P.rd, 'tar', 25, 100, 600], rdp: [P.rd, 'dp', 10, 10, 150] }[k];
      if (m) { m[0][m[1]] = Math.max(m[3], Math.min(m[4], m[0][m[1]] + s * m[2])); adSave(); adRender(); }
      return true;
    }
    if (d.pt !== undefined && d.ptf) {
      const t = P.tr[+d.pt], s = +d.ppd; if (!t) return true;
      if (d.ptf === 'l') t.l = Math.max(1, Math.min(200, t.l + s));
      else if (d.ptf === 'q') t.q = Math.max(0.05, Math.min(20, Math.round((t.q + 0.1 * s) * 100) / 100));
      else if (d.ptf === 'di') {
        const L = adListDi(); let ix = L.findIndex((x) => Math.abs(x - t.di) < 0.01);
        if (ix < 0) ix = Math.max(0, L.filter((x) => x < t.di).length - 1 + (s > 0 ? 0 : 1));
        t.di = L[Math.max(0, Math.min(L.length - 1, ix + s))];
      } else t[d.ptf] = Math.max(0, Math.min(30, t[d.ptf] + s));
      adSave(); adRender(); return true;
    }
    if (d.ptq !== undefined) { const c = adCalcD(); if (c.q > 0 && P.tr[+d.ptq]) { P.tr[+d.ptq].q = Math.max(0.05, Math.min(20, Math.round(c.q * 100) / 100)); adSave(); adRender(); } return true; }
    if (d.ptdi !== undefined) { const t = P.tr[+d.ptdi]; if (t) { const need = adDi(t.q, 2), L = adListDi(), p = L.filter((x) => x >= need)[0]; t.di = p || L[L.length - 1]; adSave(); adRender(); } return true; }
    if (d.ptadd) { if (P.tr.length < 8) { const l = P.tr[P.tr.length - 1]; P.tr.push({ l: 5, q: l.q, di: l.di, cv: 0, t: 0, vs: 0, vr: 0 }); adSave(); adRender(); } return true; }
    if (d.ptdel) { if (P.tr.length > 1) { P.tr.pop(); adSave(); adRender(); } return true; }
    return false;
  }
  /* v91: tabella UNI 9182 (UC → portata) consultabile, con la riga usata in evidenza */
  function adTabQ(r) {
    const key = (AD.ed === 'u' ? 'u' : 'a') + (r.flus ? 'f' : 'c'), tab = AD_Q[key];
    if (!tab) return '';
    let hi = -1;
    if (r.uc > 0) { for (let i = 0; i < tab.length; i += 2) { if (tab[i] >= r.uc) { hi = i; break; } } if (hi < 0) hi = tab.length - 2; }
    let rows = '';
    for (let i = 0; i < tab.length; i += 2) rows += '<tr' + (i === hi ? ' class="on" id="adTabOn"' : '') + '><td>' + tab[i] + '</td><td>' + adN(tab[i + 1], 2) + '</td></tr>';
    return '<details class="psCos" data-k="adtq"><summary>Vedi la tabella usata</summary><div>' +
      '<p>Tabella UNI 9182 per ' + (AD.ed === 'u' ? 'edifici a uso non abitativo' : 'edifici abitativi') + (r.flus ? ', con flussometro' : ', con cassetta') + '. Le unità di carico (UC) sono nella prima colonna, la portata di calcolo in l/s nella seconda.' + (hi >= 0 ? ' La riga evidenziata è la prima che arriva a ' + adN(r.uc, 2) + ' UC; tra due righe l’app interpola.' : '') + '</p>' +
      '<div class="tbV"><table><thead><tr><th>UC</th><th>Portata l/s</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="sNota">Valori da riscontrare sulla norma originale.</p></div></details>';
  }
  /* v91: schemino del percorso con i tratti del metodo «perdite di carico» */
  function adSchemaP() {
    const P = AD_P, n = P.tr.length, W = 300, x0 = 54, x1 = 246, H = 96, y = 44;
    const seg = (x1 - x0) / n; let g = '';
    for (let i = 0; i < n; i++) {
      const a = x0 + i * seg, b = a + seg, t = P.tr[i];
      g += '<line x1="' + a + '" y1="' + y + '" x2="' + b + '" y2="' + y + '" stroke="var(--s-acc, #1f6b7a)" stroke-width="5" stroke-linecap="round"/>' +
        '<circle cx="' + a + '" cy="' + y + '" r="3.5" fill="var(--sf, #fff)" stroke="var(--tx2, #666)" stroke-width="1.5"/>' +
        '<text x="' + (a + seg / 2) + '" y="' + (y - 12) + '" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">' + (i + 1) + '</text>' +
        '<text x="' + (a + seg / 2) + '" y="' + (y + 20) + '" text-anchor="middle" font-size="9" fill="var(--tx2, #666)">' + t.l + ' m</text>' +
        '<text x="' + (a + seg / 2) + '" y="' + (y + 31) + '" text-anchor="middle" font-size="9" fill="var(--tx2, #666)">' + adN(t.q, 2) + ' l/s</text>';
    }
    g += '<rect x="14" y="' + (y - 11) + '" width="30" height="22" rx="4" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="29" y="' + (y + 4) + '" text-anchor="middle" font-size="9" fill="currentColor">cont.</text>' +
      '<line x1="44" y1="' + y + '" x2="' + x0 + '" y2="' + y + '" stroke="var(--s-acc, #1f6b7a)" stroke-width="5"/>' +
      '<circle cx="' + x1 + '" cy="' + y + '" r="3.5" fill="var(--s-acc, #1f6b7a)"/><line x1="' + x1 + '" y1="' + y + '" x2="' + (x1 + 14) + '" y2="' + y + '" stroke="var(--s-acc, #1f6b7a)" stroke-width="5"/>' +
      '<path d="M' + (x1 + 14) + ' ' + (y - 8) + ' h14 v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<text x="' + (x1 + 22) + '" y="' + (y - 14) + '" text-anchor="middle" font-size="8" fill="var(--tx2, #666)">rubinetto</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Schema del percorso diviso in ' + n + ' tratti, dal contatore al rubinetto più sfavorito" style="width:100%;max-width:340px;display:block;margin:4px auto;color:var(--tx)">' + g + '</svg>' +
      '<p class="sNota">Percorso dal contatore al rubinetto più lontano. Ogni numero è un tratto: cambia dove cambia la portata o il diametro.</p>';
  }
  function adOk(st) {
    if (st === 'app' && AD.met === 'd') return [adCalcD().cnt > 0, 'Aggiungi almeno un apparecchio con il tasto + per andare avanti.'];
    if (st === 'app') return [adCalc().cnt > 0, 'Aggiungi almeno un apparecchio con il tasto + per andare avanti.'];
    if (st === 'uso') return [AD.uso === 'n', 'Con un uso intenso questo metodo non vale: serve il calcolo dettagliato (UNI 9182).'];
    return [true, ''];
  }
  const adSteps = () => (AD.met === 'p' ? adPSteps() : AD.met === 'd' ? ['cosa', 'met', 'ed', 'fl', 'app', 'cont', 'tr', 'mat'].concat(AD.fl === 'c' ? ['ric'] : [], ['ris']) : ['cosa', 'met', 'uso', 'app', 'len', 'mat', 'ris']);
  function adRow(a) {
    const c = AD.n[a[0]] || 0;
    return '<div class="scRw' + (c ? ' on' : '') + '"><span><b>' + a[1] + '</b><small>' + a[2] + (a[2] === 1 ? ' unità di carico' : ' unità di carico') + '</small></span><div class="scSt"><button type="button" data-adn="' + a[0] + '" data-add="-1" aria-label="Uno in meno: ' + a[1] + '"' + (c ? '' : ' disabled') + '>−</button><b>' + c + '</b><button type="button" data-adn="' + a[0] + '" data-add="1" aria-label="Uno in più: ' + a[1] + '">+</button></div></div>';
  }
  function adStep(st) {
    let h = '';
    if (st === 'met') {
      h += psQ('Che metodo vuoi usare?', 'Due modi per scegliere il tubo, e una verifica della pressione. Il primo è rapido, il secondo è più preciso, il terzo controlla che l’acqua arrivi con forza sufficiente dopo aver scelto i tubi.');
      h += '<div class="gdOpts">' + [['s', 'Semplificato (UNI EN 806-3)', 'Rapido: il diametro si legge dalla tabella. Vale per usi normali come una casa'], ['d', 'Dettagliato (UNI 9182)', 'Calcola la portata e poi il diametro. Per palestre, alberghi, scuole, uffici e per l’acqua calda con ricircolo'], ['p', 'Perdite di carico e pressione', 'Verifica che la pressione arrivi al rubinetto più lontano, e calcola la pompa di ricircolo']]
        .map((x) => psOpt('data-admet="' + x[0] + '"', x[1], x[2], x[0] === AD.met)).join('') + '</div>';
      h += psCos('admc', 'Quale scelgo?', 'Per una casa con uso normale basta il semplificato. Se l’edificio è usato da molte persone insieme, come una palestra con spogliatoi, o ti serve l’acqua calda con il ricircolo, scegli il dettagliato.');
      return h;
    }
    if (AD.met === 'd') { const x = adStepD(st); if (x !== null) return x; }
    if (AD.met === 'p') { const x = adStepP(st); if (x !== null) return x; }
    if (st === 'cosa') {
      h += psQ('Che tubo dell’acqua vuoi calcolare?', 'Scegli un tratto di tubo che porta l’acqua ai rubinetti (fredda o calda) e ti dico quanto deve essere grosso. Un tratto alla volta, partendo dall’ultimo rubinetto.');
      h += '<div class="sCard"><p class="sNota">Un <b>tratto</b> è un pezzo di tubo tra due derivazioni. Per esempio: il tubo che serve solo il lavabo, oppure quello che serve tutto il bagno, oppure la colonna che sale ai piani. Più sale verso il contatore, più apparecchi serve e più deve essere grosso.</p>' +
        '<p class="sNota">Il metodo è quello semplificato della UNI EN 806-3. Vale per l’acqua fredda e calda, non per il tubo di ritorno (ricircolo).</p></div>';
      h += psCos('adm', 'Come funziona in breve', 'Ogni apparecchio ha un numero, l’<b>unità di carico</b> (UC): più acqua serve, più è alto. Si sommano le UC degli apparecchi che il tratto serve, si guarda qual è l’apparecchio più grande e quanto è lungo il tubo, e la tabella della norma dà il diametro. La tabella tiene già conto che i rubinetti non sono aperti tutti insieme.');
      return h;
    }
    if (st === 'uso') {
      h += psQ('Come si usa l’acqua in questo edificio?', 'Il metodo semplificato vale per usi normali, come in una casa.');
      h += '<div class="gdOpts">' + [['n', 'Uso normale: casa, ufficio, albergo, scuola', 'L’acqua si usa a brevi tratti e non tutta insieme'], ['p', 'Uso intenso o continuo: palestra con docce, spogliatoi, lavanderia, industria', 'Acqua aperta a lungo (oltre 15 minuti) o tutti insieme']]
        .map((x) => psOpt('data-adu="' + x[0] + '"', x[1], x[2], x[0] === AD.uso)).join('') + '</div>';
      if (AD.uso === 'p') h += '<div class="sCard"><p class="sNota"><b>Qui il metodo semplificato non vale.</b> Per gli impianti «particolari» la norma rimanda al calcolo dettagliato della UNI 9182 e a metodi approvati a livello nazionale: portate per apparecchio, curve di contemporaneità e perdite di carico. Per questo caso usa il metodo dettagliato.</p><button type="button" class="sBtn" data-admet="d">Passa al metodo dettagliato</button></div>';
      h += psCos('adu', 'Perché conta?', 'Il metodo ipotizza che i rubinetti si aprano a caso e per poco. Se tante docce restano aperte insieme per molto tempo, come in una palestra, serve più acqua di quella che la tabella prevede e il tubo risulterebbe troppo piccolo.');
      return h;
    }
    if (st === 'app') {
      const r = adCalc();
      h += psQ('Quali apparecchi servono da questo tratto?', 'Conta tutti i rubinetti che prendono l’acqua da questo pezzo di tubo, e da quelli più a valle. Tocca + per aggiungerne uno, − per toglierlo.');
      h += '<div class="sCard scApp">' + AD_APP.filter((a) => AD_RARI.indexOf(a[0]) < 0).map(adRow).join('') + '</div>';
      const usati = AD_RARI.some((k) => AD.n[k] > 0);
      h += '<details class="psCos" data-k="adr"' + (usati ? ' open' : '') + '><summary>Altri apparecchi: orinatoio, giardino, usi non domestici</summary><div class="scApp">' + AD_APP.filter((a) => AD_RARI.indexOf(a[0]) >= 0).map(adRow).join('') + '</div></details>';
      h += '<p class="psCnt">' + (r.cnt ? 'Hai contato ' + r.cnt + (r.cnt === 1 ? ' apparecchio' : ' apparecchi') + ' · ' + r.sum + ' unità di carico.' : 'Ancora nessun apparecchio.') + '</p>';
      h += psCos('aduc', 'Cos’è l’unità di carico (UC)?', 'È un numero che dice quanta acqua chiede un apparecchio quando è aperto. 1 UC corrisponde a 0,1 litri al secondo. Un lavabo vale 1, una doccia o un lavello di cucina 2, una vasca da bagno 4. Non è la portata vera del tubo: la tabella della norma tiene conto che gli apparecchi non sono mai tutti aperti insieme.');
      h += psCos('adw', 'Il WC conta come 1?', 'Sì, per il WC con cassetta: riempie piano e vale 1 UC. I WC con flussometro o passo rapido chiedono molta più acqua e non sono nel metodo semplificato: per loro serve la UNI 9182.');
      return h;
    }
    if (st === 'len') {
      h += psQ('Quanto è lungo questo tratto?', 'Serve solo per i tubi piccoli: quando un tubo sottile è lungo, perde pressione e la norma ne vuole uno più grosso.');
      h += '<div class="sCard"><div class="scRw on"><span><b>Lunghezza del tratto</b><small>Dal punto in cui parte all’ultimo rubinetto che serve</small></span><div class="scSt"><button type="button" data-adl="-1" aria-label="Un metro in meno"' + (AD.len <= 1 ? ' disabled' : '') + '>−</button><b>' + AD.len + ' m</b><button type="button" data-adl="1" aria-label="Un metro in più"' + (AD.len >= 60 ? ' disabled' : '') + '>+</button></div></div></div>';
      h += psCos('adl', 'Perché la lunghezza?', 'Un tubo piccolo e lungo fa perdere pressione: l’acqua arriva piano al rubinetto. Per questo la norma fissa una lunghezza massima per i diametri piccoli (per esempio 9 m per un tubo da 16 mm che serve 3 unità di carico). Per i tubi più grossi la lunghezza non conta.');
      return h;
    }
    if (st === 'mat') {
      h += psQ('Di che materiale è il tubo?', 'Ogni materiale ha il suo diametro interno, quindi le tabelle sono diverse.');
      h += '<div class="gdOpts">' + Object.keys(AD_MAT).map((k) => psOpt('data-adm="' + k + '"', AD_MAT[k].n, AD_MAT[k].s + (AD_MAT[k].ok < 2 ? ' · da una sola fonte' : ''), k === AD.mat)).join('') + '</div>';
      h += psCos('admt', 'E gli altri materiali?', 'Acciaio inox, PE-X, PB e PVC-C hanno tabelle nella norma, ma le fonti che ho letto le riportano in modo illeggibile: le aggiungo quando trovo una seconda fonte. Per un materiale non in lista la norma dice di usare quello più simile, con il diametro interno più vicino.');
      return h;
    }
    return h;
  }
  function adRis() {
    if (AD.met === 'd') return adRisD();
    if (AD.met === 'p') return adRisP();
    const r = adCalc(), pk = adPick(r), M = AD_MAT[AD.mat];
    let h = psQ(pk.c ? 'Ecco il risultato' : 'Il tubo non sta nella tabella', pk.c ? 'Il tubo più piccolo che la norma ammette per questo tratto.' : 'Leggi qui sotto cosa puoi fare.');
    if (pk.c) {
      const c = pk.c;
      h += '<div class="pgBig pgBox"><span>Tubo · ' + M.n + '</span><b>' + c[2] + ' <small>mm</small></b><span>Diametro interno ' + c[3] + ' mm</span><span class="pgBoxQ">Somma <b>' + r.sum + ' UC</b></span></div><div class="sCard psRis">' +
        '<div class="sKv"><span>Questo tubo regge fino a</span><b>' + c[0] + ' UC</b></div>' +
        '<div class="sKv"><span>Apparecchio più grande del tratto</span><b>' + r.max + ' UC</b></div>' +
        (c[4] !== null ? '<div class="sKv"><span>Lunghezza massima per questo tubo</span><b>' + c[4] + ' m</b></div>' : '') +
        (c[1] !== null ? '<div class="sKv"><span>Apparecchio più grande ammesso</span><b>' + c[1] + ' UC</b></div>' : '') + '</div>';
      if (pk.i > 0) {
        const prev = M.c[pk.i - 1];
        if (r.sum <= prev[0] && prev[4] !== null && AD.len > prev[4]) h += '<p class="sNota">Il tubo più piccolo sarebbe bastato per l’acqua, ma il tratto è più lungo di ' + prev[4] + ' m: per questo ne serve uno più grosso.</p>';
        else if (r.sum <= prev[0] && prev[1] !== null && r.max > prev[1]) h += '<p class="sNota">Il tubo più piccolo sarebbe bastato per la somma, ma c’è un apparecchio troppo grande per lui (più di ' + prev[1] + ' UC): ne serve uno più grosso.</p>';
      }
    } else {
      h += '<div class="sCard psRis"><p class="sNota">' + (pk.no === 'somma' ? 'Con ' + r.sum + ' unità di carico si supera l’ultimo diametro delle tabelle di questo materiale. Dividi l’impianto su più colonne, oppure scegli un altro materiale.' : 'Nessun tubo di questa tabella ammette questo apparecchio con questa lunghezza. Prova un altro materiale.') + '</p>' +
        '<div class="sKv"><span>Somma delle unità di carico</span><b>' + r.sum + ' UC</b></div></div>';
    }
    h += '<p class="psSub">Regole da rispettare</p><div class="sCard">' +
      '<div class="sKv"><span>Pressione in flusso al rubinetto più sfavorito</span><b>almeno 100 kPa</b></div>' +
      '<div class="sKv"><span>Pressione a rubinetto chiuso</span><b>al massimo 500 kPa</b></div>' +
      '<div class="sKv"><span>Velocità dell’acqua, colonne e collettori</span><b>fino a 2 m/s</b></div>' +
      '<div class="sKv"><span>Velocità, ultimo tratto verso il rubinetto</span><b>fino a 4 m/s</b></div>' +
      '<p class="sNota">Le tabelle sono fatte per rispettare le velocità. La pressione si verifica con il metodo «Perdite di carico e pressione» (primo passo, «Metodo»). I regolamenti nazionali possono chiedere velocità più basse per evitare rumori e colpi d’ariete.</p></div>';
    h += '<details class="psCos" data-k="adc"><summary>Come l’ho calcolato</summary><div>' +
      AD_APP.filter((a) => AD.n[a[0]] > 0).map((a) => '<div class="sKv"><span>' + AD.n[a[0]] + ' × ' + a[1] + ' (' + a[2] + ' UC)</span><b>' + AD.n[a[0]] * a[2] + ' UC</b></div>').join('') +
      '<div class="sKv"><span>Somma ΣUC</span><b>' + r.sum + '</b></div><div class="sKv"><span>Lunghezza del tratto</span><b>' + AD.len + ' m</b></div>' +
      '<p>Si scorre la tabella del materiale e si prende il primo diametro che regge la somma, l’apparecchio più grande e la lunghezza. Se acqua fredda e calda sono due tubi, si calcolano due volte: ciascuno con gli apparecchi che serve.</p></div></details>';
    h += '<details class="psCos" data-k="adf"><summary>Da dove vengono i numeri</summary><div>' + adFonti() + '</div></details>';
    return h;
  }
  function adFonti() {
    return '<p class="sNota"><b>Norma.</b> UNI EN 806-3, dimensionamento delle tubazioni, metodo semplificato: unità di carico (tabella 2.2.1) e prospetti dei diametri per materiale. Vale per impianti «normalizzati», cioè usi normali come una casa. La norma italiana UNI 9182 rimanda a questo metodo e propone un metodo dettagliato, disponibile qui al passo «Metodo».</p>' +
      '<p class="sNota"><b>Da dove vengono i valori.</b> Non dalla norma originale: dalla tesi «Esame delle normative UNI ed UNI EN per il dimensionamento della rete di distribuzione delle acque negli edifici» (Politecnico di Torino) e dal seminario Valsir sull’adduzione, letti il 12/12/2026. Le unità di carico e il multistrato coincidono nelle due fonti. Rame, PP e acciaio zincato sono solo nella tesi (ricostruiti da tabelle scritte male) e vanno <b>riscontrati sulla norma originale</b>.</p>' +
      '<p class="sNota"><b>Cosa manca.</b> La portata di progetto dalla curva di contemporaneità: le due fonti danno numeri diversi e non li uso. Mancano anche acciaio inox, PE-X, PB e PVC-C. La pressione si verifica con il metodo «Perdite di carico e pressione»; per il WC a flussometro e il resto c’è la UNI 9182 dettagliata.</p>' +
      '<p class="sNota"><b>Avvertenza.</b> È un predimensionamento: non sostituisce il progetto dell’impianto né i regolamenti locali.</p>';
  }
  // v100: nomi dei passi ed esito del risultato per «I passi»
  const AD_PLB = { cosa: 'Che cosa calcoli', met: 'Metodo', uso: 'Uso', app: 'Apparecchi', len: 'Lunghezza', mat: 'Materiale', ed: 'Edificio', fl: 'Acqua', cont: 'Usi continui', tr: 'Tipo di tubo', ric: 'Ricircolo',
    pw: 'Acqua e pressione', pt: 'Tratti', pd: 'Contatore e riduttore', pr: 'Pompa di ricircolo', ris: 'Risultato' };
  function adEsito(st) {
    if (st !== 'ris') return null;
    if (AD.met === 'p') return adPEsito().k === 'ok' ? null : 'ko';
    if (AD.met === 'd') { const r = adCalcD(); if (!r.cnt) return null; if (r.sopra) return 'ko'; return adPipe(adDi(r.q, AD.tr === 'a' ? 4 : 2)) ? null : 'ko'; }
    return adPick(adCalc()).c ? null : 'ko';
  }
  function adGuide() {
    if (adSteps().indexOf(AD.gs) < 0) AD.gs = 'cosa';
    const i = adSteps().indexOf(AD.gs), st = AD.gs;
    let h = psModo() + (st === 'cosa' ? psTop(1, 0, '') : psTop(i + 1, adSteps().length, 'Adduzione'));
    h += psElenco({ key: 'adz-' + AD.met, L: adSteps(), lab: AD_PLB, ok: adOk, cur: st, esito: adEsito });
    h += st === 'ris' ? adRis() : adStep(st);
    const ok = adOk(st);
    h += psNav({ back: i > 0, next: ok[0], why: ok[1], nextTx: st === 'ris' ? (AD.met === 'p' ? 'Ricomincia' : 'Calcola un altro tratto') : 'Avanti' });
    psPaint($('adzBody'), h);
    setText('adzBackTx', NAV_NOMI[navPrev('adz')]);
  }
  function adRender() {
    if (!PS.esp) { adGuide(); return; }
    const LB = { met: 'Metodo', uso: 'Uso', app: 'Apparecchi', len: 'Lunghezza', mat: 'Materiale', ed: 'Edificio', fl: 'Acqua', cont: 'Usi continui', tr: 'Tipo di tubo', ric: 'Ricircolo', pw: 'Acqua e pressione', pt: 'Tratti', pd: 'Contatore e riduttore', pr: 'Pompa di ricircolo' };
    let h = psModo() + adSteps().filter((x) => x !== 'cosa' && x !== 'ris').map((x) => '<h3>' + LB[x] + '</h3>' + adStep(x)).join('') + '<h3>Risultato</h3>' + adRis();
    psPaint($('adzBody'), h);
    setText('adzBackTx', NAV_NOMI[navPrev('adz')]);
  }
  function adOpen() {
    navPush('adz');
    studioHidePg(); $('studio').hidden = true;
    $('adz').hidden = false; $('adz').scrollTop = 0;
    adRender();
  }
  window.adOpen = adOpen;
  $('adzBack').addEventListener('click', () => { haptic(); navGo(navPrev('adz')); });
  $('adzBody').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    haptic();
    if (d.psesp) { psSetEsp(d.psesp === '1'); adRender(); $('adz').scrollTop = 0; return; }
    if (d.psto) { AD.gs = psSalta(adSteps(), adOk, d.psto); adRender(); $('adz').scrollTop = 0; return; }
    if (d.psgo) {
      const i = Math.max(0, adSteps().indexOf(AD.gs));
      if (+d.psgo > 0) {
        if (AD.gs === 'ris') AD.gs = 'cosa';
        else { if (!adOk(AD.gs)[0]) return; AD.gs = adSteps()[Math.min(adSteps().length - 1, i + 1)]; }
      } else AD.gs = adSteps()[Math.max(0, i - 1)];
      adRender(); $('adz').scrollTop = 0; return;
    }
    if (adPAct(d)) return;
    if (d.admet) { AD.met = d.admet; if (AD.gs === 'uso') AD.gs = 'ed'; adSave(); adRender(); $('adz').scrollTop = 0; return; }
    if (d.aded) { AD.ed = d.aded; adSave(); adRender(); return; }
    if (d.adfl) { AD.fl = d.adfl; adSave(); adRender(); return; }
    if (d.adtr) { AD.tr = d.adtr; adSave(); adRender(); return; }
    if (d.adc) { AD.cont = Math.max(0, Math.min(50, Math.round((AD.cont + 0.1 * +d.adc) * 10) / 10)); adSave(); adRender(); return; }
    if (d.adr) { const R = AD.rc, k = d.adr, dl = +d.add2 || 0; R[k] = Math.max(k === 'k' ? 0 : 1, Math.min(k === 'l' ? 300 : 500, R[k] + dl)); adSave(); adRender(); return; }
    if (d.adq) { AD.nd[d.adq] = Math.max(0, Math.min(99, (AD.nd[d.adq] || 0) + +d.adqd)); if (!AD.nd[d.adq]) delete AD.nd[d.adq]; adSave(); adRender(); return; }
    if (d.adu) { AD.uso = d.adu; adSave(); adRender(); return; }
    if (d.adm) { AD.mat = d.adm; adSave(); adRender(); return; }
    if (d.adl) { AD.len = Math.max(1, Math.min(60, AD.len + +d.adl)); adSave(); adRender(); return; }
    if (d.adn) { AD.n[d.adn] = Math.max(0, Math.min(99, (AD.n[d.adn] || 0) + +d.add)); if (!AD.n[d.adn]) delete AD.n[d.adn]; adSave(); adRender(); }
  });
