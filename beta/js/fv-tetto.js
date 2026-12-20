/* Orientis – v113: il tetto del Fotovoltaico da un disegno DXF (tappa 1 di 2).
   Dal DXF in pianta l'app legge le falde (polilinee chiuse sui livelli scelti, di solito FV-FALDA-n), gli ostacoli (FV-OSTACOLI)
   e il nord (freccia su FV-NORD). Per ogni falda ricava:
   - l'area in pianta (formula dell'area di un poligono, «di Gauss»);
   - la gronda e quindi l'orientamento: la falda scende verso la gronda. Regola dell'app (non una norma): i lati in comune con
     altre falde sono colmo o displuvi; la falda scende dalla loro parte verso il proprio baricentro, e la gronda è il lato libero
     che guarda di più in quella direzione. Con una falda sola la gronda non si può capire: l'app propone il lato più lungo e lo
     dice. Il lato della gronda si può sempre cambiare a mano;
   - l'orientamento come lo vuole PVGIS (azimut: 0 = sud, −90 = est, +90 = ovest, ±180 = nord) rispetto al nord disegnato;
   - l'inclinazione la scrive chi progetta (in gradi, oppure dal dislivello tra gronda e punto più alto della falda:
     inclinazione = arctan(dislivello / distanza orizzontale dalla gronda));
   - l'area vera della falda = area in pianta / cos(inclinazione); gli ostacoli disegnati dentro la falda si tolgono allo stesso modo.
   I bordi liberi (distanze da colmo, gronda, confini, regole antincendio e vento) NON si tolgono: dipendono dal caso, da riscontrare.
   v114 (tappa 2): posa dei moduli per falda (vedi posa) e impianto su più falde: ogni ingresso dell'inverter su una falda,
   produzione PVGIS falda per falda e poi sommata (in impianto.js).
   v115: lunghezza dei cavi dal disegno. Livelli FV-CAVO-DC e FV-CAVO-AC (percorso disegnato, linee o polilinee aperte) e
   FV-DISCESA (un cerchio dove i cavi scendono dal tetto). Lunghezza vera: ogni tratto sopra una falda si misura sul piano della falda,
   √(tratto lungo la gronda² + (tratto in salita in pianta / cos inclinazione)²); fuori dalle falde vale la pianta.
   Senza percorso disegnato, con il punto di discesa, l'app stima il percorso dal modulo più lontano: prima lungo la pendenza, poi
   parallelo alla gronda (regola dell'app, è una stima). Dislivello fino all'inverter, tratto interno e scorta li scrive chi progetta. */
'use strict';

const FVT = (function () {
  const TOL = 0.02;                 // 2 cm: due lati sono «in comune» se stanno sulla stessa retta entro 2 cm e si sovrappongono
  const RX = { falda: /falda|falde/i, ost: /ostacol|camin|lucern|abbain|comign/i, nord: /nord|north/i, cdc: /cav.*dc|dc.*cav/i, cac: /cav.*ac|ac.*cav/i, disc: /discesa|calata/i };

  const area = (P) => { let s = 0; for (let i = 0, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  function baric(P) {
    const A = area(P); let x = 0, y = 0;
    if (Math.abs(A) < 1e-12) { P.forEach((p) => { x += p[0]; y += p[1]; }); return [x / P.length, y / P.length]; }
    for (let i = 0, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n], c = a[0] * b[1] - b[0] * a[1]; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; }
    return [x / (6 * A), y / (6 * A)];
  }
  function dentro(p, P) {
    let s = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i], b = P[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) s = !s;
    }
    return s;
  }
  // il pezzo è un contorno chiuso? (polilinea chiusa, o con l'ultimo punto sul primo)
  function contorno(z, m) {
    if (z.k === 'a') return Math.abs(Math.abs(z.da) - 2 * Math.PI) < 1e-6 ? { cerchio: true, x: z.x * m, y: z.y * m, r: z.r * m } : null;
    if (z.k !== 'p' || !z.v || z.v.length < 3) return null;
    let v = z.v.map((q) => [q[0] * m, q[1] * m]);
    const f = v[0], l = v[v.length - 1], chiuso = z.ch || Math.hypot(f[0] - l[0], f[1] - l[1]) <= TOL;
    if (!chiuso) return null;
    if (Math.hypot(f[0] - l[0], f[1] - l[1]) <= TOL) v = v.slice(0, -1);
    v = v.filter((p, i) => { const q = v[(i + v.length - 1) % v.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
    if (v.length < 3) return null;
    return { pts: v, curva: z.v.some((q) => q[2]) };
  }
  // due lati sulla stessa retta (entro TOL) che si sovrappongono per più del 10% del primo
  function comune(a, b, c, d) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < TOL) return false;
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    const dist = (p) => Math.abs((p[0] - a[0]) * uy - (p[1] - a[1]) * ux);
    if (dist(c) > TOL || dist(d) > TOL) return false;
    const t1 = (c[0] - a[0]) * ux + (c[1] - a[1]) * uy, t2 = (d[0] - a[0]) * ux + (d[1] - a[1]) * uy;
    const lo = Math.max(0, Math.min(t1, t2)), hi = Math.min(L, Math.max(t1, t2));
    return hi - lo > 0.1 * L;
  }
  // nord dal livello del nord: il segmento più lungo è l'asta; la punta è l'estremo più vicino al resto della freccia (o alla «N» scritta)
  function nord(pezzi) {
    const seg = [], extra = [];
    pezzi.forEach((z) => {
      if (z.k === 'p') { for (let i = 0; i < z.v.length - 1 + (z.ch ? 1 : 0); i++) { const a = z.v[i], b = z.v[(i + 1) % z.v.length]; seg.push([a[0], a[1], b[0], b[1]]); } }
      else if (z.k === 't') extra.push([z.x, z.y]);
    });
    if (!seg.length) return null;
    let k = 0; seg.forEach((s, i) => { if (Math.hypot(s[2] - s[0], s[3] - s[1]) > Math.hypot(seg[k][2] - seg[k][0], seg[k][3] - seg[k][1])) k = i; });
    const S = seg[k];
    if (!(Math.hypot(S[2] - S[0], S[3] - S[1]) > 0)) return null;
    seg.forEach((s, i) => { if (i !== k) extra.push([(s[0] + s[2]) / 2, (s[1] + s[3]) / 2]); });
    let tip = [S[2], S[3]], coda = [S[0], S[1]];
    if (extra.length) {
      const c = extra.reduce((o, p) => [o[0] + p[0] / extra.length, o[1] + p[1] / extra.length], [0, 0]);
      if (Math.hypot(c[0] - S[0], c[1] - S[1]) < Math.hypot(c[0] - S[2], c[1] - S[3])) { tip = [S[0], S[1]]; coda = [S[2], S[3]]; }
    }
    return Math.atan2(tip[1] - coda[1], tip[0] - coda[0]);
  }
  // azimut PVGIS di una direzione del disegno (angolo matematico «dir»), con il nord ad angolo «nAng»
  function azimut(dir, nAng) {
    let bear = (nAng - dir) * 180 / Math.PI;           // gradi in senso orario dal nord
    bear = ((bear % 360) + 360) % 360;
    let a = bear - 180;
    if (a <= -180) a += 360;
    return a;
  }

  // elenco dei livelli con quello che c'è dentro, e proposta dei livelli di falde, ostacoli e nord
  function livelli(D, P) {
    const L = D.livelli.map((x) => ({ i: x.i, n: x.n, chiusi: 0, pezzi: 0 }));
    P.forEach((z) => { const x = L[z.l]; if (!x) return; x.pezzi++; if (contorno(z, 1)) x.chiusi++; });
    const usati = L.filter((x) => x.pezzi > 0);
    const F = usati.filter((x) => x.chiusi > 0 && RX.falda.test(x.n)).map((x) => x.n);
    const O = usati.filter((x) => x.chiusi > 0 && RX.ost.test(x.n) && F.indexOf(x.n) < 0).map((x) => x.n);
    const N = usati.filter((x) => RX.nord.test(x.n) && F.indexOf(x.n) < 0 && O.indexOf(x.n) < 0).map((x) => x.n);
    const lib = (x) => F.indexOf(x.n) < 0 && O.indexOf(x.n) < 0 && N.indexOf(x.n) < 0;
    const CD = usati.filter((x) => lib(x) && RX.cdc.test(x.n)).map((x) => x.n);
    const CA = usati.filter((x) => lib(x) && CD.indexOf(x.n) < 0 && RX.cac.test(x.n)).map((x) => x.n);
    const DS = usati.filter((x) => lib(x) && CD.indexOf(x.n) < 0 && CA.indexOf(x.n) < 0 && RX.disc.test(x.n)).map((x) => x.n);
    return { tutti: usati, F: F, O: O, N: N, CD: CD, CA: CA, DS: DS };
  }

  /* analisi: D dal lettore, P = pezzi già stesi, sel = { m (metri per unità), F, O, N (nomi dei livelli), nAng (nord a mano, radianti) } */
  function analizza(D, P, sel) {
    const nome = (z) => D.livelli[z.l] ? D.livelli[z.l].n : '';
    const m = sel.m, falde = [], ost = [], avvisi = [];
    let curve = false;
    P.forEach((z) => {
      const n = nome(z);
      if (sel.F.indexOf(n) >= 0) {
        const c = contorno(z, m); if (!c || c.cerchio) return;
        if (c.curva) curve = true;
        let pts = c.pts; if (area(pts) < 0) pts = pts.slice().reverse();   // sempre in senso antiorario
        falde.push({ liv: n, pts: pts });
      } else if (sel.O.indexOf(n) >= 0) {
        const c = contorno(z, m); if (!c) return;
        if (c.cerchio) ost.push({ cen: [c.x, c.y], aP: Math.PI * c.r * c.r, cer: [c.x, c.y, c.r] });
        else ost.push({ cen: baric(c.pts), aP: Math.abs(area(c.pts)), pts: c.pts });
      }
    });
    if (curve) avvisi.push('Alcune falde hanno tratti curvi: l’area è calcolata sui vertici, come se fossero dritti.');
    // nome: livello, e un numero se sullo stesso livello ci sono più falde
    const perLiv = {}; falde.forEach((f) => { perLiv[f.liv] = (perLiv[f.liv] || 0) + 1; });
    const cont = {}; falde.forEach((f) => { cont[f.liv] = (cont[f.liv] || 0) + 1; f.nome = f.liv + (perLiv[f.liv] > 1 ? ' · ' + cont[f.liv] : ''); });
    // nord
    let nAng = Math.PI / 2, nDa = 'assunto';
    const pn = P.filter((z) => sel.N.indexOf(nome(z)) >= 0);
    const a = pn.length ? nord(pn) : null;
    if (a !== null) { nAng = a; nDa = 'file'; }
    else if (isFinite(sel.nAng)) { nAng = sel.nAng; nDa = 'mano'; }
    // lati in comune, gronda, orientamento
    falde.forEach((f, fi) => {
      const n = f.pts.length, lati = [];
      for (let i = 0; i < n; i++) {
        const a = f.pts[i], b = f.pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        let sh = false;
        falde.forEach((g, gi) => { if (gi === fi || sh) return; for (let j = 0, k = g.pts.length; j < k; j++) if (comune(a, b, g.pts[j], g.pts[(j + 1) % k])) { sh = true; break; } });
        lati.push({ a: a, b: b, L: L, sh: sh, nx: L ? (b[1] - a[1]) / L : 0, ny: L ? -(b[0] - a[0]) / L : 0 });   // normale verso fuori (antiorario)
      }
      f.aP = area(f.pts); f.cen = baric(f.pts);
      const condivisi = lati.filter((x) => x.sh && x.L > TOL);
      let hint = null;
      if (condivisi.length) {
        const mx = condivisi.reduce((o, x) => [o[0] + (x.a[0] + x.b[0]) / 2 / condivisi.length, o[1] + (x.a[1] + x.b[1]) / 2 / condivisi.length], [0, 0]);
        const hx = f.cen[0] - mx[0], hy = f.cen[1] - mx[1], h = Math.hypot(hx, hy);
        if (h > 1e-6) hint = [hx / h, hy / h];
      }
      // candidati: lati liberi (se non ce ne sono, tutti), uniti quando guardano dalla stessa parte (lati spezzati sulla stessa retta)
      let lib = lati.filter((x) => !x.sh && x.L > TOL); if (!lib.length) lib = lati.filter((x) => x.L > TOL);
      const cand = [];
      lib.forEach((x) => { const c = cand.find((y) => y.nx * x.nx + y.ny * x.ny > Math.cos(Math.PI / 180) && Math.abs((x.a[0] - y.a[0]) * y.nx + (x.a[1] - y.a[1]) * y.ny) < TOL); if (c) c.L += x.L; else cand.push({ a: x.a, b: x.b, nx: x.nx, ny: x.ny, L: x.L }); });
      cand.forEach((c) => { c.sc = hint ? c.nx * hint[0] + c.ny * hint[1] : c.L; });
      cand.sort((p, q) => q.sc - p.sc || q.L - p.L);
      f.cand = cand; f.certa = !!hint;
    });
    return { falde: falde, ost: ost, nAng: nAng, nDa: nDa, avvisi: avvisi };
  }
  // dati di una falda con la gronda scelta (gi) e l'inclinazione (gradi)
  function falda(f, gi, incl, R) {
    const c = f.cand[Math.min(gi, f.cand.length - 1)] || { nx: 0, ny: -1, a: f.pts[0] };
    const run = f.pts.reduce((o, p) => Math.max(o, -((p[0] - c.a[0]) * c.nx + (p[1] - c.a[1]) * c.ny)), 0);
    const az = azimut(Math.atan2(c.ny, c.nx), R.nAng);
    const os = R.ost.filter((o) => dentro(o.cen, f.pts)), aO = os.reduce((s, o) => s + o.aP, 0);
    const k = Math.cos(incl * Math.PI / 180);
    return { az: az, run: run, aP: f.aP, aV: f.aP / k, aO: aO, nO: os.length, utile: Math.max(0, f.aP - aO) / k, dir: [c.nx, c.ny], gronda: c };
  }
  const inclDa = (dh, run) => run > 0 && dh > 0 ? Math.atan(dh / run) * 180 / Math.PI : 0;

  /* v114 – posa dei moduli su una falda (regola dell'app, da riscontrare con il progetto della struttura):
     si lavora sul piano della falda: asse u lungo la gronda, asse v in salita, con le misure vere (pianta / cos inclinazione).
     File di moduli parallele alla gronda; si provano moduli in verticale (lato lungo in salita) e in orizzontale, 8 partenze delle file in salita e,
     per ogni fila, 8 partenze lungo la gronda (ogni fila parte dal punto che ne fa stare di più); si tiene la posa con più moduli (a pari numero, in verticale). Ogni modulo, allargato della
     distanza dai bordi, deve stare tutto dentro la falda e non toccare gli ostacoli (allargati della stessa distanza). */
  function segX(p1, p2, p3, p4) {
    const d = (a, b, c) => (c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0]);
    const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
  }
  function polyX(A, B) {   // i due poligoni si toccano o si sovrappongono?
    for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) if (segX(A[i], A[(i + 1) % A.length], B[j], B[(j + 1) % B.length])) return true;
    return dentro(A[0], B) || dentro(B[0], A);
  }
  function posa(f, gi, incl, ost, Lm, Wm, bordo, gap) {
    const c = f.cand[Math.min(gi, f.cand.length - 1)]; if (!c) return { n: 0, rects: [] };
    const Lg = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]) || 1, t = [(c.b[0] - c.a[0]) / Lg, (c.b[1] - c.a[1]) / Lg], ni = [-c.nx, -c.ny];
    const k = Math.max(Math.cos(incl * Math.PI / 180), 0.05);
    const toR = (p) => { const x = p[0] - c.a[0], y = p[1] - c.a[1]; return [x * t[0] + y * t[1], (x * ni[0] + y * ni[1]) / k]; };
    const toP = (q) => [c.a[0] + t[0] * q[0] + ni[0] * q[1] * k, c.a[1] + t[1] * q[0] + ni[1] * q[1] * k];
    const P = f.pts.map(toR);
    const O = ost.filter((o) => dentro(o.cen, f.pts)).map((o) => (o.cer ? Array.from({ length: 16 }, (_, i) => [o.cer[0] + o.cer[2] * Math.cos(i * Math.PI / 8), o.cer[1] + o.cer[2] * Math.sin(i * Math.PI / 8)]) : o.pts).map(toR));
    const bb = P.reduce((o, p) => [Math.min(o[0], p[0]), Math.min(o[1], p[1]), Math.max(o[2], p[0]), Math.max(o[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
    const e = 1e-3, b = Math.max(0, bordo);
    function sta(u, v, w, h) {
      const E = [[u - b + e, v - b + e], [u + w + b - e, v - b + e], [u + w + b - e, v + h + b - e], [u - b + e, v + h + b - e]];
      for (const q of E) if (!dentro(q, P)) return false;
      for (const q of P) if (q[0] > E[0][0] && q[0] < E[1][0] && q[1] > E[0][1] && q[1] < E[2][1]) return false;
      for (let i = 0; i < P.length; i++) for (let j = 0; j < 4; j++) if (segX(P[i], P[(i + 1) % P.length], E[j], E[(j + 1) % 4])) return false;
      for (const o of O) if (polyX(E, o)) return false;
      return true;
    }
    let best = { n: 0, rects: [], or: 'v' };
    [['v', Wm, Lm], ['o', Lm, Wm]].forEach(([or, w, h]) => {
      const du = w + gap, dv = h + gap;
      for (let j = 0; j < 8; j++) {
        const r = [];
        for (let v = bb[1] + b + dv * j / 8; v + h <= bb[3] - b + 1e-9; v += dv) {
          let fila = [];   // ogni fila (parallela alla gronda) parte dal punto che ne fa stare di più
          for (let i = 0; i < 8; i++) { const q = []; for (let u = bb[0] + b + du * i / 8; u + w <= bb[2] - b + 1e-9; u += du) if (sta(u, v, w, h)) q.push([u, v, w, h]); if (q.length > fila.length) fila = q; }
          r.push(...fila);
        }
        if (r.length > best.n) best = { n: r.length, rects: r, or: or };
      }
    });
    best.quad = best.rects.map(([u, v, w, h]) => [[u, v], [u + w, v], [u + w, v + h], [u, v + h]].map(toP));
    delete best.rects;
    return best;
  }

  /* v115 – cavi dal disegno */
  // linea spezzata (in metri) di un pezzo: polilinee aperte o chiuse (gli archi delle polilinee diventano 32 tratti), linee, archi
  function linea(z, m) {
    if (z.k === 'a') { const n = Math.max(4, Math.ceil(Math.abs(z.da) / (2 * Math.PI) * 32)); return Array.from({ length: n + 1 }, (_, k) => { const a = z.a1 + z.da * k / n; return [(z.x + z.r * Math.cos(a)) * m, (z.y + z.r * Math.sin(a)) * m]; }); }
    if (z.k !== 'p' || !z.v || z.v.length < 2) return null;
    const V = z.v, n = V.length, out = [], seg = z.ch ? n : n - 1;
    for (let k = 0; k < seg; k++) {
      const a = V[k], b = V[(k + 1) % n]; out.push([a[0] * m, a[1] * m]);
      if (a[2]) {   // bulge: arco da a a b
        const th = 4 * Math.atan(a[2]), dx = b[0] - a[0], dy = b[1] - a[1], c = Math.hypot(dx, dy); if (!(c > 0)) continue;
        const d = c / (2 * Math.tan(th / 2)), r = Math.abs(c / (2 * Math.sin(th / 2)));   // centro a sinistra della corda se il bulge è positivo
        const cx = (a[0] + b[0]) / 2 - dy / c * d, cy = (a[1] + b[1]) / 2 + dx / c * d, a0 = Math.atan2(a[1] - cy, a[0] - cx);
        for (let j = 1; j < 32; j++) { const w = a0 + th * j / 32; out.push([(cx + r * Math.cos(w)) * m, (cy + r * Math.sin(w)) * m]); }
      }
    }
    const u = z.ch ? V[0] : V[n - 1]; out.push([u[0] * m, u[1] * m]);
    return out;
  }
  // percorsi e punto di discesa dai livelli scelti (sel = { m, CD, CA, DS })
  function tracce(D, P, sel) {
    const nome = (z) => D.livelli[z.l] ? D.livelli[z.l].n : '', m = sel.m, dc = [], ac = [], ds = [];
    P.forEach((z) => {
      const n = nome(z);
      if ((sel.CD || []).indexOf(n) >= 0 || (sel.CA || []).indexOf(n) >= 0) { const L = linea(z, m); if (L) ((sel.CD || []).indexOf(n) >= 0 ? dc : ac).push(L); }
      else if ((sel.DS || []).indexOf(n) >= 0) {
        if (z.k === 'a') ds.push([z.x * m, z.y * m, 0]);
        else { const c = contorno(z, m); if (c && !c.cerchio) ds.push(baric(c.pts).concat(1)); else { const L = linea(z, m); if (L) ds.push([L[0][0], L[0][1], 2]); } }
      }
    });
    ds.sort((a, b) => a[2] - b[2]);   // prima i cerchi, poi i contorni chiusi, poi le linee
    const r = (L) => L.map((p) => [+p[0].toFixed(3), +p[1].toFixed(3)]);
    return { dc: dc.map(r), ac: ac.map(r), disc: ds.length ? [+ds[0][0].toFixed(3), +ds[0][1].toFixed(3)] : null, nDisc: ds.length };
  }
  // geometria delle falde per le lunghezze: G = [{ pts, dir (in discesa, in pianta), k = cos inclinazione }]
  // un punto sta su una falda se è dentro, o sul bordo entro 1 cm (un cavo lungo un colmo o una gronda)
  function suBordo(p, P) {
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
      const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0;
      if (Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy) <= 0.01) return true;
    }
    return false;
  }
  function faldaDi(p, G) { for (let i = 0; i < G.length; i++) if (dentro(p, G[i].pts)) return i; for (let i = 0; i < G.length; i++) if (suBordo(p, G[i].pts)) return i; return -1; }
  function vero(a, b, G) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (!(L > 0)) return 0;
    const n = Math.max(1, Math.ceil(L / 0.2)); let s = 0;
    for (let j = 0; j < n; j++) {
      const mp = [a[0] + dx * (j + 0.5) / n, a[1] + dy * (j + 0.5) / n], i = faldaDi(mp, G), ex = dx / n, ey = dy / n;
      if (i < 0) { s += L / n; continue; }
      const g = G[i], ds = ex * g.dir[0] + ey * g.dir[1], dt = ex * -g.dir[1] + ey * g.dir[0];
      s += Math.hypot(dt, ds / Math.max(g.k, 0.05));
    }
    return s;
  }
  // lunghezza in pianta e vera di un percorso fatto di più linee; «catene» = gruppi di tratti collegati (entro 5 cm)
  function lunghezza(linee, G) {
    let piano = 0, v = 0;
    linee.forEach((L) => { for (let i = 0; i < L.length - 1; i++) { piano += Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]); v += vero(L[i], L[i + 1], G); } });
    const pa = linee.map((_, i) => i), su = (i) => (pa[i] === i ? i : (pa[i] = su(pa[i])));
    const vicini = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= 0.05;
    for (let i = 0; i < linee.length; i++) for (let j = i + 1; j < linee.length; j++) {
      const A = linee[i], B = linee[j];
      if (A.some((p) => vicini(p, B[0]) || vicini(p, B[B.length - 1])) || B.some((p) => vicini(p, A[0]) || vicini(p, A[A.length - 1]))) pa[su(i)] = su(j);
    }
    const catene = new Set(linee.map((_, i) => su(i))).size;
    return { piano: piano, vero: v, catene: catene, tratti: linee.length };
  }
  /* stima senza percorso: dal centro di ogni modulo al punto di discesa, prima lungo la pendenza della falda del modulo e poi
     parallelo alla gronda (misure vere sul piano della falda). mod = [{ i (falda), c: [x, y] }]. Si tiene il modulo più lontano. */
  function stima(mod, disc, G) {
    let best = null;
    mod.forEach((q) => {
      const g = G[q.i]; if (!g) return;
      const dx = disc[0] - q.c[0], dy = disc[1] - q.c[1], ds = dx * g.dir[0] + dy * g.dir[1], dt = dx * -g.dir[1] + dy * g.dir[0];
      const L = Math.abs(ds) / Math.max(g.k, 0.05) + Math.abs(dt);
      if (!best || L > best.L) best = { L: L, i: q.i, da: q.c, gomito: [q.c[0] + g.dir[0] * ds, q.c[1] + g.dir[1] * ds] };
    });
    return best;
  }

  return { analizza, livelli, falda, azimut, inclDa, area, dentro, nord, posa, tracce, lunghezza, stima, vero, RX, TOL };
})();
if (typeof module !== 'undefined') module.exports = FVT;

/* ---------- pagina: riquadro «Il tetto dal disegno DXF» nel passo del tetto ---------- */
if (typeof document !== 'undefined') (function () {
  // il file letto resta solo in memoria (serve per cambiare livelli o unità); nel progetto si salvano le falde già calcolate
  let RAW = null;
  const ttF = (x, d) => (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d).replace('.', ',');
  const COL = ['#e0a526', '#3a86b4', '#5a9e4b', '#b4588c', '#7a6ad0', '#c8643c', '#3fa3a0', '#8c8c3c'];
  const UN = [[1, 'metri'], [0.01, 'centimetri'], [0.001, 'millimetri']];
  const TT_LK = ['F', 'O', 'N', 'CD', 'CA', 'DS'];

  function ttDir(a) {
    const n = Math.abs(a), l = a < 0 ? 'est' : 'ovest';
    return n <= 22.5 ? 'sud' : n <= 67.5 ? (a < 0 ? 'sud-est' : 'sud-ovest') : n <= 112.5 ? l : n <= 157.5 ? (a < 0 ? 'nord-est' : 'nord-ovest') : 'nord';
  }
  const ttSg = (a) => (a > 0 ? '+' : a < 0 ? '−' : '') + Math.abs(Math.round(a)) + '°';

  // ricalcola le falde dal file in memoria, tenendo le scelte già fatte (gronda, inclinazione) per nome
  function ttRicalcola() {
    const T = FV.tetto; if (!RAW || !T) return;
    const R = FVT.analizza(RAW.D, RAW.P, { m: T.m, F: T.F, O: T.O, N: T.N, nAng: T.nMano });
    const vecchie = {}; (T.falde || []).forEach((f) => { vecchie[f.nome] = f; });
    T.nAng = R.nAng; T.nDa = R.nDa; T.avvisi = R.avvisi;
    T.ost = R.ost.map((o) => ({ cen: o.cen, aP: o.aP, pts: o.pts ? o.pts.map((p) => [+p[0].toFixed(3), +p[1].toFixed(3)]) : null, cer: o.cer || null }));
    T.falde = R.falde.map((f) => {
      const v = vecchie[f.nome] || {};
      return { nome: f.nome, pts: f.pts.map((p) => [+p[0].toFixed(3), +p[1].toFixed(3)]), aP: f.aP, cen: f.cen, cand: f.cand.map((c) => ({ a: c.a, b: c.b, nx: c.nx, ny: c.ny, L: c.L })), certa: f.certa,
        gi: Math.min(v.gi || 0, Math.max(0, f.cand.length - 1)), incl: isFinite(v.incl) ? v.incl : FV.ang, modo: v.modo || 'gradi', dh: v.dh || 0 };
    });
    if (!(T.scelta < T.falde.length)) T.scelta = 0;
    T.cav = FVT.tracce(RAW.D, RAW.P, { m: T.m, CD: T.CD || [], CA: T.CA || [], DS: T.DS || [] });
  }
  function ttDati(i) {
    const T = FV.tetto, f = T.falde[i];
    const fc = FVT.falda(f, f.gi, 0, { nAng: T.nAng, ost: T.ost });
    const incl = f.modo === 'altezza' ? FVT.inclDa(f.dh, fc.run) : f.incl;
    return Object.assign(FVT.falda(f, f.gi, incl, { nAng: T.nAng, ost: T.ost }), { incl: incl });
  }
  // la falda scelta comanda inclinazione, orientamento e superficie dell'impianto
  function ttApplica() {
    const T = FV.tetto; if (!T || !T.falde.length) return;
    const d = ttDati(T.scelta);
    FV.ang = Math.max(0, Math.min(90, Math.round(d.incl)));
    FV.asp = Math.round(d.az);
    const ut = window.ttPiu() ? T.falde.reduce((a, f, k) => a + ttDati(k).utile, 0) : d.utile;
    FV.sup = Math.max(1, Math.min(2000, Math.round(ut * 10) / 10)); FV.supOk = ut > 0;
    T.uso = { ang: FV.ang, asp: FV.asp, sup: FV.sup };
  }
  // v114: posa dei moduli (con cache: si ricalcola solo se cambia qualcosa)
  const PC = new Map();
  function ttModMis() { const m = typeof fvMod === 'function' ? fvMod() : null, d = m && m.dim ? m.dim : [1762, 1134]; return [Math.max(d[0], d[1]) / 1000, Math.min(d[0], d[1]) / 1000, m]; }
  function ttPosa(i) {
    const T = FV.tetto, f = T.falde[i], d = ttDati(i), [L, W] = ttModMis();
    const key = [T.file, f.nome, f.gi, d.incl.toFixed(3), L, W, T.bordo || 0, T.gap || 0, f.pts.join(';'), T.ost.map((o) => o.cen.join(',')).join(';')].join('|');
    if (!PC.has(key)) { if (PC.size > 300) PC.clear(); PC.set(key, FVT.posa(f, f.gi, d.incl, T.ost, L, W, T.bordo || 0, T.gap || 0)); }
    return PC.get(key);
  }
  window.ttPiu = () => !!(FV.tetto && FV.tetto.piu && FV.tetto.falde.length > 1);
  window.ttInfo = (i) => { const T = FV.tetto; if (!T || !T.falde[i]) return null; const d = ttDati(i), p = ttPosa(i); return { i: i, nome: T.falde[i].nome, incl: d.incl, az: d.az, ang: Math.max(0, Math.min(90, Math.round(d.incl))), asp: Math.round(d.az), cap: p.n, or: p.or, utile: d.utile }; };
  window.ttSig = () => { const T = FV.tetto; if (!T || !T.falde.length) return ''; return (window.ttPiu() ? 'P' : 'U' + T.scelta) + ':' + T.falde.map((f, i) => { const x = window.ttInfo(i); return x.cap + '/' + x.ang + '/' + x.asp; }).join(','); };
  // falda di un ingresso dell'inverter (solo con più falde)
  window.ttFaldaDi = (k) => { const T = FV.tetto, c = FV.cfg[k]; return c && c.f >= 0 && c.f < T.falde.length ? c.f : T.scelta; };
  window.ttLegato = () => { const T = FV.tetto; return !!(T && T.uso && T.uso.ang === FV.ang && T.uso.asp === FV.asp && T.uso.sup === FV.sup); };

  /* v115: lunghezza dei cavi dal disegno */
  function ttGeo() { return FV.tetto.falde.map((f, i) => { const d = ttDati(i); return { pts: f.pts, dir: d.dir, k: Math.cos(d.incl * Math.PI / 180) }; }); }
  function ttModC() {
    const T = FV.tetto, out = [];
    T.falde.forEach((f, i) => {
      if (!(i === T.scelta || window.ttPiu())) return;
      const q = ttPosa(i).quad;
      if (q.length) q.forEach((r) => out.push({ i: i, c: [(r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2] }));
      else f.pts.forEach((p) => out.push({ i: i, c: p }));   // nessun modulo: gli spigoli della falda
    });
    return out;
  }
  const TCX0 = { dh: 0, int: 0, sc: 0, ap: 0, uDc: null, uAc: null };
  const ttCx = () => { const T = FV.tetto; if (!T.cvx) T.cvx = {}; Object.keys(TCX0).forEach((k) => { if (!(k in T.cvx)) T.cvx[k] = TCX0[k]; }); return T.cvx; };
  const su1 = (x) => Math.ceil(x * 10 - 1e-9) / 10;
  window.ttCavi = function () {
    const T = FV.tetto; if (!T || !T.cav || !T.falde.length) return null;
    const G = ttGeo(), x = ttCx(), k = 1 + x.sc / 100;
    let dc = null, ac = null;
    if (T.cav.dc.length) dc = Object.assign({ da: 'dis' }, FVT.lunghezza(T.cav.dc, G));
    else if (T.cav.disc) { const st = FVT.stima(ttModC(), T.cav.disc, G); if (st) dc = { da: 'stima', vero: st.L, st: st }; }
    if (dc) dc.tot = su1((dc.vero + x.dh + x.int) * k);
    if (T.cav.ac.length) { ac = FVT.lunghezza(T.cav.ac, G); ac.tot = su1((ac.vero + x.ap) * k); }
    return { dc: dc, ac: ac };
  };
  const ttStep = (k, val, lab, meno, piu) => '<div class="fvNum"><span>' + lab + '</span><div><button type="button" data-tc="' + k + '" data-d="-1" aria-label="' + meno + '">−</button><b>' + val + '</b><button type="button" data-tc="' + k + '" data-d="1" aria-label="' + piu + '">+</button></div></div>';
  window.ttCaviHtml = function (lato) {
    const T = FV.tetto; if (!T || !T.falde.length) return '';
    const C = window.ttCavi(), x = ttCx(), sc = '<p class="cvQ">Scorta per curve e collegamenti</p><div class="fvChips">' + [0, 5, 10, 15, 20].map((v) => ttChip('data-tcs', v, x.sc, v + '%')).join('') + '</div>' +
      '<p class="sNota">La scegli tu: parte da 0 ed è da riscontrare.</p>';
    if (lato === 'dc') {
      if (!C || !C.dc) return '<div class="sCard ttCv"><b>Dal disegno del tetto</b><p class="sNota">Nel DXF non trovo il percorso dei cavi (livello FV-CAVO-DC) né il punto di discesa (un cerchio sul livello FV-DISCESA). Scrivi la lunghezza a mano, oppure aggiungili al disegno e ricaricalo al passo del tetto.</p></div>';
      const d = C.dc, leg = x.uDc !== null && FV.cv.lDc === x.uDc && x.uDc === d.tot;
      let h = '<div class="sCard ttCv"><b>Dal disegno del tetto</b>';
      if (d.da === 'dis') {
        h += '<div class="sKv"><span>Tratto sul tetto, dal percorso disegnato</span><b>' + ttF(d.vero, 1) + ' m</b></div>' +
          '<p class="sNota">In pianta ' + ttF(d.piano, 1) + ' m. Sopra le falde conto la lunghezza vera in pendenza: √(tratto lungo la gronda² + (tratto in salita in pianta / cos inclinazione)²).' + '</p>' +
          (d.catene > 1 ? '<p class="ttWarn">I tratti del percorso non sono tutti collegati (' + d.catene + ' gruppi): li sommo lo stesso. Sul livello FV-CAVO-DC disegna solo il percorso più lungo, dal modulo più lontano alla discesa.</p>' : '');
      } else {
        h += '<div class="sKv"><span>Tratto sul tetto, stimato</span><b>' + ttF(d.vero, 1) + ' m</b></div>' +
          '<p class="sNota">Dal modulo più lontano (falda ' + (d.st.i + 1) + ') al punto di discesa: prima lungo la pendenza, poi parallelo alla gronda, con le misure vere della falda. È una stima: per un valore preciso disegna il percorso sul livello FV-CAVO-DC.</p>' +
          (T.cav.nDisc > 1 ? '<p class="ttWarn">Sul livello della discesa ci sono ' + T.cav.nDisc + ' elementi: uso il primo cerchio.</p>' : '');
      }
      h += ttStep('dh', ttF(x.dh, 1) + ' m', 'Dislivello dal tetto all’inverter', 'Meno 50 centimetri', 'Più 50 centimetri') +
        ttStep('in', ttF(x.int, 0) + ' m', 'Tratto in orizzontale fino all’inverter', 'Meno 1 metro', 'Più 1 metro') + sc +
        '<div class="sKv ttTot"><span>Lunghezza DC, solo andata</span><b>' + ttF(d.tot, 1) + ' m</b></div>' +
        '<p class="sNota">(' + ttF(d.vero, 1) + ' + ' + ttF(x.dh, 1) + ' + ' + ttF(x.int, 0) + ') × ' + ttF(1 + x.sc / 100, 2) + ' = ' + ttF(d.tot, 1) + ' m, arrotondato per eccesso al decimetro.</p>' +
        (leg ? '<p class="ttUso" data-tcl="dc">✓ La lunghezza qui sotto è quella del disegno.</p>' : '<button type="button" class="ttUsa" data-tc="udc">Usa ' + ttF(d.tot, 1) + ' m</button>') + '</div>';
      return h;
    }
    if (!C || !C.ac) return '';
    const a = C.ac, leg = x.uAc !== null && FV.cv.lAc === x.uAc && x.uAc === a.tot;
    return '<div class="sCard ttCv"><b>Dal disegno del tetto</b><div class="sKv"><span>Percorso disegnato (FV-CAVO-AC)</span><b>' + ttF(a.vero, 1) + ' m</b></div>' +
      (a.catene > 1 ? '<p class="ttWarn">I tratti non sono tutti collegati (' + a.catene + ' gruppi): li sommo lo stesso.</p>' : '') +
      ttStep('ap', ttF(x.ap, 0) + ' m', 'Tratti non disegnati (salite, discese, altri piani)', 'Meno 1 metro', 'Più 1 metro') +
      '<div class="sKv ttTot"><span>Lunghezza AC</span><b>' + ttF(a.tot, 1) + ' m</b></div>' +
      '<p class="sNota">(' + ttF(a.vero, 1) + ' + ' + ttF(x.ap, 0) + ') × ' + ttF(1 + x.sc / 100, 2) + ' = ' + ttF(a.tot, 1) + ' m, con la stessa scorta del lato DC.</p>' +
      (leg ? '<p class="ttUso" data-tcl="ac">✓ La lunghezza qui sotto è quella del disegno.</p>' : '<button type="button" class="ttUsa" data-tc="uac">Usa ' + ttF(a.tot, 1) + ' m</button>') + '</div>';
  };

  function ttSvg() {
    const T = FV.tetto; let bb = [Infinity, Infinity, -Infinity, -Infinity];
    T.falde.forEach((f) => f.pts.forEach((p) => { bb = [Math.min(bb[0], p[0]), Math.min(bb[1], p[1]), Math.max(bb[2], p[0]), Math.max(bb[3], p[1])]; }));
    const w = Math.max(bb[2] - bb[0], 1e-3), h = Math.max(bb[3] - bb[1], 1e-3), pad = Math.max(w, h) * 0.14;
    const X = (x) => +(x - bb[0] + pad).toFixed(3), Y = (y) => +(bb[3] - y + pad).toFixed(3), W = w + 2 * pad, H = h + 2 * pad, s = Math.max(w, h);
    let g = '', g2 = '';   // g2: frecce, gronde e numeri, sopra i moduli
    T.falde.forEach((f, i) => {
      const on = i === T.scelta, c = COL[i % COL.length];
      g += '<polygon data-tt="sc" data-ti="' + i + '" points="' + f.pts.map((p) => X(p[0]) + ',' + Y(p[1])).join(' ') + '" fill="' + c + '" fill-opacity="' + (on ? 0.55 : 0.22) + '" stroke="' + (on ? '#1d2b33' : c) + '" stroke-width="' + (s * (on ? 0.008 : 0.004)).toFixed(3) + '"/>';
      const d = ttDati(i), L = Math.min(Math.sqrt(Math.abs(f.aP)) * 0.45, s * 0.18), a = f.cen, b = [a[0] + d.dir[0] * L, a[1] + d.dir[1] * L];
      const hx = d.dir[0] * L * 0.3, hy = d.dir[1] * L * 0.3;
      const fr = '<g pointer-events="none" stroke="#1d2b33" stroke-width="' + (s * 0.006).toFixed(3) + '" fill="none"><line x1="' + X(a[0]) + '" y1="' + Y(a[1]) + '" x2="' + X(b[0]) + '" y2="' + Y(b[1]) + '"/>' +
        '<polyline points="' + X(b[0] - hx - hy * 0.6) + ',' + Y(b[1] - hy + hx * 0.6) + ' ' + X(b[0]) + ',' + Y(b[1]) + ' ' + X(b[0] - hx + hy * 0.6) + ',' + Y(b[1] - hy - hx * 0.6) + '"/></g>';
      g2 += fr.replace('stroke="#1d2b33" stroke-width="' + (s * 0.006).toFixed(3) + '"', 'stroke="#fff" stroke-width="' + (s * 0.016).toFixed(3) + '"') + fr;
      const gr = d.gronda; if (gr && gr.b) g2 += '<line pointer-events="none" x1="' + X(gr.a[0]) + '" y1="' + Y(gr.a[1]) + '" x2="' + X(gr.b[0]) + '" y2="' + Y(gr.b[1]) + '" stroke="#1f6b7a" stroke-width="' + (s * (on ? 0.016 : 0.009)).toFixed(3) + '" stroke-linecap="round"/>';
      g2 += '<text pointer-events="none" paint-order="stroke" stroke="#fff" stroke-width="' + (s * 0.012).toFixed(3) + '" x="' + X(a[0] - d.dir[0] * L * 0.35) + '" y="' + Y(a[1] - d.dir[1] * L * 0.35) + '" font-size="' + (s * 0.06).toFixed(3) + '" text-anchor="middle" dominant-baseline="middle" font-weight="700" fill="#1d2b33">' + (i + 1) + '</text>';
    });
    // moduli che ci stanno (posa possibile): sulla falda scelta, oppure su tutte con più falde
    T.falde.forEach((f, i) => {
      if (!(i === T.scelta || window.ttPiu())) return;
      ttPosa(i).quad.forEach((q) => { g += '<polygon pointer-events="none" points="' + q.map((p) => X(p[0]) + ',' + Y(p[1])).join(' ') + '" fill="#1e3550" fill-opacity=".82" stroke="#fff" stroke-width="' + (s * 0.002).toFixed(4) + '"/>'; });
    });
    T.ost.forEach((o) => {
      if (o.cer) g += '<circle pointer-events="none" cx="' + X(o.cer[0]) + '" cy="' + Y(o.cer[1]) + '" r="' + o.cer[2].toFixed(3) + '" fill="#4a4a4a" fill-opacity=".75"/>';
      else if (o.pts) g += '<polygon pointer-events="none" points="' + o.pts.map((p) => X(p[0]) + ',' + Y(p[1])).join(' ') + '" fill="#4a4a4a" fill-opacity=".75"/>';
    });
    // v115: percorsi dei cavi, punto di discesa e stima
    const C = window.ttCavi(), pl = (L, col, w, da) => '<polyline pointer-events="none" points="' + L.map((p) => X(p[0]) + ',' + Y(p[1])).join(' ') + '" fill="none" stroke="' + col + '" stroke-width="' + (s * w).toFixed(3) + '" stroke-linecap="round" stroke-linejoin="round"' + (da ? ' stroke-dasharray="' + (s * 0.02).toFixed(3) + ' ' + (s * 0.014).toFixed(3) + '"' : '') + '/>';
    if (C) {
      const due = (L, col, da) => pl(L, '#fff', 0.016, false) + pl(L, col, 0.008, da);
      (T.cav.ac || []).forEach((L) => { g2 += due(L, '#7a3db8'); });
      (T.cav.dc || []).forEach((L) => { g2 += due(L, '#c0392b'); });
      if (C.dc && C.dc.da === 'stima') g2 += due([C.dc.st.da, C.dc.st.gomito, T.cav.disc], '#c0392b', true);
      if (T.cav.disc) g2 += '<circle pointer-events="none" cx="' + X(T.cav.disc[0]) + '" cy="' + Y(T.cav.disc[1]) + '" r="' + (s * 0.018).toFixed(3) + '" fill="#c0392b" stroke="#fff" stroke-width="' + (s * 0.006).toFixed(3) + '"/>';
    }
    g += g2;
    // nord, in alto a destra
    const r = pad * 0.33, cx = W - pad * 0.72, cy = pad * 0.72, ux = Math.cos(T.nAng), uy = -Math.sin(T.nAng);
    g += '<g pointer-events="none" fill="#1d2b33"><polygon points="' + (cx + ux * r) + ',' + (cy + uy * r) + ' ' + (cx - ux * r * 0.6 - uy * r * 0.45) + ',' + (cy - uy * r * 0.6 + ux * r * 0.45) + ' ' + (cx - ux * r * 0.6 + uy * r * 0.45) + ',' + (cy - uy * r * 0.6 - ux * r * 0.45) + '"/>' +
      '<text x="' + (cx + ux * r * 1.6) + '" y="' + (cy + uy * r * 1.6) + '" font-size="' + (r * 0.8).toFixed(3) + '" text-anchor="middle" dominant-baseline="middle" font-weight="700">N</text></g>';
    return '<svg class="ttSvg" viewBox="0 0 ' + W.toFixed(3) + ' ' + H.toFixed(3) + '" role="img" aria-label="Pianta del tetto con le falde: tocca una falda per sceglierla">' + g + '</svg>';
  }

  function ttUsoTx(i) {
    const k = []; for (let j = 0; j < FV.cfg.length; j++) if (FV.cfg[j] && FV.cfg[j].s && window.ttFaldaDi(j) === i) k.push(j + 1);
    return k.length ? ' · ingresso ' + k.join(' e ') : ' · nessun ingresso';
  }
  function ttChip(attr, v, cur, lab) { return '<button type="button" ' + attr + '="' + v + '"' + (String(v) === String(cur) ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + lab + '</button>'; }

  window.fvTtHtml = function () {
    const T = FV.tetto;
    const carica = '<label class="ttCarica"><input type="file" id="fvTFile" hidden aria-label="File DXF del tetto">' + (T ? 'Carica un altro DXF' : 'Carica il DXF del tetto') + '</label>';
    if (!T) {
      return '<div class="sCard ttCard"><b>Hai il tetto disegnato in DXF?</b><p class="sNota">L’app legge le falde (polilinee chiuse sui livelli FV-FALDA-1, FV-FALDA-2…), gli ostacoli (FV-OSTACOLI) e il nord (FV-NORD). Ricava orientamento e superficie di ogni falda; l’inclinazione la scrivi tu. Le regole sono nella pagina Disegno DXF. Se non hai il disegno, rispondi qui sotto a mano.</p>' +
        (FV.ttErr ? '<p class="ttErr">' + escHtml(FV.ttErr) + '</p>' : '') + carica + '</div>';
    }
    let h = '<div class="sCard ttCard"><div class="ttHd"><b>Il tetto dal disegno</b><span>' + escHtml(T.file || '') + '</span></div>';
    if (FV.ttErr) h += '<p class="ttErr">' + escHtml(FV.ttErr) + '</p>';
    // unità
    h += '<p class="cvQ">Le misure del disegno sono in…</p><div class="fvChips">' + UN.map((u) => ttChip('data-ttu', u[0], T.m, u[1])).join('') + '</div>' +
      '<p class="sNota">' + (T.mDa === 'file' ? 'Lo dice il file; ' : T.mDa === 'misure' ? 'Il file non lo dice: l’ho dedotto dalle misure; ' : 'Non riesco a capirlo: ') + 'controlla che le misure qui sotto siano quelle vere.</p>';
    // livelli
    if (RAW) {
      const liv = RAW.liv.tutti;
      const nc = (T.CD || []).length + (T.CA || []).length + (T.DS || []).length;
      h += '<details class="ttLiv"' + (T.F.length ? '' : ' open') + '><summary>Livelli: ' + T.F.length + ' di falde, ' + T.O.length + ' di ostacoli, ' + T.N.length + ' del nord' + (nc ? ', ' + nc + ' dei cavi' : '') + '</summary>' +
        '<p class="sNota">Tocca un livello per dire cosa contiene. Le falde e gli ostacoli devono essere polilinee chiuse; i percorsi dei cavi sono linee o polilinee aperte; il punto di discesa è un cerchio.</p>' +
        liv.map((x) => { const k = TT_LK.find((q) => (T[q] || []).indexOf(x.n) >= 0) || ''; return '<div class="ttLv"><span>' + escHtml(x.n) + '<small>' + x.pezzi + ' elementi, ' + x.chiusi + ' contorni chiusi</small></span><div class="fvChips">' +
          [['F', 'Falde'], ['O', 'Ostacoli'], ['N', 'Nord'], ['CD', 'Cavo DC'], ['CA', 'Cavo AC'], ['DS', 'Discesa'], ['', 'Niente']].map((c) => '<button type="button" data-ttl="' + escHtml(x.n) + '" data-ttk="' + c[0] + '"' + (c[0] === k ? ' class="on"' : '') + '>' + c[1] + '</button>').join('') + '</div></div>'; }).join('') + '</details>';
    } else h += '<p class="sNota">Falde già lette dal disegno. Per cambiare livelli o unità ricarica il file.</p>';
    if (!T.falde.length) {
      return h + '<p class="ttErr">Nessuna falda trovata: scegli il livello delle falde qui sopra (polilinee chiuse).</p>' + carica + '<button type="button" class="ttVia" data-tt="via">Togli il disegno</button></div>';
    }
    // nord
    h += T.nDa === 'file' ? '<p class="sNota">Il nord viene dalla freccia del livello ' + escHtml(T.N.join(', ')) + '.</p>'
      : '<p class="cvQ">Dov’è il nord nel disegno?</p><div class="fvChips">' + [[90, '↑ In alto'], [0, '→ A destra'], [-90, '↓ In basso'], [180, '← A sinistra']].map((x) => ttChip('data-ttn', x[0], Math.round(T.nAng * 180 / Math.PI), x[1])).join('') + '</div>' +
        '<p class="sNota">' + (T.nDa === 'mano' ? 'Nord scelto a mano.' : 'Nel file non c’è la freccia del nord: per ora lo metto in alto. Da riscontrare sulla planimetria.') + '</p>';
    // disegno e falde
    const cv = T.cav && (T.cav.dc.length || T.cav.ac.length || T.cav.disc);
    h += ttSvg() + '<p class="sNota">La linea spessa è la gronda, la freccia dice da che parte scende la falda. Tocca una falda per sceglierla.' +
      (cv ? ' In rosso il percorso dei cavi DC' + (T.cav.ac.length ? ', in viola quello AC' : '') + (T.cav.disc ? '; il pallino è il punto di discesa' : '') + (!T.cav.dc.length && T.cav.disc ? '; tratteggiata la stima del percorso più lungo' : '') + '. Le lunghezze sono al passo dei cavi.' : '') + '</p>';
    h += '<div class="ttList">' + T.falde.map((f, i) => {
      const d = ttDati(i);
      return '<button type="button" data-tt="sc" data-ti="' + i + '" class="ttRow' + (i === T.scelta ? ' on' : '') + '"><i style="background:' + COL[i % COL.length] + '">' + (i + 1) + '</i><span><b>' + escHtml(f.nome) + '</b><small>' + ttF(d.aP, 1) + ' m² in pianta · verso ' + ttDir(d.az) + ' (' + ttSg(d.az) + ') · ci stanno ' + ttPosa(i).n + ' moduli' + (window.ttPiu() ? ttUsoTx(i) : '') + '</small></span></button>';
    }).join('') + '</div>';
    // falda scelta
    const i = T.scelta, f = T.falde[i], d = ttDati(i);
    h += '<div class="ttSel"><p class="psSub">Falda ' + (i + 1) + ' · ' + escHtml(f.nome) + '</p>' +
      (f.certa ? '' : '<p class="ttWarn">' + (T.falde.length === 1 ? 'Con una falda sola l’app non capisce dov’è la gronda: propone il lato più lungo.' : 'Questa falda non tocca le altre: la gronda è il lato più lungo.') + ' Controlla e, se serve, cambia lato.</p>') +
      (f.cand.length > 1 ? '<button type="button" class="ttGir" data-tt="gr">Cambia lato della gronda (' + (f.gi + 1) + ' di ' + f.cand.length + ')</button>' : '') +
      '<div class="sKv"><span>Orientamento</span><b>verso ' + ttDir(d.az) + ' · ' + ttSg(d.az) + '</b></div>' +
      (Math.abs(d.az) > 112.5 ? '<p class="ttWarn">La falda guarda a nord: produce poco.</p>' : '') +
      '<p class="cvQ">Inclinazione della falda</p><div class="fvChips">' + ttChip('data-ttm', 'gradi', f.modo, 'La so in gradi') + ttChip('data-ttm', 'altezza', f.modo, 'Dal dislivello') + '</div>' +
      (f.modo === 'altezza'
        ? '<div class="fvNum"><span>Dislivello dalla gronda al punto più alto</span><div><button type="button" data-tt="dh" data-d="-1" aria-label="Meno 10 centimetri">−</button><b>' + ttF(f.dh, 2) + ' m</b><button type="button" data-tt="dh" data-d="1" aria-label="Più 10 centimetri">+</button></div></div>' +
          '<p class="sNota">Distanza in pianta dalla gronda al punto più alto: ' + ttF(d.run, 2) + ' m. Inclinazione = arctan(' + ttF(f.dh, 2) + ' / ' + ttF(d.run, 2) + ') = <b>' + ttF(d.incl, 1) + '°</b>' + (d.run > 0 ? ' (pendenza ' + Math.round(f.dh / d.run * 100) + '%)' : '') + '.</p>'
        : '<div class="fvNum"><span>Inclinazione</span><div><button type="button" data-tt="in" data-d="-1" aria-label="Meno 1 grado">−</button><b>' + Math.round(f.incl) + '°</b><button type="button" data-tt="in" data-d="1" aria-label="Più 1 grado">+</button></div></div>' +
          '<p class="sNota">Dalla sezione del disegno. Pendenza 30% ≈ 17°, 50% ≈ 27°, 58% ≈ 30°.</p>') +
      '<div class="sKv"><span>Area in pianta</span><b>' + ttF(d.aP, 1) + ' m²</b></div>' +
      '<div class="sKv"><span>Area vera della falda</span><b>' + ttF(d.aV, 1) + ' m²</b></div>' +
      (d.nO ? '<div class="sKv"><span>Ostacoli dentro la falda (' + d.nO + ')</span><b>− ' + ttF(d.aO / Math.cos(d.incl * Math.PI / 180), 1) + ' m²</b></div>' : '') +
      '<div class="sKv ttTot"><span>Superficie per i moduli</span><b>' + ttF(d.utile, 1) + ' m²</b></div>' +
      '<p class="sNota">Area vera = area in pianta / cos(inclinazione). Non tolgo i bordi liberi (distanze da colmo, gronda e confini, regole antincendio e vento): dipendono dal caso, da riscontrare. Puoi ridurre la superficie al passo «Superficie utile».</p>' +
      '<p class="ttUso">' + (window.ttLegato() ? '✓ Questa falda è quella dell’impianto: ' + FV.ang + '°, verso ' + ttDir(FV.asp) + ' (' + ttSg(FV.asp) + '), ' + ttF(FV.sup, 1) + ' m².' : 'Hai cambiato a mano inclinazione, orientamento o superficie.') + '</p>' +
      (window.ttLegato() ? '' : '<button type="button" class="ttUsa" data-tt="usa">Usa di nuovo questa falda</button>') + '</div>';
    if (T.avvisi && T.avvisi.length) h += '<p class="ttWarn">' + T.avvisi.map(escHtml).join(' ') + '</p>';
    // posa dei moduli
    const [Lm, Wm, mo] = ttModMis(), po = ttPosa(i);
    h += '<div class="ttSel"><p class="psSub">Posa dei moduli</p>' +
      '<div class="fvNum"><span>Distanza dai bordi e dagli ostacoli</span><div><button type="button" data-tt="bo" data-d="-1" aria-label="Meno 10 centimetri">−</button><b>' + ttF(T.bordo || 0, 1) + ' m</b><button type="button" data-tt="bo" data-d="1" aria-label="Più 10 centimetri">+</button></div></div>' +
      '<div class="fvNum"><span>Spazio tra i moduli</span><div><button type="button" data-tt="ga" data-d="-1" aria-label="Meno 1 centimetro">−</button><b>' + Math.round((T.gap || 0) * 100) + ' cm</b><button type="button" data-tt="ga" data-d="1" aria-label="Più 1 centimetro">+</button></div></div>' +
      '<div class="sKv ttTot"><span>Sulla falda ' + (i + 1) + ' ci stanno</span><b>' + po.n + ' moduli' + (po.n ? ' · ' + (po.or === 'v' ? 'in verticale' : 'in orizzontale') : '') + '</b></div>' +
      (mo ? '<p class="sNota">Con il modulo scelto: ' + escHtml(mo.marca + ' ' + mo.m) + ', ' + Math.round(Lm * 1000) + ' × ' + Math.round(Wm * 1000) + ' mm, ' + mo.p + ' Wp (' + ttF(po.n * mo.p / 1000, 2) + ' kWp). Se cambi modulo, il conto si rifà.</p>' : '') +
      '<p class="sNota">File parallele alla gronda; ogni fila parte dal punto dove ne stanno di più; provo i moduli in verticale e in orizzontale e tengo la posa migliore. Distanza dai bordi e spazio tra i moduli li scegli tu (regole antincendio, vento, staffe del produttore): partono da 0 e sono da riscontrare. È una posa possibile, non il progetto della struttura.</p></div>';
    // una o più falde
    if (T.falde.length > 1) {
      h += '<div class="ttSel"><p class="psSub">Quante falde usa l’impianto?</p><div class="fvChips">' + ttChip('data-ttp', 0, T.piu ? 1 : 0, 'Una: la falda ' + (i + 1)) + ttChip('data-ttp', 1, T.piu ? 1 : 0, 'Più falde') + '</div>' +
        '<p class="sNota">' + (T.piu ? 'Ogni ingresso dell’inverter (MPPT) va su una falda: te lo propongo io al passo delle stringhe, e lì puoi cambiarlo. La produzione si calcola falda per falda e si somma.' : 'Con «Più falde» ogni ingresso dell’inverter può andare su una falda diversa (servono inverter con più ingressi).') + '</p></div>';
    }
    return h + carica + '<button type="button" class="ttVia" data-tt="via">Togli il disegno</button></div>';
  };

  async function ttCarica(f) {
    if (!f) return;
    FV.ttErr = '';
    try {
      const buf = await f.arrayBuffer();
      const D = DXFL.leggi(DXFL.decodifica(buf)), S = DXFL.stendi(D), P = S.pezzi;
      const liv = FVT.livelli(D, P);
      RAW = { D: D, P: P, liv: liv };
      const T = { file: f.name.slice(0, 80), F: liv.F, O: liv.O, N: liv.N, CD: liv.CD, CA: liv.CA, DS: liv.DS, m: 1, mDa: 'nessuna', falde: [], ost: [], scelta: 0 };
      // unità: dal file o dalle misure delle falde (regola pratica dell'app, la conferma è di chi usa il disegno)
      const zf = P.filter((z) => liv.F.indexOf(D.livelli[z.l].n) >= 0), Z = DXFL.zona(zf.length ? zf : P);
      const lato = Z ? Math.max(Z.bb[2] - Z.bb[0], Z.bb[3] - Z.bb[1]) : 0;
      // per un tetto: si tiene l'unità del file se il lato viene da 1 a 300 m; se no la prima che dà un lato da 3 a 80 m (regola pratica dell'app)
      const U = DXFL.UNITA[D.unita], okF = U && lato * U[1] >= 1 && lato * U[1] <= 300 && UN.some((u) => u[0] === U[1]);
      const mm = okF ? null : [1, 0.01, 0.001].find((k) => lato * k >= 3 && lato * k <= 80);
      T.m = okF ? U[1] : mm || 1; T.mDa = okF ? 'file' : mm ? 'misure' : 'nessuna';
      FV.tetto = T; ttRicalcola();
      if (T.falde.length) ttApplica();
      else FV.ttErr = liv.F.length ? 'Sui livelli delle falde non ci sono polilinee chiuse.' : 'Non trovo livelli di falde (FV-FALDA-…): sceglilo tu nell’elenco dei livelli.';
    } catch (e) {
      const k = e && e.message;
      FV.ttErr = k === 'dwg' ? 'È un file DWG: da AutoCAD salvalo come DXF (Salva con nome › DXF).' : k === 'binario' ? 'È un DXF binario: salvalo come DXF di testo (ASCII).' : k === 'formato' ? 'Il file non sembra un DXF.' : 'Non riesco a leggere il file.';
    }
    fviRender();
  }

  // v115: se la lunghezza si scrive a mano, la spunta «dal disegno» non vale più (senza ridisegnare: il campo resta attivo)
  $('fviBody').addEventListener('input', (e) => {
    const k = e.target.id === 'fvLdc' ? 'dc' : e.target.id === 'fvLac' ? 'ac' : ''; if (!k || !FV.tetto || !FV.tetto.cvx) return;
    const v = parseFloat(String(e.target.value).replace(',', '.')), u = FV.tetto.cvx[k === 'dc' ? 'uDc' : 'uAc'], el = document.querySelector('[data-tcl="' + k + '"]');
    if (el) el.textContent = v === u ? '✓ La lunghezza qui sotto è quella del disegno.' : 'Hai scritto la lunghezza a mano: per usare quella del disegno torna a questo passo.';
  });
  $('fviBody').addEventListener('change', (e) => { if (e.target.id === 'fvTFile') { const f = e.target.files[0]; e.target.value = ''; ttCarica(f); } });
  $('fviBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tt],[data-ttu],[data-ttl],[data-ttn],[data-ttm],[data-ttp],[data-ttf],[data-tc],[data-tcs]'); if (!b) return;
    const T = FV.tetto; if (!T) return;
    const d = b.dataset; haptic(); FV.ttErr = '';
    if (d.ttu) { T.m = +d.ttu; T.mDa = 'mano'; ttRicalcola(); ttApplica(); }
    else if (d.ttl !== undefined) {
      TT_LK.forEach((k) => { T[k] = (T[k] || []).filter((x) => x !== d.ttl); });
      if (d.ttk) T[d.ttk].push(d.ttl);
      ttRicalcola(); if (T.falde.length) ttApplica();
    }
    else if (d.ttn !== undefined) { T.nMano = +d.ttn * Math.PI / 180; ttRicalcola(); ttApplica(); }
    else if (d.ttm) { T.falde[T.scelta].modo = d.ttm; if (d.ttm === 'altezza' && !(T.falde[T.scelta].dh > 0)) { const r = ttDati(T.scelta).run; T.falde[T.scelta].dh = Math.round(r * Math.tan(T.falde[T.scelta].incl * Math.PI / 180) * 10) / 10; } ttApplica(); }
    else if (d.tt === 'sc') { T.scelta = +d.ti; ttApplica(); }
    else if (d.tt === 'gr') { const f = T.falde[T.scelta]; f.gi = (f.gi + 1) % f.cand.length; ttApplica(); }
    else if (d.tt === 'in') { const f = T.falde[T.scelta]; f.incl = Math.max(0, Math.min(75, Math.round(f.incl) + +d.d)); ttApplica(); }
    else if (d.tt === 'dh') { const f = T.falde[T.scelta]; f.dh = Math.max(0, Math.min(30, Math.round((f.dh + +d.d * 0.1) * 10) / 10)); ttApplica(); }
    else if (d.tt === 'usa') ttApplica();
    else if (d.tt === 'bo') { T.bordo = Math.max(0, Math.min(3, Math.round(((T.bordo || 0) + +d.d * 0.1) * 10) / 10)); }
    else if (d.tt === 'ga') { T.gap = Math.max(0, Math.min(0.2, Math.round(((T.gap || 0) + +d.d * 0.01) * 100) / 100)); }
    else if (d.ttp !== undefined) { T.piu = d.ttp === '1'; ttApplica(); }
    else if (d.ttf !== undefined) { const c = FV.cfg[+d.ttf]; if (c) c.f = +d.ttfi; }
    else if (d.tc || d.tcs !== undefined) {
      const x = ttCx(), C = window.ttCavi();
      if (d.tcs !== undefined) x.sc = +d.tcs;
      else if (d.tc === 'dh') x.dh = Math.max(0, Math.min(60, Math.round((x.dh + +d.d * 0.5) * 10) / 10));
      else if (d.tc === 'in') x.int = Math.max(0, Math.min(200, x.int + +d.d));
      else if (d.tc === 'ap') x.ap = Math.max(0, Math.min(200, x.ap + +d.d));
      else if (d.tc === 'udc' && C && C.dc) { FV.cv.lDc = Math.min(500, C.dc.tot); x.uDc = FV.cv.lDc; }
      else if (d.tc === 'uac' && C && C.ac) { FV.cv.lAc = Math.min(500, C.ac.tot); x.uAc = FV.cv.lAc; }
    }
    else if (d.tt === 'via') { FV.tetto = null; RAW = null; }
    else return;
    e.stopPropagation();
    fviRender();
  });
  window.ttReset = () => { RAW = null; };
})();
