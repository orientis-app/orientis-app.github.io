/* Orientis – v105: schema unifilare del fotovoltaico.
   Il disegno si costruisce una volta sola, in millimetri su un foglio A3 orizzontale (420 × 297), con poche primitive
   (linee, rettangoli, cerchi, testi), e si scrive in tre formati senza librerie: SVG (anteprima nella pagina), PDF e DXF (R12).
   Simboli secondo l'uso corrente della CEI EN 60617 (da riscontrare). I dati arrivano da impianto.js (fvSchemaDati). */
'use strict';

const FVS = (function () {
  const W = 420, H = 297;

  /* ---------- primitive ---------- */
  function nuovo() {
    const el = [];
    const g = {
      el: el,
      l(x1, y1, x2, y2, s) { el.push(Object.assign({ t: 'l', x1: x1, y1: y1, x2: x2, y2: y2 }, s || {})); return g; },
      r(x, y, w, h, s) { el.push(Object.assign({ t: 'r', x: x, y: y, w: w, h: h }, s || {})); return g; },
      c(x, y, r, s) { el.push(Object.assign({ t: 'c', x: x, y: y, r: r }, s || {})); return g; },
      p(pts, s) { for (let i = 1; i < pts.length; i++) g.l(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], s); return g; },
      tx(x, y, txt, s) { el.push(Object.assign({ t: 't', x: x, y: y, txt: String(txt), s: 2.5, a: 'l' }, s || {})); return g; }
    };
    return g;
  }

  /* larghezze di Helvetica (millesimi), per centrare e andare a capo: le stesse nel PDF */
  const HW = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  const BASE = { 'à': 'a', 'è': 'e', 'é': 'e', 'ì': 'i', 'ò': 'o', 'ù': 'u', 'À': 'A', 'È': 'E', 'É': 'E', 'Ì': 'I', 'Ò': 'O', 'Ù': 'U' };
  function larg(txt, s, b) {
    let w = 0;
    for (const ch of String(txt)) {
      const c = (BASE[ch] || ch).charCodeAt(0);
      w += c >= 32 && c <= 126 ? HW[c - 32] : ch === '·' ? 278 : ch === '’' ? 222 : ch === '…' ? 1000 : ch === '–' ? 556 : ch === '×' ? 584 : ch === '°' ? 400 : 556;
    }
    return w / 1000 * s * (b ? 1.07 : 1);
  }
  function aCapo(txt, max, s) {
    const out = []; let r = '';
    String(txt).split(' ').forEach((p) => { const t = r ? r + ' ' + p : p; if (larg(t, s) > max && r) { out.push(r); r = p; } else r = t; });
    if (r) out.push(r);
    return out;
  }

  /* ---------- simboli (in mm, sul filo orizzontale y) ---------- */
  // interruttore fra x-4 e x+4: 'mt' magnetotermico (croce), 'qs' sezionatore sotto carico (sbarra e cerchietto), 'id' differenziale (croce e toroide)
  function interr(g, x, y, tipo, ly) {
    const s = { ly: ly };
    g.l(x - 4, y, x + 3, y - 3.4, s);
    if (tipo === 'qs') { g.l(x + 4, y - 1.8, x + 4, y + 1.8, s); g.c(x + 4, y, 0.7, s); }
    else { g.l(x + 2.9, y - 1.1, x + 5.1, y + 1.1, s); g.l(x + 2.9, y + 1.1, x + 5.1, y - 1.1, s); }
    if (tipo === 'id') { g.c(x - 7.5, y, 1.6, s); g.p([[x - 7.5, y - 1.6], [x - 7.5, y - 4.4], [x - 0.6, y - 4.4], [x - 0.6, y - 1.9]], { ly: ly, dash: 1 }); }
  }
  function modulo(g, x, y, ly, k) {
    const s = { ly: ly }; k = k || 1;
    g.r(x - 5 * k, y - 3.5 * k, 10 * k, 7 * k, s); g.l(x - 5 * k, y + 3.5 * k, x + 5 * k, y - 3.5 * k, s);
    [-3.2, -0.6].forEach((d) => { d *= k; g.l(x + d - 2.2 * k, y - 8.6 * k, x + d, y - 5.4 * k, s); g.l(x + d, y - 5.4 * k, x + d - 1.2 * k, y - 5.9 * k, s); g.l(x + d, y - 5.4 * k, x + d + 0.1 * k, y - 6.7 * k, s); });
  }
  function inverter(g, x, y, w, h, ly) {
    const s = { ly: ly };
    g.r(x, y, w, h, { ly: ly, lw: 0.5 }); g.l(x, y + h, x + w, y, s);
    const u = Math.min(w, h) / 28;
    g.l(x + 4 * u, y + 5 * u, x + 10 * u, y + 5 * u, s); g.l(x + 4 * u, y + 7 * u, x + 10 * u, y + 7 * u, s);
    const sx = x + w - 11 * u, sy = y + h - 6 * u, pts = [];
    for (let i = 0; i <= 12; i++) pts.push([sx + i * 0.6 * u, sy - Math.sin(i / 12 * Math.PI * 2) * 1.4 * u]);
    g.p(pts, s);
  }
  function spd(g, x, y, ly, lyT) {    // dal nodo (x,y) in giù: filo, scaricatore, terra
    g.c(x, y, 0.6, { ly: ly, f: 1 });
    g.l(x, y, x, y + 3, { ly: ly }); g.r(x - 1.6, y + 3, 3.2, 5.4, { ly: ly });
    g.l(x - 2.4, y + 9.2, x + 2.4, y + 2.2, { ly: ly }); g.l(x - 2.4, y + 9.2, x - 3.4, y + 9.2, { ly: ly });
    g.l(x, y + 8.4, x, y + 10.4, { ly: lyT }); terra(g, x, y + 10.4, lyT);
  }
  function terra(g, x, y, ly) {
    g.l(x, y, x, y + 1.6, { ly: ly });
    [[2.6, 1.6], [1.7, 2.7], [0.8, 3.8]].forEach((a) => g.l(x - a[0], y + a[1], x + a[0], y + a[1], { ly: ly }));
  }
  function contatore(g, x, y, ly) { g.c(x, y, 5.5, { ly: ly, lw: 0.45 }); g.tx(x, y + 0.9, 'kWh', { s: 2.4, a: 'c', ly: 'FV-TESTI' }); }
  function tacche(g, x, y, n, ly) { for (let i = 0; i < n; i++) g.l(x + i * 1.3 - 0.9, y + 1.5, x + i * 1.3 + 0.9, y - 1.5, { ly: ly }); }
  function batteria(g, x, y, ly) {
    const s = { ly: ly };
    g.l(x - 4, y, x + 4, y, { ly: ly, lw: 0.5 }); g.l(x - 2.2, y + 1.6, x + 2.2, y + 1.6, s); g.l(x - 4, y + 3.2, x + 4, y + 3.2, { ly: ly, lw: 0.5 }); g.l(x - 2.2, y + 4.8, x + 2.2, y + 4.8, s);
  }

  /* ---------- il disegno ---------- */
  function modello(d) {
    const g = nuovo(), TT = { ly: 'FV-TESTI' }, DC = 'FV-DC', AC = 'FV-AC', PE = 'FV-TERRA', Q = 'FV-QUADRI';
    const t = (x, y, s, o) => g.tx(x, y, s, Object.assign({}, TT, o || {}));
    g.r(10, 10, 400, 277, { ly: 'FV-CORNICE', lw: 0.7 });
    t(20, 23, 'SCHEMA UNIFILARE · IMPIANTO FOTOVOLTAICO ' + d.kwpTx + ' kWp', { s: 5, b: 1 });
    t(20, 30, 'Collegato alla rete BT del distributore · ' + (d.fasi === 1 ? 'monofase 230 V' : 'trifase 400 V') + (d.bat ? ' · con accumulo' : '') + ' · schema indicativo, non in scala', { s: 2.8 });

    // righe delle stringhe
    const righe = [];
    d.ins.forEach((I, ii) => { for (let j = 0; j < I.s; j++) righe.push({ ii: ii, j: j }); });
    const nR = righe.length, sp = nR > 4 ? Math.max(14, 80 / (nR - 1)) : 20;
    let y0 = 0; const ys = [];
    righe.forEach((r, i) => { if (i && r.ii !== righe[i - 1].ii) y0 += 8; ys.push(y0); y0 += sp; });
    const hR = ys[nR - 1] || 0, top = Math.max(70, 108 - hR / 2);
    righe.forEach((r, i) => { r.y = top + ys[i]; });
    const yIn = d.ins.map((I, ii) => { const q = righe.filter((r) => r.ii === ii); return (q[0].y + q[q.length - 1].y) / 2; });

    // campo fotovoltaico
    const cTop = top - 19, cBot = top + hR + 12;
    g.r(15, cTop, 92, cBot - cTop, { ly: Q, dash: 1 });
    t(18, cTop + 5, 'CAMPO FOTOVOLTAICO (DC)', { s: 2.6, b: 1 });
    righe.forEach((r, i) => {
      const I = d.ins[r.ii], y = r.y, xs = I.n > 3 ? [28, 44, 70] : [28, 44, 60].slice(0, I.n);
      t(20, y - 9.5, 'Ingresso ' + (I.k + 1) + (I.s > 1 ? ', stringa ' + (r.j + 1) : '') + ': ' + I.n + ' moduli in serie', { s: 2.2 });
      g.l(20, y, xs[0] - 5, y, { ly: DC });
      xs.forEach((x, k) => { modulo(g, x, y, DC); t(x, y + 7, k === xs.length - 1 ? String(I.n) : String(k + 1), { s: 2, a: 'c' }); if (k < xs.length - 1) g.l(x + 5, y, xs[k + 1] - 5, y, { ly: DC }); });
      if (I.n > 3) t(57, y + 0.8, '…', { s: 3, a: 'c' });
      t(18.5, y + 0.8, '+', { s: 2.2, a: 'c' });
      g.l(xs[xs.length - 1] + 5, y, 126, y, { ly: DC });
      tacche(g, 96, y, 2, DC);
      if (i === 0) t(84, y - 2.6, d.cDc || 'H1Z2Z2-K', { s: 1.9 });
    });

    // quadro di campo
    const qTop = cTop, qBot = Math.max(cBot, yIn[yIn.length - 1] + 22);
    g.r(114, qTop, 62, qBot - qTop, { ly: Q, dash: 1 });
    t(117, qTop + 5, 'QC · QUADRO DI CAMPO (DC)', { s: 2.6, b: 1 });
    t(117, qTop + 8.6, 'può essere integrato nell’inverter', { s: 2 });
    d.ins.forEach((I, ii) => {
      const q = righe.filter((r) => r.ii === ii), y = yIn[ii];
      if (q.length > 1) { g.l(126, q[0].y, 126, q[q.length - 1].y, { ly: DC }); q.forEach((r) => g.c(126, r.y, 0.6, { ly: DC, f: 1 })); }
      g.l(126, y, 136, y, { ly: DC });
      interr(g, 140, y, 'qs', DC);
      t(140, y - 5.6, 'QS' + (I.k + 1), { s: 2.2, a: 'c', b: 1 });
      g.l(144, y, 194, y, { ly: DC });
      spd(g, 156, y, DC, PE);
      t(159, y + 5, 'SPD tipo 2 DC', { s: 1.9 });
      t(140, y + 6, 'min. ' + d.qsA + ' A', { s: 1.9, a: 'c' });
      t(140, y + 8.8, 'min. ' + d.qsV + ' V', { s: 1.9, a: 'c' });
    });

    // inverter
    const yc = d.ins.length > 1 ? (yIn[0] + yIn[yIn.length - 1]) / 2 : yIn[0];
    const ih = Math.max(30, yIn[yIn.length - 1] - yIn[0] + 20), iy = yc - ih / 2, ix = 194, iw = 28;
    inverter(g, ix, iy, iw, ih, 'FV-SCHEMA');
    t(ix + iw / 2, iy - 15, 'INV · INVERTER', { s: 2.6, a: 'c', b: 1 });
    t(ix + iw / 2, iy - 11.4, d.invNome, { s: 2.1, a: 'c' });
    t(ix + iw / 2, iy - 7.8, d.pacTx + ' kW · ' + (d.fasi === 1 ? 'monofase' : 'trifase') + ' · ' + d.ins.length + ' MPPT', { s: 2.1, a: 'c' });
    t(ix + iw / 2, iy - 4.2, 'Protezione di interfaccia integrata', { s: 2.1, a: 'c' });
    d.ins.forEach((I, ii) => t(ix - 1.5, yIn[ii] - 1.4, 'MPPT ' + (I.k + 1), { s: 1.8, a: 'r' }));
    if (d.bat) {
      const bx = ix + iw - 7, by = iy + ih + 14;
      g.l(bx, iy + ih, bx, by, { ly: DC }); tacche(g, bx, iy + ih + 6, 2, DC);
      batteria(g, bx, by, DC);
      t(bx + 7, by + 1.5, 'ACCUMULO', { s: 2.3, b: 1 });
      t(bx + 7, by + 4.6, d.batTx, { s: 1.9 });
      t(bx + 7, by + 7.4, 'capacità e tensione: da riscontrare', { s: 1.9 });
    }

    // quadro in alternata
    const cav = d.fasi === 1 ? 'L+N' : '3L+N';
    g.l(ix + iw, yc, 242, yc, { ly: AC }); tacche(g, 229, yc, d.fasi === 1 ? 2 : 4, AC); t(229, yc - 3, cav, { s: 1.9, a: 'c' });
    g.r(235, yc - 26, 69, 52, { ly: Q, dash: 1 });
    t(238, yc - 21, 'QAC · QUADRO IN ALTERNATA', { s: 2.6, b: 1 });
    interr(g, 246, yc, 'mt', AC);
    t(246, yc - 12, 'Q1 magnetotermico', { s: 2.1, a: 'c' }); t(246, yc - 8.4, 'In ' + d.mt + ' A', { s: 2.1, a: 'c', b: 1 });
    if (d.icn) { t(246, yc + 7, d.icn, { s: 1.9, a: 'c' }); t(246, yc + 9.8, 'curva: da riscontrare', { s: 1.9, a: 'c' }); } else { t(246, yc + 7, 'curva e Icn:', { s: 1.9, a: 'c' }); t(246, yc + 9.8, 'da riscontrare', { s: 1.9, a: 'c' }); }
    g.l(250, yc, 266, yc, { ly: AC });
    interr(g, 270, yc, 'id', AC);
    t(270, yc - 12, 'Q2 differenziale', { s: 2.1, a: 'c' });
    if (d.rcd) { t(273, yc + 14.5, d.rcd + ' · Id secondo il', { s: 1.9, a: 'c' }); } else t(273, yc + 14.5, 'tipo e Id secondo il', { s: 1.9, a: 'c' }); t(273, yc + 17.3, 'costruttore dell’inverter', { s: 1.9, a: 'c' });
    g.l(274, yc, 310.5, yc, { ly: AC });
    spd(g, 288, yc, AC, PE); t(291, yc + 5, 'SPD tipo 2 AC', { s: 1.9 }); if (d.t1) { t(291, yc + 7.8, '+ tipo 1', { s: 1.9 }); t(291, yc + 10.6, 'all’origine', { s: 1.9 }); }
    t(270, yc + 23.5, d.cAc || 'Linea AC: tipo e sezione dei cavi da riscontrare', { s: 1.9, a: 'c' });

    // misura e connessione
    contatore(g, 316, yc, AC); t(316, yc - 7.5, 'M2', { s: 2.3, a: 'c', b: 1 });
    t(316, yc + 9, 'contatore', { s: 1.9, a: 'c' }); t(316, yc + 11.8, 'di produzione', { s: 1.9, a: 'c' }); if (d.m2 !== 'si') t(316, yc + 14.6, d.m2 === 'no' ? '(non richiesto)' : '(se richiesto)', { s: 1.8, a: 'c' });
    g.l(321.5, yc, 346, yc, { ly: AC });
    g.c(334, yc, 0.6, { ly: AC, f: 1 }); g.l(334, yc, 334, yc + 22, { ly: AC });
    g.r(323, yc + 22, 22, 10, { ly: AC }); t(334, yc + 26.3, 'Utenze', { s: 2.2, a: 'c', b: 1 }); t(334, yc + 29.6, 'quadro generale', { s: 1.8, a: 'c' });
    interr(g, 350, yc, 'mt', AC);
    t(350, yc - 12, 'DG', { s: 2.3, a: 'c', b: 1 }); t(350, yc - 8.4, 'dispositivo generale', { s: 1.9, a: 'c' });
    t(352, yc + 7, 'CEI 0-21, 7.4.4', { s: 1.8, a: 'c' });
    g.l(354, yc, 376.5, yc, { ly: AC });
    g.l(364, yc - 22, 364, yc + 26, { ly: Q, dash: 1 });
    t(362.6, yc + 25, 'Utente', { s: 1.9, a: 'r' }); t(365.4, yc + 25, 'Distributore', { s: 1.9 });
    contatore(g, 382, yc, AC); t(382, yc - 7.5, 'M1', { s: 2.3, a: 'c', b: 1 });
    t(382, yc + 9, 'contatore', { s: 1.9, a: 'c' }); t(382, yc + 11.8, 'di scambio', { s: 1.9, a: 'c' });
    g.l(387.5, yc, 400, yc, { ly: AC }); g.l(400, yc - 4, 400, yc + 4, { ly: AC, lw: 0.6 });
    t(404, yc - 9.4, 'RETE BT', { s: 2.4, a: 'r', b: 1 }); t(404, yc - 6, d.fasi === 1 ? '230 V 50 Hz' : '400 V 50 Hz', { s: 1.9, a: 'r' });

    /* ---------- dati, note, legenda, cartiglio ---------- */
    g.l(10, 188, 410, 188, { ly: 'FV-CORNICE', lw: 0.35 });
    t(18, 195, 'DATI DELL’IMPIANTO', { s: 2.8, b: 1 });
    const met = Math.ceil(d.righe.length / 2), colY = [201, 201];
    d.righe.forEach((r, i) => {
      const c = i < met ? 0 : 1, x0 = c ? 128 : 18, L = aCapo(r[1], 74, 2.1);
      t(x0, colY[c], r[0], { s: 2.1 }); L.forEach((x, k) => t(x0 + 34, colY[c] + k * 3.3, x, { s: 2.1, b: 1 }));
      colY[c] += 4.4 + (L.length - 1) * 3.3;
    });
    g.l(124, 198, 124, Math.max(colY[0], colY[1]) - 3, { ly: 'FV-CORNICE', lw: 0.2 });
    let y = Math.max(colY[0], colY[1]) + 2;
    t(18, y, 'NOTE', { s: 2.4, b: 1 }); y += 4.2;
    d.note.forEach((n) => { aCapo('• ' + n, 220, 1.95).forEach((x) => { t(18, y, x, { s: 1.95 }); y += 3.2; }); y += 0.6; });

    // legenda
    const lx = 245, LG = { ly: 'FV-SCHEMA' };
    g.r(lx, 191, 160, 44, { ly: 'FV-CORNICE', lw: 0.25 });
    t(lx + 3, 196.5, 'LEGENDA DEI SIMBOLI', { s: 2.4, b: 1 });
    const voci = [
      ['Modulo fotovoltaico', (x, yy) => modulo(g, x, yy + 1, LG.ly, 0.7)],
      ['Inverter (DC/AC)', (x, yy) => inverter(g, x - 4, yy - 3.5, 8, 7, LG.ly)],
      ['Sezionatore sotto carico', (x, yy) => { g.l(x - 7, yy, x - 4, yy, LG); interr(g, x, yy, 'qs', LG.ly); g.l(x + 4, yy, x + 7, yy, LG); }],
      ['Interruttore magnetotermico', (x, yy) => { g.l(x - 7, yy, x - 4, yy, LG); interr(g, x, yy, 'mt', LG.ly); g.l(x + 4, yy, x + 7, yy, LG); }],
      ['Interruttore differenziale', (x, yy) => { g.l(x - 10, yy, x - 4, yy, LG); interr(g, x, yy, 'id', LG.ly); g.l(x + 4, yy, x + 7, yy, LG); }],
      ['Scaricatore (SPD) e terra', (x, yy) => { g.l(x - 8, yy, x - 5.5, yy, LG); g.r(x - 5.5, yy - 1.4, 4.4, 2.8, LG); g.l(x - 6.2, yy + 2, x - 0.4, yy - 2, LG); g.l(x - 1.1, yy, x + 2.5, yy, LG); terra(g, x + 2.5, yy - 1.6, LG.ly); }],
      ['Contatore di energia', (x, yy) => { g.c(x, yy, 3.6, LG); g.tx(x, yy + 0.7, 'kWh', { s: 1.7, a: 'c', ly: 'FV-TESTI' }); }],
      ['Accumulo (batteria)', (x, yy) => batteria(g, x, yy - 2.4, LG.ly)],
      ['Conduttori: una tacca ciascuno', (x, yy) => { g.l(x - 6, yy, x + 6, yy, LG); tacche(g, x, yy, 2, LG.ly); }],
      ['Quadro (contorno tratteggiato)', (x, yy) => g.r(x - 6, yy - 3, 12, 6, { ly: Q, dash: 1 })]
    ];
    voci.forEach((v, i) => { const cx = lx + 11 + (i % 3) * 53, cy = 206 + Math.floor(i / 3) * 8.6; v[1](cx, cy); aCapo(v[0], 28, 1.9).forEach((x, k, A) => t(cx + 11, cy + 0.8 + (k - (A.length - 1) / 2) * 2.6, x, { s: 1.9 })); });

    // cartiglio
    const kx = 245, ky = 238, C = { ly: 'FV-CARTIGLIO', lw: 0.3 }, ct = (x, yy, s, o) => g.tx(x, yy, s, Object.assign({ ly: 'FV-CARTIGLIO' }, o || {}));
    g.r(kx, ky, 160, 44, { ly: 'FV-CARTIGLIO', lw: 0.5 });
    [249, 258, 267, 276].forEach((yy) => g.l(kx, yy, kx + 160, yy, C));
    g.l(kx + 80, 258, kx + 80, 267, C); [kx + 40, kx + 80, kx + 115].forEach((x) => g.l(x, 267, x, 276, C));
    const campo = (x, yy, lab, val, o) => { ct(x + 1.5, yy + 2.6, lab, { s: 1.7 }); if (val) ct(x + 1.5, yy + 7, val, Object.assign({ s: 2.5 }, o || {})); };
    ct(kx + 1.5, ky + 4.2, 'Oggetto', { s: 1.7 }); ct(kx + 1.5, ky + 8.8, 'Impianto fotovoltaico ' + d.kwpTx + ' kWp · Schema unifilare', { s: 3.1, b: 1 });
    campo(kx, 249, 'Luogo', d.luogo);
    campo(kx, 258, 'Committente', d.committente || ''); campo(kx + 80, 258, 'Progettista', d.progettista || '');
    campo(kx, 267, 'Tavola', 'FV-01', { b: 1 }); campo(kx + 40, 267, 'Scala', 'non in scala'); campo(kx + 80, 267, 'Formato', 'A3'); campo(kx + 115, 267, 'Data', d.data);
    ct(kx + 1.5, 279.6, 'Disegnato con Orientis (' + d.ver + '). Schema indicativo: non sostituisce il progetto (DM 37/2008, art. 5).', { s: 1.75 });
    return g.el;
  }

  /* ---------- SVG ---------- */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n2 = (x) => String(Math.round(x * 100) / 100);
  function svg(el) {
    let o = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" font-family="Helvetica, Arial, sans-serif" stroke-linecap="round"><rect width="' + W + '" height="' + H + '" fill="#fff"/>';
    el.forEach((e) => {
      const st = ' stroke="#000" stroke-width="' + (e.lw || 0.3) + '"' + (e.dash ? ' stroke-dasharray="2 1"' : '');
      if (e.t === 'l') o += '<line x1="' + n2(e.x1) + '" y1="' + n2(e.y1) + '" x2="' + n2(e.x2) + '" y2="' + n2(e.y2) + '"' + st + '/>';
      else if (e.t === 'r') o += '<rect x="' + n2(e.x) + '" y="' + n2(e.y) + '" width="' + n2(e.w) + '" height="' + n2(e.h) + '" fill="none"' + st + '/>';
      else if (e.t === 'c') o += '<circle cx="' + n2(e.x) + '" cy="' + n2(e.y) + '" r="' + n2(e.r) + '" fill="' + (e.f ? '#000' : 'none') + '"' + st + '/>';
      else if (e.t === 't') o += '<text x="' + n2(e.x) + '" y="' + n2(e.y) + '" font-size="' + e.s + '"' + (e.a === 'c' ? ' text-anchor="middle"' : e.a === 'r' ? ' text-anchor="end"' : '') + (e.b ? ' font-weight="bold"' : '') + '>' + esc(e.txt) + '</text>';
    });
    return o + '</svg>';
  }

  /* ---------- PDF (A3 orizzontale, Helvetica, WinAnsi) ---------- */
  const CP = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '−': 0x2d };
  function cp1252(s) { let o = ''; for (const ch of String(s).replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/ ?Ω/g, ' ohm')) { const c = ch.charCodeAt(0); o += String.fromCharCode(CP[ch] !== undefined ? CP[ch] : c < 256 ? c : 63); } return o; }
  function pdf(el, titolo) {
    const k = 72 / 25.4, f = (x) => (Math.round(x * 1000) / 1000).toString(), Y = (y) => H - y;
    let c = '1 J 1 j ' + f(k) + ' 0 0 ' + f(k) + ' 0 0 cm\n';
    el.forEach((e) => {
      if (e.t !== 't') c += f(e.lw || 0.3) + ' w ' + (e.dash ? '[2 1] 0 d ' : '[] 0 d ');
      if (e.t === 'l') c += f(e.x1) + ' ' + f(Y(e.y1)) + ' m ' + f(e.x2) + ' ' + f(Y(e.y2)) + ' l S\n';
      else if (e.t === 'r') c += f(e.x) + ' ' + f(Y(e.y + e.h)) + ' ' + f(e.w) + ' ' + f(e.h) + ' re S\n';
      else if (e.t === 'c') {
        const r = e.r, m = 0.5523 * r, x = e.x, y = Y(e.y);
        c += f(x + r) + ' ' + f(y) + ' m ' + [[x + r, y + m, x + m, y + r, x, y + r], [x - m, y + r, x - r, y + m, x - r, y], [x - r, y - m, x - m, y - r, x, y - r], [x + m, y - r, x + r, y - m, x + r, y]]
          .map((q) => q.map(f).join(' ') + ' c').join(' ') + (e.f ? ' b\n' : ' S\n');
      } else if (e.t === 't') {
        const w = larg(e.txt, e.s, e.b), x = e.a === 'c' ? e.x - w / 2 : e.a === 'r' ? e.x - w : e.x;
        c += 'BT /' + (e.b ? 'F2' : 'F1') + ' ' + f(e.s) + ' Tf ' + f(x) + ' ' + f(Y(e.y)) + ' Td (' + cp1252(e.txt).replace(/[\\()]/g, (m) => '\\' + m) + ') Tj ET\n';
      }
    });
    const ob = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f(W * k) + ' ' + f(H * k) + '] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>',
      '<< /Length ' + c.length + ' >>\nstream\n' + c + 'endstream',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
      '<< /Title (' + cp1252(titolo).replace(/[\\()]/g, (m) => '\\' + m) + ') /Producer (Orientis) >>'
    ];
    let o = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const xr = [];
    ob.forEach((b, i) => { xr.push(o.length); o += (i + 1) + ' 0 obj\n' + b + '\nendobj\n'; });
    const xs = o.length;
    o += 'xref\n0 ' + (ob.length + 1) + '\n0000000000 65535 f \n' + xr.map((x) => String(x).padStart(10, '0') + ' 00000 n \n').join('') +
      'trailer\n<< /Size ' + (ob.length + 1) + ' /Root 1 0 R /Info 7 0 R >>\nstartxref\n' + xs + '\n%%EOF\n';
    return bytes(o);
  }
  function bytes(s) { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; }

  /* ---------- DXF (R12, mm, livelli per tipo) ---------- */
  const LIV = [['0', 7], ['FV-CORNICE', 8], ['FV-SCHEMA', 7], ['FV-DC', 30], ['FV-AC', 5], ['FV-TERRA', 3], ['FV-QUADRI', 6], ['FV-TESTI', 7], ['FV-CARTIGLIO', 8]];
  function dxf(el) {
    const o = [], P = (c, v) => o.push(String(c), String(v)), f = (x) => String(Math.round(x * 1000) / 1000), Y = (y) => H - y;
    P(0, 'SECTION'); P(2, 'HEADER'); P(9, '$ACADVER'); P(1, 'AC1009'); P(9, '$DWGCODEPAGE'); P(3, 'ANSI_1252');
    P(9, '$EXTMIN'); P(10, 0); P(20, 0); P(9, '$EXTMAX'); P(10, W); P(20, H); P(9, '$LIMMIN'); P(10, 0); P(20, 0); P(9, '$LIMMAX'); P(10, W); P(20, H); P(9, '$LTSCALE'); P(40, 1); P(0, 'ENDSEC');
    P(0, 'SECTION'); P(2, 'TABLES');
    P(0, 'TABLE'); P(2, 'LTYPE'); P(70, 2);
    P(0, 'LTYPE'); P(2, 'CONTINUOUS'); P(70, 0); P(3, 'Solid line'); P(72, 65); P(73, 0); P(40, 0);
    P(0, 'LTYPE'); P(2, 'DASHED'); P(70, 0); P(3, '__ __ __'); P(72, 65); P(73, 2); P(40, 3); P(49, 2); P(49, -1);
    P(0, 'ENDTAB');
    P(0, 'TABLE'); P(2, 'LAYER'); P(70, LIV.length);
    LIV.forEach((l) => { P(0, 'LAYER'); P(2, l[0]); P(70, 0); P(62, l[1]); P(6, 'CONTINUOUS'); });
    P(0, 'ENDTAB');
    P(0, 'TABLE'); P(2, 'STYLE'); P(70, 1); P(0, 'STYLE'); P(2, 'STANDARD'); P(70, 0); P(40, 0); P(41, 1); P(50, 0); P(71, 0); P(42, 2.5); P(3, 'arial.ttf'); P(4, ''); P(0, 'ENDTAB');
    P(0, 'ENDSEC');
    P(0, 'SECTION'); P(2, 'ENTITIES');
    const lin = (e, x1, y1, x2, y2) => { P(0, 'LINE'); P(8, e.ly || 'FV-SCHEMA'); if (e.dash) P(6, 'DASHED'); P(10, f(x1)); P(20, f(Y(y1))); P(30, 0); P(11, f(x2)); P(21, f(Y(y2))); P(31, 0); };
    el.forEach((e) => {
      if (e.t === 'l') lin(e, e.x1, e.y1, e.x2, e.y2);
      else if (e.t === 'r') { lin(e, e.x, e.y, e.x + e.w, e.y); lin(e, e.x + e.w, e.y, e.x + e.w, e.y + e.h); lin(e, e.x + e.w, e.y + e.h, e.x, e.y + e.h); lin(e, e.x, e.y + e.h, e.x, e.y); }
      else if (e.t === 'c') { P(0, 'CIRCLE'); P(8, e.ly || 'FV-SCHEMA'); P(10, f(e.x)); P(20, f(Y(e.y))); P(30, 0); P(40, f(e.r)); }
      else if (e.t === 't') {
        const al = e.a === 'c' ? 1 : e.a === 'r' ? 2 : 0;
        P(0, 'TEXT'); P(8, e.ly || 'FV-TESTI'); P(10, f(e.x)); P(20, f(Y(e.y))); P(30, 0); P(40, f(e.s * 0.72)); P(1, e.txt);
        if (al) { P(72, al); P(11, f(e.x)); P(21, f(Y(e.y))); P(31, 0); }
      }
    });
    P(0, 'ENDSEC'); P(0, 'EOF');
    return bytes(cp1252(o.join('\r\n') + '\r\n'));
  }

  return { modello: modello, svg: svg, pdf: pdf, dxf: dxf, larg: larg, W: W, H: H };
})();
