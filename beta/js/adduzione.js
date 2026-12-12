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
  try { const s = JSON.parse(localStorage.getItem('orientis.adduzioneBozza') || 'null'); if (s && typeof s === 'object') { if (s.n && typeof s.n === 'object') AD.n = s.n; if (s.len > 0) AD.len = s.len; if (AD_MAT[s.mat]) AD.mat = s.mat; if (s.uso === 'n' || s.uso === 'p') AD.uso = s.uso; if (s.met === 'd') AD.met = 'd'; if (['a', 'c', 'u'].indexOf(s.ed) >= 0) AD.ed = s.ed; if (['f', 'c', 't'].indexOf(s.fl) >= 0) AD.fl = s.fl; if (s.nd && typeof s.nd === 'object') AD.nd = s.nd; if (s.cont >= 0 && s.cont <= 50) AD.cont = s.cont; if (s.tr === 'a') AD.tr = 'a'; if (s.rc && s.rc.t > 0) AD.rc = { t: s.rc.t, l: s.rc.l > 0 ? s.rc.l : 15, k: s.rc.k >= 0 ? s.rc.k : 0 }; } } catch (e) {}
  const adSave = () => { try { localStorage.setItem('orientis.adduzioneBozza', JSON.stringify({ n: AD.n, len: AD.len, mat: AD.mat, uso: AD.uso, met: AD.met, ed: AD.ed, fl: AD.fl, nd: AD.nd, cont: AD.cont, tr: AD.tr, rc: AD.rc })); } catch (e) {} };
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
      h += psQ('Ci sono usi continui di acqua?', 'Irrigazione, raffreddamento di macchine, condizionatori ad acqua: usi che restano aperti a lungo e non seguono la contemporaneità.');
      h += '<div class="sCard">' + adStp('data-adc', adN(AD.cont, 1) + ' l/s', 'Portata continua', 0, 50, 'Si somma alla portata degli apparecchi. Lascia 0 se non ce n’è') + '</div>';
      h += psCos('adcc', 'Quanto è un litro al secondo?', 'Un rubinetto da giardino da 1/2 pollice aperto a fondo dà circa 0,3-0,4 l/s; un’irrigazione a pioggia di un giardino piccolo, circa 0,2-0,5 l/s. Se non conosci il dato, chiedi al fornitore della macchina.');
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
    h += '<p class="psSub">Regole da rispettare</p><div class="sCard"><div class="sKv"><span>Velocità massima di questo tratto</span><b>' + v + ' m/s</b></div>' +
      '<div class="sKv"><span>Pressione in flusso al rubinetto più sfavorito</span><b>almeno 100 kPa</b></div><div class="sKv"><span>Pressione a rubinetto chiuso</span><b>al massimo 500 kPa</b></div>' +
      '<p class="sNota">Le perdite di carico (cadute di pressione lungo il tubo, con la quota e la temperatura dell’acqua) vanno verificate a parte: l’app non le calcola ancora. Se la pressione non basta, si ingrandiscono i tubi o si aggiunge un sistema di sopraelevazione.</p></div>';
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
      '<p class="sNota"><b>Cosa manca.</b> Perdite di carico e verifica della pressione, ripartizione della portata di ricircolo tra le diramazioni, contatori, sopraelevazione, WC e rubinetti con portate diverse dal fabbricante, acciaio inox, PE-X, PB e PVC-C.</p>';
  }
  function adOk(st) {
    if (st === 'app' && AD.met === 'd') return [adCalcD().cnt > 0, 'Aggiungi almeno un apparecchio con il tasto + per andare avanti.'];
    if (st === 'app') return [adCalc().cnt > 0, 'Aggiungi almeno un apparecchio con il tasto + per andare avanti.'];
    if (st === 'uso') return [AD.uso === 'n', 'Con un uso intenso questo metodo non vale: serve il calcolo dettagliato (UNI 9182).'];
    return [true, ''];
  }
  const adSteps = () => (AD.met === 'd' ? ['cosa', 'met', 'ed', 'fl', 'app', 'cont', 'tr', 'mat'].concat(AD.fl === 'c' ? ['ric'] : [], ['ris']) : ['cosa', 'met', 'uso', 'app', 'len', 'mat', 'ris']);
  function adRow(a) {
    const c = AD.n[a[0]] || 0;
    return '<div class="scRw' + (c ? ' on' : '') + '"><span><b>' + a[1] + '</b><small>' + a[2] + (a[2] === 1 ? ' unità di carico' : ' unità di carico') + '</small></span><div class="scSt"><button type="button" data-adn="' + a[0] + '" data-add="-1" aria-label="Uno in meno: ' + a[1] + '"' + (c ? '' : ' disabled') + '>−</button><b>' + c + '</b><button type="button" data-adn="' + a[0] + '" data-add="1" aria-label="Uno in più: ' + a[1] + '">+</button></div></div>';
  }
  function adStep(st) {
    let h = '';
    if (st === 'met') {
      h += psQ('Che metodo vuoi usare?', 'Sono due modi di calcolare lo stesso tubo. Il primo è rapido, il secondo è più preciso e vale in più casi.');
      h += '<div class="gdOpts">' + [['s', 'Semplificato (UNI EN 806-3)', 'Rapido: il diametro si legge dalla tabella. Vale per usi normali come una casa'], ['d', 'Dettagliato (UNI 9182)', 'Calcola la portata e poi il diametro. Per palestre, alberghi, scuole, uffici e per l’acqua calda con ricircolo']]
        .map((x) => psOpt('data-admet="' + x[0] + '"', x[1], x[2], x[0] === AD.met)).join('') + '</div>';
      h += psCos('admc', 'Quale scelgo?', 'Per una casa con uso normale basta il semplificato. Se l’edificio è usato da molte persone insieme, come una palestra con spogliatoi, o ti serve l’acqua calda con il ricircolo, scegli il dettagliato.');
      return h;
    }
    if (AD.met === 'd') { const x = adStepD(st); if (x !== null) return x; }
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
      '<p class="sNota">Le tabelle sono fatte per rispettare le velocità. La pressione va verificata a parte: l’app non la calcola. I regolamenti nazionali possono chiedere velocità più basse per evitare rumori e colpi d’ariete.</p></div>';
    h += '<details class="psCos" data-k="adc"><summary>Come l’ho calcolato</summary><div>' +
      AD_APP.filter((a) => AD.n[a[0]] > 0).map((a) => '<div class="sKv"><span>' + AD.n[a[0]] + ' × ' + a[1] + ' (' + a[2] + ' UC)</span><b>' + AD.n[a[0]] * a[2] + ' UC</b></div>').join('') +
      '<div class="sKv"><span>Somma ΣUC</span><b>' + r.sum + '</b></div><div class="sKv"><span>Lunghezza del tratto</span><b>' + AD.len + ' m</b></div>' +
      '<p>Si scorre la tabella del materiale e si prende il primo diametro che regge la somma, l’apparecchio più grande e la lunghezza. Se acqua fredda e calda sono due tubi, si calcolano due volte: ciascuno con gli apparecchi che serve.</p></div></details>';
    h += '<details class="psCos" data-k="adf"><summary>Da dove vengono i numeri</summary><div>' + adFonti() + '</div></details>';
    return h;
  }
  function adFonti() {
    return '<p class="sNota"><b>Norma.</b> UNI EN 806-3, dimensionamento delle tubazioni, metodo semplificato: unità di carico (tabella 2.2.1) e prospetti dei diametri per materiale. Vale per impianti «normalizzati», cioè usi normali come una casa. La norma italiana UNI 9182 rimanda a questo metodo e propone un metodo dettagliato che non è ancora in app.</p>' +
      '<p class="sNota"><b>Da dove vengono i valori.</b> Non dalla norma originale: dalla tesi «Esame delle normative UNI ed UNI EN per il dimensionamento della rete di distribuzione delle acque negli edifici» (Politecnico di Torino) e dal seminario Valsir sull’adduzione, letti il 12/12/2026. Le unità di carico e il multistrato coincidono nelle due fonti. Rame, PP e acciaio zincato sono solo nella tesi (ricostruiti da tabelle scritte male) e vanno <b>riscontrati sulla norma originale</b>.</p>' +
      '<p class="sNota"><b>Cosa manca.</b> La portata di progetto dalla curva di contemporaneità: le due fonti danno numeri diversi e non li uso. Mancano anche acciaio inox, PE-X, PB e PVC-C, il calcolo della pressione, il WC a flussometro e la UNI 9182.</p>' +
      '<p class="sNota"><b>Avvertenza.</b> È un predimensionamento: non sostituisce il progetto dell’impianto né i regolamenti locali.</p>';
  }
  function adGuide() {
    if (adSteps().indexOf(AD.gs) < 0) AD.gs = 'cosa';
    const i = adSteps().indexOf(AD.gs), st = AD.gs;
    let h = psModo() + (st === 'cosa' ? psTop(1, 0, '') : psTop(i + 1, adSteps().length, 'Adduzione'));
    h += st === 'ris' ? adRis() : adStep(st);
    const ok = adOk(st);
    h += psNav({ back: i > 0, next: ok[0], why: ok[1], nextTx: st === 'ris' ? 'Calcola un altro tratto' : 'Avanti' });
    psPaint($('adzBody'), h);
    setText('adzBackTx', NAV_NOMI[navPrev('adz')]);
  }
  function adRender() {
    if (!PS.esp) { adGuide(); return; }
    const LB = { met: 'Metodo', uso: 'Uso', app: 'Apparecchi', len: 'Lunghezza', mat: 'Materiale', ed: 'Edificio', fl: 'Acqua', cont: 'Usi continui', tr: 'Tipo di tubo', ric: 'Ricircolo' };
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
    if (d.psgo) {
      const i = Math.max(0, adSteps().indexOf(AD.gs));
      if (+d.psgo > 0) {
        if (AD.gs === 'ris') AD.gs = 'cosa';
        else { if (!adOk(AD.gs)[0]) return; AD.gs = adSteps()[Math.min(adSteps().length - 1, i + 1)]; }
      } else AD.gs = adSteps()[Math.max(0, i - 1)];
      adRender(); $('adz').scrollTop = 0; return;
    }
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
