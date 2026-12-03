/* Orientis – v43: Stratigrafia (parte A): strati, libreria materiali, trasmittanza U, limite di legge, salvataggio.
   Materiali in dati/materiali.js (window.ORI_MAT). Calcolo: U = 1 / (Rsi + Rse + Σ spessore / λ), UNI EN ISO 6946 semplificata (strati omogenei). */
'use strict';

  const ST = {
    el: 'Parete', tipo: 'B', th: {}, mat: {}, sel: {}, pk: null, pg: 'Isolanti', pq: '', cap: false, all: null,
    base: {
      Parete: { lato: ['Esterno', 'Interno'], selDef: 1, rsi: 0.13, rse: 0.04, l: [['ie', 1.5], ['epsg', 8], ['alv', 30], ['ii', 1.5]] },
      Solaio: { lato: ['Sopra · pavimento', 'Sotto · soffitto'], selDef: 2, rsi: 0.17, rse: 0.17, l: [['cer', 1.2], ['mas', 5], ['eps', 12], ['lat', 24], ['ii', 1.5]] },
      Copertura: { lato: ['Esterno · pendenza circa 12°', 'Interno'], selDef: 1, rsi: 0.10, rse: 0.04, l: [['leg', 2.5], ['lmin', 16], ['bvap', 0.1], ['lat', 24], ['ii', 1.5]] },
      Controterra: { lato: ['Interno', 'Terreno'], selDef: 2, rsi: 0.17, rse: 0.0, l: [['cer', 1.2], ['mas', 5], ['xps', 8], ['cls', 15]] }
    },
    // limiti di U in W/m²K, zona E (DM 28/10/2025, Appendici A e B, tabelle 1–3: verificati il 15/11/2026 sul canvas)
    lim: { A: { Parete: 0.26, Solaio: 0.26, Copertura: 0.22, Controterra: 0.26 }, B: { Parete: 0.28, Solaio: 0.29, Copertura: 0.24, Controterra: 0.29 } },
    tipi: [['A', 'Appendice A', 'Nuova costruzione · 1° livello'], ['B', 'Appendice B', '2° livello · riqualificazione']],
    src: { X: 'c e μ da riscontrare', U: 'materiale tuo' }
  };
  const stF = (n, d) => n.toFixed(d).replace('.', ',');
  function stMine() { try { const a = JSON.parse(localStorage.getItem('orientis.materiali') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function stAll() {
    const A = {};
    const B = window.ORI_MAT.base;
    Object.keys(B).forEach((id) => { A[id] = Object.assign({ id: id, g: 'Base', fl: '', R0: 0, t0: 0 }, B[id]); });
    window.ORI_MAT.lib.forEach((a) => {
      const R0 = a[10], t0 = a[11];
      A[a[0]] = { id: a[0], g: a[1], n: a[2], lam: R0 > 0 ? t0 / 100 / R0 : a[3], r: a[4], c: a[5], m: a[6], pat: a[7], f: a[8], fl: a[9], R0: R0, t0: t0 };
    });
    stMine().forEach((x) => { if (x && x.id && isFinite(x.lam)) A[x.id] = Object.assign({ g: 'Miei', fl: '', R0: 0, t0: 0, f: 'U', pat: 'screed', r: 0, c: 0, m: 1 }, x, { g: 'Miei' }); });
    return A;
  }
  function stState() {
    const el = ST.el, b = ST.base[el];
    if (!ST.mat[el]) { ST.mat[el] = b.l.map((x) => x[0]); ST.th[el] = b.l.map((x) => x[1]); ST.sel[el] = b.selDef; }
    const A = ST.all, ids = ST.mat[el], th = ST.th[el];
    const layers = ids.map((id, i) => { const m = A[id] || A.ie; return Object.assign({}, m, { t: m.R0 > 0 ? m.t0 : th[i] }); });
    const rTot = b.rsi + b.rse + layers.reduce((s, x) => s + x.t / 100 / x.lam, 0);
    return { el: el, b: b, layers: layers, ids: ids, th: th, sel: ST.sel[el], rTot: rTot, U: 1 / rTot };
  }
  function stRender() {
    ST.all = stAll();
    const s = stState(), U = s.U;
    const zE = true; // i limiti verificati sono solo quelli della zona E (vedi sopra)
    const lim = ST.lim[ST.tipo][ST.el];
    const ok = U <= lim + 0.0005;
    const insI = s.layers.findIndex((x) => x.pat === 'ins');
    let hint;
    if (ok) hint = 'Rispetta il limite con un margine di ' + stF(lim - U, 2) + ' W/m²K.';
    else {
      const lamI = insI >= 0 ? s.layers[insI].lam : 0.035;
      const extra = Math.ceil(((1 / lim - 1 / U) * lamI * 100) - 1e-9);
      hint = 'Supera il limite di ' + stF(U - lim, 2) + ' W/m²K. ' + (insI >= 0 ? 'Servono circa ' + extra + ' cm di isolante in più.' : 'Manca uno strato isolante: ne servirebbero circa ' + extra + ' cm (con λ 0,035).');
    }
    setText('sSub', 'Quanto isola un elemento: trasmittanza U e limite di legge.');
    $('sEl').innerHTML = Object.keys(ST.base).map((k) => '<button type="button" data-el="' + k + '" class="' + (k === ST.el ? 'on' : '') + '">' + k + '</button>').join('');
    $('sTipo').innerHTML = ST.tipi.map((t) => '<button type="button" data-tp="' + t[0] + '" class="' + (t[0] === ST.tipo ? 'on' : '') + '">' + t[1] + '<small>' + t[2] + '</small></button>').join('');
    $('sRes').className = ok ? 'ok' : 'no';
    $('sRes').innerHTML = '<div class="sU"><b>' + stF(U, 2) + '</b><span>W/m²K</span><em>' + (ok ? 'Rispettato' : 'Da migliorare') + '</em></div>' +
      '<div class="sL">Limite · zona E<b>' + stF(lim, 2) + '</b> · R totale ' + stF(s.rTot, 2) + ' m²K/W</div><p>' + hint + '</p>' +
      '<p class="sNota">I limiti qui sono quelli della zona E (gli unici verificati). Per le altre zone non sono ancora inseriti.</p>';
    const totCm = s.layers.reduce((a, x) => a + x.t, 0);
    $('sLayHead').textContent = 'Strati · da ' + s.b.lato[0].toLowerCase() + ' a ' + s.b.lato[1].toLowerCase() + ' · ' + (Number.isInteger(totCm) ? totCm : stF(totCm, 1)) + ' cm';
    $('sLay').innerHTML = s.layers.map((x, i) => {
      const on = i === s.sel;
      const flag = x.fl ? '<small class="amb">' + escHtml(x.fl) + '</small>' : (x.f === 'X' || x.f === 'U') ? '<small class="amb">' + ST.src[x.f] + '</small>' : '';
      const fx = x.R0 > 0;
      const det = '<div class="sDet"><span>λ ' + stF(x.lam, x.lam < 0.1 ? 3 : 2) + ' W/mK</span><span>ρ ' + Math.round(x.r) + ' kg/m³</span><span>μ ' + (x.m >= 100000 ? 'barriera' : stF(x.m, Number.isInteger(x.m) ? 0 : 1)) + '</span></div>' +
        (on ? '<div class="sAct">' + (fx ? '<span class="sFix">Spessore fisso: ' + stF(x.t0, 1) + ' cm</span>' : '<div class="sTh"><button type="button" data-th="-1" aria-label="Meno">−</button><input type="text" inputmode="decimal" value="' + String(x.t).replace('.', ',') + '" aria-label="Spessore in cm"><span>cm</span><button type="button" data-th="1" aria-label="Più">+</button></div>') +
          '<button type="button" data-a="cambia">Cambia materiale</button>' + (s.layers.length > 1 ? '<button type="button" data-a="togli">Togli strato</button>' : '') + '</div>' : '');
      return '<div class="sRow' + (on ? ' on' : '') + '" data-i="' + i + '"><div class="sTop">' + (on ? '<svg width="9" height="5" viewBox="0 0 12 6" aria-hidden="true"><path d="M0 6 A6 6 0 0 1 12 6 Z" fill="#FFC000"></path></svg>' : '') +
        '<span class="sN">' + (i + 1) + '</span><b>' + escHtml(x.n) + '</b><em>' + (x.t < 1 ? stF(x.t, 1) : String(Math.round(x.t * 10) / 10).replace('.', ',')) + ' cm</em></div>' + flag + (on ? det : '') + '</div>';
    }).join('');
    $('sAdd').hidden = false;
    setText('sCap', ST.cap ? 'Massimo 6 strati per questo elemento. Togline uno prima di aggiungerne altri.' : '');
    $('sCap').hidden = !ST.cap;
  }
  function stPickRender() {
    const A = ST.all, q = ST.pq.trim().toLowerCase();
    const groups = [];
    Object.keys(A).forEach((id) => { if (groups.indexOf(A[id].g) < 0) groups.push(A[id].g); });
    const gOrder = ['Base'].concat(groups.filter((g) => g !== 'Base' && g !== 'Miei'), groups.indexOf('Miei') >= 0 ? ['Miei'] : []);
    if (gOrder.indexOf(ST.pg) < 0) ST.pg = gOrder[0];
    $('sPickGr').innerHTML = gOrder.map((g) => '<button type="button" data-g="' + escHtml(g) + '" class="' + (g === ST.pg && !q ? 'on' : '') + '">' + (g === 'Base' ? 'Usati finora' : escHtml(g)) + '</button>').join('');
    const items = Object.keys(A).map((id) => A[id]).filter((m) => q ? m.n.toLowerCase().indexOf(q) >= 0 : m.g === ST.pg);
    $('sPickList').innerHTML = items.length ? items.map((m) => '<button type="button" class="stRow" data-id="' + escHtml(m.id) + '"><b>' + escHtml(m.n) + '</b><span>λ ' + stF(m.lam, m.lam < 0.1 ? 3 : 2) + ' · ρ ' + Math.round(m.r) + (m.R0 > 0 ? ' · spessore fisso ' + stF(m.t0, 1) + ' cm' : '') + '</span>' + (m.fl || m.f === 'X' ? '<small class="amb">da riscontrare</small>' : '') + '</button>').join('') : '<p class="phNone">Nessun materiale trovato.</p>';
  }
  function stOpen() {
    navPush('strat');
    ST.pk = null; ST.cap = false;
    stRender();
    setText('sBackTx', NAV_NOMI[navPrev('strat')]);
    $('strat').hidden = false; $('strat').scrollTop = 0;
  }
  function stSave() {
    const s = stState();
    let arr = [];
    try { arr = JSON.parse(localStorage.getItem('orientis.stratigrafie') || '[]'); } catch (e) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    const u = stF(s.U, 2);
    arr.push({ id: 's' + Date.now().toString(36), n: s.el + ' · ' + u + ' W/m²K', el: s.el, tipo: ST.tipo, ids: s.ids.slice(), th: s.layers.map((x) => x.t), strati: s.layers.map((x) => x.n), u: u, d: new Date().toISOString().slice(0, 10) });
    let ok = true;
    try { localStorage.setItem('orientis.stratigrafie', JSON.stringify(arr)); } catch (e) { ok = false; }
    toast(ok ? 'Stratigrafia salvata in questo browser.' : 'Non riesco a salvare in questo browser.', 2800);
  }
  function stSetTh(v) {
    const s = stState();
    if (!isFinite(v)) return;
    ST.th[ST.el][s.sel] = Math.round(Math.max(0.1, Math.min(60, v)) * 10) / 10;
    stRender();
  }
  $('sBack').addEventListener('click', () => { haptic(); navGo(navPrev('strat')); });
  $('sEl').addEventListener('click', (e) => { const b = e.target.closest('[data-el]'); if (!b) return; ST.el = b.dataset.el; ST.cap = false; stRender(); });
  $('sTipo').addEventListener('click', (e) => { const b = e.target.closest('[data-tp]'); if (!b) return; ST.tipo = b.dataset.tp; stRender(); });
  $('sLay').addEventListener('click', (e) => {
    const row = e.target.closest('.sRow'); if (!row) return;
    const i = +row.dataset.i, s = stState();
    const th = e.target.closest('[data-th]');
    if (th) {
      const v0 = s.th[s.sel], d = +th.dataset.th;
      const step = d < 0 ? (v0 <= 1 ? 0.1 : v0 <= 5 ? 0.5 : 1) : (v0 < 1 ? 0.1 : v0 < 5 ? 0.5 : 1);
      stSetTh(v0 + d * step); return;
    }
    const a = e.target.closest('[data-a]');
    if (a && a.dataset.a === 'cambia') { ST.pk = s.sel; ST.pg = s.layers[s.sel].g; ST.pq = ''; $('sPickQ').value = ''; stPickRender(); $('sPick').hidden = false; return; }
    if (a && a.dataset.a === 'togli') {
      if (s.ids.length < 2) return;
      ST.mat[ST.el].splice(s.sel, 1); ST.th[ST.el].splice(s.sel, 1);
      ST.sel[ST.el] = Math.min(s.sel, ST.mat[ST.el].length - 1); ST.cap = false; stRender(); return;
    }
    if (e.target.closest('input')) return;
    ST.sel[ST.el] = i; stRender();
  });
  $('sLay').addEventListener('change', (e) => { if (e.target.matches('.sTh input')) stSetTh(parseFloat(String(e.target.value).replace(',', '.'))); });
  $('sAdd').addEventListener('click', () => {
    if (ST.mat[ST.el].length >= 6) { ST.cap = true; stRender(); return; }
    ST.cap = false; ST.pk = -1; ST.pg = 'Isolanti'; ST.pq = ''; $('sPickQ').value = ''; stPickRender(); $('sPick').hidden = false;
  });
  $('sPickX').addEventListener('click', () => { $('sPick').hidden = true; ST.pk = null; });
  $('sPickQ').addEventListener('input', (e) => { ST.pq = e.target.value; stPickRender(); });
  $('sPickGr').addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; ST.pg = b.dataset.g; ST.pq = ''; $('sPickQ').value = ''; stPickRender(); });
  $('sPickList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]'); if (!b || ST.pk === null) return;
    const m = ST.all[b.dataset.id], el = ST.el, s = stState();
    const t = m.R0 > 0 ? m.t0 : (ST.pk === -1 ? 5 : s.th[ST.pk]);
    if (ST.pk === -1) { const at = s.sel + 1; ST.mat[el].splice(at, 0, m.id); ST.th[el].splice(at, 0, t); ST.sel[el] = at; }
    else { ST.mat[el][ST.pk] = m.id; ST.th[el][ST.pk] = t; }
    $('sPick').hidden = true; ST.pk = null; stRender();
  });
  $('sSave').addEventListener('click', () => { haptic(); stSave(); });
