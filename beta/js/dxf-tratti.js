/* Orientis – v93: «Tratti» nel Disegno DXF (tappa 2 del progetto DXF e tratti).
   Si tocca un tubo: l'app prende il pezzo fino ai due incontri (T, apparecchio o estremo libero) con dxf-rete.js,
   ne misura la lunghezza, conta curve e T, e lo salva con uno stato: da fare, calcolato, da rivedere.
   I tratti si ricordano nel browser per nome di file (chiave orientis.dxfTratti), con la loro forma:
   riaprendo il file si controlla che il disegno sia ancora quello, altrimenti il tratto diventa «da rivedere». */
'use strict';

  const TR = { reti: new Map(), app: null, lista: [], cur: null, al: false, arm: null, imp: {} };
  const TR_ST = { fare: 'Da fare', calc: 'Calcolato', riv: 'Da rivedere' };
  DX.modo = 'e';

  /* ---------- memoria ---------- */
  function trMem() { try { const a = JSON.parse(localStorage.getItem('orientis.dxfTratti') || '[]'); return Array.isArray(a) ? a.filter((x) => x && typeof x.f === 'string' && Array.isArray(x.t)) : []; } catch (e) { return []; } }
  function trSalva() {
    const r = { f: DX.nome, t: TR.lista, imp: TR.imp };
    try { localStorage.setItem('orientis.dxfTratti', JSON.stringify([r].concat(trMem().filter((x) => x.f !== DX.nome)).slice(0, 20))); }
    catch (e) { toast('Non riesco a salvare i tratti in questo browser.', 3000); }
  }

  /* ---------- reti ---------- */
  const trTol = () => 0.01 / DX.scala;                       // aggancio: 1 cm nella realtà (regola dell'app)
  const trLv = (p) => DX.d.livelli[p.l].n;
  const trKey = (p) => trLv(p) + '\u0001' + (p.tr ? p.tr.n : '');
  const trTubo = (p) => p.k !== 't' && DX.d.ent[p.e].t !== 'INSERT' && !(p.k === 'a' && Math.abs(p.da) >= 2 * Math.PI - 1e-9);
  function trRete(key) {
    const k = key + '\u0002' + trTol();
    if (!TR.reti.has(k)) TR.reti.set(k, DXFR.rete(DXFR.segmenti(DX.pz, (p) => trTubo(p) && trKey(p) === key, DXFL.arcoBulge), trTol()));
    return TR.reti.get(k);
  }
  // ingombro dei simboli (blocchi): un tubo che finisce dentro, o a meno di 5 cm, finisce in quell'apparecchio
  function trApp() {
    if (TR.app) return TR.app;
    const M = new Map();
    DX.pz.forEach((p) => {
      const e = DX.d.ent[p.e];
      if (e.t !== 'INSERT' || p.k === 't') return;
      const b = M.get(p.e) || { n: e.nome, b: [Infinity, Infinity, -Infinity, -Infinity], l: e.l, e: p.e };
      b.b = [Math.min(b.b[0], p.bb[0]), Math.min(b.b[1], p.bb[1]), Math.max(b.b[2], p.bb[2]), Math.max(b.b[3], p.bb[3])];
      M.set(p.e, b);
    });
    return (TR.app = Array.from(M.values()));
  }
  function trFine(R, nd) {
    if (nd === null) return { k: 'giro' };
    const n = R.N[nd], g = n.E.length;
    if (g >= 3) return { k: 'T', v: g };
    const m = 0.05 / DX.scala;
    const a = trApp().filter((q) => !DX.off.has(q.l) && n.x >= q.b[0] - m && n.x <= q.b[2] + m && n.y >= q.b[1] - m && n.y <= q.b[3] + m)
      .sort((p, q) => (p.b[2] - p.b[0]) * (p.b[3] - p.b[1]) - (q.b[2] - q.b[0]) * (q.b[3] - q.b[1]))[0];
    return a ? { k: 'app', b: a.n, e: a.e } : { k: 'lib' };
  }
  const trFineTx = (f) => f.k === 'T' ? (f.v === 3 ? 'T' : 'incrocio a ' + f.v + ' vie') : f.k === 'app' ? 'apparecchio «' + psE(f.b) + '»' : f.k === 'giro' ? 'giro chiuso' : 'estremo libero';
  function trCurveTx(C) {
    if (!C.length) return 'nessuna';
    const n = { 45: 0, 90: 0, 180: 0 }, al = [];
    C.forEach((d) => { const c = DXFR.classe(d); if (c) n[c]++; else al.push(Math.round(d) + '°'); });
    const p = [];
    if (n[45]) p.push(n[45] + ' a 45°');
    if (n[90]) p.push(n[90] + ' a 90°');
    if (n[180]) p.push(n[180] + ' a U');
    if (al.length) p.push(al.length + (al.length === 1 ? ' di ' : ' di ') + al.join(', '));
    return C.length + ': ' + p.join(', ');
  }
  function trLen(L) { const m = L * DX.scala; return (DX.conf ? '' : '≈ ') + (m >= 1 ? m.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' m' : dxMis(m)); }
  const trLiv = (nome) => DX.d.livelli.find((l) => l.n === nome);
  // v96: misura del tubo calcolato, per l'etichetta e l'elenco: Ø interno nell'adduzione, DN negli scarichi
  function trMis(r) { const a = r && r.a; if (!a) return ''; if (a.sd && a.sd.dn) return ' · DN ' + a.sd.dn; return a.di ? ' · Ø ' + adN(a.di, a.di % 1 ? 1 : 0) : ''; }
  function trColLv(nome) { const l = trLiv(nome); return l ? dxCol(l.c, l.rgb) : 'transparent'; }
  function trColSt(st) { const s = dxTema() === 'dark'; return st === 'calc' ? (s ? '#45B07C' : '#36704F') : st === 'riv' ? (s ? '#FF9B85' : '#C2412D') : (s ? '#5BAAB6' : '#1F6B78'); }

  /* ---------- apertura del file: si caricano e si controllano i tratti salvati ---------- */
  function trApri() {
    TR.reti.clear(); TR.app = null; TR.cur = null; TR.al = false; TR.arm = null;
    const m = trMem().find((x) => x.f === DX.nome);
    TR.lista = m ? m.t.filter((t) => t && Array.isArray(t.pt) && t.pt.length > 1) : [];
    TR.imp = m && m.imp && typeof m.imp === 'object' && !Array.isArray(m.imp) ? m.imp : {};
    let cambiati = 0;
    TR.lista.forEach((t) => {
      const lv = t.key.split('\u0001')[0], ok = !!trLiv(lv) && trControlla(t);
      if (!ok && !t.camb) { t.st = 'riv'; t.camb = 1; cambiati++; }
    });
    if (cambiati) { trSalva(); setTimeout(() => toast(cambiati + (cambiati === 1 ? ' tratto non torna' : ' tratti non tornano') + ' con il disegno: ora sono «da rivedere».', 5000), 400); }
  }
  // il tratto salvato torna ancora con il disegno? Ogni suo punto deve stare su un tubo dello stesso livello e tipo di linea,
  // i due capi devono essere ancora incontri dello stesso tipo e, se non è stato allungato, la lunghezza deve essere la stessa
  function trNodo(R, P, r) {
    const f = R.trova(P[0], P[1], r); if (!f) return null;
    const n = R.E[f[0]].n.map((i) => [i, Math.hypot(R.N[i].x - P[0], R.N[i].y - P[1])]).sort((a, b) => a[1] - b[1])[0];
    return n[1] <= r ? n[0] : null;
  }
  function trControlla(t) {
    const R = trRete(t.key), r = trTol() * 2, P = t.pt;
    if (!R.E.length) return false;
    for (let i = 0; i < P.length; i++) {
      if (!R.trova(P[i][0], P[i][1], r)) return false;
      if (i && !R.trova((P[i][0] + P[i - 1][0]) / 2, (P[i][1] + P[i - 1][1]) / 2, r)) return false;
    }
    const capi = [P[0], P[P.length - 1]].map((q) => trNodo(R, q, r));
    if (t.fini[0].k !== 'giro' && capi.some((n, i) => n === null || trFine(R, n).k !== t.fini[i].k)) return false;
    if (!t.tin) {
      const m = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2], f = R.trova(m[0], m[1], r);
      const a = DXFR.analisi(R, DXFR.percorso(R, f[0]));
      if (Math.abs(a.L - t.L) > 2 * r || a.curve.length !== t.curve.length) return false;
    }
    return true;
  }

  /* ---------- tocco ---------- */
  function trTocca(px, py, dito) {
    const x = DX.cx + (px - DX.W / 2) / DX.k, y = DX.cy - (py - DX.H / 2) / DX.k, r = (dito ? 18 : 7) / DX.k;
    // il tubo più vicino, fra quelli disegnati e accesi
    let p0 = null, d0 = r;
    DX.pz.forEach((p) => {
      if (DX.off.has(p.l) || !trTubo(p) || p.bb[0] > x + r || p.bb[2] < x - r || p.bb[1] > y + r || p.bb[3] < y - r) return;
      const d = dxDist(p, x, y);
      if (d <= d0) { d0 = d; p0 = p; }
    });
    // un tratto già salvato vince se è vicino almeno quanto il tubo (non quando si sta allungando)
    if (!TR.al) {
      let best = null;
      TR.lista.forEach((t) => { const l = trLiv(t.key.split('\u0001')[0]); if (!l || DX.off.has(l.i)) return; const d = DXFR.dPath(t.pt, x, y); if (d <= r && (!best || d < best[1])) best = [t, d]; });
      if (best && (!p0 || best[1] <= d0 + 2 / DX.k)) { TR.cur = { t: best[0] }; TR.arm = null; trRender(); dxDraw(); return; }
    }
    if (!p0) { if (!TR.al) { TR.cur = null; trRender(); dxDraw(); } return; }
    const key = trKey(p0), R = trRete(key), f = R.trova(x, y, r);
    if (!f) return;
    let P = DXFR.percorso(R, f[0]);
    if (TR.al && TR.cur && TR.cur.P) {
      if (TR.cur.key !== key) { toast('Questo tubo è su un’altra rete (livello o tipo di linea diversi).', 3500); return; }
      const U = DXFR.unisci(TR.cur.P, P);
      if (!U) { toast('Questo tubo non continua il tratto: deve partire da uno dei suoi due capi.', 3500); return; }
      P = U;
    }
    TR.al = false;
    const a = DXFR.analisi(R, P);
    TR.cur = { key: key, lv: trLv(p0), lt: p0.tr ? p0.tr.n : '', P: P, a: a, fini: P.fini.map((n) => trFine(R, n)), doppi: R.doppi };
    TR.arm = null;
    trRender(); dxDraw();
  }

  /* ---------- disegno: tratti salvati colorati per stato, tratto scelto in giallo ---------- */
  function trDisegna(g) {
    if (!DX.d) return;
    const linea = (P, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); P.forEach((p, i) => { const X = dxX(p[0]), Y = dxY(p[1]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.stroke(); };
    g.save(); g.setLineDash([]); g.lineJoin = 'round'; g.lineCap = 'round';
    const vis = TR.lista.filter((t) => { const l = trLiv(t.key.split('\u0001')[0]); return l && !DX.off.has(l.i); });
    g.globalAlpha = 0.5; vis.forEach((t) => linea(t.pt, 5, trColSt(t.st))); g.globalAlpha = 1;
    const c = TR.cur, P = c ? (c.t ? c.t.pt : c.a.pt) : null;
    if (P) { linea(P, 9, '#FFC000'); linea(P, 3, dxTema() === 'dark' ? '#5BAAB6' : '#1F6B78'); }
    // nomi a metà tratto, solo se c'è posto
    g.font = '600 11px Inter, Arial, sans-serif'; g.textBaseline = 'middle';
    vis.forEach((t) => {
      if (t.Lp * DX.k < 46) return;
      let s = 0; const h = t.Lp / 2; let m = t.pt[0];
      for (let i = 1; i < t.pt.length; i++) { const a = t.pt[i - 1], b = t.pt[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s + l >= h) { const u = l ? (h - s) / l : 0; m = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; break; } s += l; }
      const r = CA.tt.get(t.id), n = r && r.ok ? t.n + trMis(r) : t.n;
      const X = dxX(m[0]), Y = dxY(m[1]), w = g.measureText(n).width + 12;
      if (X < -w || X > DX.W + w || Y < -20 || Y > DX.H + 20) return;
      g.fillStyle = trColSt(t.st); g.beginPath(); if (g.roundRect) g.roundRect(X - w / 2, Y - 9, w, 18, 9); else g.rect(X - w / 2, Y - 9, w, 18); g.fill();
      g.fillStyle = dxTema() === 'dark' ? '#0A1C20' : '#FFFFFF'; g.textAlign = 'center'; g.fillText(n, X, Y + 0.5);
    });
    g.restore();
  }

  /* ---------- schede ---------- */
  function trKv(o) {
    const R = [['Rete', '<i style="background:' + trColLv(o.lv) + '"></i>' + psE(o.lv) + (o.lt ? ' · tratteggiata' : '')],
      ['Lunghezza', trLen(o.L)], ['Curve', trCurveTx(o.curve)], ['Inizio', trFineTx(o.fini[0])], ['Fine', trFineTx(o.fini[1])]];
    if (o.tin) R.push(['T nel mezzo', String(o.tin)]);
    return '<dl class="dxKv">' + R.map((r) => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('') + '</dl>' +
      (o.tin ? '<p class="dxP av">Il tratto passa da ' + (o.tin === 1 ? 'una T' : o.tin + ' T') + ': di solito si divide lì, perché dopo la T cambia l’acqua che passa.</p>' : '');
  }
  function trCard() {
    const c = TR.cur;
    let h = '<div class="dxHd"><span class="cdT">Tratto</span>' + (c ? '<button type="button" class="dxLk" data-tr="no">Togli</button>' : '') + '</div>';
    if (!c) h += '<p class="dxP">Tocca un tubo sul disegno: prendo il pezzo fino ai due incontri (una T, un apparecchio o la fine del tubo) e ti dico quanto è lungo e quante curve ha.</p>';
    else if (c.t) {
      const t = c.t, r = CA.tt.get(t.id) || null;
      h += '<label class="dxNm"><span>Nome</span><input type="text" id="trNome" maxlength="30" autocomplete="off" value="' + psE(t.n) + '"></label>' +
        trKv({ lv: t.key.split('\u0001')[0], lt: t.key.split('\u0001')[1], L: t.L, curve: t.curve, fini: t.fini, tin: t.tin }) +
        (r ? (t.camb && t.st === 'riv' ? '<p class="dxP av">Riaprendo il file, il disegno qui non tornava più: controlla il tratto.</p><button type="button" class="btO" data-trs="fare">Ho controllato</button>' : '') + caScheda(r) :
        '<p class="dxP"><b>A che punto è?</b></p><div class="dxSt">' + Object.keys(TR_ST).map((k) => '<button type="button" data-trs="' + k + '"' + (t.st === k ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><i style="background:' + trColSt(k) + '"></i>' + TR_ST[k] + '</button>').join('') + '</div>' +
        (t.camb && t.st === 'riv' ? '<p class="dxP av">Riaprendo il file, il disegno qui non tornava più: controlla il tratto, poi cambia lo stato.</p>' : '') +
        '<p class="dxP">Lo stato lo segni tu. Se la rete è di acqua fredda o calda (scheda «Calcolo dell’adduzione»), il tratto si calcola e si segna da solo.</p>') +
        '<button type="button" class="pjDel' + (TR.arm === t.id ? ' arm' : '') + '" data-tr="del">' + (TR.arm === t.id ? 'Tocca di nuovo per eliminare' : 'Elimina il tratto') + '</button>';
    } else {
      h += trKv({ lv: c.lv, lt: c.lt, L: c.a.L, curve: c.a.curve, fini: c.fini, tin: c.a.tin }) +
        (c.doppi ? '<p class="dxP">Su questa rete ci sono ' + c.doppi + ' tubi disegnati due volte: li conto una volta sola.</p>' : '') +
        (TR.al ? '<p class="dxP av"><b>Allunga:</b> tocca il tubo che continua questo tratto da uno dei suoi capi.</p>' : '') +
        (function () { const r = caAnteprima(c); return r ? caScheda(r) : ''; })() +
        '<div class="btRow"><button type="button" class="btP" data-tr="salva">Salva tratto</button><button type="button" class="btO" data-tr="al">' + (TR.al ? 'Annulla' : 'Allunga') + '</button></div>';
    }
    $('dxfSel').innerHTML = h;
  }
  function trElenco() {
    const L = TR.lista, n = (s) => L.filter((t) => t.st === s).length;
    let h = '<div class="dxHd"><span class="cdT">Tratti · ' + L.length + '</span>' + (DX.modo !== 't' ? '<button type="button" class="dxLk" data-dxm="t">Aggiungi</button>' : '') + '</div>';
    if (!L.length) h += '<p class="dxP">Nessun tratto ancora. Sul disegno scegli <b>Tratti</b> e tocca un tubo.</p>';
    else {
      h += '<p class="dxP">' + n('fare') + ' da fare · ' + n('calc') + (n('calc') === 1 ? ' calcolato' : ' calcolati') + ' · ' + n('riv') + ' da rivedere</p><div class="dxTl">' +
        L.map((t) => '<button type="button" data-tri="' + t.id + '"' + (TR.cur && TR.cur.t === t ? ' class="on"' : '') + '><i style="background:' + trColSt(t.st) + '" aria-hidden="true"></i><span><b>' + psE(t.n) + '</b><small>' + psE(t.key.split('\u0001')[0]) + ' · ' + trLen(t.L) + ' · curve ' + t.curve.length + (function () { const r = CA.tt.get(t.id); return r && r.ok ? trMis(r) + (r.a && r.a.di ? ' mm' : '') : ''; })() + '</small></span><em>' + TR_ST[t.st] + '</em></button>').join('') + '</div>';
    }
    h += psCos('trcome', 'Come conto curve e T?', '<p>Una <b>curva</b> è un cambio di direzione di più di 5°, oppure un arco. Tra 35° e 55° la chiamo «a 45°», tra 80° e 100° «a 90°»; le altre le scrivo con i gradi.</p>' +
      '<p>Una <b>T</b> è un punto dove si incontrano tre o più tubi dello <b>stesso livello e dello stesso tipo di linea</b>. Due estremità più vicine di 1 cm le considero unite.</p>' +
      '<p>Un tubo che finisce dentro un simbolo del CAD, o a meno di 5 cm, finisce in quell’<b>apparecchio</b>.</p>' +
      '<p>Sono regole dell’app per leggere il disegno, non valori di una norma. Il peso delle curve nelle perdite di carico si sceglie nella scheda «Calcolo dell’adduzione»: per la curva a 45° non c’è un valore con fonte, lo scrivi tu dal catalogo del fornitore.</p>');
    $('dxfTr').innerHTML = h;
  }
  function trModo() { document.querySelectorAll('#dxf .dxMd button').forEach((b) => { const on = b.dataset.dxm === DX.modo; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); }
  function trRender() { if (!DX.d) return; caCalcola(); trModo(); trElenco(); caRender(); if (DX.modo === 't') trCard(); }
  function trSetModo(m) {
    if (DX.modo === m) return;
    DX.modo = m; DX.sel = null; TR.cur = null; TR.al = false; TR.arm = null;
    trRender(); dxSel(); dxDraw();
  }
  // il livello del tratto scelto si spegne: la scelta cade
  function trLivCambiati() {
    const c = TR.cur;
    if (c) { const l = trLiv(c.t ? c.t.key.split('\u0001')[0] : c.lv); if (!l || DX.off.has(l.i)) { TR.cur = null; TR.al = false; } }
    TR.app = null; trRender();
  }
  // inquadra un tratto (dall'elenco)
  function trVai(t) {
    const b = t.pt.reduce((q, p) => [Math.min(q[0], p[0]), Math.min(q[1], p[1]), Math.max(q[2], p[0]), Math.max(q[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
    const w = Math.max(b[2] - b[0], 1e-9), h = Math.max(b[3] - b[1], 1e-9);
    DX.k = Math.min((DX.W - 90) / w, (DX.H - 90) / h, DX.kFit * 400); DX.cx = (b[0] + b[2]) / 2; DX.cy = (b[1] + b[3]) / 2; DX.intero = false;
    const l = trLiv(t.key.split('\u0001')[0]); if (l && DX.off.has(l.i)) { DX.off.delete(l.i); dxSave(); dxLivelli(); }
    if (DX.modo !== 't') { DX.modo = 't'; DX.sel = null; }
    TR.cur = { t: t }; TR.al = false; TR.arm = null;
    trRender(); dxDraw();
    if (DX.W < 900) $('dxf').scrollTo({ top: Math.max(0, $('dxfV').offsetTop - 70), behavior: 'smooth' });
  }

  /* ---------- comandi ---------- */
  $('dxf').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.dxm) { trSetModo(d.dxm); return; }
    if (d.tri) { const t = TR.lista.find((x) => x.id === d.tri); if (t) trVai(t); return; }
    if (d.trs && TR.cur && TR.cur.t) { TR.cur.t.st = d.trs; if (d.trs !== 'riv') delete TR.cur.t.camb; trSalva(); trRender(); dxDraw(); return; }
    if (!d.tr) return;
    if (d.tr === 'no') { TR.cur = null; TR.al = false; TR.arm = null; trRender(); dxDraw(); return; }
    if (d.tr === 'al') { TR.al = !TR.al; trCard(); return; }
    if (d.tr === 'del' && TR.cur && TR.cur.t) {
      const t = TR.cur.t;
      if (TR.arm !== t.id) { TR.arm = t.id; trCard(); return; }
      TR.lista = TR.lista.filter((x) => x !== t); TR.cur = null; TR.arm = null; trSalva(); trRender(); dxDraw(); toast('Tratto «' + t.n + '» eliminato.', 2500); return;
    }
    if (d.tr === 'salva' && TR.cur && TR.cur.P) {
      const c = TR.cur, a = c.a, r = trTol() * 2;
      // lo stesso tubo non può stare in due tratti
      const gia = TR.lista.find((t) => t.key === c.key && a.pt.some((p, i) => i && DXFR.dPath(t.pt, (p[0] + a.pt[i - 1][0]) / 2, (p[1] + a.pt[i - 1][1]) / 2) <= r));
      if (gia) { toast('Una parte di questo tubo è già nel «' + gia.n + '».', 3500); return; }
      const num = TR.lista.reduce((m, t) => { const q = /^Tratto (\d+)$/.exec(t.n); return q ? Math.max(m, +q[1]) : m; }, 0) + 1;
      const R6 = (v) => Math.round(v * 1e6) / 1e6, pt = a.pt.map((p) => [R6(p[0]), R6(p[1])]);
      const t = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), n: 'Tratto ' + num, st: 'fare', key: c.key, L: a.L, curve: a.curve.map((x) => Math.round(x * 10) / 10), tin: a.tin, fini: c.fini, pt: pt,
        Lp: pt.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pt[i - 1][0], p[1] - pt[i - 1][1]) : 0, 0) };
      TR.lista.push(t); TR.cur = { t: t }; TR.al = false; trSalva(); trRender(); dxDraw();
    }
  });
  $('dxf').addEventListener('change', (e) => {
    if (e.target.id !== 'trNome' || !TR.cur || !TR.cur.t) return;
    const v = e.target.value.trim().slice(0, 30);
    if (v) { TR.cur.t.n = v; trSalva(); trElenco(); dxDraw(); } else e.target.value = TR.cur.t.n;
  });
  $('dxf').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'trNome') e.target.blur(); });
