/* Orientis – v110: «Quanto costa» del Fotovoltaico.
   Dalle scelte dell'impianto (moduli, inverter, stringhe) e dai risultati di Cavi e Protezioni (fv-cavi.js) l'app compone
   le righe di un computo:
   - voci del Prezzario Regione Campania 2026 dove ce n'è una adatta (capitoli L01, L05, L20);
   - «nuovi prezzi» (NP) dove il prezzario non ha la voce o l'ha superata: moduli (il prezzario arriva a 290 W),
     inverter (voci con regole non più in vigore, DK 5940 e CEI 11-20), struttura di fissaggio, scaricatori DC,
     fusibili gPV, batteria, cavo AC trifase. Il prezzo dei nuovi prezzi lo scrive chi fa il computo.
   Quantità: cavo DC = 2 conduttori × lunghezza del percorso più lungo × stringhe (per eccesso); cavo AC = lunghezza.
   Taglie dei quadretti: scelta dell'app, da riscontrare con gli apparecchi. «Manda al computo» aggiunge le righe ai Costi. */
'use strict';

  const FVCO = { sent: '' };
  const fcE = (x) => escHtml(String(x == null ? '' : x));

  // magnetotermici curva C: gruppo per potere di interruzione (kA) e lettera per poli e corrente (L01.030)
  const FVCO_MT = [[6, 'L01.030.020', { m: [['D', 6], ['E', 32], ['F', 63]], t: [['M', 6], ['N', 32], ['O', 63]] }, 6],
    [10, 'L01.030.030', { m: [['C', 32], ['D', 63]], t: [['I', 32], ['J', 63]] }, 10],
    [16, 'L01.030.040', { m: [['C', 32], ['D', 63]], t: [['I', 32], ['J', 63]] }, 16],
    [25, 'L01.030.050', { m: [['C', 32], ['D', 63]], t: [['I', 32], ['J', 63]] }, 25]];
  function fvcoMt(icc, In, mono) {
    const g = FVCO_MT.find((x) => x[0] >= icc - 1e-9); if (!g || !In) return null;
    const l = g[2][mono ? 'm' : 't'].find((x) => In <= x[1]); return l ? { c: g[1] + '.' + l[0], kA: g[3] } : null;
  }
  // magnetotermico-differenziale tipo A, 10 kA (L01.030.080 monofase; .090 e .100 a 4 poli)
  function fvcoMtd(In, mono, idn) {
    if (idn !== 0.03 && idn !== 0.3) return null;
    if (mono) return In <= 32 ? 'L01.030.080.' + (idn === 0.03 ? 'E' : 'F') : null;
    const g = idn === 0.03 ? 'L01.030.090.' : 'L01.030.100.';
    return In <= 6 ? g + 'E' : In <= 25 ? g + 'F' : In <= 32 ? g + 'G' : In <= 40 ? g + 'H' : null;
  }
  const FVCO_DC = { 2.5: 'A', 4: 'B', 6: 'C', 10: 'D', 16: 'E', 25: 'F', 35: 'G' };
  const FVCO_AC = { 1.5: 0, 2.5: 1, 4: 2, 6: 3, 10: 4 };

  // righe del computo: { c } voce del prezzario oppure { np: {d,u,rif,k} }; q quantità; t titolo; n note; vic voce vicina
  function fvcoRighe() {
    const m = fvMod(), inv = fvInv(), tg = fvTg(), tot = fvTot(), mono = inv.fasi === 1, cv = FV.cv;
    const R = fvCv(), L = [], manca = [];
    const nStr = (() => { let s = 0; for (let k = 0; k < inv.n; k++) if (FV.cfg[k].n) s += FV.cfg[k].s; return s; })();
    const nIns = (() => { let s = 0; for (let k = 0; k < inv.n; k++) if (FV.cfg[k].n && FV.cfg[k].s) s++; return s; })();
    if (!tot) return { L: L, manca: ['Servono le stringhe: torna al passo Stringhe.'] };
    const kva = tg.pac / 1000;
    // 1. moduli, struttura, inverter, batteria: nuovi prezzi
    L.push({ t: 'Moduli', np: { d: 'Fornitura e posa di modulo fotovoltaico ' + m.marca + ' ' + m.m + ' da ' + m.p + ' Wp (o equivalente), compresi connettori', u: 'cad', rif: 'L20.010.011.C', k: 'fv' }, q: tot,
      n: ['Il prezzario arriva a moduli da 290 W (policristallini) e 260 W (monocristallini): voci superate, il prezzo si scrive nel computo.'] });
    L.push({ t: 'Struttura di fissaggio', np: { d: 'Struttura di fissaggio dei moduli fotovoltaici alla copertura, compresi ancoraggi e accessori', u: 'cad', k: 'fv' }, q: tot,
      n: ['Nessuna voce nel prezzario. Quantità: un pezzo per modulo; il tipo dipende dalla copertura.'] });
    const rifInv = mono ? [['A', 2], ['B', 2.7], ['C', 3.2], ['D', 4], ['E', 5], ['F', 6]].find((x) => x[1] >= kva - 1e-9) : [['A', 10], ['B', 16], ['C', 20], ['D', 35], ['E', 40], ['F', 50]].find((x) => x[1] >= kva - 1e-9);
    L.push({ t: 'Inverter', np: { d: 'Fornitura e posa di inverter ' + inv.marca + ' ' + tg.m + ' (' + (mono ? 'monofase' : 'trifase') + ', ' + fvK(kva, kva % 1 ? 1 : 0) + ' kW) o equivalente, conforme alla CEI 0-21', u: 'cad', rif: rifInv ? (mono ? 'L20.030.020.' : 'L20.030.030.') + rifInv[0] : '', k: 'fv' }, q: 1,
      n: ['Le voci del prezzario citano regole non più in vigore (DK 5940, CEI 11-20)' + (mono ? '' : ' e partono da 10 kVA') + ': il prezzo si scrive nel computo.'] });
    if (FV.bat) L.push({ t: 'Batteria', np: { d: 'Fornitura e posa di sistema di accumulo' + (inv.bat ? ' compatibile (' + inv.bat + ')' : '') + ', compresi collegamenti', u: 'cad', k: 'fv' }, q: 1, n: ['Nessuna voce nel prezzario.'] });
    if (!R) { manca.push('Completa i passi Cavi e Protezioni: senza, mancano cavi, interruttori e scaricatori.'); return { L: L, manca: manca }; }
    // 2. cavi
    if (R.dc.lOk && R.dc.s && FVCO_DC[R.dc.s]) {
      L.push({ t: 'Cavo DC (stringhe)', c: 'L20.020.010.' + FVCO_DC[R.dc.s], q: Math.ceil(2 * cv.lDc * nStr), vic: true,
        n: ['Quantità: 2 conduttori (+ e −) × ' + fvKs(cv.lDc) + ' m × ' + nStr + (nStr === 1 ? ' stringa' : ' stringhe') + '; la lunghezza è quella del percorso più lungo, quindi per eccesso.', 'Nel prezzario il cavo solare è l’FG21M21, la sigla precedente all’H1Z2Z2-K del calcolo: voce vicina.'] });
    } else manca.push('Cavo DC: scrivi la lunghezza nel passo Cavi.');
    if (R.ac.lOk && R.ac.s) {
      const j = FVCO_AC[R.ac.s];
      if (mono && j !== undefined) {
        const aria = cv.posaAc === 'aria';
        L.push({ t: 'Linea AC', c: 'L01.020.010.' + (aria ? 'PQRST' : 'ABCDE')[j], q: Math.ceil(cv.lAc), vic: true,
          n: ['Voce «dorsale 2 × ' + fvK(R.ac.s, R.ac.s % 1 ? 1 : 0) + ' mm² + terra ' + (aria ? 'in canalina' : 'in tubo corrugato') + '»: comprende tubo o canalina e tracce. Nel prezzario il cavo è FS17, il calcolo usa ' + R.ac.sigla + ': voce vicina.'] });
      } else L.push({ t: 'Linea AC', np: { d: 'Fornitura e posa di cavo ' + R.ac.sigla + ' mm², compresi tubo e accessori', u: 'm', k: 'fv' }, q: Math.ceil(cv.lAc),
        n: [mono ? 'Il prezzario ha la dorsale monofase fino a 10 mm².' : 'Il prezzario non ha il cavo a 5 conduttori per il trifase.'] });
    } else manca.push('Linea AC: scrivi la lunghezza nel passo Cavi.');
    // 3. lato DC: sezionatori, fusibili, scaricatori, quadretto di campo
    const qsA = R.qs.a;
    if (qsA <= 32) L.push({ t: 'Sezionatore DC', c: 'L20.040.020.' + (qsA <= 20 ? 'A' : 'B'), q: nIns,
      n: ['Uno per ingresso dell’inverter, da almeno ' + fvK(qsA, 1) + ' A e 1000 V in continua, su guida DIN nel quadretto di campo. Fuori quadro: versione in cassetta IP66 (L20.040.020.' + (qsA <= 20 ? 'C' : 'D') + ').', 'Se l’inverter ha già il sezionatore DC a bordo, valuta se toglierlo.'] });
    else L.push({ t: 'Sezionatore DC', np: { d: 'Interruttore di manovra-sezionatore DC 1000 V, almeno ' + fvK(qsA, 1) + ' A', u: 'cad', k: 'fv' }, q: nIns, n: ['Il prezzario arriva a 32 A.'] });
    const fs = R.fus.filter((f) => f.serve && !f.ko);
    if (fs.length) {
      const nf = fs.reduce((a, f) => a + f.s, 0);
      L.push({ t: 'Fusibili di stringa', np: { d: 'Fusibile gPV 1000 V DC da ' + fvK(fs[0].inMin, 1) + '–' + fvK(fs[0].inMax, 1) + ' A con portafusibile sezionabile', u: 'cad', k: 'fv' }, q: 2 * nf,
        n: ['Nessuna voce adatta nel prezzario (i portafusibili L01.040.030 sono per l’alternata). Quantità: uno su ogni polo di ogni stringa protetta, da riscontrare sulla norma e sul manuale dell’inverter.'] });
    }
    L.push({ t: 'Scaricatore DC', np: { d: 'Scaricatore di sovratensione tipo 2 per fotovoltaico, Ucpv almeno ' + Math.ceil(R.spdDc.u) + ' V DC', u: 'cad', k: 'fv' }, q: nIns,
      n: ['Il prezzario non ha scaricatori in continua per il fotovoltaico. Quantità: uno per ingresso (o uno con più ingressi, secondo il prodotto).'] });
    L.push({ t: 'Quadretto di campo (DC)', c: 'L01.060.070.' + (nIns > 1 ? 'D' : 'C'), q: 1, vic: true,
      n: ['Taglia proposta dall’app (' + (nIns > 1 ? 12 : 9) + ' moduli DIN), da riscontrare con gli apparecchi scelti. IP54/65 se è all’aperto.'] });
    // 4. lato AC
    const In = R.ac.In, idn = cv.idn || 0;
    const mtd = R.rcd === 'A' && R.icc <= 10 ? fvcoMtd(In, mono, idn) : null;
    if (mtd) {
      L.push({ t: 'Magnetotermico-differenziale', c: mtd, q: 1,
        n: ['Un solo apparecchio: magnetotermico curva C ' + In + ' A, 10 kA (serve ' + R.icc + ' kA), differenziale tipo A da ' + (idn === 0.03 ? '30' : '300') + ' mA, ' + (mono ? '1P+N' : '4P') + '.'] });
    } else {
      const mt = fvcoMt(R.icc, In, mono);
      if (mt) L.push({ t: 'Magnetotermico', c: mt.c, q: 1, n: ['Curva C, ' + (In || '—') + ' A, ' + (mono ? '1P+N' : '4P') + ', potere di interruzione ' + mt.kA + ' kA (serve ' + R.icc + ' kA). Curva da riscontrare sul manuale dell’inverter.'] });
      else L.push({ t: 'Magnetotermico', np: { d: 'Interruttore magnetotermico curva C ' + (In || '…') + ' A, ' + (mono ? '1P+N' : '4P') + ', Icn ≥ ' + R.icc + ' kA', u: 'cad', k: 'fv' }, q: 1, n: ['Nessuna voce adatta nel prezzario.'] });
      const tip = R.rcd || 'A o B (da scegliere nel passo Protezioni)';
      L.push({ t: 'Differenziale', np: { d: 'Interruttore differenziale tipo ' + tip + ', ' + (idn ? fvK(idn * 1000, 0) + ' mA' : 'sensibilità da scegliere') + ', ' + (mono ? '2P' : '4P') + ', In ≥ ' + (In || '…') + ' A', u: 'cad', k: 'fv' }, q: 1,
        n: [R.rcd === 'B' ? 'Il prezzario non ha differenziali di tipo B.' : !idn ? 'Scegli la sensibilità nel passo Protezioni: con 30 o 300 mA e tipo A l’app usa il magnetotermico-differenziale del prezzario.' : idn === 0.1 ? 'Il prezzario ha solo 30 e 300 mA.' : R.icc > 10 ? 'I magnetotermici-differenziali del prezzario arrivano a 10 kA.' : 'Nessuna voce adatta nel prezzario per questa taglia.'] });
    }
    L.push({ t: 'Scaricatore AC tipo 2', c: 'L05.040.070.A', q: 1, vic: mono,
      n: ['Classe II, 4 poli, Uc 275 V (serve almeno 253 V).' + (mono ? ' Per il monofase ne bastano 2 poli: voce vicina.' : '')] });
    if (R.spdAc.t1) L.push({ t: 'Scaricatore AC tipo 1', c: 'L05.040.030.A', q: mono ? 2 : 4, n: ['Con il parafulmine: classe I unipolare 255 V, uno per conduttore (' + (mono ? 'fase e neutro' : 'tre fasi e neutro') + ') all’arrivo della linea.'] });
    L.push({ t: 'Quadretto AC', c: 'L01.060.070.' + (mono ? 'B' : 'C'), q: 1, vic: true, n: ['Taglia proposta dall’app (' + (mono ? 6 : 9) + ' moduli DIN), da riscontrare con gli apparecchi scelti.'] });
    manca.push('Non compresi: conduttori di protezione ed equipotenziali (lunghezze da progetto, voci L05.010 e L01.020.050), opere edili, ponteggi e sicurezza, pratiche e connessione. Il contatore M2, se serve, è del distributore.');
    return { L: L, manca: manca };
  }
  function fvcoSig(L) { return JSON.stringify(L.map((r) => [r.c || r.np.d, r.q])); }

  function fvCoHtml() {
    let h = '<div class="sCard skCard" id="fvCo"><p class="sNota">Voci del Prezzario Regione Campania 2026 dove ce n’è una adatta; il resto come «nuovo prezzo» da scrivere nel computo. Prezzi IVA esclusa, con spese generali e utile.</p>';
    if (!CS.D) {
      if (!CS.busy && !CS.err) csLoad();
      return h + '<p class="sNota">' + (CS.err ? fcE(CS.err) : 'Carico il prezzario (circa 400 kB)…') + '</p>' + (CS.err ? '<button type="button" class="sBtn" data-fco="retry">Riprova</button>' : '') + '</div>';
    }
    const K = fvcoRighe();
    let eu = 0, nNp = 0;
    h += K.L.map((r) => {
      let det, imp = '';
      if (r.c) {
        const v = csV(r.c);
        if (!v) return '';
        eu += v[4] * r.q; imp = csEu(v[4] * r.q);
        det = fcE(r.c) + ' · ' + csEu(v[4]) + '/' + fcE(csU(v[3])) + ' × ' + csN(r.q, r.q % 1 ? 2 : 0) + ' ' + fcE(csU(v[3])) + (r.vic ? ' · <i class="amb">voce vicina, da guardare</i>' : '');
      } else {
        nNp++; imp = 'nuovo prezzo';
        const rv = r.np.rif ? csV(r.np.rif) : null;
        det = 'Nuovo prezzo · ' + csN(r.q, r.q % 1 ? 2 : 0) + ' ' + fcE(csU(r.np.u)) + ' · prezzo da scrivere' + (rv ? ' · nel prezzario solo ' + fcE(rv[0]) + ' (' + csEu(rv[4]) + '/' + fcE(csU(rv[3])) + ', superata)' : '');
      }
      return '<div class="skRw"><div class="skTop"><b>' + fcE(r.t) + '</b><em>' + imp + '</em></div><span class="skDet">' + det + '</span>' +
        (r.np ? '<small class="sNota">' + fcE(r.np.d) + '</small>' : '') + r.n.map((x) => '<small class="sNota">' + fcE(x) + '</small>').join('') + '</div>';
    }).join('');
    h += '<div class="skTot"><span>Voci del prezzario</span><b>' + csEu(eu) + '</b></div>';
    if (nNp) h += '<div class="skTot"><span>Nuovi prezzi da scrivere</span><b>' + nNp + '</b></div>';
    h += K.manca.map((x) => '<p class="sNota">' + fcE(x) + '</p>').join('');
    const sig = fvcoSig(K.L), gia = FVCO.sent === sig;
    if (K.L.length) {
      h += '<p class="psWhy" id="fvCoWhy"' + (gia ? '' : ' hidden') + '>Già mandato al computo. Se cambi l’impianto, puoi mandarlo di nuovo.</p>' +
        '<button type="button" class="sBtn pri" data-fco="go"' + (gia ? ' disabled' : '') + '>Manda al computo · ' + K.L.length + (K.L.length === 1 ? ' riga' : ' righe') + '</button>';
      if (FVCO.sent) h += '<button type="button" class="sBtn" data-fco="open">Apri il computo ›</button>';
    }
    h += '<p class="sNota">Nel computo i nuovi prezzi hanno la descrizione già scritta: aggiungi il prezzo da un preventivo o da un listino, comprensivo di spese generali e utile come le voci del prezzario. Per i lavori privati il prezzario è un’indicazione.</p></div>';
    return h;
  }
  function fvCoSend() {
    const K = fvcoRighe(); if (!K.L.length || !CS.D) return;
    let nuove = 0, somm = 0;
    K.L.forEach((r) => {
      if (r.c) {
        const ex = CS.righe.find((x) => x.c === r.c && !x.np);
        if (ex) { ex.q = Math.round(((ex.q > 0 ? ex.q : 0) + r.q) * 1000) / 1000; somm++; } else { CS.righe.push({ c: r.c, q: r.q }); nuove++; }
      } else {
        const ex = CS.righe.find((x) => x.np && x.np.d === r.np.d && x.np.u === r.np.u);
        if (ex) { ex.q = Math.round(((ex.q > 0 ? ex.q : 0) + r.q) * 1000) / 1000; somm++; } else { csNpAdd(r.np, r.q); nuove++; }
      }
    });
    csBozza();
    FVCO.sent = fvcoSig(K.L);
    toast(nuove + (nuove === 1 ? ' riga aggiunta' : ' righe aggiunte') + ' al computo' + (somm ? ', ' + somm + ' sommat' + (somm === 1 ? 'a' : 'e') + ' a quelle che c’erano' : '') + '.', 2800);
    fviRender();
  }
  // dopo il caricamento del prezzario, ridisegna il Fotovoltaico se è aperto e mostra i costi
  function fvCoAfter() { if ($('fvi') && !$('fvi').hidden && $('fvCo')) fviRender(); }
  window.fvCoHtml = fvCoHtml;
  window.fvCoAfter = fvCoAfter;

  $('fviBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fco]'); if (!b) return;
    haptic();
    const d = b.dataset.fco;
    if (d === 'retry') { CS.err = ''; csLoad(); fviRender(); return; }
    if (d === 'go') { fvCoSend(); return; }
    if (d === 'open') csOpen('c');
  });
