/* Orientis – v96: calcolo degli scarichi sul Disegno DXF (tappa 4 del progetto DXF e tratti).
   - Una rete (livello + tipo di linea, di solito tratteggiata) si segna «Scarico». Finisce in un simbolo associato a
     «Colonna di scarico» (i tratti sono diramazioni) o a «Uscita dello scarico» (i tratti sono collettori).
   - Ogni simbolo di apparecchio si associa una volta al suo tipo di scarico della UNI EN 12056-2 (chiave orientis.dxfBlocchiSc):
     non lo ricavo dall'adduzione perché un WC o una doccia hanno più tipi possibili.
   - Per ogni tratto: somma delle unità di scarico DU degli apparecchi a monte, Q = K·√ΣDU (almeno la DU più grande),
     diametro dalle tabelle già usate in Studio › Scarichi (stesso sistema e stesso K, condivisi).
   - Il diametro non cala andando verso valle (regola da riscontrare sulla norma).
   - Diramazioni: lunghezza e curve a 90° di ogni percorso fino alla colonna confrontate con i limiti della tabella.
   Valori da fonti secondarie (vedi Studio › Scarichi): da riscontrare sulla norma. */
'use strict';

  const SD = { blk: {} };
  try { const o = JSON.parse(localStorage.getItem('orientis.dxfBlocchiSc') || '{}'); if (o && typeof o === 'object' && !Array.isArray(o)) SD.blk = o; } catch (e) {}
  function sdSalvaBlk() { try { localStorage.setItem('orientis.dxfBlocchiSc', JSON.stringify(SD.blk)); } catch (e) { toast('Non riesco a salvare i simboli in questo browser.', 3000); } }
  // limiti numerici delle diramazioni, gli stessi scritti in SC_DIR e SC_DIRV (null = nessun limite)
  const SD_LIM = { n: { 0: { L: 4, c: 3 }, 1: { L: 10, c: 1 } }, v: { 0: { L: 10, c: null }, 1: { L: null, c: null } } };
  const sdApp = (k) => SC_APP.find((a) => a[0] === k);
  const sdNome = (k) => { const a = sdApp(k); return a ? a[1] : k; };
  const sdM = (v) => adN(v, 2) + ' m';

  /* ---------- calcolo di una rete di scarico (dopo caTopo) ---------- */
  function sdCalc(x) {
    x.sd = null;
    if (x.stop) return;
    const im = x.imp, col = x.src.k === 'col', sis = SC.sis, vv = col && im.v;
    const D = col ? (vv ? SC_DIRV : SC_DIR)[sis] : null, L = col ? null : scLin(im.i, im.h);
    if (col && !D) { x.err.push('Per il sistema ' + SC_SIS[sis][0] + ' la tabella delle diramazioni' + (vv ? ' ventilate' : '') + ' non è ancora in app: scegli il sistema I o II.'); return; }
    if (!col && !L) { x.err.push('Pendenza fuori dalla tabella dei collettori: scegli tra 0,5 e 5 cm/m.'); return; }
    const vietati = new Set();
    const conta = (apps) => {
      let sum = 0, max = 0, wc = 0; const nomi = new Map();
      apps.forEach((a) => {
        const r = sdApp(a.k); if (!r) return;
        const du = scDU(r);
        if (typeof du !== 'number') { vietati.add('«' + r[1] + '» (simbolo «' + a.b + '») ' + (du === 'x' ? 'non è ammesso' : 'non ha dati') + ' nel sistema ' + SC_SIS[sis][0]); return; }
        sum += du; max = Math.max(max, du); if (r[3]) wc++; nomi.set(r[1], (nomi.get(r[1]) || 0) + 1);
      });
      const qww = SC.k * Math.sqrt(sum);
      return { sum: sum, max: max, wc: wc, nomi: nomi, qww: qww, q: Math.max(qww, max) };
    };
    // dal più lontano alla fine della rete, così il diametro di valle conosce quelli di monte
    const ord = x.tr.slice().sort((p, q) => x.dep[q.u] - x.dep[p.u]);
    ord.forEach((t) => {
      const r = conta(t.apps); t.err = []; t.sd = r;
      if (!r.sum) { t.err.push('Nessun apparecchio a monte di questo tratto.'); return; }
      let row = null, dn0 = 0, cap = 0, v = null, vent = null;
      if (col) {
        row = D.t.find((y) => y[0] >= r.q - 1e-9 && !(y[2] === 'nowc' && r.wc > 0) && !(y[2] === 'wc2' && r.wc > 2) && !(y[2] === 'wc1' && r.wc > 1));
        if (!row) { t.err.push('Portata ' + scN(r.q, 2) + ' l/s oltre la tabella delle diramazioni ' + (vv ? 'ventilate' : 'senza ventilazione') + (r.wc ? ', con i vincoli sui WC' : '') + ': dividi gli apparecchi su più diramazioni' + (vv ? '.' : ' o segna la rete come ventilata.')); return; }
        dn0 = row[1];
      } else {
        const z = L.find((y) => y.q >= r.q - 1e-9);
        if (!z) { t.err.push('Portata ' + scN(r.q, 2) + ' l/s oltre la tabella dei collettori a questa pendenza (' + scN(L[L.length - 1].q, 1) + ' l/s con DN 300).'); return; }
        dn0 = z.dn;
      }
      const su = x.tr.filter((c) => c.u === t.d && c.sd && c.sd.dn).reduce((m, c) => Math.max(m, c.sd.dn), 0), dn = Math.max(dn0, su);
      if (col) {
        const rr = D.t.find((y) => y[1] === dn) || row; cap = rr[0]; vent = vv ? rr[3] : null;
      } else { const z = L.find((y) => y.dn === dn); cap = z.q; v = z.v; }
      Object.assign(r, { dn: dn, dn0: dn0, alza: dn > dn0, cap: cap, v: v, vent: vent, col: col });
    });
    if (vietati.size) x.err.push(Array.from(vietati).join('; ') + ': cambia il tipo di scarico del simbolo o il sistema.');
    // percorsi dagli apparecchi alla colonna: lunghezza e curve a 90° (le U contano come due)
    const per = [];
    x.tr.forEach((t) => {
      if (!t.fine || t.fine.k !== 'app' || !t.apps.length) return;
      let Lm = 0, c90 = 0, c = t; const vis = new Set();
      while (c && !vis.has(c)) { vis.add(c); Lm += c.a.L * DX.scala; c.a.curve.forEach((d) => { const k = DXFR.classe(d); if (k === 90) c90++; else if (k === 180) c90 += 2; }); c = c.su; }
      per.push({ b: t.fine.b, k: t.apps[0].k, L: Lm, c: c90 });
    });
    const tot = conta(x.app);
    x.sd = { tot: tot, per: per, lim: col ? SD_LIM[vv ? 'v' : 'n'][sis] : null, col: col, vv: vv, D: D };
    if (col && x.sd.lim) {
      const lim = x.sd.lim;
      per.forEach((p) => {
        if (lim.L !== null && p.L > lim.L + 0.005) x.err.push('Dal simbolo «' + p.b + '» alla colonna ci sono ' + sdM(p.L) + ' di tubo: ' + (vv ? 'ventilata' : 'senza ventilazione') + ', nel sistema ' + SC_SIS[sis][0] + ', al massimo ' + sdM(lim.L) + '. ' + (vv ? 'Avvicina la colonna.' : 'Segna la rete come ventilata o avvicina la colonna.'));
        if (lim.c !== null && p.c > lim.c) x.err.push('Dal simbolo «' + p.b + '» alla colonna ci sono ' + p.c + ' curve a 90°: senza ventilazione, nel sistema ' + SC_SIS[sis][0] + ', al massimo ' + lim.c + '.');
      });
    }
  }

  /* ---------- scheda del tratto ---------- */
  function sdScheda(r) {
    const a = r.a, x = r.x, s = a && a.sd;
    let h = '<p class="dxP"><b>Calcolo dello scarico</b> · ' + (x.src && x.src.k === 'usc' ? 'collettore' : 'diramazione') + '</p>';
    if (s && s.dn) {
      const nomi = Array.from(s.nomi.entries()).map((e) => (e[1] > 1 ? e[1] + ' × ' : '') + e[0]).join(', ');
      const R = [['A monte', psE(nomi)], ['Unità di scarico', scN(s.sum, 1) + ' DU' + (s.wc ? '\n' + s.wc + ' WC' : '')],
        ['Portata', scN(s.q, 2) + ' l/s' + (s.q > s.qww + 1e-9 ? '\n(la DU più grande: K·√ΣDU fa ' + scN(s.qww, 2) + ')' : '\nK·√ΣDU con K ' + scN(SC.k, 1))],
        ['Tubo', scDN(s.dn) + (s.alza ? '\n(per la portata basterebbe DN ' + s.dn0 + ')' : '')],
        ['Porta fino a', scN(s.cap, 2) + ' l/s' + (s.v !== null ? '\nvelocità circa ' + scN(s.v, 1) + ' m/s' : '')]];
      if (s.vent) R.push(['Ventilazione', 'DN ' + s.vent]);
      h += '<dl class="dxKv">' + R.map((q) => '<dt>' + q[0] + '</dt><dd>' + q[1] + '</dd>').join('') + '</dl>';
      if (s.alza) h += '<p class="dxP">Il diametro non scende andando verso valle: ho tenuto quello del tratto a monte (regola da riscontrare sulla norma).</p>';
      if (s.col && !x.sd.vv && s.wc && s.dn < 100) h += '<p class="dxP">Con un WC su una diramazione senza ventilazione sotto DN 100: nessun altro apparecchio può essere collegato entro 1 m sopra il raccordo a un sistema ventilato.</p>';
    }
    if (r.ok) h += '<p class="dxP ok">Calcolato in automatico. Se cambi il disegno, i dati o i simboli, il calcolo si rifà da solo.</p>';
    else h += '<div class="dxP av"><b>Calcolo incompleto</b><ul class="caUl">' + r.err.map((m) => '<li>' + psE(m) + '</li>').join('') + '</ul></div>';
    return h;
  }

  /* ---------- pezzi della scheda «Calcolo» ---------- */
  function sdRete(i, k, im, x) {
    let h = '';
    if (!x || !x.src) return h + '<p class="dxP">Lo scarico finisce in una colonna o in un’uscita: associa quel simbolo qui sotto, in «Simboli del disegno».</p>' + sdErr(x);
    const col = x.src.k === 'col';
    h += '<p class="dxP">Finisce ' + (col ? 'nella <b>colonna</b> («' + psE(x.src.b) + '»): i tratti sono diramazioni.' : 'nell’<b>uscita</b> («' + psE(x.src.b) + '»): i tratti sono collettori.') + '</p>';
    if (col) h += '<button type="button" role="switch" class="caSw" data-sdv="' + i + '" aria-checked="' + !!im.v + '"><span>Diramazioni ventilate<small>Con un tubo che porta aria: portano più acqua e hanno limiti più larghi</small></span><u aria-hidden="true"></u></button>';
    else h += '<div class="caSt">' + adPst('data-sdi="' + i + '"', scN(im.i, 1) + ' cm/m', 'Pendenza', '1 cm/m = 1%. La tabella va da 0,5 a 5', im.i <= 0.5, im.i >= 5) + '</div>' +
      '<div class="dxSc caR2">' + [[0.5, 'Riempito al 50%'], [0.7, 'Riempito al 70%']].map((b) => '<button type="button" data-sdh="' + i + '" data-v="' + b[0] + '"' + (im.h === b[0] ? ' class="on"' : '') + ' aria-pressed="' + (im.h === b[0]) + '">' + b[1] + '</button>').join('') + '</div>';
    const s = x.sd;
    if (s && s.tot.sum) {
      h += '<p class="dxP">' + (col ? 'Verso la colonna' : 'Verso l’uscita') + ': <b>' + scN(s.tot.sum, 1) + ' DU</b>, portata <b>' + scN(s.tot.q, 2) + ' l/s</b>.' + (col ? ' La colonna si calcola in Studio › Scarichi, con i piani che la usano.' : '') + '</p>';
      if (col && s.lim && s.per.length) {
        const pL = s.per.reduce((m, p) => (p.L > m.L ? p : m)), pC = s.per.reduce((m, p) => (p.c > m.c ? p : m));
        h += '<p class="dxP">Percorso più lungo: ' + sdM(pL.L) + ' (da «' + psE(pL.b) + '»)' + (s.lim.L !== null ? ', limite ' + sdM(s.lim.L) : ', nessun limite') + '. Più curve a 90°: ' + pC.c + (s.lim.c !== null ? ', limite ' + s.lim.c : ', nessun limite') + '.</p>';
      }
      if (col && s.D) { const p = s.D.lim.find((l) => /^Pendenza/.test(l[0])), dz = s.D.lim.find((l) => /^Dislivello/.test(l[0])); h += '<p class="dxP">Da controllare tu, perché la pianta non lo dice: pendenza minima ' + p[1] + '; ' + dz[0].toLowerCase() + ' ' + dz[1] + '.</p>'; }
    }
    h += sdErr(x);
    if (x) { x.av.forEach((m) => { h += '<p class="dxP">' + psE(m) + '</p>'; }); const nt = TR.lista.filter((t) => t.key === k), nc = nt.filter((t) => { const r = CA.tt.get(t.id); return r && r.ok; }).length; h += '<p class="dxP">Tratti calcolati: <b>' + nc + ' di ' + nt.length + '</b>.</p>'; }
    return h;
  }
  const sdErr = (x) => (x && x.err.length ? '<div class="dxP av"><ul class="caUl">' + x.err.map((m) => '<li>' + psE(m) + '</li>').join('') + '</ul></div>' : '');
  function sdSimboli(nomiB, B) {
    const L = nomiB.filter((n) => !caAdn(CA.blk[n] || ''));
    let h = '<p class="psSub caSub">Scarico di ogni simbolo</p>';
    if (!L.length) return h + '<p class="dxP">Nessun simbolo di apparecchio nel disegno.</p>';
    return h + '<p class="dxP">Che scarico ha ogni apparecchio (UNI EN 12056-2)? Lo ricordo per tutti i disegni. Le DU sono quelle del sistema ' + SC_SIS[SC.sis][0] + '.</p><div class="caBl">' + L.map((n) => {
      const v = SD.blk[n] || '';
      return '<label><span><b>' + psE(n) + '</b><small>' + (CA.blk[n] && CA.blk[n] !== 'no' ? psE(caNome(CA.blk[n])) + ' nell’adduzione' : (B.get(n) > 1 ? B.get(n) + ' nel disegno' : '1 nel disegno')) + '</small></span><select data-sdb="' + psE(n) + '" aria-label="Scarico del simbolo ' + psE(n) + '">' +
        '<option value=""' + (v ? '' : ' selected') + '>Scegli…</option><option value="no"' + (v === 'no' ? ' selected' : '') + '>Non scarica</option>' +
        SC_APP.map((a) => { const du = scDU(a), ok = typeof du === 'number'; return '<option value="' + a[0] + '"' + (v === a[0] ? ' selected' : '') + (ok || v === a[0] ? '' : ' disabled') + '>' + a[1] + (ok ? ' · ' + scN(du, 1) + ' DU' : ' · non nel sistema ' + SC_SIS[SC.sis][0]) + '</option>'; }).join('') + '</select></label>';
    }).join('') + '</div>';
  }
  function sdComuni() {
    return '<p class="psSub caSub">Dati comuni per gli scarichi</p><div class="caBl">' +
      '<label><span><b>Sistema</b><small>UNI EN 12056-2</small></span><select id="sdSis">' + SC_SIS.map((s, i) => '<option value="' + i + '"' + (SC.sis === i ? ' selected' : '') + '>Sistema ' + s[0] + (i === 0 ? ' (il normale in Italia)' : '') + '</option>').join('') + '</select></label>' +
      '<label><span><b>Uso</b><small>Coefficiente K</small></span><select id="sdK">' + SC_K.map((k) => '<option value="' + k[0] + '"' + (SC.k === k[0] ? ' selected' : '') + '>' + k[1] + ' · K ' + scN(k[0], 1) + '</option>').join('') + '</select></label></div>' +
      '<p class="dxP">Sono gli stessi di Studio › Scarichi: se li cambi qui, cambiano anche lì.</p>' +
      psCos('sdcome', 'Come calcolo gli scarichi', '<p>Parto dalla colonna (o dall’uscita) e seguo i tubi fino agli apparecchi. Per ogni tratto sommo le <b>unità di scarico</b> (DU) degli apparecchi a monte e calcolo la portata Q = K · √ΣDU; se una DU da sola è più grande, uso quella.</p>' +
        '<p>Se la rete finisce in una colonna, ogni tratto è una <b>diramazione</b>: il diametro è il primo della tabella che porta Q, con i vincoli sui WC. Poi confronto lunghezza e curve a 90° di ogni percorso fino alla colonna con i limiti della tabella. Se finisce in un’uscita, ogni tratto è un <b>collettore</b>: il diametro viene dalla tabella con la pendenza e il riempimento scelti (parte da DN 100).</p>' +
        '<p>Il diametro non scende mai andando verso valle. La colonna non la calcolo qui, perché servono i piani: ti do la portata del piano.</p>') +
      psCos('sdfon', 'Da dove vengono i numeri degli scarichi', '<p>DU, K e tabelle di diramazioni e collettori: le stesse di Studio › Scarichi (UNI EN 12056-2 come riportata dalla presentazione per l’Ordine degli Ingegneri di Napoli e dai manuali HT3 e SML). Da <b>riscontrare sulla norma</b>.</p>' +
        '<p>Regole mie, da riscontrare: il diametro non cala verso valle; nei percorsi conto le curve dentro i tratti (le U valgono due curve a 90°) ma non i cambi di direzione dentro le T e non tolgo la curva di raccordo all’apparecchio, quindi conto per eccesso; le curve a 45° non le conto.</p>');
  }

  /* ---------- comandi ---------- */
  $('dxf').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.sdv !== undefined) { const k = CA.keys[+d.sdv]; if (!k) return; caSetImp(k, { v: caImp(k).v ? 0 : 1 }); caDopo(); const q = $('dxfCa').querySelector('[data-sdv="' + d.sdv + '"]'); if (q) q.focus({ preventScroll: true }); return; }
    if (d.sdh !== undefined) { const k = CA.keys[+d.sdh]; if (!k) return; caSetImp(k, { h: +d.v }); caDopo(); return; }
    if (d.sdi !== undefined && d.ppd) {
      const k = CA.keys[+d.sdi]; if (!k) return;
      caSetImp(k, { i: Math.max(0.5, Math.min(5, caImp(k).i + 0.5 * d.ppd)) }); caDopo();
      const q = $('dxfCa').querySelector('[data-sdi="' + d.sdi + '"][data-ppd="' + d.ppd + '"]'); if (q && !q.disabled) q.focus({ preventScroll: true });
    }
  });
  $('dxf').addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.sdb !== undefined) { if (t.value) SD.blk[t.dataset.sdb] = t.value; else delete SD.blk[t.dataset.sdb]; sdSalvaBlk(); caDopo(); return; }
    if (t.id === 'sdSis') { SC.sis = +t.value; scSave(); caDopo(); return; }
    if (t.id === 'sdK') { SC.k = +t.value; scSave(); caDopo(); }
  });
