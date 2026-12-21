/* Orientis – v106: cavi e protezioni del fotovoltaico (calcolo puro, senza interfaccia).
   Fonti (lette il 16/12/2026):
   - ABB, Quaderno di applicazione tecnica n. 10 «Impianti fotovoltaici» (ed. spagnola 1TXA007109G0701):
     3.4.2 corrente di progetto 1,25·Isc e caduta di tensione 1–2%; 6.1.1–6.1.2 protezione dei cavi e correnti inverse
     (fino a 3 stringhe in parallelo nessuna protezione; con 3 o più serve se Iz < (x−1)·1,25·Isc); 6.3 fusibili di stringa
     1,25·Isc ≤ In ≤ 2·Isc; 5.3 differenziale di tipo B dopo un inverter senza trasformatore, salvo che l'inverter non immetta
     correnti di guasto continue; 6.4.2 SPD tipo 2 lato DC con tensione oltre 1,25·Uoc e In ≥ 5 kA, consigliato oltre 10 m
     tra moduli e inverter; lato AC tipo 2 oltre 1,1·Uo e In ≥ 5 kA; tipo 1 all'origine se c'è un impianto parafulmine.
   - CEI 0-21 consolidata 2025-04 (testo sul sito CEI), 5.1.3: corrente di cortocircuito convenzionale al punto di consegna
     6 kA monofase, 10 kA trifase fino a 33 kW disponibili, 15 kA trifase oltre 33 kW.
   - CEI 64-8, art. 433.2 (riportato da dispensa Univ. Messina): Ib ≤ In ≤ Iz e If ≤ 1,45·Iz, sempre vera con interruttori
     CEI EN 60898 (If = 1,45·In). Art. 434.3 (riportato da relazioni di progetto): Icc max ≤ potere di interruzione; I²t ≤ K²S².
   - Cavo solare H1Z2Z2-K (EN 50618): portate a 60 °C ambiente, 120 °C conduttore, cavo singolo in aria / su superficie /
     due cavi a contatto su superficie; fattori per temperatura (70 °C 0,92 · 80 °C 0,84 · 90 °C 0,75) e per raggruppamento
     (scheda tecnica Eupen 03/2024, sez. 4.9; stesse portate nella scheda General Cavi e Lapp). Resistenze a 20 °C dei
     conduttori stagnati di classe 5: scheda General Cavi (2,5: 8,21 · 4: 5,09 · 6: 3,39 · 10: 1,95 · 16: 1,24 Ω/km).
   - Cavo AC multipolare FG16OR16 (HEPR, 90 °C): portate a 30 °C «in aria» e «in tubo in aria» della scheda Prysmian, uguali
     a IEC 60364-5-52 tabella B.52.1, metodi E e B2 (scheda Eupen 05/2022 e guida Schneider, fig. G21); fattori per la
     temperatura (IEC 60364-5-52, B.52.14). Resistenze a 20 °C di classe 5: scheda del cavo (13,3 · 7,98 · 4,95 · 3,30 ·
     1,91 · 1,21 Ω/km). In Italia il riferimento delle portate è la CEI-UNEL 35024/1 (a pagamento, non letta): da riscontrare.
   Scelte dell'app (da riscontrare, nessuna norma letta le fissa): sezione DC minima 4 mm² (quella dei cavi dei moduli);
   resistenza dei cavi calcolata a 90 °C (temperatura massima di esercizio dei due cavi) con coefficiente del rame 0,00393/°C;
   cosφ = 1 e reattanza trascurata nella caduta AC; fattore di raggruppamento applicato a tutte le pose.
   v107 (fonti lette il 17/12/2026):
   - CEI 64-8 Parte 5, progetto in inchiesta pubblica C.1327:2023-10 (sito CEI): 523.1.2 le portate sono conformi se non superano
     quelle delle tabelle CEI-UNEL 35024/1, 35024/2 e 35026; 523.7 con posa che cambia vale il tratto più severo; 543.1.3 conduttore
     di protezione non in un cavo: minimo 2,5 mm² con protezione meccanica, 4 mm² senza; 547.1.1 equipotenziale principale 6 mm².
     Tabella 54F (sezione del PE rispetto alla fase) non letta. Valori del CEI 64-8 vigente: da riscontrare.
   - Portate FG16OR16 a 30 °C in aria e in tubo in aria: uguali nelle schede Prysmian e nella tabella di Special Cavi (con gli stessi
     fattori di temperatura per EPR e di raggruppamento). La tabella CEI-UNEL 35024/1 non è stata letta: da riscontrare.
   - Guida CEI 82-25 (ed. 2011, copia dell'Università di Bologna): moduli in classe II, cornici metalliche non a terra (CEI 64-8);
     generatore gestito come sistema IT, nessun polo a terra.
   - ABB, Quaderno n. 10, ed. italiana: 4.1.2 i moduli reggono in genere una corrente inversa di 2,5–3 Isc; cap. 5 nota 3: per far
     funzionare il controllo d'isolamento dell'inverter si collegano a terra cornici e strutture anche se di classe II; 5.2.2 masse
     lato AC in sistema TT: Re ≤ 50 / Idn.
   - ARERA, delibera 595/2014, Allegato A: 2.1 la misura dell'energia prodotta si fa quando una norma o una regola la richiede;
     3.1 se coincide con l'energia immessa si usa il contatore di scambio; 4.1 in bassa tensione installa e mantiene il contatore il
     gestore di rete (tranne impianti oltre 20 kW entrati in esercizio prima del 27/8/2012); 6.2 il più vicino possibile all'inverter,
     accessibile in sicurezza. Regole poi riunite nel TIME: versione in vigore da riscontrare.
   v108 (17/12/2026): dati delle schede d'esempio (fv-esempi.js): fusibile massimo dei moduli, interruttore e differenziale
   indicati dai costruttori degli inverter. Scelta dell'app, da riscontrare (IEC 62548 non letta): la corrente di ritorno
   ((stringhe − 1) × 1,25 × Isc) non deve superare il fusibile massimo del modulo, altrimenti servono i fusibili, e il fusibile
   di stringa non va sopra quel valore. Tenuta al cortocircuito: I²t ≤ K²S² (CEI 64-8 art. 434.3) con K = 143 per cavi in rame
   isolati in EPR/HEPR (valore riportato in una relazione di calcolo pubblicata sul sito del Ministero dell'Ambiente).
   v116 (21/12/2026): tubi e canaline. Diametri esterni dalle schede, valore massimo (da riscontrare con il cavo scelto):
   H1Z2Z2-K 4 · 6 · 10 · 16 mm²: 5,9 · 6,6 · 7,8 · 8,9 mm (massimo tra le schede Nexans, RS e Zonn lette il 21/12/2026);
   FG16OR16 3G e 5G: La Triveneta Cavi, diametro esterno massimo (schede lette il 21/12/2026; 5G16 dalla scheda dell'FG16OM16 dello
   stesso costruttore, uguale all'OR16 nelle altre sezioni). Regole di riempimento: la bozza CEI 64-8 Parte 5 (C.1327:2023-10, 522.8.1.1)
   chiede solo che i cavi si possano sfilare, senza numeri; il catalogo canali ABB usa un coefficiente di riempimento del 50%
   «secondo CEI 64-8»; il diametro interno del tubo ≥ 1,3 volte il cerchio che racchiude il fascio è la regola di uso comune
   (fonte non letta). Tutti e due i valori: da riscontrare. Cerchio che racchiude n cavi uguali: valori noti dell'impacchettamento
   di cerchi (n fino a 19), cavi disposti nel modo più compatto.
   v111 (revisione del 19/12/2026): con 3 o più stringhe sullo stesso ingresso i fusibili per il cavo servono solo se la portata
   del cavo è sotto (stringhe − 1) × 1,25 × Isc, come scrive la fonte ABB (6.1.2); prima con 4 o più stringhe servivano sempre. */
'use strict';

const FVC = (function () {
  const ALFA = 0.00393, T_R = 90;
  const rCaldo = (r20) => r20 * (1 + ALFA * (T_R - 20));
  // cavo solare H1Z2Z2-K
  const DC = {
    S: [4, 6, 10, 16],
    iz: { aria: [55, 70, 98, 132], sup: [52, 67, 93, 125], aff: [44, 57, 79, 107] },
    r20: [5.09, 3.39, 1.95, 1.24],
    kT: [[60, 1], [70, 0.92], [80, 0.84], [90, 0.75]]
  };
  // cavo multipolare FG16OR16: 2 conduttori caricati (monofase) e 3 (trifase)
  const AC = {
    S: [1.5, 2.5, 4, 6, 10, 16],
    iz: { aria: { 2: [26, 36, 49, 63, 86, 115], 3: [23, 32, 42, 54, 75, 100] }, tubo: { 2: [22, 30, 40, 51, 69, 91], 3: [19.5, 26, 35, 44, 60, 80] } },
    r20: [13.3, 7.98, 4.95, 3.30, 1.91, 1.21],
    kT: [[25, 1.04], [30, 1], [35, 0.96], [40, 0.91], [45, 0.87], [50, 0.82]]
  };
  // raggruppamento in fascio, in tubo o in canale (stessa tabella in EN 50618 e IEC 60364-5-52 B.52.17)
  const KG = [1, 0.8, 0.7, 0.65, 0.6, 0.57, 0.54, 0.52, 0.5];
  const TAGLIE = [10, 16, 20, 25, 32, 40, 50, 63];
  // v116: diametri esterni massimi (mm) e cerchio che racchiude n cavi uguali (in diametri di cavo)
  const DIAM = { dc: { 4: 5.9, 6: 6.6, 10: 7.8, 16: 8.9 }, ac3: { 1.5: 12.5, 2.5: 13.6, 4: 14.9, 6: 16.2, 10: 18.2, 16: 20.6 }, ac5: { 1.5: 14.4, 2.5: 15.6, 4: 17.3, 6: 18.9, 10: 21.5, 16: 24.4 } };
  const FASCIO = [0, 1, 2, 2.1547, 2.4142, 2.7013, 3, 3, 3.3048, 3.6131, 3.8130, 3.9238, 4.0296, 4.2360, 4.3284, 4.5213, 4.6154, 4.7920, 4.8637, 4.8637];
  const RIEMP = 1.3, CANALE = 0.5;
  const su1 = (x) => Math.ceil(x * 10 - 1e-9) / 10;
  function involucro(n, d, tu, w, h) {
    if (!(d > 0) || n < 1 || n >= FASCIO.length) return null;
    const Dc = FASCIO[n] * d, area = n * Math.PI * d * d / 4;
    return { n: n, d: d, Dc: Dc, tuMin: su1(RIEMP * Dc), area: area, caMin: Math.ceil(area / CANALE), tu: tu > 0 ? tu : null, w: w > 0 ? w : null, h: h > 0 ? h : null,
      tuOk: tu > 0 ? tu >= RIEMP * Dc : null, caOk: w > 0 && h > 0 ? w * h * CANALE >= area : null, caUtil: w > 0 && h > 0 ? w * h : null };
  }
  const kTab = (t, x) => { const r = t.find((y) => y[0] === x); return r ? r[1] : t[t.length - 1][1]; };
  const kGr = (n) => KG[Math.max(1, Math.min(KG.length, n)) - 1];

  function calcola(p) {
    const cv = p.cv, m = p.m, R = {};
    // ---- lato DC: ogni stringa ha il suo cavo fino all'inverter ----
    const nStr = p.ins.reduce((a, x) => a + x.s, 0);
    const gr = cv.grDc > 0 ? cv.grDc : nStr;
    const ib = 1.25 * m.isc, kT = kTab(DC.kT, cv.tDc), kG = kGr(gr), col = DC.iz[cv.posaDc] || DC.iz.aff;
    const izc = (i) => col[i] * kT * kG;
    let iP = DC.S.findIndex((s, i) => izc(i) >= ib);
    const nMin = Math.min(...p.ins.map((x) => x.n));
    const dvAt = (i) => cv.lDc > 0 ? 100 * 2 * cv.lDc * m.imp * rCaldo(DC.r20[i]) / 1000 / (nMin * m.vmp) : null;
    let iV = iP < 0 ? -1 : iP;
    if (iV >= 0 && cv.lDc > 0) { while (iV < DC.S.length && dvAt(iV) > cv.dvDc) iV++; if (iV >= DC.S.length) iV = -1; }
    R.dc = { ib: ib, kT: kT, kG: kG, gr: gr, nStr: nStr, iP: iP, sP: iP >= 0 ? DC.S[iP] : null, i: iV, s: iV >= 0 ? DC.S[iV] : null,
      iz: iV >= 0 ? col[iV] : null, izc: iV >= 0 ? izc(iV) : null, dv: iV >= 0 ? dvAt(iV) : null, dvP: iP >= 0 ? dvAt(iP) : null,
      r: iV >= 0 ? rCaldo(DC.r20[iV]) : null, nMin: nMin, lOk: cv.lDc > 0 };
    // fusibili di stringa, ingresso per ingresso
    R.fus = p.ins.map((x) => {
      const izS = R.dc.izc || 0, lim = (x.s - 1) * 1.25 * m.isc, fm = m.fus > 0 ? m.fus : null;
      const perCavo = x.s >= 3 && izS < lim, perMod = !!fm && x.s > 1 && lim > fm;
      const inMin = 1.25 * m.isc, inMax = fm ? Math.min(2 * m.isc, fm) : 2 * m.isc;
      return { k: x.k, s: x.s, serve: perCavo || perMod, perCavo: perCavo, perMod: perMod, lim: lim, fusMod: fm, inMin: inMin, inMax: inMax, ko: (perCavo || perMod) && inMax < inMin };
    });
    // sezionatore e scaricatore DC
    R.qs = { a: Math.max(...p.ins.map((x) => 1.25 * x.s * m.isc)), v: Math.max(...p.ins.map((x) => x.voc)) };
    R.spdDc = { u: Math.max(...p.ins.map((x) => 1.25 * x.n * m.voc)), vocF: R.qs.v, cons: cv.lDc > 10 };
    // ---- lato AC ----
    const nc = p.fasi === 1 ? 2 : 3, U = p.fasi === 1 ? 230 : 400;
    const ibA = cv.iacMan > 0 ? cv.iacMan : p.fasi === 1 ? p.pac / 230 : p.pac / (Math.sqrt(3) * 400);
    const In = TAGLIE.find((a) => a >= ibA) || null;
    const kTa = kTab(AC.kT, cv.tAc), kGa = kGr(cv.grAc);
    const izA = (i) => cv.posaAc === 'man' ? cv.izMan : AC.iz[cv.posaAc === 'aria' ? 'aria' : 'tubo'][nc][i] * kTa * kGa;
    let jP = In ? AC.S.findIndex((s, i) => izA(i) >= In) : -1;
    const dvA = (i) => cv.lAc > 0 ? (p.fasi === 1 ? 2 : Math.sqrt(3)) * cv.lAc * ibA * rCaldo(AC.r20[i]) / 1000 / U * 100 : null;
    let jV = jP;
    if (jV >= 0 && cv.lAc > 0) { while (jV < AC.S.length && dvA(jV) > cv.dvAc) jV++; if (jV >= AC.S.length) jV = -1; }
    R.ac = { ib: ibA, In: In, nc: nc, U: U, kT: kTa, kG: kGa, jP: jP, sP: jP >= 0 ? AC.S[jP] : null, j: jV, s: jV >= 0 ? AC.S[jV] : null,
      iz: jV >= 0 && cv.posaAc !== 'man' ? AC.iz[cv.posaAc === 'aria' ? 'aria' : 'tubo'][nc][jV] : null, izc: jV >= 0 ? izA(jV) : null,
      dv: jV >= 0 ? dvA(jV) : null, dvP: jP >= 0 ? dvA(jP) : null, r: jV >= 0 ? rCaldo(AC.r20[jV]) : null, lOk: cv.lAc > 0,
      sigla: jV >= 0 ? 'FG16OR16 ' + (p.fasi === 1 ? '3G' : '5G') + String(AC.S[jV]).replace('.', ',') : null };
    // v108: interruttore indicato dal costruttore dell'inverter e tenuta del cavo al cortocircuito
    R.ac.mtF = p.mtF > 0 ? p.mtF : null; R.ac.mtTipo = p.mtTipo || null;
    R.ac.mtKo = !!(R.ac.mtF && R.ac.In && R.ac.mtTipo === 'massimo' && R.ac.In > R.ac.mtF);
    R.ac.mtDiv = !!(R.ac.mtF && R.ac.In && R.ac.mtTipo !== 'massimo' && R.ac.In !== R.ac.mtF);
    const sK = R.ac.s || R.ac.sP; R.ac.k2s2 = sK ? 143 * 143 * sK * sK : null; R.ac.sK = sK || null;
    R.rcdInv = p.rcdInv || null;
    R.icc = cv.iccMan > 0 ? cv.iccMan : p.fasi === 1 ? 6 : cv.oltre33 ? 15 : 10;
    R.rcd = cv.rcd === 'A' ? 'A' : cv.rcd === 'B' ? 'B' : null;
    R.spdAc = { u: 1.1 * 230, t1: cv.lps === 'si' };
    // v107: terra, conduttore di protezione, misura dell'energia prodotta
    R.terra = { cl2: cv.cl2 || null, idn: cv.idn > 0 ? cv.idn : null, reMax: cv.idn > 0 ? 50 / cv.idn : null };
    R.pe = { s: R.ac.s || R.ac.sP || null, sep: [2.5, 4], eqp: 6 };
    R.m2 = cv.m2 || null;
    // fusibili: corrente di ritorno nel caso peggiore (tutte le altre stringhe dell'ingresso verso quella guasta)
    R.fus.forEach((f) => { f.iRit = (f.s - 1) * 1.25 * m.isc; f.modMin = 2.5 * m.isc; });
    // v116: tubi e canaline
    const dDc = R.dc.s || R.dc.sP, dAc = R.ac.s || R.ac.sP;
    R.cond = {
      dc: involucro(2 * R.dc.gr, dDc ? DIAM.dc[dDc] : 0, cv.tuDc, cv.wDc, cv.hDc),
      ac: involucro(cv.grAc, dAc ? DIAM[p.fasi === 1 ? 'ac3' : 'ac5'][dAc] : 0, cv.tuAc, cv.wAc, cv.hAc)
    };
    return R;
  }
  return { calcola: calcola, DC: DC, AC: AC, DIAM: DIAM, FASCIO: FASCIO, RIEMP: RIEMP, CANALE: CANALE, KG: KG, TAGLIE: TAGLIE, ALFA: ALFA, T_R: T_R, rCaldo: rCaldo };
})();
if (typeof window !== 'undefined') window.FVC = FVC;
