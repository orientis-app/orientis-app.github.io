/* Orientis – v92: «Disegno DXF», visualizzatore di piante dal CAD (tappa 1 del progetto DXF e tratti). Dalla v93 i tratti stanno in dxf-tratti.js.
   Il file viene letto nel browser da dxf-lettore.js e non esce dal dispositivo. Si ricordano solo, per nome di file, la scala scelta e i livelli spenti. */
'use strict';

  const DX = { d: null, pz: [], nome: '', z: null, est: null, prop: null, scala: 0, conf: false, altro: false, off: new Set(), cx: 0, cy: 0, k: 1, kFit: 1, W: 0, H: 0, dpr: 1, sel: null, gr: null, tema: '', raf: 0 };
  const DX_TIPI = { LINE: 'Linea', LWPOLYLINE: 'Polilinea', CIRCLE: 'Cerchio', ARC: 'Arco', TEXT: 'Testo', MTEXT: 'Testo su più righe', INSERT: 'Blocco' };
  const DX_ALTRI = { HATCH: 'campiture', SOLID: 'riempimenti', MULTILEADER: 'direttrici', LEADER: 'direttrici', DIMENSION: 'quote', ELLIPSE: 'ellissi', SPLINE: 'curve spline', POLYLINE: 'polilinee di vecchio tipo', POINT: 'punti', VIEWPORT: 'finestre di stampa', IMAGE: 'immagini', ATTDEF: 'definizioni di attributi', WIPEOUT: 'coperture', ACAD_TABLE: 'tabelle' };
  const DX_SCALE = [[0.001, '1 mm'], [0.01, '1 cm'], [1, '1 m']];
  const dxNum = (x, d) => x.toLocaleString('it-IT', { minimumFractionDigits: 0, maximumFractionDigits: d });
  const dxMis = (m) => m >= 1 ? dxNum(m, 2) + ' m' : m >= 0.01 ? dxNum(m * 100, 1) + ' cm' : dxNum(m * 1000, 2) + ' mm';

  /* ---------- memoria: scala e livelli spenti, per nome di file (ultimi 20) ---------- */
  function dxMem() { try { const a = JSON.parse(localStorage.getItem('orientis.dxf') || '[]'); return Array.isArray(a) ? a.filter((x) => x && typeof x.n === 'string') : []; } catch (e) { return []; } }
  function dxSave() {
    const r = { n: DX.nome, off: DX.d.livelli.filter((l) => DX.off.has(l.i)).map((l) => l.n) };
    if (DX.conf) r.m = DX.scala;
    try { localStorage.setItem('orientis.dxf', JSON.stringify([r].concat(dxMem().filter((x) => x.n !== DX.nome)).slice(0, 20))); } catch (e) {}
  }

  /* ---------- apertura del file ---------- */
  function dxErrore(t) { $('dxfErr').hidden = !t; $('dxfErr').textContent = t || ''; if (t) $('dxf').scrollTop = 0; }
  const DX_ERR = {
    dwg: 'Questo è un file DWG, non un DXF. In AutoCAD usa «Salva con nome» e scegli il tipo «DXF», poi riprova.',
    binario: 'Questo DXF è in formato binario, che l’app non legge. Salvalo di nuovo dal CAD come DXF di testo (ASCII).',
    formato: 'Non riesco a leggere questo file: non sembra un DXF, oppure è incompleto. Salvalo di nuovo dal CAD e riprova.',
    vuoto: 'Il file si apre, ma non contiene nessun elemento che l’app sa disegnare (linee, polilinee, cerchi, archi, testi e blocchi).'
  };
  async function dxCarica(f) {
    if (!f) return;
    const turno = DX.turno = (DX.turno || 0) + 1;
    dxErrore('');
    toast('Leggo ' + f.name + '…', 0);
    try {
      const buf = await f.arrayBuffer();
      await new Promise((r) => setTimeout(r, 30));       // lascia comparire il messaggio prima del lavoro lungo
      if (turno !== DX.turno) return;                    // nel frattempo è stato scelto un altro file
      const d = DXFL.leggi(DXFL.decodifica(buf)), s = DXFL.stendi(d), z = DXFL.zona(s.pezzi);
      if (!z) throw new Error('vuoto');
      dxMostra(f.name, d, s, z);
      $('toast').hidden = true;
    } catch (e) {
      if (turno !== DX.turno) return;
      $('toast').hidden = true;
      dxErrore(DX_ERR[e && e.message] || DX_ERR.formato);
    }
  }
  function dxMostra(nome, d, s, z) {
    DX.nome = nome; DX.d = d; DX.pz = s.pezzi; DX.inc = s.incompleto; DX.z = z; DX.sel = null; DX.altro = false;
    DX.prop = DXFL.proponi(d.unita, Math.max(z.bb[2] - z.bb[0], z.bb[3] - z.bb[1]));
    const m = dxMem().find((x) => x.n === nome);
    DX.conf = !!(m && m.m > 0); DX.scala = DX.conf ? m.m : DX.prop.m;
    DX.off = new Set(d.livelli.filter((l) => m && Array.isArray(m.off) ? m.off.indexOf(l.n) >= 0 : l.spento).map((l) => l.i));
    DX.cont = new Map(); DX.pz.forEach((p) => DX.cont.set(p.l, (DX.cont.get(p.l) || 0) + 1));
    DX.gr = null;
    trApri();
    dxRender();
    dxMisura(); dxInquadra();
    $('dxf').scrollTop = 0;
  }

  /* ---------- colori: leggibili sul foglio chiaro e su quello scuro ---------- */
  const dxLum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  function dxCol(c, rgb) {
    const scuro = DX.tema === 'dark';
    if (rgb === null && c === 7) return scuro ? 'rgb(245,245,247)' : 'rgb(29,29,31)';     // «bianco» del CAD: nero sulla carta
    let v = rgb === null ? DXFL.aci(c) : [rgb >> 16 & 255, rgb >> 8 & 255, rgb & 255];
    const carta = dxLum(scuro ? [28, 28, 30] : [255, 255, 255]), verso = scuro ? 255 : 0;
    const contr = (q) => { const l = dxLum(q); return (Math.max(l, carta) + 0.05) / (Math.min(l, carta) + 0.05); };
    for (let i = 0; i < 12 && contr(v) < 2; i++) v = v.map((x) => Math.round(x + (verso - x) * 0.12));
    return 'rgb(' + v.join(',') + ')';
  }
  const dxTema = () => document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

  /* ---------- disegno ---------- */
  const dxX = (x) => DX.W / 2 + (x - DX.cx) * DX.k, dxY = (y) => DX.H / 2 - (y - DX.cy) * DX.k;
  // gruppi con lo stesso colore e tratteggio: una sola passata di penna per gruppo
  function dxGruppi() {
    const G = new Map(); DX.tx = [];
    DX.pz.forEach((p) => {
      p.col = dxCol(p.c, p.rgb);
      if (p.k === 't') { DX.tx.push(p); return; }
      const t = p.tr ? p.tr.n + p.tr.q.join() : '', k = p.col + '|' + t;
      if (!G.has(k)) G.set(k, { col: p.col, tr: p.tr, p: [] });
      G.get(k).p.push(p);
    });
    DX.gr = Array.from(G.values());
  }
  function dxPath(g, p) {
    if (p.k === 'a') {
      const x = dxX(p.x), y = dxY(p.y), r = p.r * DX.k;
      g.moveTo(x + r * Math.cos(p.a1), y - r * Math.sin(p.a1));
      g.arc(x, y, r, -p.a1, -(p.a1 + p.da), p.da > 0);
      return;
    }
    const v = p.v, n = v.length, m = p.ch ? n : n - 1;
    g.moveTo(dxX(v[0][0]), dxY(v[0][1]));
    for (let i = 0; i < m; i++) {
      const a = v[i], b = v[(i + 1) % n];
      if (a[2] && (a[0] !== b[0] || a[1] !== b[1])) { const q = DXFL.arcoBulge(a[0], a[1], b[0], b[1], a[2]); g.arc(dxX(q.x), dxY(q.y), q.r * DX.k, -q.a1, -(q.a1 + q.da), q.da > 0); }
      else if (i === n - 1) g.closePath();
      else g.lineTo(dxX(b[0]), dxY(b[1]));
    }
  }
  function dxDash(tr) {
    if (!tr) return [];
    const q = tr.q.map((x) => Math.max(1, x * DX.k));
    if (tr.q.reduce((s, x) => s + x, 0) * DX.k < 4) return [];      // troppo fitto per vedersi: linea piena
    return q;
  }
  // righe del testo, andando a capo dove serve; la misura è in unità di altezza, quindi vale a ogni ingrandimento
  const DX_EM = 1 / 0.716;        // l'altezza dei testi CAD è quella delle maiuscole: rapporto del carattere Arial
  function dxRighe(g, p) {
    if (p.rr) return p.rr;
    g.font = '100px Arial, Helvetica, sans-serif';
    const lar = (s) => g.measureText(s).width / 100 * DX_EM * p.h, out = [];
    p.righe.forEach((r) => {
      if (!(p.larg > 0) || lar(r.s) <= p.larg) { out.push({ s: r.s, al: r.al, w: lar(r.s) }); return; }
      let c = '';
      r.s.split(' ').forEach((w) => { const q = c ? c + ' ' + w : w; if (c && lar(q) > p.larg) { out.push({ s: c, al: r.al, w: lar(c) }); c = w; } else c = q; });
      out.push({ s: c, al: r.al, w: lar(c) });
    });
    const passo = p.h * 5 / 3 * p.inter, n = out.length, alt = p.h + passo * (n - 1), W = Math.max.apply(null, out.map((r) => r.w));
    const y0 = p.va === 't' ? -p.h : p.va === 'm' ? alt / 2 - p.h : alt - p.h;      // linea di base della prima riga
    // larghezza della cornice: serve ai paragrafi con un allineamento diverso da quello della cornice
    const L = p.larg > 0 && out.some((r) => r.al) ? p.larg : W, x0 = p.ha === 'l' ? 0 : p.ha === 'c' ? -L / 2 : -L;
    out.forEach((r, i) => { const a = r.al || p.ha; r.x = x0 + (a === 'l' ? 0 : a === 'c' ? (L - r.w) / 2 : L - r.w); r.y = y0 - i * passo; });
    p.rq = [Math.min.apply(null, out.map((r) => r.x)), y0 - (n - 1) * passo, Math.max.apply(null, out.map((r) => r.x + r.w)), y0 + p.h];
    return (p.rr = out);
  }
  function dxTesto(g, p, col) {
    const h = p.h * DX.k;
    if (h < 2.5) return;
    const R = dxRighe(g, p);
    g.save();
    g.translate(dxX(p.x), dxY(p.y)); g.rotate(-p.a);
    g.font = (h * DX_EM) + 'px Arial, Helvetica, sans-serif'; g.fillStyle = col;
    R.forEach((r) => { if (r.s) g.fillText(r.s, r.x * DX.k, -r.y * DX.k); });
    g.restore();
  }
  function dxFrame() {
    DX.raf = 0;
    if ($('dxf').hidden || !DX.d || !DX.W) return;
    const t = dxTema();
    if (t !== DX.tema || !DX.gr) { const cambia = DX.tema && t !== DX.tema; DX.tema = t; dxGruppi(); if (cambia) { dxSel(); dxLivelli(); trRender(); } }
    const g = $('dxfCv').getContext('2d');
    g.setTransform(DX.dpr, 0, 0, DX.dpr, 0, 0);
    g.clearRect(0, 0, DX.W, DX.H);
    g.lineJoin = 'round'; g.lineCap = 'butt';
    const x0 = DX.cx - DX.W / 2 / DX.k, x1 = DX.cx + DX.W / 2 / DX.k, y0 = DX.cy - DX.H / 2 / DX.k, y1 = DX.cy + DX.H / 2 / DX.k;
    const vis = (p) => !DX.off.has(p.l) && p.bb[2] >= x0 && p.bb[0] <= x1 && p.bb[3] >= y0 && p.bb[1] <= y1;
    g.lineWidth = DX.W < 600 ? 0.7 : 1;      // sul telefono il disegno è piccolo: penna più fine
    DX.gr.forEach((q) => {
      g.strokeStyle = q.col; g.setLineDash(dxDash(q.tr)); g.beginPath();
      for (const p of q.p) if (vis(p)) dxPath(g, p);
      g.stroke();
    });
    g.setLineDash([]);
    for (const p of DX.tx) if (vis(p)) dxTesto(g, p, p.col);
    // elemento toccato: alone giallo del logo e linea piena sopra
    trDisegna(g);
    if (DX.sel) {
      const S = DX.pz.filter((p) => p.e === DX.sel.e && !DX.off.has(p.l)), acc = t === 'dark' ? '#5BAAB6' : '#1F6B78';
      [['#FFC000', 8], [acc, 2.5]].forEach((s) => { g.strokeStyle = s[0]; g.lineWidth = s[1]; g.beginPath(); S.forEach((p) => { if (p.k !== 't') dxPath(g, p); }); g.stroke(); });
      S.forEach((p) => {
        if (p.k !== 't') return;
        dxRighe(g, p); const q = p.rq, m = 3 / DX.k;
        g.save(); g.translate(dxX(p.x), dxY(p.y)); g.rotate(-p.a); g.lineWidth = 2; g.strokeStyle = '#FFC000';
        g.strokeRect((q[0] - m) * DX.k, -(q[3] + m) * DX.k, (q[2] - q[0] + 2 * m) * DX.k, (q[3] - q[1] + 2 * m) * DX.k); g.restore();
      });
    }
    dxRighello();
  }
  function dxDraw() { if (!DX.raf) DX.raf = requestAnimationFrame(dxFrame); }
  // righello: lunghezza tonda (1, 2, 5…) tra 60 e 150 px
  function dxRighello() {
    const e = $('dxfRg'), max = 130 / DX.k * DX.scala, p = Math.pow(10, Math.floor(Math.log10(max))), m = [5, 2, 1].find((x) => x * p <= max) * p;
    e.hidden = false; e.lastElementChild.style.width = (m / DX.scala * DX.k).toFixed(1) + 'px';
    e.firstElementChild.textContent = (DX.conf ? '' : '≈ ') + dxMis(m);
  }

  /* ---------- inquadratura, zoom e movimento ---------- */
  function dxMisura() {
    const r = $('dxfV').getBoundingClientRect(), cv = $('dxfCv'), dpr = Math.min(3, window.devicePixelRatio || 1);
    if (!r.width || !r.height) return false;
    const W = Math.round(r.width), H = Math.round(r.height);
    if (W === DX.W && H === DX.H && dpr === DX.dpr) return false;
    DX.W = W; DX.H = H; DX.dpr = dpr; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    return true;
  }
  // inquadra la zona occupata dai livelli accesi (se sono tutti spenti, quella di tutto il disegno)
  function dxInquadra() {
    if (!DX.d || !DX.W) return;
    const z = DX.off.size ? DXFL.zona(DX.pz.filter((p) => !DX.off.has(p.l))) || DX.z : DX.z, b = z.bb, w = b[2] - b[0], h = b[3] - b[1];
    const m = DX.W < 600 ? 16 : 40, k = Math.min((DX.W - m) / (w || 1e-9), (DX.H - m) / (h || 1e-9));
    DX.k = DX.kFit = w || h ? k : 1; DX.cx = (b[0] + b[2]) / 2; DX.cy = (b[1] + b[3]) / 2; DX.intero = true;
    dxDraw();
  }
  function dxZoom(f, px, py) {
    if (px === undefined) { px = DX.W / 2; py = DX.H / 2; }
    const k = Math.max(DX.kFit / 40, Math.min(DX.kFit * 4000, DX.k * f)), x = DX.cx + (px - DX.W / 2) / DX.k, y = DX.cy - (py - DX.H / 2) / DX.k;
    DX.k = k; DX.cx = x - (px - DX.W / 2) / k; DX.cy = y + (py - DX.H / 2) / k; DX.intero = false;
    dxDraw();
  }
  function dxSposta(dx, dy) { DX.cx -= dx / DX.k; DX.cy += dy / DX.k; DX.intero = false; dxDraw(); }

  /* ---------- tocco: che elemento è ---------- */
  function dxDist(p, x, y) {
    const seg = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / q)) : 0; return Math.hypot(x - x1 - t * dx, y - y1 - t * dy); };
    const arco = (cx, cy, r, a1, da) => {
      let a = Math.atan2(y - cy, x - cx) - a1; const s = da < 0 ? -1 : 1; a = ((a * s) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
      if (a <= Math.abs(da)) return Math.abs(Math.hypot(x - cx, y - cy) - r);
      return Math.min(Math.hypot(x - cx - r * Math.cos(a1), y - cy - r * Math.sin(a1)), Math.hypot(x - cx - r * Math.cos(a1 + da), y - cy - r * Math.sin(a1 + da)));
    };
    if (p.k === 'a') return arco(p.x, p.y, p.r, p.a1, p.da);
    if (p.k === 't') {
      if (p.h * DX.k < 2.5) return Infinity;
      dxRighe($('dxfCv').getContext('2d'), p);
      const c = Math.cos(p.a), s = Math.sin(p.a), u = (x - p.x) * c + (y - p.y) * s, v = -(x - p.x) * s + (y - p.y) * c, q = p.rq;
      return Math.hypot(Math.max(q[0] - u, 0, u - q[2]), Math.max(q[1] - v, 0, v - q[3]));
    }
    let m = Infinity; const v = p.v, n = v.length;
    for (let i = 0; i < (p.ch ? n : n - 1); i++) {
      const a = v[i], b = v[(i + 1) % n]; let d;
      if (a[2] && (a[0] !== b[0] || a[1] !== b[1])) { const g = DXFL.arcoBulge(a[0], a[1], b[0], b[1], a[2]); d = arco(g.x, g.y, g.r, g.a1, g.da); } else d = seg(a[0], a[1], b[0], b[1]);
      if (d < m) m = d;
    }
    return m;
  }
  function dxTocca(px, py, dito) {
    if (DX.modo === 't') { trTocca(px, py, dito); return; }
    const x = DX.cx + (px - DX.W / 2) / DX.k, y = DX.cy - (py - DX.H / 2) / DX.k, tol = (dito ? 18 : 7) / DX.k, M = new Map();
    DX.pz.forEach((p) => {
      if (DX.off.has(p.l) || p.bb[0] > x + tol || p.bb[2] < x - tol || p.bb[1] > y + tol || p.bb[3] < y - tol) return;
      const d = dxDist(p, x, y);
      if (d <= tol && !(M.get(p.e) <= d)) M.set(p.e, d);
    });
    // prima i più vicini; a parità (linee sovrapposte) nell'ordine del file. Un secondo tocco nello stesso punto passa al successivo
    const A = Array.from(M).sort((a, b) => a[1] - b[1] || a[0] - b[0]).map((q) => q[0]);
    if (!A.length) DX.sel = null;
    else {
      const s = DX.sel, stesso = s && Math.hypot(px - dxX(s.x), py - dxY(s.y)) < (dito ? 14 : 5) && A.length === s.A.length && A.every((e) => s.A.indexOf(e) >= 0);
      if (stesso) { s.i = (s.i + 1) % s.A.length; s.e = s.A[s.i]; } else DX.sel = { e: A[0], A: A, i: 0, x: x, y: y };
    }
    dxSel(); dxDraw();
  }

  /* ---------- pannelli ---------- */
  function dxSel() {
    if (DX.modo === 't') { trCard(); return; }
    const s = DX.sel;
    let h = '<div class="dxHd"><span class="cdT">Elemento</span>' + (s ? '<button type="button" class="dxLk" data-dx="nosel">Togli</button>' : '') + '</div>';
    if (!s) h += '<p class="dxP">Tocca una linea, un testo o un simbolo: qui leggi che cos’è e su che livello sta.</p>';
    else {
      const e = DX.d.ent[s.e], l = DX.d.livelli[e.l], R = [];
      const p = DX.pz.find((q) => q.e === s.e && q.l === e.l) || DX.pz.find((q) => q.e === s.e);
      R.push(['Livello', '<i style="background:' + (p ? p.col : 'transparent') + '"></i>' + psE(l.n)]);
      R.push(['Tipo', DX_TIPI[e.t] + (e.t === 'LWPOLYLINE' && e.ch ? ' chiusa' : '') + (e.t === 'INSERT' ? ' «' + psE(e.nome) + '»' : '')]);
      if (p && p.tr && e.t !== 'INSERT') R.push(['Linea', 'tratteggiata (' + psE(p.tr.n) + ')']);
      if (e.t === 'TEXT' || e.t === 'MTEXT') R.push(['Testo', psE(e.s.trim())]);
      (e.att || []).forEach((a) => { if (a.s.trim()) R.push([psE(a.tag || 'Attributo'), psE(a.s.trim())]); });
      h += '<dl class="dxKv">' + R.map((r) => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('') + '</dl>';
      if (s.A.length > 1) h += '<p class="dxP">In questo punto ci sono ' + s.A.length + ' elementi: questo è il ' + (s.i + 1) + '°. Tocca di nuovo lì per il prossimo.</p>';
    }
    $('dxfSel').innerHTML = h;
  }
  function dxScala() {
    const b = DX.z.bb, w = (b[2] - b[0]) * DX.scala, q = (b[3] - b[1]) * DX.scala, P = DX.prop, std = DX_SCALE.some((s) => Math.abs(s[0] - DX.scala) < 1e-12), altro = DX.altro || !std;
    let h = '<div class="dxHd"><span class="cdT">Scala</span></div><p class="dxP"><b>1 unità del disegno = quanto nella realtà?</b></p>' +
      '<div class="dxSc">' + DX_SCALE.map((s) => { const on = !altro && Math.abs(s[0] - DX.scala) < 1e-12; return '<button type="button" data-dxs="' + s[0] + '"' + (on ? ' class="on"' : '') + ' aria-pressed="' + on + '">' + s[1] + '</button>'; }).join('') +
      '<button type="button" data-dxs="altro"' + (altro ? ' class="on"' : '') + ' aria-pressed="' + altro + '">Altro</button></div>';
    if (altro) h += '<label class="dxAl"><span>1 unità =</span><input type="text" inputmode="decimal" id="dxfAl" autocomplete="off" value="' + dxNum(DX.scala, 6).replace(/\./g, '') + '"><span>metri</span></label>';
    h += '<p class="dxP">Così il disegno misura <b>' + dxMis(w) + ' × ' + dxMis(q) + '</b>.</p>';
    if (!DX.conf) {
      if (P.dich && P.da !== 'file') h += '<p class="dxP av">Il file dichiara <b>' + P.dich + '</b>, ma allora il disegno sarebbe largo ' + dxMis((b[2] - b[0]) * DXFL.UNITA[DX.d.unita][1]) + ': non torna con un edificio.</p>';
      h += '<p class="dxP">È una proposta dell’app: controlla la misura e conferma.</p><button type="button" class="btP" data-dx="conf">La scala è giusta</button>';
    } else h += '<p class="dxP">Scala confermata da te e ricordata per questo file.</p>';
    $('dxfSc').innerHTML = h;
    if (DX.d) trRender();      // le lunghezze dei tratti dipendono dalla scala
  }
  function dxLivelli() {
    const n = (l) => DX.cont.get(l.i) || 0;
    const A = DX.d.livelli.filter(n).sort((a, b) => a.n.localeCompare(b.n, 'it', { numeric: true })), V = DX.d.livelli.filter((l) => !n(l));
    const acc = A.filter((l) => !DX.off.has(l.i)).length;
    $('dxfLv').innerHTML = '<div class="dxHd"><span class="cdT">Livelli · ' + acc + ' di ' + A.length + '</span><div><button type="button" class="dxLk" data-dx="tutti">Tutti</button><button type="button" class="dxLk" data-dx="nessuno">Nessuno</button></div></div>' +
      '<div class="dxLv">' + A.map((l) => '<button type="button" role="switch" aria-checked="' + !DX.off.has(l.i) + '" data-dxl="' + l.i + '"><i style="background:' + dxCol(l.c, l.rgb) + '"></i><span>' + psE(l.n) + '</span><em>' + dxNum(n(l), 0) + '</em><u aria-hidden="true"></u></button>').join('') + '</div>' +
      (V.length ? '<p class="dxP">Senza niente da disegnare: ' + V.map((l) => psE(l.n)).join(', ') + '.</p>' : '');
  }
  function dxInfo() {
    const D = DX.d, S = Object.assign({}, D.saltati), tot = {};
    Object.keys(DX.inc.saltati).forEach((k) => { S[k] = (S[k] || 0) + DX.inc.saltati[k]; });
    Object.keys(S).forEach((k) => { const n = DX_ALTRI[k] || k; tot[n] = (tot[n] || 0) + S[k]; });
    const N = Object.keys(tot), M = Object.keys(DX.inc.mancanti);
    $('dxfInfo').innerHTML = '<div class="dxHd"><span class="cdT">File</span><button type="button" class="dxLk" data-dx="apri">Apri un altro</button></div>' +
      '<p class="dxP"><b style="overflow-wrap:anywhere">' + psE(DX.nome) + '</b><br>' + dxNum(D.ent.length, 0) + ' elementi letti' + (D.fogli ? ', ' + dxNum(D.fogli, 0) + ' nei fogli di stampa non mostrati' : '') + (D.nascosti ? ', ' + dxNum(D.nascosti, 0) + ' nascosti nel CAD' : '') + '.</p>' +
      (N.length ? '<p class="dxP">Non disegnati: ' + N.map((k) => dxNum(tot[k], 0) + ' ' + psE(k)).join(', ') + '.</p>' : '') +
      (M.length ? '<p class="dxP av">Blocchi citati ma assenti dal file: ' + M.map(psE).join(', ') + '.</p>' : '') +
      (DX.z.fuori ? '<p class="dxP av">' + dxNum(DX.z.fuori, 0) + ' elementi sono lontanissimi dal resto: l’inquadratura non ne tiene conto.</p>' : '') +
      (DX.inc.troppi ? '<p class="dxP av">Il disegno è troppo grande: ne vedi solo una parte.</p>' : '') +
      '<p class="dxP">Il file resta su questo dispositivo. Se chiudi l’app va riaperto; scala e livelli spenti restano ricordati.</p>';
  }
  // regole per tutti gli impianti (v109): consigli, non obblighi; l'app associa comunque livelli e blocchi a mano
  const DX_REGOLE =
    '<p>Queste regole valgono per tutti gli impianti. Sono consigli: se il tuo disegno è fatto in un altro modo, l’app te lo fa associare a mano (livelli, blocchi, scala).</p>' +
    '<p><b>1. Formato e scala</b></p><ul><li>Salva da AutoCAD come DXF (non DWG).</li><li>Disegna nello spazio modello, in pianta, 1 unità = 1 m (o 1 cm, o 1 mm): la scala la scegli nell’app. Il file deve essere in scala 1:1.</li><li>Tieni il disegno vicino all’origine, se puoi.</li></ul>' +
    '<p><b>2. Tubi</b></p><ul><li>Linee o polilinee, ARCHI per le curve. Un livello per tipo di rete: acqua fredda, acqua calda, ricircolo, scarico (di solito tratteggiato).</li><li>I tubi vanno disegnati veri, collegati: due tubi si considerano uniti se si toccano a meno di 1 cm.</li><li>Dove un tubo parte o arriva a un apparecchio, deve finire dentro il simbolo o a meno di 5 cm.</li><li>Le quote verticali (colonne, risalite) non si leggono dalla pianta: le scrivi tu nell’app.</li></ul>' +
    '<p><b>3. Apparecchi, contatore, bollitore, colonna</b></p><ul><li>Un blocco (INSERT) per ogni simbolo, con un nome chiaro (per esempio LAVABO, WC, DOCCIA). Blocchi dentro altri blocchi, riferimenti esterni (xref) e polilinee 3D non si leggono.</li><li>Ogni nome di blocco lo associ una volta agli apparecchi dell’app e l’app lo ricorda.</li></ul>' +
    '<p><b>4. Fotovoltaico: il tetto</b></p><ul><li>Ogni falda è una polilinea chiusa, su un livello suo (per esempio FV-FALDA-1, FV-FALDA-2): le falde si leggono dai livelli.</li><li>Camini, abbaini e altri ostacoli: polilinee chiuse su un livello a parte (FV-OSTACOLI). Il nord: una freccia su un livello FV-NORD.</li><li>Il disegno in pianta dà le misure orizzontali; l’inclinazione di ogni falda la scrivi tu, oppure l’altezza del colmo e della gronda.</li><li>La freccia del nord: una linea dalla coda alla punta (se disegni anche la punta o scrivi «N» vicino, l’app la riconosce da sola).</li><li>Cavi (facoltativi): il percorso del cavo DC più lungo, dal modulo più lontano al punto in cui scende, come linea o polilinea aperta su FV-CAVO-DC; se vuoi, il cavo AC su FV-CAVO-AC. Oppure solo il punto di discesa: un cerchio su FV-DISCESA, e l’app stima il percorso. Il dislivello fino all’inverter lo scrivi tu.</li><li>Il tetto si carica nel Fotovoltaico, al passo del tetto: l’app propone la posa dei moduli su ogni falda e può usare più falde (un ingresso dell’inverter per falda). Le lunghezze dei cavi si ritrovano al passo dei cavi.</li></ul>' +
    '<p><b>5. Cosa non si legge</b></p><ul><li>Si leggono LINE, LWPOLYLINE, CIRCLE, ARC, TEXT, MTEXT e blocchi. Tratteggi (HATCH), quote, spline e il resto vengono contati e dichiarati, ma non disegnati.</li></ul>' +
    '<p><a class="dxLk" href="dati/modello-impianti.dxf" download="modello-impianti.dxf">Scarica il modello DXF di partenza (facoltativo)</a></p>' +
    '<p class="sNota">Il modello ha i livelli già pronti e alcuni simboli: è solo un aiuto, non è richiesto. Se un valore o una regola non è sicuro, lo scrivo «da riscontrare» nell’app.</p>';
  function dxRender() {
    const on = !!DX.d;
    $('dxf').classList.toggle('on', on);
    $('dxfWork').hidden = !on; $('dxfVuoto').hidden = on;
    setText('dxfBackTx', NAV_NOMI[navPrev('dxf')]);
    if (on) { DX.tema = dxTema(); dxGruppi(); dxSel(); dxScala(); dxLivelli(); dxInfo(); trRender(); return; }
    if (!$('dxfVuoto').innerHTML) $('dxfVuoto').innerHTML =
      '<div class="dxDrop"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + STU_IC.dxf + '"></path></svg>' +
      '<b>Scegli il tuo disegno</b><span>Serve un file che finisce in .dxf. Al computer puoi anche trascinarlo qui.</span><button type="button" class="btP" data-dx="apri">Scegli il file DXF</button></div>' +
      psCos('dxfcos', 'Cos’è un DXF e come lo ottengo?', '<p>È il formato con cui i programmi CAD si scambiano i disegni. L’app non apre i DWG.</p><p>In AutoCAD: <b>Salva con nome</b>, poi alla voce del tipo di file scegli <b>DXF</b>.</p>') +
      psCos('dxfreg', 'Come preparare il disegno (consigli, non obblighi)', DX_REGOLE) +
      '<p class="sNota">Il file si legge sul tuo dispositivo e non viene inviato a nessuno.</p>';
  }
  function dxOpen() {
    navPush('dxf');
    studioHidePg(); $('studio').hidden = true;
    $('dxf').hidden = false; $('dxf').scrollTop = 0;
    dxRender();
    if (DX.d && dxMisura() && DX.intero) dxInquadra(); else dxDraw();
  }
  window.dxOpen = dxOpen;

  /* ---------- comandi ---------- */
  $('dxfBack').addEventListener('click', () => { haptic(); navGo(navPrev('dxf')); });
  $('dxfFile').addEventListener('change', (e) => { const f = e.target.files[0]; dxCarica(f); e.target.value = ''; });
  $('dxf').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.id === 'dxfBack') return;
    const d = b.dataset; haptic();
    if (d.dx === 'apri') { $('dxfFile').click(); return; }
    if (d.dz) { if (d.dz === '0') dxInquadra(); else dxZoom(d.dz === '1' ? 1.6 : 1 / 1.6); return; }
    if (d.dx === 'nosel') { DX.sel = null; dxSel(); dxDraw(); return; }
    if (d.dx === 'conf') { DX.conf = true; dxSave(); dxScala(); dxDraw(); return; }
    if (d.dxs === 'altro') { DX.altro = true; dxScala(); const i = $('dxfAl'); i.focus(); i.select(); return; }
    if (d.dxs) { DX.altro = false; DX.scala = +d.dxs; DX.conf = true; dxSave(); dxScala(); dxDraw(); return; }
    if (d.dxl) { const i = +d.dxl; if (DX.off.has(i)) DX.off.delete(i); else DX.off.add(i); dxCambiaLiv(); return; }
    if (d.dx === 'tutti') { DX.off.clear(); dxCambiaLiv(); return; }
    if (d.dx === 'nessuno') { DX.off = new Set(DX.d.livelli.map((l) => l.i)); dxCambiaLiv(); }
  });
  function dxCambiaLiv() {
    // se il livello dell'elemento scelto si spegne, la scelta cade
    if (DX.sel && !DX.pz.some((p) => p.e === DX.sel.e && !DX.off.has(p.l))) { DX.sel = null; dxSel(); }
    const a = document.activeElement, k = a && a.dataset ? a.dataset.dxl || a.dataset.dx : null, t = a && a.dataset && a.dataset.dxl ? 'dxl' : 'dx';
    dxSave(); dxLivelli(); trLivCambiati(); dxDraw();
    if (k) { const q = $('dxfLv').querySelector('[data-' + t + '="' + k + '"]'); if (q) q.focus({ preventScroll: true }); }
  }
  // scala libera: vale quando si lascia il campo o si preme Invio
  $('dxfSc').addEventListener('change', (e) => {
    if (e.target.id !== 'dxfAl') return;
    const t = e.target.value.trim(), v = /^\d+(?:[.,]\d+)?$/.test(t) ? parseFloat(t.replace(',', '.')) : NaN;
    if (!(v > 0) || v > 1e5) { toast('Scrivi un numero maggiore di zero, per esempio 0,001.', 3000); return; }
    DX.scala = v; DX.conf = true; DX.altro = true; dxSave(); dxScala(); dxDraw();
  });
  $('dxfSc').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'dxfAl') e.target.blur(); });

  (function () {
    const cv = $('dxfCv'), P = new Map(); let mosso = false, t0 = null, multi = false;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button > 1) return;
      if (e.button === 1) e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
      if (!P.size) { mosso = false; multi = false; t0 = pos(e); } else multi = true;
      P.set(e.pointerId, pos(e));
    });
    cv.addEventListener('pointermove', (e) => {
      const a = P.get(e.pointerId); if (!a) return;
      const b = pos(e);
      if (P.size === 1) {
        if (!mosso && Math.hypot(b[0] - t0[0], b[1] - t0[1]) < (e.pointerType === 'mouse' ? 4 : 9)) return;
        if (!mosso) { mosso = true; cv.classList.add('mov'); }
        dxSposta(b[0] - a[0], b[1] - a[1]);
      } else if (P.size === 2) {
        const o = Array.from(P.entries()).find((q) => q[0] !== e.pointerId)[1];
        const d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]);
        dxSposta((b[0] - a[0]) / 2, (b[1] - a[1]) / 2);
        if (d0 > 8 && d1 > 8) dxZoom(d1 / d0, (b[0] + o[0]) / 2, (b[1] + o[1]) / 2);
      }
      P.set(e.pointerId, b);
    });
    const su = (e) => {
      if (!P.has(e.pointerId)) return;
      P.delete(e.pointerId);
      if (P.size) return;
      cv.classList.remove('mov');
      if (e.type === 'pointerup' && !mosso && !multi && e.button === 0) dxTocca(t0[0], t0[1], e.pointerType !== 'mouse');
    };
    cv.addEventListener('pointerup', su); cv.addEventListener('pointercancel', su);
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      const u = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1, q = pos(e);
      dxZoom(Math.exp(-Math.max(-240, Math.min(240, e.deltaY * u)) * (e.ctrlKey ? 0.01 : 0.0018)), q[0], q[1]);
    }, { passive: false });
    cv.addEventListener('keydown', (e) => {
      const M = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (M) dxSposta(M[0], M[1]); else if (e.key === '+' || e.key === '=') dxZoom(1.4); else if (e.key === '-') dxZoom(1 / 1.4); else if (e.key === '0') dxInquadra();
      else if (e.key === 'Escape' && (DX.sel || TR.cur)) { DX.sel = null; TR.cur = null; TR.al = false; dxSel(); trRender(); dxDraw(); } else return;
      e.preventDefault();
    });
    // trascinare il file sulla pagina (PC)
    const s = $('dxf'); let dentro = 0;
    const file = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0;
    s.addEventListener('dragenter', (e) => { if (file(e)) { e.preventDefault(); dentro++; s.classList.add('drag'); } });
    s.addEventListener('dragover', (e) => { if (file(e)) e.preventDefault(); });
    s.addEventListener('dragleave', (e) => { if (file(e) && --dentro <= 0) { dentro = 0; s.classList.remove('drag'); } });
    s.addEventListener('drop', (e) => { if (!file(e)) return; e.preventDefault(); dentro = 0; s.classList.remove('drag'); dxCarica(e.dataTransfer.files[0]); });
    if (window.ResizeObserver) new ResizeObserver(() => { if (DX.d && !s.hidden && dxMisura()) { if (DX.intero) dxInquadra(); else dxFrame(); } }).observe($('dxfV'));
    new MutationObserver(() => dxDraw()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  })();
