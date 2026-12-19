/* Orientis – v46: materiali «Miei» (crea e modifica) e pagina «Miei» dell'Archivio.
   Tutto resta nel browser: orientis.materiali, orientis.stratigrafie, orientis.impianti. */
'use strict';

  const MT = { i: null, id: null, base: null, pat: 'screed', del: false };
  function lsGet(k) { try { const a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function lsSet(k, a) { try { localStorage.setItem(k, JSON.stringify(a)); return true; } catch (e) { return false; } }
  const mtFld = (v, d) => String(Math.round(v * d) / d).replace('.', ',');
  const mtNum = (x) => { const v = parseFloat(String(x).replace(',', '.')); return isFinite(v) ? v : NaN; };

  function mtEdOpen(i) {
    const s = stState(), m = s.layers[i], own = m.f === 'U';
    MT.i = i; MT.id = own ? m.id : null; MT.base = own ? (m.b || m.id) : m.id; MT.pat = m.pat; MT.del = false;
    setText('sEdT', own ? 'Modifica materiale' : 'Duplica e modifica');
    setText('sEdFrom', own ? 'Materiale tuo. Le modifiche valgono per tutte le stratigrafie che lo usano.' : 'Parti dai valori di «' + m.n + '». Il nuovo materiale va nel gruppo «Miei»; l’originale non cambia.');
    const f = [['n', 'Nome', own ? m.n : m.n + ' (mio)', 'text'], ['lam', 'λ (W/mK)', mtFld(m.lam, 10000)], ['r', 'ρ (kg/m³)', mtFld(m.r, 10)], ['c', 'c (J/kgK)', mtFld(m.c, 10)], ['m', 'μ (o «barriera»)', m.m >= 100000 ? 'barriera' : mtFld(m.m, 100)]];
    $('sEdF').innerHTML = f.map((x) => '<label' + (x[0] === 'n' ? ' style="grid-column:1/-1"' : '') + '>' + x[1] + '<input type="text" inputmode="' + (x[3] ? 'text' : 'decimal') + '" data-f="' + x[0] + '" value="' + escHtml(x[2]) + '"></label>').join('');
    $('sEdErr').hidden = true;
    $('sEdDel').hidden = !own; $('sEdDel').textContent = 'Elimina';
    $('sEd').hidden = false; $('sEd').scrollTop = 0;
  }
  window.mtEdOpen = mtEdOpen;
  function mtVal(k) { const e = $('sEdF').querySelector('[data-f="' + k + '"]'); return e ? e.value : ''; }
  function mtSave() {
    const n = mtVal('n').trim(), lam = mtNum(mtVal('lam')), r = mtNum(mtVal('r')), c = mtNum(mtVal('c'));
    const mu = /^barriera$/i.test(mtVal('m').trim()) ? 100000 : mtNum(mtVal('m'));
    let err = '';
    if (!n) err = 'Scrivi un nome.';
    else if (!(lam > 0 && lam <= 400)) err = 'λ deve essere maggiore di zero.';
    else if (!(r > 0 && r <= 20000)) err = 'ρ deve essere maggiore di zero.';
    else if (!(c > 0 && c <= 10000)) err = 'c deve essere maggiore di zero.';
    else if (!(mu >= 1)) err = 'μ deve essere almeno 1 (oppure scrivi «barriera»).';
    if (err) { setText('sEdErr', err); $('sEdErr').hidden = false; return; }
    const arr = lsGet('orientis.materiali');
    const id = MT.id || 'u' + Date.now().toString(36);
    const item = { id: id, b: MT.base, n: n, lam: lam, r: r, c: c, m: mu, pat: MT.pat, f: 'U', fl: '' };
    const at = arr.findIndex((x) => x.id === id);
    if (at >= 0) arr[at] = item; else arr.push(item);
    if (!lsSet('orientis.materiali', arr)) { setText('sEdErr', 'Non riesco a salvare in questo browser.'); $('sEdErr').hidden = false; return; }
    ST.all = stAll();
    if (!MT.id && MT.i !== null) ST.mat[ST.el][MT.i] = id;
    $('sEd').hidden = true; stRender(); toast('Materiale salvato in «Miei».', 2200);
  }
  function mtDelete() {
    if (!MT.id) return;
    if (!MT.del) { MT.del = true; $('sEdDel').textContent = 'Tocca ancora per eliminare'; return; }
    const arr = lsGet('orientis.materiali').filter((x) => x.id !== MT.id);
    lsSet('orientis.materiali', arr);
    ST.all = stAll();
    const fb = MT.base && ST.all[MT.base] ? MT.base : 'ie';
    Object.keys(ST.mat).forEach((el) => { ST.mat[el] = ST.mat[el].map((x) => x === MT.id ? fb : x); });
    $('sEd').hidden = true; stRender(); toast('Materiale eliminato.', 2200);
  }
  $('sEdX').addEventListener('click', () => { $('sEd').hidden = true; });
  $('sEdSave').addEventListener('click', () => { haptic(); mtSave(); });
  $('sEdDel').addEventListener('click', mtDelete);

  /* ---------- pagina «Miei» ---------- */
  const MI = { arm: null };
  const MI_SEZ = [['orientis.stratigrafie', 'Stratigrafie', (x) => x.n || 'Stratigrafia', (x) => (x.strati || []).join(' · ') + (x.d ? ' · ' + x.d : '')],
    ['orientis.materiali', 'Materiali', (x) => x.n || 'Materiale', (x) => 'λ ' + mtFld(x.lam, 10000) + ' · ρ ' + mtFld(x.r, 10) + ' · μ ' + (x.m >= 100000 ? 'barriera' : mtFld(x.m, 100))],
    ['orientis.impianti', 'Impianti fotovoltaici', (x) => x.n || 'Impianto', (x) => [x.kwp ? String(x.kwp).replace('.', ',') + ' kWp' : '', x.prod ? x.prod + ' kWh/anno' : '', x.d || ''].filter(Boolean).join(' · ')]];
  function miRender() {
    let h = '', tot = 0;
    MI_SEZ.forEach((s, si) => {
      const arr = lsGet(s[0]); tot += arr.length;
      if (!arr.length) return;
      h += '<h3>' + s[1] + '</h3><div class="miBox">' + arr.map((x, i) => '<div class="miRow"><div class="miTx"><b>' + escHtml(String(s[2](x))) + '</b><span>' + escHtml(String(s[3](x))) + '</span></div>' +
        '<div class="miAct">' + (si === 0 ? '<button type="button" data-open="' + i + '">Apri</button>' : '') + '<button type="button" class="del" data-del="' + si + ':' + i + '">' + (MI.arm === si + ':' + i ? 'Tocca ancora' : 'Elimina') + '</button></div></div>').join('') + '</div>';
    });
    $('mList').innerHTML = tot ? h : '<p class="phNone">Non c’è ancora niente. Dalla Stratigrafia puoi salvare una stratigrafia o creare un materiale tuo.</p>';
  }
  function miOpen() { MI.arm = null; miRender(); $('miei').hidden = false; $('miei').scrollTop = 0; navPush('miei'); }
  function miClose() { $('miei').hidden = true; }
  $('galMiei').addEventListener('click', () => { haptic(); miOpen(); });
  $('mBack').addEventListener('click', () => { haptic(); miClose(); });
  $('mList').addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]');
    if (o) {
      const x = lsGet('orientis.stratigrafie')[+o.dataset.open];
      if (!x || !ST.base[x.el]) return;
      ST.all = stAll();
      ST.el = x.el; ST.tipo = x.tipo === 'A' ? 'A' : 'B'; ST.zona = 'ABCDEF'.indexOf(x.zona) >= 0 && x.zona ? x.zona : null; ST.sotto = x.sotto === 'ext' ? 'ext' : null; ST.tpOk = true; ST.gs = 'ris'; if (ST.co) ST.co = { A: x.co && x.co.A || '', posa: x.co && x.co.posa || null, ov: {}, off: {}, sent: '' };
      ST.mat[x.el] = (x.ids || []).filter((id) => ST.all[id]); ST.th[x.el] = (x.th || []).slice(0, ST.mat[x.el].length); ST.sel[x.el] = 0;
      if (!ST.mat[x.el].length) { delete ST.mat[x.el]; delete ST.th[x.el]; }
      miClose(); $('gal').hidden = true; navGo('strat'); return;
    }
    if (d) {
      if (MI.arm !== d.dataset.del) { MI.arm = d.dataset.del; miRender(); return; }
      const p = d.dataset.del.split(':'), s = MI_SEZ[+p[0]], arr = lsGet(s[0]);
      arr.splice(+p[1], 1); lsSet(s[0], arr); MI.arm = null; miRender();
    }
  });
