/* Orientis – v73: costo della stratigrafia dal Prezzario Campania 2026 (legami in dati/legami-costi.js).
   Ogni strato prende la voce del suo materiale; gli isolanti cambiano voce secondo la posizione (parete a cappotto o in intercapedine,
   copertura, solaio). Spessore che non c'è nel prezzario: quello subito superiore. Voci a m³ × spessore, a m²/cm × cm.
   «Manda al computo» aggiunge le voci al computo sommario dei Costi, con le quantità per la superficie scritta. */
'use strict';

  ST.co = { A: '', posa: null, ov: {}, off: {}, sent: '' };
  const SK_RE = /(?:spessore|sp\.?|altezza totale|atezza totale)\s*(?:di\s*)?(\d+(?:[.,]\d+)?)\s*(cm|mm)/i;
  const SK_FAM = {};
  const skE = (x) => escHtml(String(x == null ? '' : x));
  const skNum = (x) => { const v = parseFloat(String(x).replace(',', '.')); return isFinite(v) && v > 0 ? v : 0; };
  function skFam(f) {
    if (!SK_FAM[f]) SK_FAM[f] = CS.D.voci.filter((v) => v[0].lastIndexOf(f + '.', 0) === 0 && /^(mq|mc|mq\/cm|mq∕cm)$/.test(v[3]));
    return SK_FAM[f];
  }
  const skFamOf = (c) => c.slice(0, c.lastIndexOf('.'));
  function skTh(v) { const m = v[1].match(SK_RE); if (!m) return null; const n = parseFloat(m[1].replace(',', '.')); return m[2].toLowerCase() === 'mm' ? n / 10 : n; }
  function skK(v, t) { return v[3] === 'mc' ? t / 100 : /^mq(\/|∕)cm$/.test(v[3]) ? t : 1; }

  // posizione per gli isolanti: P parete in intercapedine, K parete a cappotto, C copertura, S solaio o controterra
  function skPosaDef(s) {
    const i = s.layers.findIndex((x) => x.pat === 'ins');
    return i >= 0 && i <= 1 ? 'K' : 'P';
  }
  function skPos(s) {
    if (s.el === 'Parete') return ST.co.posa || skPosaDef(s);
    return s.el === 'Copertura' ? 'C' : 'S';
  }
  // regola del materiale (per i materiali «Miei» vale quella del materiale da cui sono partiti)
  function skSpec(x, pos) {
    const id = x.f === 'U' ? x.b : x.id, L = window.ORI_COSTI.M[id];
    if (!L) return { L: null, sp: null, id: id };
    const r = L.r;
    const sp = !r ? null : (r.f || r.c) ? r : (r[pos] || r['*'] || null);
    return { L: L, sp: sp, id: id, nE: L.nE && L.nE[pos] };
  }
  // voci e quantità per m² di uno strato
  function skLayer(s, i, pos) {
    const x = s.layers[i], t = x.t, key = s.el + '|' + i + '|' + x.id;
    const R = skSpec(x, pos);
    let sp = R.sp, note = [];
    // sopra il cappotto: finitura al posto dell'intonaco a tre strati
    if (s.el === 'Parete' && i === 0 && sp && sp.c === 'E16.020.030.B' && s.layers[1]) {
      const nx = skSpec(s.layers[1], pos).sp;
      if (nx && nx.f && nx.f.lastIndexOf('E10.040', 0) === 0) { sp = window.ORI_COSTI.FIN_CAP; note.push('Sopra il cappotto: finitura, perché la rasatura è già nella voce del cappotto.'); }
    }
    if (R.L && R.L.n) note.push(R.L.n);
    if (R.nE) note.push(R.nE);
    if (x.f === 'U') note.push('Materiale tuo: voce del materiale da cui l’hai creato.');
    let def = null, fam = null, ext = [];
    const fc = (n) => String(n).replace('.', ',');
    if (sp && sp.f) {
      fam = sp.f;
      const vs = skFam(fam).filter((v) => skTh(v) !== null).sort((a, b) => skTh(a) - skTh(b));
      const ok = vs.find((v) => skTh(v) >= t - 1e-6);
      if (ok) { def = ok[0]; if (Math.abs(skTh(ok) - t) > 1e-6) note.push('Spessore ' + stF(t, Number.isInteger(t) ? 0 : 1) + ' cm: nel prezzario c’è ' + fc(skTh(ok)) + ' cm, preso quello subito superiore.'); }
      else if (vs.length) {
        // più spesso della voce più grossa: due (o più) voci, la più grossa e poi quella subito superiore al resto (scelta di Filippo, 17/12)
        const big = vs[vs.length - 1], parts = [];
        let rest = t;
        for (let g = 0; g < 4 && rest > 1e-6; g++) {
          const o = vs.find((v) => skTh(v) >= rest - 1e-6) || big;
          const p = Math.min(rest, skTh(o));
          parts.push({ v: o, p: p });
          rest -= skTh(o);
        }
        def = parts[0].v[0];
        ext = parts.slice(1).map((q) => q);
        parts[0].p = Math.min(parts[0].p, skTh(parts[0].v));
        note.push('Spessore ' + stF(t, Number.isInteger(t) ? 0 : 1) + ' cm: il prezzario arriva a ' + fc(skTh(big)) + ' cm. Uso più voci: ' + parts.map((q) => fc(skTh(q.v))).join(' + ') + ' cm' + (parts.reduce((a, q) => a + skTh(q.v), 0) - t > 1e-6 ? ' (l’ultima è la subito superiore al resto, da riscontrare)' : '') + '. Se hai un prezzo migliore, cambia voce qui sotto.');
        sp = { f: sp.f, piu: sp.piu, oltre: sp.oltre, _parts: parts };
      }
    } else if (sp && sp.c) { def = sp.c; fam = skFamOf(sp.c); }
    const ov = ST.co.ov[key];
    const c = ov !== undefined ? ov : def;
    const v = c ? csV(c) : null;
    const lines = [];
    if (v) {
      if (c === def && sp && sp._parts) sp._parts.forEach((q) => lines.push({ c: q.v[0], k: skK(q.v, q.p) }));
      else lines.push({ c: c, k: skK(v, t) });
      if (c === def && sp && sp.piu) sp.piu.forEach((p) => { const pv = csV(p); if (pv) lines.push({ c: p, k: skK(pv, t) }); });
      // intonaco interno sotto un solaio o una copertura: compenso per soffitti
      if (c === 'E16.020.030.B' && c === def && (s.el === 'Solaio' || s.el === 'Copertura') && i === s.layers.length - 1 && csV('E16.020.030.E')) { lines.push({ c: 'E16.020.030.E', k: 1 }); note.push('Sul soffitto: aggiunto il compenso per soffitti.'); }
      if (c === def && sp && sp.oltre && t > sp.oltre[1] + 1e-6) lines.push({ c: sp.oltre[0], k: Math.ceil(t - sp.oltre[1] - 1e-6) });
    }
    const eu = lines.reduce((a, l) => a + csV(l.c)[4] * l.k, 0);
    return { x: x, key: key, q: R.L ? R.L.q : 'no', fam: fam, def: def, c: c, v: v, lines: lines, eu: eu, note: note, on: !!v && !ST.co.off[key],
      no: !R.L ? 'Nessuna voce collegata.' : R.L.q === 'no' ? (R.L.n || 'Nessuna voce adatta nel prezzario.') : !sp ? 'Nessuna voce per questa posizione.' : (sp.f && !def && ov === undefined) ? 'Più spesso delle voci del prezzario: scegli tu la voce qui sotto.' : '' };
  }
  function skAdd(K, A) {
    const add = {};
    K.rows.forEach((r) => { if (r.on) r.lines.forEach((l) => { add[l.c] = (add[l.c] || 0) + l.k * A; }); });
    return add;
  }
  const skSig = (K, A) => JSON.stringify(skAdd(K, A));
  function skWhy(K, A) {
    const n = K.rows.filter((r) => r.on).length;
    return !n ? 'Nessuno strato con una voce.' : !A ? 'Scrivi la superficie per mandarlo al computo.' : ST.co.sent === skSig(K, A) ? 'Già mandato al computo. Se cambi strati, voci o superficie, puoi mandarlo di nuovo.' : '';
  }
  function skCalc(s) {
    const pos = skPos(s), rows = s.layers.map((x, i) => skLayer(s, i, pos));
    const eu = rows.reduce((a, r) => a + (r.on ? r.eu : 0), 0);
    return { pos: pos, rows: rows, eu: eu };
  }

  function stCosti(s) {
    const el = $('sCo'); if (!el) return;
    if (!CS.D) {
      if (!CS.busy && !CS.err) csLoad();
      el.innerHTML = '<h3>Quanto costa</h3><div class="sCard"><p class="sNota">' + (CS.err ? skE(CS.err) : 'Carico il prezzario (circa 400 kB)…') + '</p>' +
        (CS.err ? '<button type="button" class="sBtn" data-sk="retry">Riprova</button>' : '') + '</div>';
      return;
    }
    const K = skCalc(s), A = skNum(ST.co.A);
    let h = '<h3>Quanto costa</h3><div class="sCard skCard">';
    h += '<p class="sNota">Una voce del Prezzario Regione Campania 2026 per ogni strato. Prezzi IVA esclusa, con spese generali e utile. Tocca la voce per cambiarla.</p>';
    if (s.el === 'Parete') {
      h += '<div class="skPosa"><span>L’isolante è</span><div class="sg3" style="--n:2" role="group">' + [['K', 'A cappotto'], ['P', 'In intercapedine o a pannelli']].map((p) =>
        '<button type="button" data-skp="' + p[0] + '"' + (K.pos === p[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><span>' + p[1] + '</span></button>').join('') + '</div></div>';
    }
    h += K.rows.map((r) => {
      const opts = r.fam ? skFam(r.fam) : [];
      const sel = r.fam ? '<select data-skv="' + skE(r.key) + '" aria-label="Voce per ' + skE(r.x.n) + '"><option value=""' + (r.c ? '' : ' selected') + '>Nessuna voce</option>' +
        opts.map((v) => '<option value="' + skE(v[0]) + '"' + (v[0] === r.c ? ' selected' : '') + '>' + skE(v[0] + ' · ' + (v[1] || v[2]).slice(0, 70) + ' · ' + csEu(v[4]) + '/' + csU(v[3])) + '</option>').join('') + '</select>' : '';
      const det = r.lines.map((l) => { const v = csV(l.c); return skE(l.c) + ' ' + csEu(v[4]) + '/' + csU(v[3]) + (l.k !== 1 ? ' × ' + csN(l.k, l.k < 1 ? 3 : 2) + (v[3] === 'mc' ? ' m' : ' cm') : ''); }).join(' + ');
      return '<div class="skRw' + (r.on ? '' : ' off') + '"><label class="skTop"><input type="checkbox" data-sko="' + skE(r.key) + '"' + (r.on ? ' checked' : '') + (r.v ? '' : ' disabled') + '>' +
        '<b>' + skE(r.x.n) + ' · ' + stF(r.x.t, Number.isInteger(r.x.t) ? 0 : 1) + ' cm</b><em>' + (r.v ? csEu(r.eu) + '/m²' : '—') + '</em></label>' +
        (r.v ? '<span class="skDet">' + det + (r.q === 'vic' ? ' · <i class="amb">voce vicina, da guardare</i>' : '') + '</span>' : '<span class="skDet">' + skE(r.no || 'Nessuna voce.') + '</span>') +
        sel + r.note.map((n) => '<small class="sNota">' + skE(n) + '</small>').join('') + '</div>';
    }).join('');
    h += '<div class="skTot"><span>Costo per m²</span><b>' + csEu(K.eu) + '</b></div>';
    h += '<label class="skA">Superficie<span><input type="text" inputmode="decimal" id="skA" value="' + skE(ST.co.A) + '" placeholder="0"> m²</span></label>';
    h += '<div class="skTot" id="skTotA"' + (A ? '' : ' hidden') + '><span>Costo per ' + csN(A, Number.isInteger(A) ? 0 : 2) + ' m²</span><b>' + csEu(K.eu * A) + '</b></div>';
    const n = K.rows.filter((r) => r.on).length;
    const why = skWhy(K, A);
    h += '<p class="psWhy" id="skWhy"' + (why ? '' : ' hidden') + '>' + why + '</p>';
    h += '<button type="button" class="sBtn" id="skGo" data-sk="go"' + (why ? ' disabled' : '') + '>Manda al computo · ' + n + ' strat' + (n === 1 ? 'o' : 'i') + '</button>';
    if (ST.co.sent) h += '<button type="button" class="sBtn" data-sk="open">Apri il computo ›</button>';
    h += '<p class="sNota">Legami tra materiali e voci: proposta approvata il 10/12/2026. Le voci «vicine» sono da guardare: il prezzario non ha il materiale esatto.</p></div>';
    psPaint(el, h);
  }
  // dopo il caricamento del prezzario, aggiorna la Stratigrafia se è aperta
  function skAfter() { if (!$('strat').hidden) stRender(); }

  function skSend() {
    const s = stState(), K = skCalc(s), A = skNum(ST.co.A);
    if (!A) return;
    if (ST.co.sent === skSig(K, A)) return;
    const add = skAdd(K, A);
    let nuove = 0, somm = 0;
    Object.keys(add).forEach((c) => {
      const q = Math.round(add[c] * 1000) / 1000, ex = CS.righe.find((r) => r.c === c);
      if (ex) { ex.q = Math.round(((ex.q > 0 ? ex.q : 0) + q) * 1000) / 1000; somm++; } else { CS.righe.push({ c: c, q: q }); nuove++; }
    });
    csBozza();
    ST.co.sent = skSig(K, A);
    toast(nuove + ' voc' + (nuove === 1 ? 'e aggiunta' : 'i aggiunte') + ' al computo' + (somm ? ', ' + somm + ' sommat' + (somm === 1 ? 'a' : 'e') + ' a quelle che c’erano' : '') + '.', 2800);
    stCosti(s);
  }

  $('sCo').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.skp) { haptic(); ST.co.posa = d.skp; ST.co.ov = {}; stCosti(stState()); return; }
    if (d.sk === 'retry') { haptic(); CS.err = ''; csLoad(); stCosti(stState()); return; }
    if (d.sk === 'go') { haptic(); skSend(); return; }
    if (d.sk === 'open') { haptic(); csOpen('c'); }
  });
  $('sCo').addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.skv !== undefined) { ST.co.ov[t.dataset.skv] = t.value; ST.co.off[t.dataset.skv] = false; stCosti(stState()); return; }
    if (t.dataset.sko !== undefined) { ST.co.off[t.dataset.sko] = !t.checked; stCosti(stState()); }
  });
  // superficie: aggiorna solo il totale e il tasto, senza ridisegnare
  $('sCo').addEventListener('input', (e) => {
    if (e.target.id !== 'skA') return;
    ST.co.A = e.target.value;
    const s = stState(), K = skCalc(s), A = skNum(ST.co.A);
    const tA = $('skTotA');
    if (tA) { tA.hidden = !A; tA.innerHTML = '<span>Costo per ' + csN(A, Number.isInteger(A) ? 0 : 2) + ' m²</span><b>' + csEu(K.eu * A) + '</b>'; }
    const why = skWhy(K, A);
    const w = $('skWhy'), g = $('skGo');
    if (w) { w.hidden = !why; w.textContent = why; }
    if (g) g.disabled = !!why;
  });
