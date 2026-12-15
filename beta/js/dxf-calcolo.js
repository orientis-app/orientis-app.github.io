/* Orientis – v94: calcolo dell'adduzione sul Disegno DXF (tappa 3 del progetto DXF e tratti).
   - I simboli del CAD (blocchi) si associano una volta sola agli apparecchi della UNI 9182 dell'app, all'ingresso (contatore) o al bollitore:
     l'associazione vale per tutti i file (chiave orientis.dxfBlocchi).
   - Per ogni rete (livello + tipo di linea) si dice se è acqua fredda, acqua calda o altro; con la rete si sceglie il tipo di curva a 90°
     e si scrive il coefficiente delle curve a 45° (dal catalogo del fornitore). Si ricordano con i tratti del file.
   - Dall'ingresso la rete si visita fino agli apparecchi: per ogni tratto si sommano le unità di carico a valle e si legge la portata
     (tabelle UNI 9182 già nell'app); il diametro di partenza è il primo con velocità fino a 2 m/s; poi si verifica la pressione
     all'apparecchio più sfavorito con le formule già usate in «Perdite di carico» e, se non basta, si ingrandisce il percorso peggiore.
   - Il tubo che porta l'acqua fredda al bollitore conta anche l'acqua calda degli apparecchi serviti (colonna «totale» della norma).
   Valori da fonti secondarie (tesi Politecnico di Torino, Caleffi): da riscontrare sulla norma e sui cataloghi. */
'use strict';

  const CA = { blk: {}, R: new Map(), tt: new Map(), keys: [] };
  try { const o = JSON.parse(localStorage.getItem('orientis.dxfBlocchi') || '{}'); if (o && typeof o === 'object' && !Array.isArray(o)) CA.blk = o; } catch (e) {}
  function caSalvaBlk() { try { localStorage.setItem('orientis.dxfBlocchi', JSON.stringify(CA.blk)); } catch (e) { toast('Non riesco a salvare i simboli in questo browser.', 3000); } }
  const CA_SPEC = [['ing', 'Ingresso dell’acqua (contatore)'], ['acs', 'Bollitore o produttore di acqua calda'], ['col', 'Colonna di scarico'], ['usc', 'Uscita dello scarico (pozzetto, fognatura)'], ['no', 'Non è un apparecchio']];
  // coefficienti ξ (Caleffi, Quaderno 1, tab. 1a) per fascia di diametro interno: 8-16, 18-28, 30-54, oltre 54 mm
  const CA_X90 = { s: [2, 1.5, 1, 0.8], n: [1.5, 1, 0.5, 0.4], l: [1, 0.5, 0.3, 0.3] };
  const CA_XU = { s: [2.5, 2, 1.5, 1], n: [2, 1.5, 0.8, 0.5], l: [1.5, 0.8, 0.4, 0.4] };
  const CA_C90 = [['s', 'Stretta', 'r/d 1,5'], ['n', 'Normale', 'r/d 2,5'], ['l', 'Larga', 'r/d oltre 3,5']];
  const CA_RU = [['af', 'Acqua fredda'], ['ac', 'Acqua calda'], ['sc', 'Scarico'], ['no', 'Altro']];
  function caImp(key) {
    const o = (TR.imp && TR.imp[key]) || {};
    return { r: ['af', 'ac', 'sc', 'no'].includes(o.r) ? o.r : '', c: CA_X90[o.c] ? o.c : 'n', x: typeof o.x === 'number' && o.x >= 0 && o.x <= 20 ? o.x : null, l: o.l ? 1 : 0,
      v: o.v ? 1 : 0, i: typeof o.i === 'number' && o.i >= 0.5 && o.i <= 5 ? o.i : 1, h: o.h === 0.7 ? 0.7 : 0.5 };   // v95b: v ventilata, i pendenza cm/m, h riempimento (scarichi)
  }
  function caSetImp(key, v) { TR.imp[key] = Object.assign(caImp(key), v); trSalva(); }
  const caRow = (k) => AD_ED[AD.ed][1].find((a) => a[0] === k);
  function caNome(k) {
    const s = CA_SPEC.find((x) => x[0] === k); if (s) return s[1];
    const r = caRow(k) || AD_UA.concat(AD_UC).find((a) => a[0] === k); return r ? r[1] : k;
  }
  const caAdn = (k) => k === 'ing' || k === 'acs' || k === 'col' || k === 'usc';

  /* ---------- la rete vista dall'ingresso ---------- */
  function caTopo(key) {
    const R = trRete(key), N = R.N, E = R.E, ruolo = caImp(key).r, srcK = ruolo === 'af' ? 'ing' : 'acs', sc = ruolo === 'sc';
    // v96: negli scarichi la rete si visita dalla colonna o dall'uscita; il tipo di scarico dell'apparecchio sta in SD.blk
    const isSrc = (b) => sc ? CA.blk[b] === 'col' || CA.blk[b] === 'usc' : CA.blk[b] === srcK, kOf = (b) => sc ? SD.blk[b] : CA.blk[b];
    const T = { key: key, ruolo: ruolo, R: R, err: [], av: [], tr: [], eTr: new Map(), src: null, app: [], stop: false, imp: caImp(key) };
    const ferma = (m) => { T.err.push(m); T.stop = true; return T; };
    if (!E.length) return ferma('Su questa rete non trovo tubi.');
    const fine = N.map((n, i) => n.E.length === 1 ? trFine(R, i) : null), S = [], senza = new Set();
    fine.forEach((f, i) => { if (!f || f.k !== 'app') return; if (isSrc(f.b)) S.push(i); else if (!kOf(f.b)) senza.add(f.b); });
    if (senza.size) T.err.push('Associa ' + (senza.size === 1 ? 'il simbolo ' : 'i simboli ') + Array.from(senza).map((b) => '«' + b + '»').join(', ') + ' qui sotto, in «' + (sc ? 'Scarico di ogni simbolo' : 'Simboli del disegno') + '».');
    if (!S.length) return ferma(sc ? 'Manca la fine dello scarico: associa il simbolo della colonna a «Colonna di scarico» o quello del pozzetto a «Uscita dello scarico».' : ruolo === 'af' ? 'Manca l’ingresso: associa il simbolo del contatore a «Ingresso dell’acqua».' : 'Manca il bollitore: associa il suo simbolo a «Bollitore o produttore di acqua calda».');
    if (S.length > 1) return ferma(sc ? 'Su questa rete ci sono ' + S.length + ' colonne o uscite: per ora l’app ne calcola una per rete. Disegna gli altri scarichi su un altro livello o tipo di linea.' : 'Su questa rete ci sono ' + S.length + ' punti di partenza (' + (ruolo === 'af' ? 'ingressi' : 'bollitori') + '): per ora l’app ne calcola uno per rete.');
    const s = S[0]; T.src = { nd: s, e: fine[s].e, b: fine[s].b, k: CA.blk[fine[s].b] };
    // visita dall'ingresso
    const dep = new Array(N.length).fill(-1), vis = new Set(), coda = [s]; dep[s] = 0;
    while (coda.length) {
      const n = coda.shift();
      N[n].E.forEach((ei) => { vis.add(ei); const m = E[ei].n[0] === n ? E[ei].n[1] : E[ei].n[0]; if (dep[m] < 0) { dep[m] = dep[n] + 1; coda.push(m); } });
    }
    const nn = dep.filter((d) => d >= 0).length;
    if (vis.size > nn - 1) return ferma('La rete fa un anello: non so in che verso scorre l’acqua. Per ora l’app calcola solo reti ad albero.');
    if (vis.size < E.length) T.av.push('Una parte dei tubi di questa rete non è collegata ' + (sc ? 'alla colonna o all’uscita' : 'all’ingresso') + ': quella non la calcolo.');
    T.dep = dep;
    vis.forEach((ei) => {
      if (T.eTr.has(ei)) return;
      const P = DXFR.percorso(R, ei), a = DXFR.analisi(R, P), up = dep[P.fini[0]] <= dep[P.fini[1]] ? 0 : 1;
      const t = { P: P, a: a, u: P.fini[up], d: P.fini[1 - up], i: T.tr.length, err: [] };
      T.tr.push(t); P.seq.forEach((q) => T.eTr.set(q[0], t.i));
    });
    T.tr.sort((p, q) => dep[p.u] - dep[q.u]).forEach((t, i) => { t.i = i; t.P.seq.forEach((q) => T.eTr.set(q[0], i)); });
    // apparecchi a valle di ogni tratto
    const daNodo = new Map(); let lib = 0;
    T.tr.forEach((t) => { const L = daNodo.get(t.u) || []; L.push(t); daNodo.set(t.u, L); });
    const giu = (t) => {
      if (t.apps) return t.apps;
      let A = []; const f = fine[t.d];
      if (f && f.k === 'app') { const k = kOf(f.b); if (sc ? k && k !== 'no' && !isSrc(f.b) : k && k !== 'no' && k !== srcK && k !== 'col' && k !== 'usc' && !(ruolo === 'ac' && k === 'ing')) A.push({ e: f.e, b: f.b, k: k, nd: t.d }); }
      else if (f && f.k === 'lib') lib++;
      (daNodo.get(t.d) || []).forEach((c) => { A = A.concat(giu(c)); });
      return (t.apps = A);
    };
    T.tr.forEach((t) => { t.su = T.tr.find((p) => p.d === t.u) || null; t.fine = fine[t.d]; });
    T.tr.forEach(giu);
    (daNodo.get(s) || []).forEach((t) => { T.app = T.app.concat(t.apps); });
    if (lib) T.av.push(lib === 1 ? 'Un tubo finisce senza apparecchio (estremo libero): ' + (sc ? 'non gli do portata.' : 'lo considero chiuso.') : lib + ' tubi finiscono senza apparecchio (estremi liberi): ' + (sc ? 'non gli do portata.' : 'li considero chiusi.'));
    return T;
  }

  /* ---------- portata di un tratto (UNI 9182) ---------- */
  function caPortata(T, t, H) {
    const fl = new Map(), err = [];
    const add = (a, w) => { const o = fl.get(a.e) || { k: a.k, b: a.b, c: 0, h: 0 }; o[w] = 1; fl.set(a.e, o); };
    let bolli = 0;
    t.apps.forEach((a) => {
      if (a.k === 'acs') { bolli++; const L = H.get(a.e); if (L) L.forEach((x) => add(x, 'h')); }
      else add(a, T.ruolo === 'af' ? 'c' : 'h');
    });
    let uc = 0, qmin = 0, senzaQ = 0, flus = false, salta = 0;
    const nomi = new Map();
    fl.forEach((o) => {
      const r = caRow(o.k);
      if (!r) { err.push('Il simbolo «' + o.b + '» è «' + caNome(o.k) + '», che non c’è tra gli apparecchi di «' + AD_ED[AD.ed][0] + '»: cambia l’associazione o il tipo di edificio.'); return; }
      const u = o.c && o.h ? r[4] : o.c ? r[2] : r[3];
      if (u === null) { salta++; return; }
      uc += u; if (r[6]) flus = true; if (r[5] !== null) qmin += r[5]; else senzaQ++;
      const n = r[1] + (o.c && o.h ? ' (fredda e calda)' : ''); nomi.set(n, (nomi.get(n) || 0) + 1);
    });
    const tab = AD_Q[(AD.ed === 'u' ? 'u' : 'a') + (flus ? 'f' : 'c')];
    let q = 0, sotto = false;
    if (uc > 0) {
      if (uc < tab[0]) { q = qmin; sotto = true; }
      else { q = adInterp(tab, uc); if (q === null) { q = 0; err.push('Oltre ' + tab[tab.length - 2] + ' unità di carico: fuori dalla tabella della norma.'); } }
    }
    if (!err.length && q <= 0) err.push(bolli ? 'A valle c’è solo il bollitore, ma nessuna rete di acqua calda parte da lì: segna anche la rete calda.' : 'Nessun apparecchio a valle di questo tratto.');
    return { uc: uc, q: q, sotto: sotto, senzaQ: senzaQ, flus: flus, salta: salta, nomi: nomi, err: err };
  }

  /* ---------- diametri e pressioni ---------- */
  function caDiam(q) { const L = adListDi(), need = adDi(q, 2); return L.findIndex((x) => x >= need - 1e-9); }
  function caTubo(di) { const c = AD_MAT[AD.mat].c.find((r) => Math.abs(parseFloat(String(r[3]).replace(',', '.')) - di) < 0.01); return c ? c[2] : ''; }
  function caPerdita(T, t, di) {
    const f = adFascia(di), Lm = t.a.L * DX.scala, im = T.imp, manca = [];
    let xi = 0;
    t.a.curve.forEach((d) => {
      const c = DXFR.classe(d);
      if (c === 90) xi += CA_X90[im.c][f];
      else if (c === 180) xi += CA_XU[im.c][f];
      else if (im.l) xi += CA_X90.l[f];
      else if (c === 45 && im.x !== null) xi += im.x;
      else manca.push(c === 45 ? 45 : Math.round(d));
    });
    const g = T.R.N[t.u].E.length;
    if (t.u !== T.src.nd && g >= 3) xi += g === 3 ? 1 : 3;     // diramazione semplice 1,0; doppia 3,0 (Caleffi)
    if (!(t.q > 0)) return { v: 0, J: 0, hd: 0, hc: 0, xi: xi, Lm: Lm, manca: manca, di: di };
    const d = di / 1000, v = t.q / 1000 / (Math.PI * d * d / 4), nu = adNu(T.ruolo === 'ac' ? 50 : 15);
    const lam = adLam(v * d / nu, AD_EPS[AD.mat] / 1000, d), J = lam * v * v / (2 * AD_G * d);
    return { v: v, J: J, hd: J * Lm, hc: xi * v * v / (2 * AD_G), xi: xi, Lm: Lm, manca: manca, di: di };
  }
  function caPartenza(q0) {
    const P = AD_P, dpc = P.co.dn ? P.co.dp * Math.pow(q0 / (AD_CO[P.co.dn] / 3.6), 2) : 0, pin = P.pa - dpc, pset = P.rd.on ? Math.min(pin, P.rd.tar) : pin;
    return { p: pset - (P.rd.on ? P.rd.dp : 0), pstat: pset, dpc: dpc, cmax: P.co.dn ? 1.25 * AD_CO[P.co.dn] / 3.6 : 0 };
  }
  function caPressione(T, tutte) {
    if (T.stop || !T.tr.length) return;
    const L = adListDi(), primi = T.tr.filter((t) => t.u === T.src.nd), q0 = primi.reduce((s, t) => s + t.q, 0);
    let p0, part = null;
    if (T.ruolo === 'af') {
      part = caPartenza(q0); p0 = part.p; T.part = part;
      if (part.cmax && q0 > part.cmax) T.av.push('Il contatore DN ' + AD_P.co.dn + ' regge al massimo ' + adN(part.cmax, 2) + ' l/s e qui ne passano ' + adN(q0, 2) + ': la sua perdita è solo indicativa, scegline uno più grande.');
      if (part.pstat > 500) T.err.push('A rubinetto chiuso la pressione arriva a ' + adN(part.pstat, 0) + ' kPa, oltre i 500 ammessi: serve un riduttore di pressione.');
    } else {
      // il bollitore riceve l'acqua dalla rete fredda: si parte dalla pressione che arriva lì
      let pb = null;
      let Fb = null;
      tutte.forEach((F) => { if (F.ruolo !== 'af' || F.stop) return; F.tr.forEach((t) => { if (t.fine && t.fine.k === 'app' && t.fine.e === T.src.e && typeof t.pd === 'number') { pb = t.pd; Fb = F; } }); });
      if (Fb && !Fb.ok) T.err.push('Prima completa il calcolo della rete fredda che porta l’acqua al bollitore («' + Fb.key.split('\u0001')[0] + '»).');
      if (pb === null) {
        part = caPartenza(q0); p0 = part.p; T.part = part;
        T.av.push('Il bollitore non risulta alimentato da una rete fredda calcolata: parto dalla pressione della rete, come se fosse attaccato al contatore.');
      } else { p0 = pb; T.pb = pb; }
      T.av.push('La perdita dentro il bollitore non è compresa: si prende dalla scheda del costruttore.');
    }
    T.p0 = p0;
    T.tr.forEach((t) => { t.ix = t.q > 0 ? caDiam(t.q) : 0; });
    const grosso = T.tr.filter((t) => t.ix < 0);
    if (grosso.length) { T.err.push('C’è troppa acqua per i tubi di ' + AD_MAT[AD.mat].n.toLowerCase() + ' dell’app: anche il più grande supera i 2 m/s.'); T.stop = true; return; }
    const manca = new Set();
    let w = null, giri = 0;
    for (; giri < 25; giri++) {
      T.tr.forEach((t) => { Object.assign(t, caPerdita(T, t, L[t.ix])); });
      T.tr.forEach((t) => { t.pu = t.su ? t.su.pd : p0; t.pd = t.pu - AD_G * (t.hd + t.hc); });
      w = null;
      T.tr.forEach((t) => {
        if (!t.fine || t.fine.k !== 'app' || !(t.q > 0)) return;
        const k = CA.blk[t.fine.b]; if (!k || k === 'acs' || k === 'no') return;
        const p = t.pd - AD_G * AD_P.dz; if (!w || p < w.p) w = { p: p, t: t, k: k };
      });
      if (!w || w.p >= 100) break;
      let cresce = false;
      for (let t = w.t; t; t = t.su) if (t.ix < L.length - 1) { t.ix++; cresce = true; }
      if (!cresce) break;
    }
    T.tr.forEach((t) => t.manca.forEach((m) => manca.add(m)));
    if (manca.size) {
      const n45 = T.tr.reduce((s, t) => s + t.manca.filter((m) => m === 45).length, 0), alt = T.tr.reduce((s, t) => s.concat(t.manca.filter((m) => m !== 45)), []);
      if (n45) T.err.push('Manca il coefficiente delle curve a 45° (' + n45 + (n45 === 1 ? ' curva' : ' curve') + '): scrivilo dal catalogo del fornitore, qui sotto.');
      if (alt.length) T.err.push('Ci sono curve di ' + alt.map((m) => m + '°').join(', ') + ': non ho un coefficiente per questi angoli. Puoi contarle come curve larghe a 90°.');
    }
    T.w = w; T.giri = giri;
    if (w && w.p < 100) T.err.push('Anche con i tubi più grandi all’apparecchio più sfavorito («' + caNome(w.k) + '») arrivano ' + adN(w.p, 0) + ' kPa, sotto i 100 richiesti: serve un gruppo di pressione di almeno ' + adN(100 - w.p, 0) + ' kPa, oppure meno dislivello o meno perdite.');
    T.ok = !T.err.length;
  }

  /* ---------- tutto il calcolo ---------- */
  function caCalcola() {
    CA.R = new Map(); CA.tt = new Map();
    if (!DX.d) return;
    const keys = Array.from(new Set(TR.lista.map((t) => t.key))).filter((k) => { const r = caImp(k).r; return (r === 'af' || r === 'ac' || r === 'sc') && trLiv(k.split('\u0001')[0]); });
    const T = keys.map(caTopo);
    T.forEach((x) => CA.R.set(x.key, x));
    const H = new Map();
    T.forEach((x) => { if (x.ruolo === 'ac' && x.src) H.set(x.src.e, (H.get(x.src.e) || []).concat(x.app)); });
    T.forEach((x) => { if (x.stop || x.ruolo === 'sc') return; x.tr.forEach((t) => { const r = caPortata(x, t, H); t.err = r.err; delete r.err; Object.assign(t, r); }); });
    T.filter((x) => x.ruolo === 'af').concat(T.filter((x) => x.ruolo === 'ac')).forEach((x) => caPressione(x, T));
    T.filter((x) => x.ruolo === 'sc').forEach(sdCalc);
    T.forEach((x) => { if (!DX.conf) x.err.unshift('Conferma la scala: senza le misure vere le lunghezze non valgono.'); x.ok = !x.err.length; });
    let cambio = false;
    TR.lista.forEach((t) => {
      const x = CA.R.get(t.key); if (!x) return;
      const r = caDel(x, t.pt, t.tin); CA.tt.set(t.id, r);
      if (t.st === 'riv' && t.camb) return;
      const st = r.ok ? 'calc' : 'fare';
      if (t.st !== st) { t.st = st; cambio = true; }
    });
    if (cambio) trSalva();
  }
  // il risultato per un tratto salvato (punti) o per quello appena toccato
  function caDel(x, pt, tin, ei) {
    const err = x.err.slice();
    let a = null;
    if (x.tr.length) {
      if (ei === undefined) { const m = [(pt[0][0] + pt[1][0]) / 2, (pt[0][1] + pt[1][1]) / 2], f = x.R.trova(m[0], m[1], trTol() * 2); ei = f ? f[0] : -1; }
      const i = x.eTr.get(ei); a = i === undefined ? null : x.tr[i];
      if (!a && !x.stop) err.push('Questo tratto non è collegato ' + (x.ruolo === 'sc' ? 'alla colonna o all’uscita' : 'all’ingresso') + ' della rete.');
    }
    if (tin) err.push('Il tratto passa da ' + (tin === 1 ? 'una T' : tin + ' T') + ': dividilo lì, perché dopo la T cambia la portata.');
    if (a && a.err) a.err.forEach((m) => err.push(m));
    return { x: x, a: a, err: Array.from(new Set(err)), ok: !!a && !x.stop && !err.length };
  }

  /* ---------- scheda del tratto (dentro la scheda di dxf-tratti.js) ---------- */
  const caKpa = (v) => adN(v, v < 10 ? 1 : 0) + ' kPa';
  function caScheda(r) {
    if (r.x.ruolo === 'sc') return sdScheda(r);
    const a = r.a, x = r.x, R = [];
    let h = '';
    if (a && a.q > 0 && a.v !== undefined) {
      const nomi = Array.from(a.nomi.entries()).map((e) => (e[1] > 1 ? e[1] + ' × ' : '') + e[0]).join(', ');
      R.push(['A valle', psE(nomi)], ['Unità di carico', adN(a.uc, a.uc % 1 ? 2 : 0) + ' UC'], ['Portata', adN(a.q, 2) + ' l/s' + (a.sotto ? '\n(somma delle portate minime)' : '')],
        ['Tubo', psE(caTubo(a.di)) + '\nØ interno ' + adN(a.di, a.di % 1 ? 1 : 0) + ' mm'], ['Velocità', adN(a.v, 2) + ' m/s'],
        ['Perdita', caKpa(AD_G * (a.hd + a.hc)) + '\n' + caKpa(AD_G * a.hd) + ' lungo il tubo, ' + caKpa(AD_G * a.hc) + ' in curve e T (ξ ' + adN(a.xi, 1) + ')'],
        ['A fine tratto', caKpa(a.pd) + (a.fine && a.fine.k === 'app' && CA.blk[a.fine.b] !== 'acs' ? '\n' + caKpa(a.pd - AD_G * AD_P.dz) + ' al rubinetto, dopo ' + AD_P.dz + ' m di salita' : '')]);
      h += '<p class="dxP"><b>Calcolo dell’adduzione</b> · ' + (x.ruolo === 'af' ? 'acqua fredda' : 'acqua calda') + '</p><dl class="dxKv">' + R.map((q) => '<dt>' + q[0] + '</dt><dd>' + q[1] + '</dd>').join('') + '</dl>';
      if (a.sotto && a.senzaQ) h += '<p class="dxP">' + a.senzaQ + (a.senzaQ === 1 ? ' apparecchio non ha' : ' apparecchi non hanno') + ' una portata minima nella tabella: la portata è più bassa del vero.</p>';
      if (a.salta) h += '<p class="dxP">' + a.salta + (a.salta === 1 ? ' apparecchio non usa' : ' apparecchi non usano') + ' acqua calda: non lo conto.</p>';
    } else h += '<p class="dxP"><b>Calcolo dell’adduzione</b> · ' + (x.ruolo === 'af' ? 'acqua fredda' : 'acqua calda') + '</p>';
    if (r.ok) h += '<p class="dxP ok">Calcolato in automatico. Se cambi il disegno, i dati o i simboli, il calcolo si rifà da solo.</p>';
    else h += '<div class="dxP av"><b>Calcolo incompleto</b><ul class="caUl">' + r.err.map((m) => '<li>' + psE(m) + '</li>').join('') + '</ul></div>';
    return h;
  }
  function caAnteprima(c) { const x = CA.R.get(c.key); return x ? caDel(x, null, c.a.tin, c.P.seq[0][0]) : null; }

  /* ---------- scheda «Calcolo dell'adduzione» ---------- */
  function caRender() {
    const el = $('dxfCa'); if (!el || !DX.d) return;
    const keys = CA.keys = Array.from(new Set(TR.lista.map((t) => t.key)));
    let h = '<div class="dxHd"><span class="cdT">Calcolo di adduzione e scarichi</span></div>';
    if (!keys.length) { el.innerHTML = h + '<p class="dxP">Salva almeno un tratto. Poi qui dici di che rete è (acqua fredda, acqua calda o scarico), associ i simboli del disegno agli apparecchi e l’app calcola portate e diametri da sola.</p>'; return; }
    keys.forEach((k, i) => {
      const lv = k.split('\u0001')[0], lt = k.split('\u0001')[1], im = caImp(k), x = CA.R.get(k);
      h += '<div class="caRt"><p class="caN"><i style="background:' + trColLv(lv) + '"></i><b>' + psE(lv) + '</b>' + (lt ? '<span> · tratteggiata</span>' : '') + '</p>' +
        '<div class="dxSc caR4">' + CA_RU.map((r) => '<button type="button" data-car="' + i + '" data-v="' + r[0] + '"' + (im.r === r[0] ? ' class="on"' : '') + ' aria-pressed="' + (im.r === r[0]) + '">' + r[1] + '</button>').join('') + '</div>';
      if (!im.r) h += '<p class="dxP">Che rete è? Finché non lo dici, lo stato dei suoi tratti lo segni tu.</p>';
      else if (im.r === 'no') h += '<p class="dxP">Rete né di adduzione né di scarico: i suoi tratti non si calcolano qui e lo stato lo segni tu.</p>';
      else if (im.r === 'sc') h += sdRete(i, k, im, x);
      else {
        const curve = x ? x.tr.reduce((s, t) => s.concat(t.a.curve), []) : [], non90 = curve.filter((d) => { const c = DXFR.classe(d); return c !== 90 && c !== 180; }), n45 = non90.filter((d) => DXFR.classe(d) === 45).length;
        h += '<p class="dxP"><b>Curve a 90°</b> del raccordo che usi</p><div class="dxSc caR3">' + CA_C90.map((c) => '<button type="button" data-cac="' + i + '" data-v="' + c[0] + '"' + (im.c === c[0] ? ' class="on"' : '') + ' aria-pressed="' + (im.c === c[0]) + '">' + c[1] + '<small>' + c[2] + '</small></button>').join('') + '</div>';
        if (non90.length) {
          h += (n45 ? '<label class="dxAl caX"><span>Curve a 45°: ξ =</span><input type="text" inputmode="decimal" data-cax="' + i + '" autocomplete="off" placeholder="dal catalogo" value="' + (im.x === null ? '' : adN(im.x, 2)) + '"' + (im.l ? ' disabled' : '') + '></label>' : '') +
            '<button type="button" role="switch" class="caSw" data-cal="' + i + '" aria-checked="' + !!im.l + '"><span>Conta ' + (n45 === non90.length ? 'le curve a 45°' : 'le curve non a 90°') + ' come curve larghe a 90°<small>Stima per eccesso: regola mia, da riscontrare</small></span><u aria-hidden="true"></u></button>';
        }
        if (x) {
          const nt = TR.lista.filter((t) => t.key === k), nc = nt.filter((t) => { const r = CA.tt.get(t.id); return r && r.ok; }).length;
          if (x.w && x.ok) h += '<p class="dxP ok">All’apparecchio più sfavorito («' + psE(caNome(x.w.k)) + '») arrivano <b>' + adN(x.w.p, 0) + ' kPa</b>: almeno 100, va bene.' + (x.giri ? ' Ho ingrandito ' + (x.giri === 1 ? 'una volta' : x.giri + ' volte') + ' i tubi del percorso peggiore.' : '') + '</p>';
          if (x.err.length) h += '<div class="dxP av"><ul class="caUl">' + x.err.map((m) => '<li>' + psE(m) + '</li>').join('') + '</ul></div>';
          x.av.forEach((m) => { h += '<p class="dxP">' + psE(m) + '</p>'; });
          h += '<p class="dxP">Tratti calcolati: <b>' + nc + ' di ' + nt.length + '</b>.</p>';
        }
      }
      h += '</div>';
    });
    // simboli
    const B = new Map(); trApp().forEach((q) => B.set(q.n, (B.get(q.n) || 0) + 1));
    const nomiB = Array.from(B.keys()).sort((a, b) => a.localeCompare(b, 'it', { numeric: true })), L = AD_ED[AD.ed][1];
    h += '<p class="psSub caSub">Simboli del disegno</p>';
    if (!nomiB.length) h += '<p class="dxP">Nel disegno non ci sono simboli (blocchi): gli apparecchi vanno disegnati come blocchi del CAD.</p>';
    else h += '<p class="dxP">Dimmi cosa rappresenta ogni simbolo. Lo ricordo per tutti i disegni.</p><div class="caBl">' + nomiB.map((n) => {
      const v = CA.blk[n] || '', fuori = v && !caAdn(v) && v !== 'no' && !L.some((a) => a[0] === v);
      return '<label><span><b>' + psE(n) + '</b><small>' + (B.get(n) > 1 ? B.get(n) + ' nel disegno' : '1 nel disegno') + '</small></span><select data-cab="' + psE(n) + '" aria-label="Cosa rappresenta il simbolo ' + psE(n) + '">' +
        '<option value=""' + (v ? '' : ' selected') + '>Scegli…</option><optgroup label="Rete">' + CA_SPEC.map((s) => '<option value="' + s[0] + '"' + (v === s[0] ? ' selected' : '') + '>' + s[1] + '</option>').join('') + '</optgroup>' +
        '<optgroup label="Apparecchi (' + AD_ED[AD.ed][0].toLowerCase() + ')">' + L.map((a) => '<option value="' + a[0] + '"' + (v === a[0] ? ' selected' : '') + '>' + a[1] + '</option>').join('') +
        (fuori ? '<option value="' + v + '" selected>' + psE(caNome(v)) + ' (non per questo edificio)</option>' : '') + '</optgroup></select></label>';
    }).join('') + '</div>';
    const conSc = keys.some((k) => caImp(k).r === 'sc');
    if (conSc) h += sdSimboli(nomiB, B);
    // dati comuni
    const P = AD_P;
    h += '<p class="psSub caSub">Dati comuni' + (conSc ? ' per l’adduzione' : '') + '</p><div class="caBl">' +
      '<label><span><b>Edificio</b></span><select id="caEd">' + Object.keys(AD_ED).map((k) => '<option value="' + k + '"' + (AD.ed === k ? ' selected' : '') + '>' + AD_ED[k][0] + '</option>').join('') + '</select></label>' +
      '<label><span><b>Materiale</b></span><select id="caMat">' + Object.keys(AD_MAT).map((k) => '<option value="' + k + '"' + (AD.mat === k ? ' selected' : '') + '>' + AD_MAT[k].n + '</option>').join('') + '</select></label></div>' +
      '<div class="caSt">' + adPst('data-cap="pa"', P.pa + ' kPa', 'Pressione della rete', 'All’ingresso, prima del contatore', P.pa <= 100, P.pa >= 1000) +
      adPst('data-cap="dz"', P.dz + ' m', 'Dislivello', 'Dall’ingresso al rubinetto più alto e lontano: lo uso per tutti i rubinetti', P.dz <= 0, P.dz >= 60) + '</div>' +
      '<p class="dxP">' + (P.co.dn ? 'Contatore DN ' + P.co.dn + ' (perdita ' + P.co.dp + ' kPa alla portata permanente)' : 'Nessun contatore') + ' · ' + (P.rd.on ? 'riduttore tarato a ' + P.rd.tar + ' kPa (perdita ' + P.rd.dp + ' kPa)' : 'senza riduttore') +
      '. Si cambiano in Studio › Adduzione idrica, nella verifica della pressione.</p>';
    h += psCos('cacome', 'Come calcolo', '<p>Parto dall’ingresso e seguo i tubi fino agli apparecchi. Per ogni tratto sommo le <b>unità di carico</b> degli apparecchi a valle e leggo la <b>portata</b> nelle tabelle della UNI 9182 (con pochi apparecchi sommo le portate minime). Il tubo che va al bollitore porta anche l’acqua calda: per gli apparecchi con fredda e calda uso la colonna «totale».</p>' +
      '<p>Il <b>diametro</b> di partenza è il più piccolo con velocità fino a 2 m/s. Poi tolgo dalla pressione della rete contatore, riduttore, salita e perdite dei tubi, delle curve e delle T, fino all’apparecchio più sfavorito: deve restare almeno <b>100 kPa</b>. Se non basta, ingrandisco di una misura i tubi del percorso peggiore e ricalcolo.</p>' +
      '<p>Ogni tratto che parte da una T ha la perdita di una diramazione (ξ 1,0; 3,0 in un incrocio): anche dove l’acqua passa dritta, quindi per eccesso. Una curva a U vale come la curva a U della tabella. Le valvole non sono nel disegno e non le conto.</p>' +
      '<p>Un tratto diventa «calcolato» da solo quando il calcolo della sua rete è completo.</p>');
    h += psCos('cafon', 'Da dove vengono i numeri', '<p>Unità di carico e portate: UNI 9182 come riportata nella tesi del Politecnico di Torino, la stessa del calcolo dell’adduzione. Formule, viscosità, rugosità e coefficienti ξ di curve e T: guida e Quaderno 1 di Caleffi (tab. 1a). Limiti di 2 m/s, 100 e 500 kPa: UNI EN 806-3 e UNI 9182. Tutto da <b>riscontrare sulla norma e sui cataloghi</b>.</p>' +
      '<p>Regole mie, da riscontrare: diramazione anche nel passaggio dritto della T, stesso dislivello per tutti i rubinetti, curve a 45° contate come larghe a 90° quando lo chiedi tu, acqua fredda a 15 °C e calda a 50 °C.</p>');
    if (conSc) h += sdComuni();
    el.innerHTML = h;
  }

  /* ---------- comandi ---------- */
  function caDopo() { trRender(); dxDraw(); }
  $('dxf').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset, k = CA.keys[+(d.car || d.cac || d.cal)];
    if (d.car !== undefined && k) { caSetImp(k, { r: d.v }); caDopo(); return; }
    if (d.cac !== undefined && k) { caSetImp(k, { c: d.v }); caDopo(); return; }
    if (d.cal !== undefined && k) { caSetImp(k, { l: caImp(k).l ? 0 : 1 }); caDopo(); const q = $('dxfCa').querySelector('[data-cal="' + d.cal + '"]'); if (q) q.focus({ preventScroll: true }); return; }
    if (d.cap && d.ppd) {
      const s = +d.ppd;
      if (d.cap === 'pa') AD_P.pa = Math.max(100, Math.min(1000, AD_P.pa + 25 * s)); else AD_P.dz = Math.max(0, Math.min(60, AD_P.dz + s));
      adSave(); caDopo(); const q = $('dxfCa').querySelector('[data-cap="' + d.cap + '"][data-ppd="' + d.ppd + '"]'); if (q && !q.disabled) q.focus({ preventScroll: true });
    }
  });
  $('dxf').addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.cab !== undefined) { if (t.value) CA.blk[t.dataset.cab] = t.value; else delete CA.blk[t.dataset.cab]; caSalvaBlk(); TR.app = null; caDopo(); return; }
    if (t.id === 'caEd') { AD.ed = t.value; adSave(); caDopo(); return; }
    if (t.id === 'caMat') { AD.mat = t.value; adSave(); caDopo(); return; }
    if (t.dataset && t.dataset.cax !== undefined) {
      const k = CA.keys[+t.dataset.cax], v = t.value.trim(); if (!k) return;
      if (!v) { caSetImp(k, { x: null }); caDopo(); return; }
      const n = /^\d+(?:[.,]\d+)?$/.test(v) ? parseFloat(v.replace(',', '.')) : NaN;
      if (!(n >= 0) || n > 20) { toast('Scrivi il coefficiente ξ come numero, per esempio 0,5.', 3000); t.value = caImp(k).x === null ? '' : adN(caImp(k).x, 2); return; }
      caSetImp(k, { x: n }); caDopo();
    }
  });
  $('dxf').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.cax !== undefined) e.target.blur(); });
