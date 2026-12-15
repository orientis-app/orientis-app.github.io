/* Orientis – v93: la rete dei tubi ricavata dal disegno (tappa 2 del progetto DXF e tratti). Funzioni pure, senza pagina.
   Un «gruppo» è l'insieme dei pezzi con lo stesso livello e lo stesso tipo di linea (gli scarichi tratteggiati stanno da soli).
   - I pezzi si spezzano dove l'estremità di un altro pezzo ci arriva sopra: lì c'è una T.
   - Estremità più vicine della tolleranza diventano lo stesso punto («nodo»).
   - Un tratto va da un nodo all'altro passando solo per nodi con 2 tubi: si ferma a T, apparecchi ed estremi liberi.
   Soglie (5° per dire «curva», 35–55° per «a 45°», 80–100° per «a 90°») sono regole dell'app, non della norma. */
'use strict';

const DXFR = (function () {
  const TAU = 2 * Math.PI, GR = 180 / Math.PI;
  const SOGLIA = 5;
  const neg = (v) => [-v[0], -v[1]];

  // g: tubo dritto {s:1, x1, y1, x2, y2} o ad arco {s:0, x, y, r, a1, da} (angoli in radianti, da con segno); t da 0 a 1
  function pt(g, t) { if (g.s) return [g.x1 + (g.x2 - g.x1) * t, g.y1 + (g.y2 - g.y1) * t]; const a = g.a1 + g.da * t; return [g.x + g.r * Math.cos(a), g.y + g.r * Math.sin(a)]; }
  function tg(g, t) {
    if (g.s) { const L = Math.hypot(g.x2 - g.x1, g.y2 - g.y1) || 1; return [(g.x2 - g.x1) / L, (g.y2 - g.y1) / L]; }
    const a = g.a1 + g.da * t, s = g.da < 0 ? -1 : 1; return [-Math.sin(a) * s, Math.cos(a) * s];
  }
  function lung(g) { return g.s ? Math.hypot(g.x2 - g.x1, g.y2 - g.y1) : g.r * Math.abs(g.da); }
  function parte(g, t0, t1) {
    if (g.s) { const a = pt(g, t0), b = pt(g, t1); return { s: 1, x1: a[0], y1: a[1], x2: b[0], y2: b[1] }; }
    return { s: 0, x: g.x, y: g.y, r: g.r, a1: g.a1 + g.da * t0, da: g.da * (t1 - t0) };
  }
  // distanza dal tubo e posizione (0–1) del punto più vicino
  function vicino(g, x, y) {
    if (g.s) {
      const dx = g.x2 - g.x1, dy = g.y2 - g.y1, q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, ((x - g.x1) * dx + (y - g.y1) * dy) / q)) : 0;
      return [Math.hypot(x - g.x1 - t * dx, y - g.y1 - t * dy), t];
    }
    const s = g.da < 0 ? -1 : 1, D = Math.abs(g.da);
    let a = Math.atan2(y - g.y, x - g.x) - g.a1; a = ((a * s) % TAU + TAU) % TAU;
    if (a <= D) return [Math.abs(Math.hypot(x - g.x, y - g.y) - g.r), a / D];
    const p0 = pt(g, 0), p1 = pt(g, 1), d0 = Math.hypot(x - p0[0], y - p0[1]), d1 = Math.hypot(x - p1[0], y - p1[1]);
    return d0 < d1 ? [d0, 0] : [d1, 1];
  }
  function box(g) {
    if (g.s) return [Math.min(g.x1, g.x2), Math.min(g.y1, g.y2), Math.max(g.x1, g.x2), Math.max(g.y1, g.y2)];
    const b = [Infinity, Infinity, -Infinity, -Infinity], su = (a) => { const x = g.x + g.r * Math.cos(a), y = g.y + g.r * Math.sin(a); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); };
    su(g.a1); su(g.a1 + g.da);
    const lo = Math.min(g.a1, g.a1 + g.da), hi = Math.max(g.a1, g.a1 + g.da), q = Math.PI / 2;
    for (let k = Math.ceil(lo / q); k * q <= hi; k++) su(k * q);
    return b;
  }
  // griglia per trovare in fretta i tubi vicini a un punto
  function griglia(c) {
    const M = new Map(), largo = [], tutti = [];
    return {
      add(b, v) {
        tutti.push(v);
        const i0 = Math.floor(b[0] / c), i1 = Math.floor(b[2] / c), j0 = Math.floor(b[1] / c), j1 = Math.floor(b[3] / c);
        if ((i1 - i0 + 1) * (j1 - j0 + 1) > 400) { largo.push(v); return; }
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i + ',' + j; const a = M.get(k); if (a) a.push(v); else M.set(k, [v]); }
      },
      get(x0, y0, x1, y1) {
        const i0 = Math.floor(x0 / c), i1 = Math.floor(x1 / c), j0 = Math.floor(y0 / c), j1 = Math.floor(y1 / c);
        if ((i1 - i0 + 1) * (j1 - j0 + 1) > 2500) return new Set(tutti);
        const S = new Set(largo);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = M.get(i + ',' + j); if (a) for (const v of a) S.add(v); }
        return S;
      }
    };
  }

  // dai pezzi già stesi (dxf-lettore.js) ai tubi: polilinee spezzate nei loro lati, archi interi; i cerchi completi non sono tubi
  function segmenti(pz, ok, arcoBulge) {
    const S = [];
    pz.forEach((p) => {
      if (!ok(p)) return;
      if (p.k === 'a') { if (Math.abs(p.da) < TAU - 1e-9) S.push({ e: p.e, g: { s: 0, x: p.x, y: p.y, r: p.r, a1: p.a1, da: p.da } }); return; }
      if (p.k !== 'p') return;
      const v = p.v, n = v.length;
      for (let i = 0; i < (p.ch ? n : n - 1); i++) {
        const a = v[i], b = v[(i + 1) % n];
        if (a[2] && (a[0] !== b[0] || a[1] !== b[1])) { const q = arcoBulge(a[0], a[1], b[0], b[1], a[2]); S.push({ e: p.e, g: { s: 0, x: q.x, y: q.y, r: q.r, a1: q.a1, da: q.da } }); }
        else S.push({ e: p.e, g: { s: 1, x1: a[0], y1: a[1], x2: b[0], y2: b[1] } });
      }
    });
    return S;
  }

  function rete(segs, tol) {
    const S = segs.filter((q) => lung(q.g) > tol);
    const R = { E: [], N: [], doppi: 0, tol: tol, trova: () => null };
    if (!S.length) return R;
    const B = [Infinity, Infinity, -Infinity, -Infinity];
    S.forEach((q) => { q.b = box(q.g); q.cut = []; B[0] = Math.min(B[0], q.b[0]); B[1] = Math.min(B[1], q.b[1]); B[2] = Math.max(B[2], q.b[2]); B[3] = Math.max(B[3], q.b[3]); });
    const c = Math.max(tol * 4, Math.hypot(B[2] - B[0], B[3] - B[1]) / 256);
    const G = griglia(c);
    S.forEach((q, i) => G.add(q.b, i));
    // T: l'estremità di un tubo che cade a metà di un altro lo spezza
    S.forEach((q, i) => [0, 1].forEach((t) => {
      const P = pt(q.g, t);
      G.get(P[0] - tol, P[1] - tol, P[0] + tol, P[1] + tol).forEach((j) => {
        if (j === i) return;
        const o = S[j];
        if (P[0] < o.b[0] - tol || P[0] > o.b[2] + tol || P[1] < o.b[1] - tol || P[1] > o.b[3] + tol) return;
        const r = vicino(o.g, P[0], P[1]), L = lung(o.g);
        if (r[0] <= tol && r[1] * L > tol && (1 - r[1]) * L > tol) o.cut.push(r[1]);
      });
    }));
    // nodi: punti più vicini della tolleranza diventano uno
    const N = R.N, NG = new Map();
    const nodo = (P) => {
      const i = Math.floor(P[0] / tol), j = Math.floor(P[1] / tol);
      let best = -1, bd = tol;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const L = NG.get((i + a) + ',' + (j + b));
        if (L) L.forEach((n) => { const d = Math.hypot(N[n].x - P[0], N[n].y - P[1]); if (d <= bd) { bd = d; best = n; } });
      }
      if (best >= 0) return best;
      N.push({ x: P[0], y: P[1], E: [] });
      const k = i + ',' + j, L = NG.get(k);
      if (L) L.push(N.length - 1); else NG.set(k, [N.length - 1]);
      return N.length - 1;
    };
    const E = R.E, gia = new Map();
    S.forEach((q) => {
      const L = lung(q.g), U = [0];
      q.cut.sort((a, b) => a - b).forEach((t) => { if ((t - U[U.length - 1]) * L > tol && (1 - t) * L > tol) U.push(t); });
      U.push(1);
      for (let k = 0; k < U.length - 1; k++) {
        const g = parte(q.g, U[k], U[k + 1]), n0 = nodo(pt(g, 0)), n1 = nodo(pt(g, 1)), Lg = lung(g);
        if (n0 === n1 && Lg < 3 * tol) continue;
        // tubo disegnato due volte: si tiene una volta sola
        const m = pt(g, 0.5), ch = Math.min(n0, n1) + ',' + Math.max(n0, n1), sim = gia.get(ch);
        if (sim && sim.some((x) => Math.abs(lung(E[x].g) - Lg) <= tol && vicino(E[x].g, m[0], m[1])[0] <= tol)) { R.doppi++; continue; }
        E.push({ g: g, e: q.e, n: [n0, n1] });
        N[n0].E.push(E.length - 1); N[n1].E.push(E.length - 1);
        if (sim) sim.push(E.length - 1); else gia.set(ch, [E.length - 1]);
      }
    });
    const EG = griglia(c);
    E.forEach((x, i) => { x.b = box(x.g); EG.add(x.b, i); });
    R.trova = (x, y, r) => {
      let best = null;
      EG.get(x - r, y - r, x + r, y + r).forEach((i) => {
        const o = E[i];
        if (x < o.b[0] - r || x > o.b[2] + r || y < o.b[1] - r || y > o.b[3] + r) return;
        const d = vicino(o.g, x, y)[0];
        if (d <= r && (!best || d < best[1])) best = [i, d];
      });
      return best;
    };
    return R;
  }

  // dal tubo toccato fino ai due incontri. seq: [indice, verso] con verso true = dal nodo n[0] al nodo n[1]
  function percorso(R, i0) {
    const E = R.E, N = R.N;
    const passo = (i, v) => {
      const out = []; let c = i, w = v;
      for (let k = 0; k <= E.length; k++) {
        const nd = E[c].n[w ? 1 : 0], A = N[nd].E;
        if (A.length !== 2) return { out: out, nodo: nd, giro: false };
        const nx = A[0] === c ? A[1] : A[0];
        if (nx === c || nx === i0) return { out: out, nodo: null, giro: true };
        w = E[nx].n[0] === nd; c = nx; out.push([c, w]);
      }
      return { out: out, nodo: null, giro: true };
    };
    const f = passo(i0, true);
    if (f.giro) return { seq: [[i0, true]].concat(f.out), fini: [null, null], giro: true };
    const b = passo(i0, false);
    return { seq: b.out.slice().reverse().map((q) => [q[0], !q[1]]).concat([[i0, true]], f.out), fini: [b.nodo, f.nodo], giro: false };
  }

  // lunghezza, curve (gradi), T attraversate e punti del percorso
  function analisi(R, P) {
    const E = R.E, N = R.N, C = [], pts = [];
    let L = 0, tin = 0;
    const ts = (i, w) => w ? tg(E[i].g, 0) : neg(tg(E[i].g, 1)), te = (i, w) => w ? tg(E[i].g, 1) : neg(tg(E[i].g, 0));
    const ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) * GR;
    P.seq.forEach((q, k) => {
      const i = q[0], w = q[1], g = E[i].g;
      L += lung(g);
      if (k) {
        const p = P.seq[k - 1], nd = E[i].n[w ? 0 : 1];
        if (N[nd].E.length >= 3) tin++;          // attraversa una T (solo dopo «Allunga»): conta come T, non come curva
        else { const d = ang(te(p[0], p[1]), ts(i, w)); if (d > SOGLIA) C.push(d); }
      }
      if (!g.s && Math.abs(g.da) * GR > SOGLIA) C.push(Math.abs(g.da) * GR);
      const n = g.s ? 1 : Math.max(2, Math.ceil(Math.abs(g.da) / (Math.PI / 16)));
      for (let s = k ? 1 : 0; s <= n; s++) { const p = pt(g, w ? s / n : 1 - s / n); pts.push([p[0], p[1]]); }
    });
    if (P.giro && P.seq.length > 1) { const a = P.seq[P.seq.length - 1], b = P.seq[0], d = ang(te(a[0], a[1]), ts(b[0], b[1])); if (d > SOGLIA) C.push(d); }
    return { L: L, curve: C, tin: tin, pt: pts };
  }

  // «Allunga»: unisce due percorsi che si toccano a un estremo
  function unisci(A, B) {
    if (A.giro || B.giro) return null;
    const usati = new Set(A.seq.map((q) => q[0]));
    if (B.seq.some((q) => usati.has(q[0]))) return null;
    const rv = (P) => ({ seq: P.seq.slice().reverse().map((q) => [q[0], !q[1]]), fini: [P.fini[1], P.fini[0]] });
    let a = A, b = B;
    if (a.fini[1] === b.fini[0]) { /* già in fila */ }
    else if (a.fini[1] === b.fini[1]) b = rv(b);
    else if (a.fini[0] === b.fini[1]) { a = B; b = A; }
    else if (a.fini[0] === b.fini[0]) a = rv(a);
    else return null;
    return { seq: a.seq.concat(b.seq), fini: [a.fini[0], b.fini[1]], giro: false };
  }

  const classe = (d) => Math.abs(d - 45) <= 10 ? 45 : Math.abs(d - 90) <= 10 ? 90 : Math.abs(d - 180) <= 15 ? 180 : 0;
  // distanza da una linea spezzata salvata
  function dPath(P, x, y) {
    let m = Infinity;
    for (let i = 0; i < P.length - 1; i++) m = Math.min(m, vicino({ s: 1, x1: P[i][0], y1: P[i][1], x2: P[i + 1][0], y2: P[i + 1][1] }, x, y)[0]);
    return P.length === 1 ? Math.hypot(P[0][0] - x, P[0][1] - y) : m;
  }

  return { SOGLIA, segmenti, rete, percorso, analisi, unisci, classe, dPath, vicino, lung };
})();
if (typeof module !== 'undefined') module.exports = DXFR;
