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
  const AD = { n: {}, len: 5, mat: 'pex', uso: 'n', gs: 'cosa' };
  try { const s = JSON.parse(localStorage.getItem('orientis.adduzioneBozza') || 'null'); if (s && typeof s === 'object') { if (s.n && typeof s.n === 'object') AD.n = s.n; if (s.len > 0) AD.len = s.len; if (AD_MAT[s.mat]) AD.mat = s.mat; if (s.uso === 'n' || s.uso === 'p') AD.uso = s.uso; } } catch (e) {}
  const adSave = () => { try { localStorage.setItem('orientis.adduzioneBozza', JSON.stringify({ n: AD.n, len: AD.len, mat: AD.mat, uso: AD.uso })); } catch (e) {} };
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
  function adOk(st) {
    if (st === 'app') return [adCalc().cnt > 0, 'Aggiungi almeno un apparecchio con il tasto + per andare avanti.'];
    if (st === 'uso') return [AD.uso === 'n', 'Con un uso intenso questo metodo non vale: serve il calcolo dettagliato (UNI 9182).'];
    return [true, ''];
  }
  const AD_STEPS = ['cosa', 'uso', 'app', 'len', 'mat', 'ris'];
  function adRow(a) {
    const c = AD.n[a[0]] || 0;
    return '<div class="scRw' + (c ? ' on' : '') + '"><span><b>' + a[1] + '</b><small>' + a[2] + (a[2] === 1 ? ' unità di carico' : ' unità di carico') + '</small></span><div class="scSt"><button type="button" data-adn="' + a[0] + '" data-add="-1" aria-label="Uno in meno: ' + a[1] + '"' + (c ? '' : ' disabled') + '>−</button><b>' + c + '</b><button type="button" data-adn="' + a[0] + '" data-add="1" aria-label="Uno in più: ' + a[1] + '">+</button></div></div>';
  }
  function adStep(st) {
    let h = '';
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
      if (AD.uso === 'p') h += '<div class="sCard"><p class="sNota"><b>Qui il metodo semplificato non vale.</b> Per gli impianti «particolari» la norma rimanda al calcolo dettagliato della UNI 9182 e a metodi approvati a livello nazionale: portate per apparecchio, curve di contemporaneità e perdite di carico. Non sono ancora nell’app.</p></div>';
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
    if (AD_STEPS.indexOf(AD.gs) < 0) AD.gs = 'cosa';
    const i = AD_STEPS.indexOf(AD.gs), st = AD.gs;
    let h = psModo() + (st === 'cosa' ? psTop(1, 0, '') : psTop(i + 1, AD_STEPS.length, 'Adduzione'));
    h += st === 'ris' ? adRis() : adStep(st);
    const ok = adOk(st);
    h += psNav({ back: i > 0, next: ok[0], why: ok[1], nextTx: st === 'ris' ? 'Calcola un altro tratto' : 'Avanti' });
    psPaint($('adzBody'), h);
    setText('adzBackTx', NAV_NOMI[navPrev('adz')]);
  }
  function adRender() {
    if (!PS.esp) { adGuide(); return; }
    let h = psModo() + ['uso', 'app', 'len', 'mat'].map((s) => '<h3>' + { uso: 'Uso', app: 'Apparecchi', len: 'Lunghezza', mat: 'Materiale' }[s] + '</h3>' + adStep(s)).join('') + '<h3>Risultato</h3>' + adRis();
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
      const i = Math.max(0, AD_STEPS.indexOf(AD.gs));
      if (+d.psgo > 0) {
        if (AD.gs === 'ris') AD.gs = 'cosa';
        else { if (!adOk(AD.gs)[0]) return; AD.gs = AD_STEPS[Math.min(AD_STEPS.length - 1, i + 1)]; }
      } else AD.gs = AD_STEPS[Math.max(0, i - 1)];
      adRender(); $('adz').scrollTop = 0; return;
    }
    if (d.adu) { AD.uso = d.adu; adSave(); adRender(); return; }
    if (d.adm) { AD.mat = d.adm; adSave(); adRender(); return; }
    if (d.adl) { AD.len = Math.max(1, Math.min(60, AD.len + +d.adl)); adSave(); adRender(); return; }
    if (d.adn) { AD.n[d.adn] = Math.max(0, Math.min(99, (AD.n[d.adn] || 0) + +d.add)); if (!AD.n[d.adn]) delete AD.n[d.adn]; adSave(); adRender(); }
  });
