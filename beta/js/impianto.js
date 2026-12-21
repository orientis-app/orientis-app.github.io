/* Orientis – v46: «Obbligo rinnovabili» e «Costruzione dell'impianto» fotovoltaico (schema unifilare e schede).
   Dati in dati/impianto.js (window.ORI_FV), dalle tavole del canvas. Pagine di consultazione e predimensionamento: non sostituiscono il progettista. */
'use strict';

  const OB = { caso: 3, pub: false, sup: 120 };
  const FV = { sel: 'inv', bat: false, edit: null };
  const fvN = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
  const TGL = { ok: ['Verificato', 'ok'], part: ['In parte', 'am'], no: ['Da verificare', 'na'] };
  function pgRows(list) {
    return '<div class="sCard">' + list.map((w) => '<div class="pgW"><em class="sTg ' + (w.st === 'ap' ? 'ok' : w.st === 'cond' ? 'no' : 'na') + '">' + escHtml(w.tag) + '</em><div><b>' + escHtml(w.v) + '</b><span>' + escHtml(w.n) + '</span></div></div>').join('') + '</div>';
  }
  /* v70: passo passo (js/passi.js): che intervento → pubblico o no → superficie in pianta → cosa chiede la legge.
     Nel modo guidato intervento e «pubblico» si scelgono sempre (nessuna risposta già data) e la superficie parte vuota. */
  Object.assign(OB, { sup: 0, gs: 'caso', cOk: false, pOk: false });
  function obCasoHtml(g) {
    const D = ORI_FV;
    return (g ? '<div class="gdOpts">' + D.CASI.map((o, i) => psOpt('data-caso="' + i + '"', escHtml(o.t), escHtml(o.s), OB.cOk && i === OB.caso)).join('') + '</div>'
      : '<div class="pgSel">' + D.CASI.map((o, i) => '<button type="button" data-caso="' + i + '" class="' + (i === OB.caso ? 'on' : '') + '"><b>' + escHtml(o.t) + '</b><span>' + escHtml(o.s) + '</span></button>').join('') + '</div>') +
      '<p class="sNota">Riqualificazione fino al 25% dell’involucro o sola sostituzione del generatore: l’Allegato III non si applica.</p>';
  }
  function obSupHtml() {
    return '<div class="sCard"><div class="pgSup"><button type="button" data-sup="-10" aria-label="Meno 10 metri quadrati">−</button><span><input type="text" inputmode="numeric" id="obSup" value="' + (OB.sup || '') + '" placeholder="0" aria-label="Superficie in pianta"> m²</span><button type="button" data-sup="10" aria-label="Più 10 metri quadrati">+</button></div>' +
      '<p class="sNota">È la superficie al livello del terreno: la proiezione a terra della sagoma. Cortili e pertinenze non si contano.</p></div>';
  }
  function obRisHtml() {
    const D = ORI_FV, c = D.CASI[OB.caso], plus = OB.pub ? 5 : 0;
    const P = c.k * OB.sup * (OB.pub ? 1.1 : 1);
    return '<div class="sCard"><p class="sNota">Quota dei consumi da coprire con fonti rinnovabili. Le due quote vanno rispettate insieme.</p>' +
      '<div class="sKv"><span>Acqua calda sanitaria</span><b>' + (c.acs === null ? 'non prevista' : (c.acs + plus) + '%') + '</b></div><div class="sKv"><span>' + escHtml(c.totN) + '</span><b>' + (c.tot + plus) + '%</b></div>' +
      (OB.sup ? '<div class="pgBig"><span>Potenza elettrica minima</span><b>' + fvN(P) + ' <small>kW</small></b><span>' + c.kT + ' × ' + OB.sup + ' m²' + (OB.pub ? ' × 1,1' : '') + ' = ' + fvN(P) + ' kW</span></div>' +
        '<p class="sNota">Potenza = k × superficie in pianta. k vale 0,05 per gli edifici nuovi e 0,025 per quelli esistenti. Con il fotovoltaico sono circa ' + Math.ceil(P / 0.43 - 1e-9) + ' moduli da 430 W.</p>'
        : '<p class="sNota">Scrivi la superficie in pianta per avere la potenza minima.</p>') + '</div>';
  }
  function obNoteHtml() {
    return '<p class="sNota"><b>Fonte.</b> D.Lgs. 199/2021, Allegato III, come modificato dal D.Lgs. 9/1/2026 n. 5 (GU n. 15 del 20/1/2026), letto il 16/11/2026. I casi sono quelli del DM 26/6/2015 aggiornato dal DM 28/10/2025 (Allegato 1, par. 1.3 e 1.4).</p>' +
      '<p class="sNota"><b>Data del 3 agosto 2026.</b> Viene da calcolo e da prassi: nel decreto non è scritta.</p>' +
      '<p class="sNota"><b>Formula.</b> Nella Gazzetta del 2026 la formula non è stampata. Il decreto 5/2026 non la modifica, quindi vale quella del 2021: «potenza = k × superficie» (Gazzetta n. 285 del 30/11/2021, pag. 77, letta in automatico e non a vista). I valori di k sono verificati sulla Gazzetta del 2026.</p>' +
      '<p class="sNota"><b>Potenza.</b> Il punto sulla potenza non distingue tra i casi: qui è applicato a tutti.</p>' +
      '<p class="sNota"><b>Non verificato.</b> Linee guida del CTI, norme regionali della Campania, requisiti tecnici degli impianti.</p>' +
      '<p class="sNota"><b>Avvertenza.</b> Non sostituisce il parere del progettista.</p>';
  }
  const OB_STEPS = ['caso', 'pub', 'sup', 'ris'];
  function obOk(st) {
    if (st === 'caso') return [OB.cOk, 'Scegli che intervento è.'];
    if (st === 'pub') return [OB.pOk, 'Rispondi sì o no.'];
    if (st === 'sup') return [OB.sup > 0, 'Scrivi quanto misura l’edificio in pianta.'];
    return [true, ''];
  }
  function obbRender() {
    const D = ORI_FV, c = D.CASI[OB.caso];
    let h;
    if (PS.esp) {
      h = psModo() + '<h3>Domanda 1 · Che intervento è?</h3>' + obCasoHtml(false) +
        '<h3>Domanda 2 · È un edificio pubblico?</h3><div class="sCard"><label class="pgTg"><span><b>Edificio pubblico</b><small>Quote più alte di 5 punti, potenza più alta del 10%</small></span><input type="checkbox" id="obPub"' + (OB.pub ? ' checked' : '') + '></label></div>' +
        '<h3>Domanda 3 · Quanto misura l’edificio in pianta?</h3>' + obSupHtml() +
        '<h3>Cosa chiede la legge · ' + escHtml(c.chip + (OB.pub ? ' · pubblico' : '')) + '</h3>' + obRisHtml() +
        '<h3>Perché l’impianto valga</h3>' + pgRows(D.posa2) + '<h3>Esoneri, deroghe e pratica</h3>' + pgRows(D.vie) +
        '<h3>Note</h3><div class="sCard">' + obNoteHtml() + '</div>';
      psPaint($('obbBody'), h);
      return;
    }
    if (OB_STEPS.indexOf(OB.gs) < 0) OB.gs = 'caso';
    const st = OB.gs, i = OB_STEPS.indexOf(st);
    h = psModo() + psTop(i + 1, OB_STEPS.length, st === 'caso' ? '' : c.chip);
    h += psElenco({ key: 'obb', L: OB_STEPS, lab: { caso: 'Tipo di intervento', pub: 'Edificio pubblico', sup: 'Superficie in pianta', ris: 'Risultato' }, ok: obOk, cur: st });
    if (st === 'caso') {
      h += psQ('Che intervento è?', 'La legge chiede le rinnovabili solo per alcuni interventi. Scegli il tuo.') + obCasoHtml(true) +
        psCos('gd', 'Non so che caso è', 'La Guida all’intervento te lo dice con qualche domanda.<button type="button" class="sBtn" data-oga="1">Apri la Guida all’intervento ›</button>');
    } else if (st === 'pub') {
      h += psQ('È un edificio pubblico?', 'Per gli edifici pubblici la legge chiede di più.') +
        '<div class="gdOpts">' + psOpt('data-obp="1"', 'Sì, è pubblico', 'Quote più alte di 5 punti e potenza più alta del 10%', OB.pOk && OB.pub) + psOpt('data-obp="0"', 'No, è privato', 'Valgono le quote normali', OB.pOk && !OB.pub) + '</div>';
    } else if (st === 'sup') {
      h += psQ('Quanto misura l’edificio in pianta?', 'Serve per la potenza minima dell’impianto. Scrivi i metri quadri, o usa + e −.') + obSupHtml() +
        psCos('sp', 'Come la misuro?', 'Immagina di guardare l’edificio dall’alto: conta l’area della sua impronta a terra. Non contare cortili, giardini e pertinenze.');
    } else {
      h += psQ('Ecco cosa chiede la legge', escHtml(c.chip + (OB.pub ? ' · edificio pubblico' : '') + ' · ' + OB.sup + ' m² in pianta')) + obRisHtml() +
        '<p class="psSub">Perché l’impianto valga</p>' + pgRows(D.posa2) + '<p class="psSub">Esoneri, deroghe e pratica</p>' + pgRows(D.vie) +
        '<details class="psCos" data-k="fo"><summary>Da dove vengono i numeri</summary><div>' + obNoteHtml() + '</div></details>' +
        '<button type="button" class="sBtn" data-ofv="1">Dimensiona l’impianto fotovoltaico ›</button>';
    }
    const o = obOk(st);
    h += psNav({ back: i > 0, next: o[0], why: o[1], nextTx: st === 'ris' ? 'Rifai le domande' : 'Avanti' });
    psPaint($('obbBody'), h);
  }
  /* ---------- v56 (fase 4b): Fotovoltaico, una pagina sola e guidata ----------
     Tetto → Moduli → Inverter e stringhe → Controlli → Produzione (PVGIS) → Schema unifilare → Posa e titolo.
     Moduli e inverter sono esempi presi dalle schede dei produttori (dati/fv-esempi.js): l'app controlla che siano compatibili. */
  const FX = FV_ESEMPI;
  Object.assign(FV, { sel: 'mod', mod: 'ja-440', inv: 'sma-sb', tg: 4, fasi: 1, cfg: [{ n: 7, s: 1 }, { n: 7, s: 1 }], ang: 30, asp: 0, sup: 40, tMin: -10, pv: null, pvBusy: false, pvErr: '' });
  const fvMod = () => FX.moduli.find((x) => x.id === FV.mod) || FX.moduli[0];
  const fvInv = () => FX.inverter.find((x) => x.id === FV.inv) || FX.inverter[0];
  const fvTg = () => { const i = fvInv(); return i.taglie[Math.min(FV.tg, i.taglie.length - 1)]; };
  const fvK = (x, d) => String(Math.round(x * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).replace('.', ',');
  const FV_DIR = [[0, 'Sud'], [-45, 'Sud-Est'], [45, 'Sud-Ovest'], [-90, 'Est'], [90, 'Ovest']];
  // v114: il tetto dal disegno. fvTT() = tetto con falde; fvCap1() = moduli che stanno sulla falda usata (una falda, legata al disegno)
  const fvTT = () => (FV.tetto && FV.tetto.falde && FV.tetto.falde.length && window.ttInfo ? FV.tetto : null);
  const fvPiu = () => !!(fvTT() && window.ttPiu && ttPiu());
  function fvCap1() { const T = fvTT(); return T && !fvPiu() && window.ttLegato && ttLegato() ? ttInfo(T.scelta).cap : null; }
  // moduli per falda con più falde: [{i, info, n (moduli messi), k (ingressi)}]
  function fvPerFalda() {
    const T = fvTT(), inv = fvInv(), out = T.falde.map((f, i) => ({ i: i, info: ttInfo(i), n: 0, k: [] }));
    for (let k = 0; k < inv.n; k++) { const c = FV.cfg[k]; if (!c || !c.s || !c.n) continue; const o = out[ttFaldaDi(k)]; o.n += c.n * c.s; o.k.push(k); }
    return out;
  }
  function fvPvDesc(kwp, dirN) {
    if (!fvPiu()) return fvK(kwp, 2) + ' kWp, ' + FV.ang + '° verso ' + escHtml(dirN);
    const pf = fvPerFalda().filter((x) => x.n);
    return fvK(kwp, 2) + ' kWp su ' + pf.length + (pf.length === 1 ? ' falda' : ' falde') + ' (' + pf.map((x) => 'falda ' + (x.i + 1) + ': ' + x.n + ' moduli, ' + x.info.ang + '° verso ' + fvDirTx(x.info.asp)).join('; ') + '), una richiesta a PVGIS per falda';
  }
  // firma di quello che PVGIS ha calcolato con più falde
  const fvPvKey = () => fvPiu() ? fvPerFalda().filter((x) => x.n).map((x) => x.i + ':' + x.n + ':' + x.info.ang + ':' + x.info.asp).join('|') : '';
  function fvTot() { const inv = fvInv(); let t = 0; for (let k = 0; k < inv.n; k++) t += FV.cfg[k].n * FV.cfg[k].s; return t; }
  // controlli di compatibilità: esito per ogni ingresso MPPT e per l'impianto intero
  function fvChecks() {
    const m = fvMod(), inv = fvInv(), tg = fvTg(), R = { tMin: FV.tMin };
    const out = [], used = [];
    for (let k = 0; k < inv.n; k++) {
      const c = FV.cfg[k]; if (!c.s || !c.n) continue;
      used.push(k);
      const v = fvVerifica(m, inv, tg, c.n, c.s, R, k);
      v.checks.forEach((x) => out.push({ lv: x.ok ? 'ok' : x.avviso ? 'warn' : 'err', t: 'Ingresso ' + (k + 1) + ': ' + x.t, d: x.k === 'spm' ? x.v + ' di ' + x.lim : fvK(x.v, 1) + (/^i/.test(x.k) ? ' A' : ' V') + ' · limite ' + fvK(x.lim, 1) + (/^i/.test(x.k) ? ' A' : ' V'), k: k }));
    }
    const tot = fvTot(), kwp = tot * m.p / 1000, r = tot ? fvDcAc(m, tot, tg) : 0;
    out.push({ lv: !tot ? 'err' : r < FX.regole.dcacMin || r > FX.regole.dcacMax ? 'warn' : 'ok', t: 'Rapporto tra moduli e inverter tra 70% e 120%', d: Math.round(r * 100) + '% (' + fvK(kwp, 2) + ' kWp su ' + fvK(tg.pac / 1000, 1) + ' kW)' });
    out.push({ lv: kwp * 1000 <= tg.pdc ? 'ok' : 'err', t: 'Potenza dei moduli entro il massimo consigliato dal produttore', d: fvK(kwp, 2) + ' kWp · massimo ' + fvK(tg.pdc / 1000, 1) + ' kWp' });
    const area = tot * m.dim[0] * m.dim[1] / 1e6, cap1 = fvCap1();
    if (fvPiu()) fvPerFalda().forEach((x) => { if (x.n) out.push({ lv: x.n <= x.info.cap ? 'ok' : 'err', t: 'I moduli stanno sulla falda ' + (x.i + 1), d: x.n + ' moduli (ingresso ' + x.k.map((k) => k + 1).join(' e ') + ') · ne stanno ' + x.info.cap + ' (posa dal disegno)' }); });
    else if (cap1 !== null) out.push({ lv: tot <= cap1 ? 'ok' : 'err', t: 'I moduli stanno sul tetto', d: tot + ' moduli · sulla falda ne stanno ' + cap1 + ' (posa dal disegno)' });
    else out.push({ lv: area <= FV.sup ? 'ok' : 'err', t: 'I moduli stanno sul tetto', d: fvK(area, 1) + ' m² di moduli su ' + fvK(FV.sup, 0) + ' m² disponibili' });
    if (inv.fasi === 1) out.push({ lv: tg.pac <= 6000 ? 'ok' : 'err', t: 'Inverter monofase entro 6 kW', d: fvK(tg.pac / 1000, 1) + ' kW' });
    if (FV.bat) out.push({ lv: inv.bat ? 'ok' : 'err', t: 'Inverter adatto alla batteria', d: inv.bat ? 'sì: ' + inv.bat : 'no: questo modello non ha l’ingresso batteria, serve un inverter ibrido o uno per la sola batteria' });
    if (used.length > 1 && !fvPiu()) out.push({ lv: 'info', t: 'Due ingressi: puoi usarli per due falde diverse', d: 'ogni ingresso ha il suo MPPT; sullo stesso ingresso le stringhe devono avere stessi moduli, stesso numero e stessa esposizione' });
    return out;
  }
  // configurazione proposta: la più vicina al 110% di potenza, che stia sul tetto
  function fvProponi() {
    const m = fvMod(), inv = fvInv(), tg = fvTg(), R = { tMin: FV.tMin };
    const rg = fvRangeSerie(m, inv, tg, R);
    if (rg.nMin > rg.nMax) return false;
    if (fvPiu()) return fvProponiPiu(m, inv, tg, R, rg);
    const cap1 = fvCap1(), maxTot = cap1 !== null ? cap1 : Math.floor(FV.sup / (m.dim[0] * m.dim[1] / 1e6));
    let best = null;
    for (let used = 1; used <= inv.n; used++) for (let n = rg.nMin; n <= rg.nMax; n++) for (let s = 1; s <= inv.spm; s++) {
      const cfg = []; for (let k = 0; k < inv.n; k++) cfg.push(k < used ? { n: n, s: s } : { n: n, s: 0 });
      let ok = true; for (let k = 0; k < used; k++) if (!fvVerifica(m, inv, tg, n, s, R, k).ok) ok = false;
      const tot = n * s * used; if (!ok || tot > maxTot || tot * m.p > tg.pdc) continue;
      const r = tot * m.p / tg.pac; if (r < FX.regole.dcacMin || r > FX.regole.dcacMax) continue;
      const sc = Math.abs(r - 1.1) + (used > 1 ? 0 : 0.02);
      if (!best || sc < best.sc) best = { sc: sc, cfg: cfg };
    }
    if (!best) return false;
    FV.cfg = best.cfg.concat([{ n: 7, s: 0 }, { n: 7, s: 0 }]).slice(0, 2); return true;
  }
  function fvStepHtml() {
    const ch = fvChecks(), err = ch.some((x) => x.lv === 'err'), warn = ch.some((x) => x.lv === 'warn');
    const st = [['t', 'Tetto'], ['m', 'Moduli'], ['i', 'Inverter'], ['c', err ? 'Controlli ✗' : warn ? 'Controlli !' : 'Controlli ✓'], ['p', 'Produzione'], ['k', 'Cavi'], ['s', 'Schema'], ['e', 'Costi'], ['n', 'Norme']];
    return '<div class="fvStep" role="navigation" aria-label="Passi">' + st.map((x, i) => '<button type="button" data-fs="' + x[0] + '"' + (x[0] === 'c' ? ' class="' + (err ? 'err' : warn ? 'warn' : 'ok') + '"' : '') + '><i>' + (i + 1) + '</i>' + x[1] + '</button>').join('') + '</div>';
  }
  const fvNum = (key, v, unit, lab) => '<div class="fvNum"><span>' + lab + '</span><div><button type="button" data-fn="' + key + '" data-d="-1" aria-label="Meno">−</button><b>' + v + (unit ? ' ' + unit : '') + '</b><button type="button" data-fn="' + key + '" data-d="1" aria-label="Più">+</button></div></div>';
  const fvEx = (url) => '<p class="fvEx">Esempio dalla scheda del produttore: prima del progetto controlla la scheda aggiornata. <a href="' + url + '" target="_blank" rel="noopener">Scheda ›</a></p>';
  function fviRender() {
    if (!PS.esp) { fvGuide(); return; }
    $('fvPj').classList.remove('gdOff');
    const D = ORI_FV, m = fvMod(), inv = fvInv(), tg = fvTg(), ch = fvChecks(), tot = fvTot(), kwp = tot * m.p / 1000;
    const rg = fvRangeSerie(m, inv, tg, { tMin: FV.tMin });
    const dirN = (FV_DIR.find((x) => x[0] === FV.asp) || [0, FV.asp + '°'])[1];
    let h = psModo() + fvStepHtml() +
      '<div class="sCard fvSum"><div class="sKv"><span>Impianto</span><b>' + fvK(kwp, 2) + ' kWp · ' + tot + ' moduli</b></div><div class="sKv"><span>Inverter</span><b>' + escHtml(tg.m) + '</b></div><div class="sKv"><span>Tetto</span><b>' + FV.ang + '° verso ' + escHtml(dirN) + '</b></div></div>';
    // 1. tetto
    h += '<h3 id="fs-t">1 · Il tetto</h3>' + (typeof fvTtHtml === 'function' ? fvTtHtml() : '') + '<div class="sCard"><p class="sNota">Inclinazione e orientamento della falda. Se li hai misurati in Energia, li ritrovi qui.</p>' +
      fvNum('ang', FV.ang, '°', 'Inclinazione') +
      '<div class="fvChips">' + FV_DIR.map((x) => '<button type="button" data-fa="' + x[0] + '"' + (x[0] === FV.asp ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</div>' +
      fvNum('sup', FV.sup, 'm²', 'Superficie utile per i moduli') +
      '<div class="fvChoice"><span>Temperatura minima del luogo</span><div class="fvChips">' + [-10, -15, -20].map((t) => '<button type="button" data-ft="' + t + '"' + (t === FV.tMin ? ' class="on"' : '') + '>' + String(t).replace('-', '−') + ' °C</button>').join('') + '</div></div>' +
      '<p class="sNota">−10 °C è il valore usato di solito nelle relazioni tecniche; in montagna o in zone fredde scegli una temperatura più bassa: le stringhe saranno più corte.</p></div>';
    // 2. moduli
    h += '<h3 id="fs-m">2 · I moduli</h3><div class="fvOpts">' + FX.moduli.map((x) => '<button type="button" data-fm="' + x.id + '" class="fvOpt' + (x.id === m.id ? ' on' : '') + '"><b>' + escHtml(x.marca) + ' ' + x.p + ' Wp</b><span>' + escHtml(x.m) + '</span><span>' + x.dim[0] + ' × ' + x.dim[1] + ' mm · Voc ' + fvK(x.voc, 2) + ' V · Isc ' + fvK(x.isc, 2) + ' A</span></button>').join('') + '</div>' +
      (m.nota ? '<p class="sNota">' + escHtml(m.nota) + '</p>' : '') + fvEx(m.fonte);
    // 3. inverter e stringhe
    const list = FX.inverter.filter((x) => x.fasi === FV.fasi);
    h += '<h3 id="fs-i">3 · Inverter e stringhe</h3><div class="sCard">' +
      '<div class="fvChips">' + [[1, 'Monofase'], [3, 'Trifase']].map((x) => '<button type="button" data-ff="' + x[0] + '"' + (x[0] === FV.fasi ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</div>' +
      '<div class="fvOpts">' + list.map((x) => '<button type="button" data-fi="' + x.id + '" class="fvOpt' + (x.id === inv.id ? ' on' : '') + '"><b>' + escHtml(x.marca) + '</b><span>' + escHtml(x.serie) + '</span><span>' + x.n + ' ingressi MPPT · ' + x.vmax + ' V max' + (x.bat ? ' · per batteria' : '') + '</span></button>').join('') + '</div>' +
      '<div class="cdT">Taglia</div><div class="fvChips">' + inv.taglie.map((x, i) => '<button type="button" data-fg="' + i + '"' + (x === tg ? ' class="on"' : '') + '>' + fvK(x.pac / 1000, 1) + ' kW</button>').join('') + '</div>' +
      (inv.nota ? '<p class="sNota">' + escHtml(inv.nota) + '</p>' : '') +
      '<div class="fvRg">Con questo modulo e ' + FV.tMin + ' °C: da <b>' + rg.nMin + '</b> a <b>' + rg.nMax + '</b> moduli in serie per stringa.</div>';
    for (let k = 0; k < inv.n; k++) {
      const c = FV.cfg[k];
      h += '<div class="fvIn"><div class="cdT">Ingresso ' + (k + 1) + (c.s ? '' : ' · non usato') + '</div>' +
        fvNum('n' + k, c.n, 'moduli', 'In serie') + fvNum('s' + k, c.s, c.s === 1 ? 'stringa' : 'stringhe', 'Stringhe in parallelo (max ' + inv.spm + ')') + fvFaldaChips(k) + '</div>';
    }
    h += '<div class="btRow"><button type="button" class="btP" id="fvAuto">Proponi una configurazione</button></div>' + fvEx(inv.fonte) + '</div>';
    // 4. controlli
    const ckH = fvCkHtml(ch, inv);
    h += '<h3 id="fs-c">4 · Controlli di compatibilità</h3><div class="sCard">' + ckH +
      '<p class="sNota">Regole: tensione a vuoto alla temperatura minima sotto i limiti di inverter e modulo; tensione di lavoro a ' + FX.regole.tMax + ' °C e a ' + String(FV.tMin).replace('-', '−') + ' °C dentro la finestra MPPT; correnti entro i limiti di ogni ingresso; potenza dei moduli tra il 70% e il 120% di quella dell’inverter. La tensione a caldo è stimata con il coefficiente di Pmax. <a href="' + FX.regole.fonte + '" target="_blank" rel="noopener">Esempio di relazione ›</a></p></div>';
    // 5. produzione
    h += '<h3 id="fs-p">5 · Produzione con PVGIS</h3><div class="sCard"><p class="sNota">' + fvPvDesc(kwp, dirN) + ', perdite di sistema 14%, nel punto del progetto.</p>' +
      '<div class="btRow"><button type="button" class="btP" id="fvPvgis"' + (FV.pvBusy || !tot ? ' disabled' : '') + '>' + (FV.pvBusy ? 'Chiedo a PVGIS…' : 'Calcola la produzione') + '</button></div>' +
      (FV.pvErr ? '<p class="pvErr">' + escHtml(FV.pvErr) + '</p>' : '') +
      (FV.pv ? '<div class="pvBig"><div><b>' + fmtInt(FV.pv.ey) + '</b><span>kWh all’anno</span></div><div><b>' + fmtInt(FV.pv.ey / FV.pv.kwp) + '</b><span>kWh per kWp</span></div></div>' +
        (Math.abs(FV.pv.kwp - kwp) > 0.01 ? '<p class="sNota">Calcolato per ' + fvK(FV.pv.kwp, 2) + ' kWp: ricalcola dopo le modifiche.</p>' : '') + fvValuta(kwp, tot) : '') +
      '<p class="sitSrc">PVGIS © Unione europea, JRC. <a href="https://re.jrc.ec.europa.eu/pvg_tools/it/" target="_blank" rel="noopener">Apri PVGIS ›</a></p></div>';
    // 6. cavi e protezioni (v106)
    const Rcv = fvCv();
    h += '<h3 id="fs-k">6 · Cavi e protezioni</h3>' + fvCvDomCavi(false) + '<div id="fvCvRc">' + (Rcv ? fvCvRisCavi(Rcv) : '') + '</div>' +
      '<p class="psSub">Protezioni</p>' + fvCvDomProt(false) + '<div id="fvCvRp">' + (Rcv ? fvCvRisProt(Rcv) : '') + '</div>';
    // 7. schema unifilare: in alto la catena, sotto il pannello del componente scelto
    const L = D.ALL.filter((x) => FV.bat || x.id !== 'bat'), sel = L.some((x) => x.id === FV.sel) ? FV.sel : 'mod';
    FV.sel = sel;
    h += '<h3 id="fs-s">7 · Schema unifilare</h3><div class="sCard"><p class="sNota">Tocca un componente: sotto compaiono i suoi dati e le scelte possibili.</p>' +
      '<label class="pgTg"><span><b>Con accumulo (batteria)</b><small>Aggiunge il componente; serve un inverter adatto</small></span><input type="checkbox" id="fvBat"' + (FV.bat ? ' checked' : '') + '></label>' +
      '<div class="fvChain">' + L.map((x, i) => (i ? '<span class="fvLk ' + (x.c === 'dc' || (L[i - 1] && L[i - 1].c === 'dc' && x.id === 'inv') ? 'dc' : 'ac') + '" aria-hidden="true"></span>' : '') + '<button type="button" data-n="' + x.id + '" class="fvNd' + (x.id === sel ? ' on' : '') + '"><i>' + (i + 1) + '</i>' + escHtml(x.t) + '</button>').join('') + '</div>' +
      '<p class="sLeg"><i class="b" style="border-top-color:#C8902A;border-top-style:solid;margin-left:0"></i>continua (DC) <i class="a" style="border-top-color:var(--acc);margin-left:8px"></i>alternata (AC)</p>' +
      '<div class="fvPanel" id="fvPanel">' + fvPanel(sel, L) + '</div></div>' + fvSchemaHtml();
    // 8. quanto costa (v110)
    h += '<h3 id="fs-e">8 · Quanto costa</h3>' + fvCoHtml();
    // 9. posa e titolo
    h += '<h3 id="fs-n">9 · Posa e titolo edilizio</h3><div class="sCard"><p class="sNota">Come vanno messi i moduli perché l’impianto valga per l’obbligo rinnovabili, e che pratica serve.</p>' + D.posa.map((r) => '<div class="sKv"><span>' + escHtml(r[0]) + '</span><b>' + escHtml(r[1]) + '</b></div>').join('') +
      '<p class="sNota"><b>Verificato.</b> Posa: D.Lgs. 199/2021, Allegato III, Sezione C (GU n. 15 del 20/1/2026). Titolo: D.Lgs. 190/2024, art. 7 e Allegato A, vigente al 16/11/2026: attività libera se l’impianto è integrato nella copertura con la stessa inclinazione, o a servizio di un edificio fuori dalla zona A. Per alcuni vincoli paesaggistici basta l’autorizzazione (art. 7, c. 4–6).</p>' +
      '<button type="button" class="sBtn" id="fvToObb">Quanta potenza chiede la legge</button></div>' +
      '<button type="button" class="sBtn pri" id="fvSave">' + (FV.edit ? 'Salva le modifiche' : 'Salva nel progetto') + '</button>' +
      '<p class="sNota">Moduli e inverter sono esempi presi dalle schede pubbliche dei produttori (raccolta del 9/12/2026); i marchi sono dei rispettivi proprietari. Fonti delle schede dei componenti lette il 16/11/2026: CEI 0-21 edizione 2026-07; TIME di ARERA (delibera 616/2023 come modificata dalla 325/2024); D.Lgs. 190/2024; quesiti del CEI sulla CEI 64-8:2024. Le voci «Da verificare» dipendono da norme non lette (CEI 64-8 sez. 712, CEI 82-25, CEI 81-10). Il progetto dell’impianto è sempre richiesto (DM 37/2008, art. 5) e questa pagina non lo sostituisce.</p>';
    const y = $('fvi').scrollTop;
    $('fviBody').innerHTML = h;
    $('fvi').scrollTop = y;
    pjEditBar('fvPj', 'orientis.impianti', FV.edit);
  }
  /* v105: schema unifilare disegnato (js/fv-schema.js): anteprima, PDF A3 e DXF */
  function fvSchemaDati() {
    const m = fvMod(), inv = fvInv(), tg = fvTg(), tot = fvTot(), kwp = tot * m.p / 1000;
    const ins = []; for (let k = 0; k < inv.n; k++) { const c = FV.cfg[k]; if (c.s && c.n) ins.push({ k: k, n: c.n, s: c.s, voc: fvVerifica(m, inv, tg, c.n, c.s, { tMin: FV.tMin }, k).voc }); }
    if (!ins.length) return null;
    const vocMax = Math.max(0, ...ins.map((x) => x.voc)), iscMax = Math.max(0, ...ins.map((x) => x.s * m.isc));
    const iac = inv.fasi === 1 ? tg.pac / 230 : tg.pac / (Math.sqrt(3) * 400), mt = [10, 16, 20, 25, 32, 40, 50, 63].find((a) => a >= iac) || 63;
    const h = pjHere(), luogo = [h.name && h.name !== 'Qui' && (!h.com || h.name !== h.com.n) ? h.name : '', h.com ? h.com.n + (h.com.p ? ' (' + h.com.p + ')' : '') : '', h.cat].filter(Boolean).join(' · ');
    const dirN = (FV_DIR.find((x) => x[0] === FV.asp) || [0, FV.asp + '°'])[1], P = FV.pv, okPv = P && Math.abs(P.kwp - kwp) <= 0.01 && (P.ang === undefined || (P.ang === FV.ang && P.asp === FV.asp)) && (P.key || '') === fvPvKey();
    const tettoTx = fvPiu() ? fvPerFalda().filter((x) => x.n).map((x) => 'falda ' + (x.i + 1) + ': ' + x.info.ang + '° verso ' + fvDirTx(x.info.asp) + ', ' + x.n + ' moduli (ingresso ' + x.k.map((k) => k + 1).join(' e ') + ')').join('; ') : FV.ang + '° verso ' + dirN + ' · ' + fvK(FV.sup, 0) + ' m² utili' + (fvCap1() !== null ? ' · ci stanno ' + fvCap1() + ' moduli (dal disegno)' : '');
    const fasi = inv.fasi === 1 ? 'monofase 230 V' : 'trifase 400 V', oggi = new Date();
    const R = fvCv(), cv = FV.cv, dcOk = R && R.dc.lOk && R.dc.i >= 0, acOk = R && R.ac.lOk && R.ac.j >= 0;
    return {
      kwpTx: fvK(kwp, 2), fasi: inv.fasi, bat: !!FV.bat, ins: ins, invNome: inv.marca + ' ' + tg.m, pacTx: fvK(tg.pac / 1000, 1),
      batTx: inv.bat ? inv.bat : 'inverter non adatto alla batteria', mt: R && R.ac.In ? R.ac.In : mt,
      cDc: dcOk ? 'H1Z2Z2-K 1×' + R.dc.s + ' mm²' : 'H1Z2Z2-K',
      cAc: acOk ? 'Linea AC: ' + R.ac.sigla + ' mm² · ' + fvKs(cv.lAc) + ' m · caduta ' + fvK(R.ac.dv, 1) + '%' : 'Linea AC: tipo e sezione dei cavi da riscontrare',
      m2: R ? R.m2 : null, icn: R ? 'Icn ≥ ' + R.icc + ' kA' : '', rcd: R && R.rcd ? 'tipo ' + R.rcd : '', t1: R && R.spdAc.t1, qsA: fvK(iscMax * 1.25, 1), qsV: Math.ceil(vocMax / 50) * 50,
      luogo: luogo || '—', committente: FV.cv.committente || '', progettista: FV.cv.progettista || '', data: String(oggi.getDate()).padStart(2, '0') + '/' + String(oggi.getMonth() + 1).padStart(2, '0') + '/' + oggi.getFullYear(),
      ver: ((document.querySelector('.ver') || {}).textContent || 'beta').split(' · ')[0],
      righe: [
        ['Moduli', tot + ' × ' + m.p + ' Wp · ' + m.marca + ' ' + m.m],
        ['Potenza di picco', fvK(kwp, 2) + ' kWp'],
        ['Stringhe', ins.map((x) => 'ingresso ' + (x.k + 1) + ': ' + x.s + ' × ' + x.n + ' moduli in serie').join('; ')],
        ['Tensione a vuoto max', fvK(vocMax, 0) + ' V a ' + FV.tMin + ' °C'],
        ['Corrente di cortoc.', ins.map((x) => 'ingresso ' + (x.k + 1) + ': ' + fvK(x.s * m.isc, 2) + ' A').join('; ')],
        ['Tetto', tettoTx],
        ['Inverter', inv.marca + ' ' + tg.m + ' · ' + fvK(tg.pac / 1000, 1) + ' kW · ' + fasi],
        ['Uscita AC', fvK(R ? R.ac.ib : iac, 1) + ' A; magnetotermico ' + (R && R.ac.In ? R.ac.In : mt) + ' A (taglia subito sopra)'],
        ['Sezionatore DC', 'almeno ' + fvK(iscMax * 1.25, 1) + ' A (1,25 × Isc) e ' + Math.ceil(vocMax / 50) * 50 + ' V'],
        ['Fusibili di stringa', R ? (R.fus.some((f) => f.serve) ? 'servono, gPV tra ' + fvK(R.fus[0].inMin, 1) + ' e ' + fvK(R.fus[0].inMax, 1) + ' A' : 'non servono (meno di 3 stringhe in parallelo o cavo sufficiente)') : 'da valutare'],
        ['Cavi DC', dcOk ? 'H1Z2Z2-K 1×' + R.dc.s + ' mm² · ' + fvKs(cv.lDc) + ' m · caduta ' + fvK(R.dc.dv, 1) + '%' : 'da calcolare (passo Cavi)'],
        ['Cavo AC', acOk ? R.ac.sigla + ' mm² · ' + fvKs(cv.lAc) + ' m · caduta ' + fvK(R.ac.dv, 1) + '%' : 'da calcolare (passo Cavi)'],
        ['Protezioni AC', R ? 'magnetotermico ' + (R.ac.In || '—') + ' A, Icn ≥ ' + R.icc + ' kA · differenziale ' + (R.rcd ? 'tipo ' + R.rcd : 'da scegliere') : '—'],
        ['Scaricatori', R ? 'DC tipo 2 ≥ ' + Math.ceil(R.spdDc.u) + ' V · AC tipo 2 Uc ≥ 253 V' + (R.spdAc.t1 ? ' + tipo 1 all’origine' : '') : '—'],
        ['Terra e misura', R ? (R.terra.cl2 === 'si' ? 'cornici in classe II non a terra' : R.terra.cl2 === 'no' ? 'cornici e strutture a terra' : 'classe dei moduli da riscontrare') + (R.terra.reMax ? ' · Re ≤ ' + fmtInt(R.terra.reMax) + ' Ω' : '') + ' · M2 ' + (R.m2 === 'si' ? 'sì, del distributore' : R.m2 === 'no' ? 'non richiesto' : 'da riscontrare') : '—'],
        ['Accumulo', FV.bat ? (inv.bat ? 'sì · ' + inv.bat : 'sì · inverter non adatto') : 'no'],
        ['Produzione', okPv ? fmtInt(P.ey) + ' kWh/anno (PVGIS, perdite 14%)' + (P.ideal ? ' · voto ' + String(Math.round(Math.min(1, P.ey / P.ideal.ey) * 100) / 10).replace('.', ',') + ' su 10' : '') : 'non calcolata']
      ],
      note: [
        'Moduli e inverter sono esempi dalle schede dei produttori (raccolta del 9/12/2026): prima del progetto controllare le schede aggiornate dei componenti scelti.',
        (dcOk && acOk ? 'Cavi calcolati dall’app su portata (1,25 × Isc lato DC; Ib ≤ In ≤ Iz lato AC) e caduta di tensione (limiti ' + cv.dvDc + '% DC e ' + cv.dvAc + '% AC), con portate da schede dei produttori (EN 50618; IEC 60364-5-52): da riscontrare con la CEI-UNEL 35024/1. ' : 'Da riscontrare in progetto: tipo e sezione dei cavi (passo Cavi non completato). ') +
          'Da riscontrare: curva degli interruttori e tenuta dei cavi al cortocircuito (I²t ≤ K²S²); Id del differenziale; terra ed equipotenzialità secondo CEI 64-8 sez. 712 e CEI 82-25 in vigore; protezione dai fulmini (CEI 81-10, non letta).',
        'Connessione secondo CEI 0-21: dispositivo generale (7.4.4) dell’utente; protezione di interfaccia integrata nell’inverter fino a 11,08 kW (8.2.2). Contatori a cura del distributore; M2 solo se una regola chiede di misurare la produzione (ARERA 595/2014, poi TIME: da riscontrare).'
      ]
    };
  }
  function fvSchemaHtml() {
    const d = fvSchemaDati();
    if (!d) return '<div class="sCard"><p class="sNota">Per disegnare lo schema servono le stringhe: torna al passo Stringhe.</p></div>';
    return '<div class="sCard fvSc"><div class="sHd"><div><b>Il disegno dello schema</b><span class="pgZ">A3 orizzontale · PDF e DXF</span></div></div>' +
      '<div class="fvScV' + (FV.scBig ? ' big' : '') + '" id="fvScV" role="button" tabindex="0" aria-label="Ingrandisci lo schema">' + FVS.svg(FVS.modello(d)) + '</div>' +
      '<div class="fvCp"><label>Committente<input type="text" id="fvScCom" maxlength="60" autocomplete="off" value="' + escHtml(FV.cv.committente || '') + '" placeholder="facoltativo"></label><label>Progettista<input type="text" id="fvScPro" maxlength="60" autocomplete="off" value="' + escHtml(FV.cv.progettista || '') + '" placeholder="facoltativo"></label></div>' +
      '<p class="sNota">' + (FV.scBig ? 'Scorri per leggerlo; tocca per rimpicciolire.' : 'Tocca il disegno per ingrandirlo.') + '</p>' +
      '<div class="btRow"><button type="button" class="btP" id="fvScPdf">Scarica PDF</button><button type="button" class="btO" id="fvScDxf">Scarica DXF</button></div>' +
      '<p class="sNota">Simboli secondo l’uso della CEI EN 60617. Valori dai dati dell’app; quelli senza fonte sono scritti «da riscontrare». Il DXF è in millimetri, con un livello per tipo (DC, AC, terra, quadri, testi, cartiglio). Committente e Progettista li scrivi qui sopra: compaiono nel cartiglio.</p></div>';
  }
  async function fvScScarica(tipo) {
    const d = fvSchemaDati(); if (!d) return;
    const el = FVS.modello(d), nome = 'Schema-unifilare-FV-' + d.kwpTx.replace(',', '-') + 'kWp.' + tipo;
    const dati = tipo === 'pdf' ? FVS.pdf(el, 'Schema unifilare impianto fotovoltaico ' + d.kwpTx + ' kWp') : FVS.dxf(el);
    const blob = new Blob([dati], { type: tipo === 'pdf' ? 'application/pdf' : 'application/dxf' });
    const file = typeof File === 'function' ? new File([blob], nome, { type: blob.type }) : null;
    const tel = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (tel && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: nome }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
    toast(nome + ' scaricato', 2200);
  }
  /* ---------- v106: cavi e protezioni (calcolo in js/fv-cavi.js) ----------
     Domande: lunghezze, posa, temperatura, cavi insieme, limiti di caduta; differenziale dalla scheda dell'inverter, parafulmine,
     potenza disponibile (trifase), valori facoltativi del distributore e della scheda. Ogni risultato ha la sua spiegazione. */
  const FV_CV0 = { lDc: 0, lAc: 0, posaDc: 'aff', tDc: 70, grDc: 0, posaAc: 'tubo', tAc: 30, grAc: 1, dvDc: 2, dvAc: 2, izMan: 0, iacMan: 0, cDc: 'no', cAc: 'no', tuDc: 0, wDc: 0, hDc: 0, tuAc: 0, wAc: 0, hAc: 0, lps: null, rcd: null, oltre33: false, iccMan: 0, cl2: null, idn: 0, m2: null, committente: '', progettista: '' };
  FV.cv = Object.assign({}, FV_CV0);
  const fvKs = (x) => String(x).replace('.', ',');
  function fvCv() {
    const m = fvMod(), inv = fvInv(), tg = fvTg(), ins = [];
    for (let k = 0; k < inv.n; k++) { const c = FV.cfg[k]; if (c.s && c.n) ins.push({ k: k, n: c.n, s: c.s, voc: fvVerifica(m, inv, tg, c.n, c.s, { tMin: FV.tMin }, k).voc }); }
    if (!ins.length) return null;
    return FVC.calcola({ m: m, ins: ins, fasi: inv.fasi, pac: tg.pac, cv: FV.cv, mtF: inv.mtF ? (inv.mtF[tg.m] || inv.mtF.all || null) : null, mtTipo: inv.mtTipo, rcdInv: inv.rcd || null });
  }
  const fvCvOkCavi = () => FV.cv.lDc > 0 && FV.cv.lAc > 0 && (FV.cv.posaAc !== 'man' || FV.cv.izMan > 0);
  const fvCvOkProt = () => !!FV.cv.rcd && !!FV.cv.lps && !!FV.cv.cl2 && !!FV.cv.m2;
  const fvTgS = (c, t) => '<span class="tg ' + c + '">' + t + '</span>';
  // una riga del risultato: titolo, valore, semaforo e, sotto, «Come l'ho calcolato»
  function fvCvRow(k, tit, val, tag, come) {
    return '<div class="cvR"><div class="cvH"><div><span>' + tit + '</span><b>' + val + '</b></div>' + tag + '</div>' +
      (come ? '<details class="psCos cvC" data-k="cv-' + k + '"><summary>Come l’ho calcolato</summary><div>' + come + '</div></details>' : '') + '</div>';
  }
  const fvChip = (attr, v, cur, tx) => '<button type="button" ' + attr + '="' + v + '"' + (String(v) === String(cur) ? ' class="on"' : '') + '>' + tx + '</button>';
  const fvCvIn = (id, v, ph, lab, un) => '<div class="cvIn"><label for="' + id + '">' + lab + '</label><span><input type="text" inputmode="decimal" id="' + id + '" value="' + (v > 0 ? fvKs(v) : '') + '" placeholder="' + ph + '"> ' + un + '</span></div>';
  const POSA_DC = [['aff', 'In tubo o fascetta, + e − insieme', 'due cavi a contatto'], ['sup', 'Su una superficie, distanziati', 'cavo singolo su superficie'], ['aria', 'In aria libera', 'cavo singolo in aria']];
  const POSA_AC = [['tubo', 'In tubo o canalina', 'cavo multipolare in tubo in aria'], ['aria', 'In aria o su passerella', 'cavo multipolare in aria'], ['man', 'Altro: scrivo io la portata', 'dalla tabella CEI-UNEL o dalla scheda del cavo']];
  // v116: i cavi passano in un tubo o in una canalina? (scelta e, se vuoi, la misura già scelta da catalogo)
  const FV_CONT = [['no', 'No: a vista o con le fascette'], ['tubo', 'In un tubo'], ['canale', 'In una canalina']];
  function fvCvDomCont(L, cv, guid) {
    const k = cv['c' + L], lab = L === 'Dc' ? 'dei moduli' : 'dall’inverter al quadro';
    let h = '<p class="cvQ">I cavi ' + lab + ' passano in un tubo o in una canalina?</p><div class="fvChips">' + FV_CONT.map((x) => fvChip('data-cv' + (L === 'Dc' ? 'cd' : 'ca'), x[0], k, x[1])).join('') + '</div>';
    if (k === 'tubo') h += '<div class="sCard">' + fvCvIn('fvTu' + L, cv['tu' + L], '0', 'Diametro interno del tubo scelto (facoltativo)', 'mm') + '<p class="sNota">Lo trovi sul catalogo del tubo. Se lo scrivi, controllo che basti; se no, ti dico quanto deve essere.</p></div>';
    if (k === 'canale') h += '<div class="sCard">' + fvCvIn('fvW' + L, cv['w' + L], '0', 'Canalina scelta: larghezza utile (facoltativo)', 'mm') + fvCvIn('fvH' + L, cv['h' + L], '0', 'Canalina scelta: altezza utile (facoltativo)', 'mm') + '<p class="sNota">Misure interne, dal catalogo. Se le scrivi, controllo che basti; se no, ti dico quanto deve essere.</p></div>';
    return h;
  }
  // domande sui cavi (passo «Cavi» e modo esperto)
  function fvCvDomCavi(guid) {
    const cv = FV.cv, nStr = FV.cfg.reduce((a, c, k) => a + (k < fvInv().n ? c.s : 0), 0), gr = cv.grDc > 0 ? cv.grDc : nStr;
    const opt = (attr, L, cur) => guid ? '<div class="gdOpts">' + L.map((x) => psOpt(attr + '="' + x[0] + '"', x[1], x[2], x[0] === cur)).join('') + '</div>' : '<div class="fvChips">' + L.map((x) => fvChip(attr, x[0], cur, x[1])).join('') + '</div>';
    const ttc = typeof ttCaviHtml === 'function' && fvTT();
    return '<p class="psSub">Lato continua (DC): dai moduli all’inverter</p>' + (ttc ? ttCaviHtml('dc') : '') + '<div class="sCard">' +
      fvCvIn('fvLdc', cv.lDc, '0', 'Lunghezza del percorso più lungo, solo andata', 'm') +
      '<p class="sNota">Dal modulo più lontano all’inverter. Il calcolo conta da solo l’andata e il ritorno (+ e −).</p></div>' +
      '<p class="cvQ">Dove passano i cavi dei moduli?</p>' + opt('data-cvpd', POSA_DC, cv.posaDc) +
      fvCvDomCont('Dc', cv, guid) +
      '<p class="cvQ">Quanto scalda vicino ai cavi, d’estate?</p><div class="sCard"><div class="fvChips">' + [60, 70, 80].map((t) => fvChip('data-cvtd', t, cv.tDc, t + ' °C')).join('') + '</div>' +
      '<p class="sNota">Le portate del cavo solare valgono fino a 60 °C d’ambiente; oltre si riducono. Parto da 70 °C, una scelta prudente dell’app per i cavi sotto i moduli: da riscontrare sul tuo tetto.</p></div>' +
      '<div class="sCard">' + fvNum('cvgr', gr, gr === 1 ? 'stringa' : 'stringhe', 'Stringhe che passano insieme') +
      '<p class="sNota">Più cavi vicini si scaldano a vicenda: la portata si riduce. Se non sai, lascia tutte le stringhe insieme (' + nStr + '): è il caso peggiore. La portata della posa scelta sopra vale già per il + e il − della stessa stringa: qui si contano solo le altre stringhe.</p></div>' +
      '<p class="psSub">Lato alternata (AC): dall’inverter al quadro</p>' + (ttc ? ttCaviHtml('ac') : '') + '<div class="sCard">' +
      fvCvIn('fvLac', cv.lAc, '0', 'Lunghezza dall’inverter al quadro', 'm') + '</div>' +
      '<p class="cvQ">Come passa il cavo?</p>' + opt('data-cvpa', POSA_AC, cv.posaAc) +
      (cv.posaAc === 'man' ? '<div class="sCard">' + fvCvIn('fvIz', cv.izMan, '0', 'Portata del cavo già corretta per posa e temperatura', 'A') + '<p class="sNota">L’app prova le sezioni dalla più piccola e usa questa portata per tutte: scrivi quella della sezione che pensi di usare.</p></div>' :
        '<div class="sCard"><div class="fvChoice"><span>Temperatura dell’aria intorno al cavo</span><div class="fvChips">' + [30, 35, 40].map((t) => fvChip('data-cvta', t, cv.tAc, t + ' °C')).join('') + '</div></div>' +
        fvNum('cvga', cv.grAc, cv.grAc === 1 ? 'circuito' : 'circuiti', 'Circuiti nello stesso tubo') + '</div>') +
      fvCvDomCont('Ac', cv, guid) +
      '<details class="psCos" data-k="cvlim"><summary>Limiti di caduta di tensione</summary><div><div class="fvChoice"><span>Lato DC</span><div class="fvChips">' + [1, 2].map((x) => fvChip('data-cvvd', x, cv.dvDc, x + '%')).join('') + '</div></div>' +
      '<div class="fvChoice"><span>Lato AC</span><div class="fvChips">' + [1, 2].map((x) => fvChip('data-cvva', x, cv.dvAc, x + '%')).join('') + '</div></div>' +
      '<p>Il quaderno tecnico ABB sul fotovoltaico indica una caduta ammessa dell’1–2%. Parto dal 2%; con l’1% perdi meno energia ma i cavi vengono più grossi.</p></div></details>';
  }
  // risultati dei cavi
  function fvCvRisCavi(R) {
    const m = fvMod(), cv = FV.cv, d = R.dc, a = R.ac, POS = { aff: 'due cavi a contatto su superficie', sup: 'cavo singolo su superficie', aria: 'cavo singolo in aria' };
    const rows = [];
    // cavo di stringa
    let val, tag;
    if (d.iP < 0) { val = 'oltre 16 mm²'; tag = fvTgS('alta', 'Non va'); }
    else if (!d.lOk) { val = 'H1Z2Z2-K 1×' + d.sP + ' mm² (solo portata)'; tag = fvTgS('verifica', 'Da fare'); }
    else if (d.i < 0) { val = 'caduta oltre il ' + cv.dvDc + '% anche con 16 mm²'; tag = fvTgS('alta', 'Non va'); }
    else { val = 'H1Z2Z2-K 1×' + d.s + ' mm²'; tag = fvTgS('info', 'Fatto'); }
    const izP = d.iP >= 0 ? FVC.DC.iz[cv.posaDc][d.iP] : 0;
    rows.push(fvCvRow('dc', 'Cavo di ogni stringa (+ e −)', val, tag,
      '<p><b>1. Corrente di progetto.</b> Ib = 1,25 × Isc = 1,25 × ' + fvK(m.isc, 2) + ' = <b>' + fvK(d.ib, 1) + ' A</b>. Il 25% in più tiene conto delle giornate con più sole di quello delle prove.</p>' +
      '<p><b>2. Portata.</b> Cavo solare H1Z2Z2-K, ' + POS[cv.posaDc] + ': ' + (d.iP >= 0 ? izP + ' A per ' + d.sP + ' mm² a 60 °C' : 'nessuna sezione fino a 16 mm² basta') + '. Correzioni: temperatura ' + cv.tDc + ' °C × ' + fvK(d.kT, 2) + '; ' + d.gr + (d.gr === 1 ? ' stringa' : ' stringhe insieme') + ' × ' + fvK(d.kG, 2) + '.' +
      (d.iP >= 0 ? ' Iz = ' + izP + ' × ' + fvK(d.kT, 2) + ' × ' + fvK(d.kG, 2) + ' = <b>' + fvK(izP * d.kT * d.kG, 1) + ' A</b> ≥ ' + fvK(d.ib, 1) + ' A.' : '') + ' Parto da 4 mm², la sezione dei cavi dei moduli.</p>' +
      (d.lOk && d.iP >= 0 ? '<p><b>3. Caduta di tensione.</b> ΔV% = 2 × L × Imp × R / (n × Vmp) × 100, con L = ' + fvKs(cv.lDc) + ' m, Imp = ' + fvK(m.imp, 2) + ' A, n = ' + d.nMin + ' moduli (la stringa più corta), Vmp = ' + fvK(m.vmp, 2) + ' V e R la resistenza del cavo a ' + FVC.T_R + ' °C.' +
        (d.s && d.s !== d.sP ? ' Con ' + d.sP + ' mm² sarebbe ' + fvK(d.dvP, 2) + '%: oltre il ' + cv.dvDc + '%, quindi salgo a ' + d.s + ' mm².' : '') + (d.i >= 0 ? ' Con ' + d.s + ' mm² (R = ' + fvK(d.r, 2) + ' Ω/km): <b>' + fvK(d.dv, 2) + '%</b>, limite ' + cv.dvDc + '%.' : '') + '</p>' : '<p><b>3. Caduta di tensione.</b> Scrivi la lunghezza del cavo per calcolarla.</p>') +
      '<p class="cvF">Fonti: corrente 1,25 × Isc e caduta dell’1–2%: quaderno tecnico ABB n. 10, par. 3.4.2. Portate e correzioni: EN 50618 (scheda del cavo, Eupen 2024). Calcolo a ' + FVC.T_R + ' °C e sezione minima 4 mm²: scelte dell’app, da riscontrare. Testo della CEI 64-8 sez. 712 non letto.</p>'));
    // fusibili di stringa
    R.fus.forEach((f) => {
      const fm = f.fusMod, mFonte = fvMod().fusF;
      const modTx = fm ? 'La scheda del modulo indica un fusibile massimo di ' + fm + ' A: la corrente di ritorno ' + (f.iRit > fm ? 'lo supera.' : 'resta sotto.') : 'I moduli in genere reggono da 2,5 a 3 volte Isc, cioè almeno ' + fvK(f.modMin, 1) + ' A.';
      rows.push(fvCvRow('fu' + f.k, 'Fusibili di stringa, ingresso ' + (f.k + 1), f.ko ? 'nessuna taglia possibile' : f.serve ? 'servono: gPV da ' + fvK(f.inMin, 1) + ' a ' + fvK(f.inMax, 1) + ' A' : 'non servono',
        f.ko ? fvTgS('alta', 'Non va') : f.serve ? fvTgS('media', 'Da riscontrare') : fvTgS('info', 'Fatto'),
        '<p><b>Perché può servire.</b> Se in una stringa si guasta un modulo (per esempio un cortocircuito), la sua tensione cala. Le altre stringhe collegate in parallelo sullo stesso ingresso allora spingono corrente al contrario dentro la stringa guasta: è la corrente di ritorno. Nel caso peggiore vale (stringhe − 1) × 1,25 × Isc. Il fusibile la interrompe prima che scaldi troppo il cavo o il modulo.</p>' +
        '<p><b>Il tuo ingresso.</b> ' + f.s + (f.s === 1 ? ' stringa' : ' stringhe in parallelo') + ': corrente di ritorno massima ' + (f.s === 1 ? '<b>0 A</b>. Non c’è un’altra stringa che possa spingere corrente al contrario: non servono.' :
          '(' + f.s + ' − 1) × 1,25 × ' + fvK(m.isc, 2) + ' = <b>' + fvK(f.iRit, 1) + ' A</b>.</p>' +
          '<p><b>Il cavo.</b> ' + (f.s === 2 ? 'È la corrente di una sola stringa: il cavo è già scelto per reggerla (portata ' + fvK(d.izc || 0, 1) + ' A).' :
            'Con ' + f.s + ' stringhe il cavo deve reggerla: portata ' + fvK(d.izc || 0, 1) + ' A, ' + (f.perCavo ? 'non basta.' : 'basta.')) + '</p>' +
          '<p><b>Il modulo.</b> ' + modTx + '</p>' +
          '<p><b>Risultato.</b> ' + (f.serve ? 'Servono, uno per stringa' + (f.perMod && !f.perCavo ? ', per proteggere i moduli' : '') + '.' : 'Non servono.')) + '</p>' +
        (f.serve ? '<p><b>Taglia.</b> 1,25 × Isc ≤ In ≤ 2 × Isc' + (fm ? ', e non sopra il fusibile massimo del modulo (' + fm + ' A)' : '') + ': tra ' + fvK(f.inMin, 1) + ' e ' + fvK(f.inMax, 1) + ' A, di tipo gPV (per il fotovoltaico).' + (f.ko ? ' <b>Nessuna taglia sta in questo intervallo: cambia modulo o numero di stringhe in parallelo.</b>' : '') + '</p>' : '') +
        (fm ? '<p><b>Da riscontrare:</b> il fusibile massimo viene dalla scheda d’esempio (' + escHtml(mFonte || '') + '); confrontarlo con la corrente di ritorno è una scelta dell’app (norma IEC 62548 non letta).</p>' :
          '<p><b>Da riscontrare:</b> fusibile massimo del modulo, sulla sua scheda («Maximum series fuse rating»)' + (mFonte ? ': ' + escHtml(mFonte) : '') + '.</p>') +
        '<p class="cvF">Fonti: quaderno tecnico ABB n. 10, par. 6.1.1, 6.1.2 e 6.3 (ed. spagnola) e 4.1.2 (ed. italiana: moduli da 2,5 a 3 Isc).</p>'));
    });
    // cavo AC
    const izTab = a.jP >= 0 && cv.posaAc !== 'man' ? FVC.AC.iz[cv.posaAc === 'aria' ? 'aria' : 'tubo'][a.nc][a.jP] : 0;
    if (!a.In) { val = 'corrente oltre 63 A'; tag = fvTgS('alta', 'Non va'); }
    else if (a.jP < 0) { val = cv.posaAc === 'man' ? 'portata sotto ' + a.In + ' A' : 'oltre 16 mm²'; tag = fvTgS('alta', 'Non va'); }
    else if (!a.lOk) { val = 'FG16OR16 ' + (a.nc === 2 ? '3G' : '5G') + fvKs(a.sP) + ' (solo portata)'; tag = fvTgS('verifica', 'Da fare'); }
    else if (a.j < 0) { val = 'caduta oltre il ' + cv.dvAc + '% anche con 16 mm²'; tag = fvTgS('alta', 'Non va'); }
    else { val = a.sigla + ' mm²'; tag = fvTgS(cv.posaAc === 'man' ? 'media' : 'info', cv.posaAc === 'man' ? 'Da riscontrare' : 'Fatto'); }
    rows.push(fvCvRow('ac', 'Cavo dall’inverter al quadro', val, tag,
      '<p><b>1. Corrente d’impiego.</b> ' + (cv.iacMan > 0 ? 'Dalla scheda dell’inverter: <b>' + fvK(a.ib, 1) + ' A</b>.' : a.nc === 2 ? 'Ib = P / 230 V = ' + fmtInt(fvTg().pac) + ' / 230 = <b>' + fvK(a.ib, 1) + ' A</b>.' : 'Ib = P / (√3 × 400 V) = ' + fmtInt(fvTg().pac) + ' / 693 = <b>' + fvK(a.ib, 1) + ' A</b>.') + (cv.iacMan > 0 ? '' : ' La scheda dell’inverter di solito dà una corrente massima un po’ più alta: se la conosci, scrivila nel passo delle protezioni.') + '</p>' +
      '<p><b>2. Interruttore e portata.</b> Ib ≤ In ≤ Iz: magnetotermico ' + (a.In ? a.In + ' A' : '—') + ' (la taglia normale subito sopra). ' +
      (cv.posaAc === 'man' ? 'Portata scritta da te: ' + fvKs(cv.izMan) + ' A.' : 'Cavo multipolare con ' + a.nc + ' conduttori caricati, ' + (cv.posaAc === 'aria' ? 'in aria' : 'in tubo in aria') + (a.jP >= 0 ? ': ' + izTab + ' A per ' + fvKs(a.sP) + ' mm² a 30 °C' : '') + '; correzioni ' + cv.tAc + ' °C × ' + fvK(a.kT, 2) + ' e ' + cv.grAc + (cv.grAc === 1 ? ' circuito' : ' circuiti') + ' × ' + fvK(a.kG, 2) + (a.jP >= 0 ? ' = <b>' + fvK(izTab * a.kT * a.kG, 1) + ' A</b> ≥ ' + a.In + ' A' : '') + '.') +
      ' La seconda condizione (If ≤ 1,45 × Iz) è sempre vera con gli interruttori CEI EN 60898.</p>' +
      (a.lOk && a.jP >= 0 ? '<p><b>3. Caduta di tensione.</b> ΔV% = ' + (a.nc === 2 ? '2' : '√3') + ' × L × Ib × R / ' + a.U + ' V × 100, con L = ' + fvKs(cv.lAc) + ' m e R a ' + FVC.T_R + ' °C; cosφ = 1 e reattanza trascurata.' +
        (a.s && a.s !== a.sP ? ' Con ' + fvKs(a.sP) + ' mm² sarebbe ' + fvK(a.dvP, 2) + '%: salgo a ' + fvKs(a.s) + ' mm².' : '') + (a.j >= 0 ? ' Con ' + fvKs(a.s) + ' mm² (R = ' + fvK(a.r, 2) + ' Ω/km): <b>' + fvK(a.dv, 2) + '%</b>, limite ' + cv.dvAc + '%.' : '') + '</p>' : '<p><b>3. Caduta di tensione.</b> Scrivi la lunghezza del cavo per calcolarla.</p>') +
      '<p>' + (a.nc === 2 ? '3G vuol dire fase, neutro e giallo-verde' : '5G vuol dire tre fasi, neutro e giallo-verde') + ', tutti della stessa sezione.</p>' +
      '<p class="cvF">Fonti: Ib ≤ In ≤ Iz e If ≤ 1,45 × Iz: CEI 64-8, art. 433.2 (riportato da una dispensa dell’Università di Messina). Portate: in Italia la CEI 64-8 (art. 523.1.2) rimanda alle tabelle CEI-UNEL 35024/1. Uso i valori a 30 °C delle schede dei produttori per il FG16OR16 (Prysmian e Special Cavi, uguali alla IEC 60364-5-52, metodi E e B2), con gli stessi fattori di temperatura e di gruppo. La tabella CEI-UNEL non l’ho letta: da riscontrare. Se la posa cambia lungo il percorso, vale il tratto peggiore (art. 523.7). Articoli 523 dal progetto CEI 64-8 Parte 5 del 2023.</p>'));
    // v116: tubo o canalina
    [['Dc', 'dei moduli', R.cond.dc, d.s || d.sP ? 'H1Z2Z2-K 1×' + (d.s || d.sP) + ' mm²' : ''], ['Ac', 'dall’inverter al quadro', R.cond.ac, a.sigla || (a.sP ? 'FG16OR16 ' + (a.nc === 2 ? '3G' : '5G') + fvKs(a.sP) : '')]].forEach((x) => {
      const L = x[0], k = cv['c' + L], c = x[2]; if (k === 'no') return;
      const n = L === 'Dc' ? 2 * d.gr : cv.grAc, tit = (k === 'tubo' ? 'Tubo' : 'Canalina') + ' per i cavi ' + x[1];
      if (!c) { rows.push(fvCvRow('c' + L, tit, n > 19 ? 'troppi cavi: scrivi tu la misura' : 'prima calcola il cavo', fvTgS('verifica', 'Da fare'), '')); return; }
      const cavi = n + (n === 1 ? ' cavo' : ' cavi') + ' ' + x[3] + ', Ø esterno massimo ' + fvK(c.d, 1) + ' mm';
      let val, tag, come;
      if (k === 'tubo') {
        val = c.tu ? 'Ø interno ' + fvK(c.tu, 0) + ' mm: ' + (c.tuOk ? 'basta' : 'non basta') + ' (serve ' + fvK(c.tuMin, 1) + ' mm)' : 'Ø interno almeno ' + fvK(c.tuMin, 1) + ' mm';
        tag = c.tu ? (c.tuOk ? fvTgS('media', 'Da riscontrare') : fvTgS('alta', 'Non va')) : fvTgS('verifica', 'Da fare');
        come = '<p><b>1. I cavi.</b> ' + cavi + '.</p><p><b>2. Il fascio.</b> ' + (n === 1 ? 'Un cavo solo: il cerchio che lo racchiude ha il suo diametro.' : n + ' cavi uguali, messi nel modo più compatto, stanno in un cerchio di ' + fvK(FVC.FASCIO[n], 3) + ' diametri di cavo') + ': ' + fvK(FVC.FASCIO[n], 3) + ' × ' + fvK(c.d, 1) + ' = <b>' + fvK(c.Dc, 1) + ' mm</b>.</p>' +
          '<p><b>3. Il tubo.</b> Regola di uso comune: diametro interno ≥ ' + fvK(FVC.RIEMP, 1) + ' × il cerchio che racchiude i cavi = ' + fvK(FVC.RIEMP, 1) + ' × ' + fvK(c.Dc, 1) + ' = <b>' + fvK(c.tuMin, 1) + ' mm</b>, arrotondato per eccesso. Sul catalogo scegli un tubo con diametro interno uguale o più grande (non il diametro esterno).' + (c.tu ? ' Hai scritto ' + fvK(c.tu, 1) + ' mm.' : '') + '</p>' +
          '<p class="cvF">Fonti: diametri esterni massimi dalle schede dei cavi (H1Z2Z2-K: Nexans, RS, Zonn; FG16OR16: La Triveneta Cavi), da riscontrare con il cavo che compri. La bozza CEI 64-8 Parte 5 (C.1327, art. 522.8.1.1) chiede solo che i cavi si possano sfilare dopo la posa, senza dare numeri: il fattore 1,3 è la regola di uso comune (fonte non letta), da riscontrare.</p>';
      } else {
        val = c.caUtil ? 'sezione ' + fvK(c.caUtil / 100, 1) + ' cm²: ' + (c.caOk ? 'basta' : 'non basta') + ' (servono ' + fvK(c.caMin / 100, 1) + ' cm²)' : 'sezione utile almeno ' + fvK(c.caMin / 100, 1) + ' cm²';
        tag = c.caUtil ? (c.caOk ? fvTgS('media', 'Da riscontrare') : fvTgS('alta', 'Non va')) : fvTgS('verifica', 'Da fare');
        come = '<p><b>1. I cavi.</b> ' + cavi + '.</p><p><b>2. La sezione dei cavi.</b> ' + n + ' × π × ' + fvK(c.d, 1) + '² / 4 = <b>' + fvK(c.area / 100, 2) + ' cm²</b> (' + fmtInt(Math.round(c.area)) + ' mm²).</p>' +
          '<p><b>3. La canalina.</b> I cavi possono occupare al massimo il ' + Math.round(FVC.CANALE * 100) + '% della sezione utile: ' + fvK(c.area / 100, 2) + ' / ' + FVC.CANALE + ' = <b>' + fvK(c.caMin / 100, 1) + ' cm²</b>, arrotondato per eccesso. Per esempio 100 × 50 mm interni sono 50 cm². Dal catalogo prendi la sezione utile (meno nervature e separatori).' + (c.caUtil ? ' Hai scritto ' + fvK(c.w, 0) + ' × ' + fvK(c.h, 0) + ' mm = ' + fvK(c.caUtil / 100, 1) + ' cm².' : '') + '</p>' +
          '<p class="cvF">Fonti: diametri esterni massimi dalle schede dei cavi (H1Z2Z2-K: Nexans, RS, Zonn; FG16OR16: La Triveneta Cavi), da riscontrare con il cavo che compri. Il 50% è il coefficiente usato nel catalogo canali ABB («secondo CEI 64-8»); la bozza CEI 64-8 Parte 5 (C.1327) parla di coefficiente di riempimento che tenga conto di giunzioni e derivazioni, senza dare il valore: da riscontrare. Se nella canalina passano altri cavi, sommali.</p>';
      }
      rows.push(fvCvRow('c' + L, tit, val, tag, come));
    });
    return '<div class="sCard cvRis">' + rows.join('') + '</div>';
  }
  // domande sulle protezioni
  function fvCvDomProt(guid) {
    const cv = FV.cv, inv = fvInv();
    const opt = (attr, L, cur) => guid ? '<div class="gdOpts">' + L.map((x) => psOpt(attr + '="' + x[0] + '"', x[1], x[2], x[0] === cur)).join('') + '</div>' : '<div class="fvChips">' + L.map((x) => fvChip(attr, x[0], cur, x[1])).join('') + '</div>';
    return '<p class="cvQ">Cosa dice la scheda dell’inverter sul differenziale?</p>' +
      opt('data-cvrcd', [['A', 'Basta un tipo A', 'l’inverter non immette correnti di guasto continue'], ['B', 'Chiede il tipo B, o non lo dice', 'scelta prudente']], cv.rcd) +
      (inv.rcd ? '<p class="cvH2">Scheda d’esempio ' + escHtml(inv.marca) + ': ' + escHtml(inv.rcd.txt) + '.</p>' : '') +
      '<p class="cvQ">L’edificio ha un impianto parafulmine?</p>' +
      opt('data-cvlps', [['si', 'Sì', 'serve anche uno scaricatore di tipo 1 all’arrivo della linea'], ['no', 'No', ''], ['ns', 'Non so', 'lo segno da riscontrare']], cv.lps) +
      '<p class="cvQ">Che classe di isolamento hanno i moduli?</p>' +
      opt('data-cvcl2', [['si', 'Classe II', 'doppio isolamento: sulla scheda «Class II»'], ['no', 'Classe I', 'solo isolamento principale'], ['ns', 'Non so', 'lo segno da riscontrare']], cv.cl2) +
      (fvMod().cl2 ? '<p class="cvH2">Scheda d’esempio ' + escHtml(fvMod().marca) + ': classe II.</p>' : '<p class="cvH2">Sulla scheda d’esempio di questo modulo la classe non l’ho letta.</p>') +
      '<p class="cvQ">Serve misurare l’energia prodotta?</p>' +
      opt('data-cvm2', [['si', 'Sì', 'c’è un incentivo o una regola che lo chiede'], ['no', 'No', 'basta il contatore di scambio'], ['ns', 'Non so', 'lo segno da riscontrare']], cv.m2) +
      '<p class="cvQ">Sensibilità del differenziale, se la sai</p><div class="sCard"><div class="fvChips">' + [[0.03, '30 mA'], [0.1, '100 mA'], [0.3, '300 mA']].map((x) => fvChip('data-cvidn', x[0], cv.idn, x[1])).join('') + '</div>' +
      '<p class="sNota">La indica la scheda dell’inverter. Mi serve per la resistenza di terra massima.</p></div>' +
      (inv.fasi === 3 ? '<p class="cvQ">La potenza disponibile del contratto supera 33 kW?</p><div class="sCard"><div class="fvChips">' + fvChip('data-cv33', '0', cv.oltre33 ? '1' : '0', 'No') + fvChip('data-cv33', '1', cv.oltre33 ? '1' : '0', 'Sì') + '</div></div>' : '') +
      '<details class="psCos" data-k="cvman"><summary>Ho valori del distributore o della scheda</summary><div>' +
      fvCvIn('fvIcc', cv.iccMan, '—', 'Corrente di cortocircuito dichiarata dal distributore', 'kA') +
      fvCvIn('fvIac', cv.iacMan, '—', 'Corrente massima d’uscita dell’inverter (scheda)', 'A') +
      '<p>Se li lasci vuoti uso i valori convenzionali della CEI 0-21 e la corrente calcolata dalla potenza.</p></div></details>';
  }
  function fvCvRisProt(R) {
    const cv = FV.cv, a = R.ac, rows = [];
    rows.push(fvCvRow('qs', 'Sezionatore DC (ogni ingresso)', 'almeno ' + fvK(R.qs.a, 1) + ' A e ' + Math.ceil(R.qs.v / 50) * 50 + ' V', fvTgS('info', 'Fatto'),
      '<p>Corrente: 1,25 × Isc × stringhe in parallelo = ' + fvK(R.qs.a, 1) + ' A. Tensione: almeno la tensione a vuoto al freddo (' + fvK(R.qs.v, 0) + ' V a ' + FV.tMin + ' °C). Deve essere adatto alla corrente continua e alla manovra sotto carico; spesso è già nell’inverter.</p>' +
      '<p class="cvF">Fonte: quaderno tecnico ABB n. 10, par. 6.1.4 e 6.3.</p>'));
    rows.push(fvCvRow('sd', 'Scaricatore DC (SPD)', 'tipo 2 · almeno ' + Math.ceil(R.spdDc.u) + ' V · In ≥ 5 kA', fvTgS(R.spdDc.cons ? 'info' : 'media', R.spdDc.cons ? 'Fatto' : 'Da riscontrare'),
      '<p>Tensione: oltre 1,25 × la tensione a vuoto della stringa (' + Math.ceil(R.spdDc.u) + ' V). ' + (R.spdDc.cons ? 'Il cavo DC è lungo più di 10 m: è consigliato.' : cv.lDc > 0 ? 'Il cavo DC è lungo fino a 10 m: il quaderno lo consiglia oltre i 10 m; se metterlo lo decide la valutazione del rischio (CEI 81-10, non letta).' : 'Scrivi la lunghezza del cavo DC: oltre 10 m è consigliato.') + '</p>' +
      '<p class="cvF">Fonte: quaderno tecnico ABB n. 10, par. 6.4.2.1.</p>'));
    const inv = fvInv(), rI = R.rcdInv, mtTx = a.mtF ? (a.mtTipo === 'massimo' ? 'Il costruttore dell’inverter ammette al massimo ' + a.mtF + ' A' : 'Il costruttore dell’inverter ' + (a.mtTipo === 'consigliato' ? 'consiglia' : 'indica') + ' ' + a.mtF + ' A') : '';
    rows.push(fvCvRow('mt', 'Magnetotermico sulla linea AC', a.In ? a.In + ' A · potere di interruzione ≥ ' + R.icc + ' kA' : '—', a.mtKo ? fvTgS('alta', 'Non va') : fvTgS('media', 'Da riscontrare'),
      '<p><b>Taglia.</b> La taglia normale subito sopra la corrente d’impiego (' + fvK(a.ib, 1) + ' A): ' + (a.In || '—') + ' A.' +
        (a.mtF ? ' ' + mtTx + (a.mtKo ? ': <b>il calcolo lo supera</b>, controlla la corrente d’uscita dell’inverter o cambia modello.' : a.mtDiv ? ': il calcolo dà un valore diverso, da riscontrare con la scheda e con la portata del cavo.' : ': coincide.') : ' Il costruttore dell’inverter non lo indica nelle pagine lette.') + '</p>' +
      '<p><b>Potere di interruzione.</b> Non meno della corrente di cortocircuito dove è installato. ' + (cv.iccMan > 0 ? 'Valore del distributore: ' + fvKs(cv.iccMan) + ' kA.' : 'Valore convenzionale al punto di consegna: ' + R.icc + ' kA (' + (fvInv().fasi === 1 ? 'fornitura monofase' : cv.oltre33 ? 'trifase oltre 33 kW' : 'trifase fino a 33 kW') + ').') + '</p>' +
      (a.k2s2 ? '<p><b>Tenuta del cavo al cortocircuito.</b> L’energia che l’interruttore lascia passare durante il guasto (I²t, sul catalogo del costruttore) deve stare sotto quella che il cavo regge: K²S² = 143² × ' + fvKs(a.sK) + '² = <b>' + fmtInt(a.k2s2) + ' A²s</b> (K = 143 per il rame isolato in EPR/HEPR, come il FG16OR16). Confronta questo numero con l’I²t del magnetotermico scelto a ' + R.icc + ' kA.</p>' : '') +
      '<p><b>Da riscontrare:</b> la curva d’intervento (le pagine lette dei costruttori non la indicano) e l’I²t del magnetotermico scelto.</p>' +
      '<p class="cvF">Fonti: CEI 0-21 (testo consolidato 2025-04 sul sito CEI), par. 5.1.3: 6 kA monofase, 10 kA trifase fino a 33 kW, 15 kA oltre. Potere di interruzione e I²t ≤ K²S²: CEI 64-8, art. 434.3, come riportato nelle relazioni di progetto; K = 143 da una relazione di calcolo pubblicata sul sito del Ministero dell’Ambiente.' + (inv.protF ? ' Inverter: ' + escHtml(inv.protF) + '.' : '') + '</p>'));
    const idBasso = rI && cv.idn && rI.min && cv.idn < rI.min, idAlto = rI && cv.idn && rI.max && cv.idn > rI.max;
    rows.push(fvCvRow('id', 'Differenziale', R.rcd ? 'tipo ' + R.rcd + (cv.idn ? ' · ' + Math.round(cv.idn * 1000) + ' mA' : rI && rI.min ? ' · da ' + Math.round(rI.min * 1000) + ' mA' : ' · Id dalla scheda dell’inverter') : 'rispondi alla domanda',
      !R.rcd ? fvTgS('verifica', 'Da fare') : idBasso || idAlto ? fvTgS('alta', 'Non va') : fvTgS('media', 'Da riscontrare'),
      '<p>Dopo un inverter senza trasformatore serve un differenziale di tipo B, salvo che l’inverter non possa immettere correnti di guasto continue: in quel caso basta il tipo A. Lo dice la scheda o il manuale dell’inverter.</p>' +
      (rI ? '<p><b>Scheda d’esempio (' + escHtml(inv.marca + ' ' + inv.serie) + ').</b> ' + escHtml(rI.txt.charAt(0).toUpperCase() + rI.txt.slice(1)) + '.' + (R.rcd === 'B' && rI.tipo !== 'B' ? ' Il tipo B va bene lo stesso, ma costa di più.' : '') + '</p>' : '') +
      (idBasso ? '<p><b>La sensibilità scelta (' + Math.round(cv.idn * 1000) + ' mA) è sotto quella indicata dal costruttore:</b> rischio di scatti indesiderati.</p>' : '') +
      (idAlto ? '<p><b>La sensibilità scelta (' + Math.round(cv.idn * 1000) + ' mA) è sopra il massimo indicato dal costruttore.</b></p>' : '') +
      '<p><b>Da riscontrare:</b> la sensibilità scelta va coordinata anche con la resistenza di terra (riga «Impianto di terra») e con le regole dell’impianto dell’edificio.</p>' +
      '<p class="cvF">Fonti: quaderno tecnico ABB n. 10, par. 5.3.' + (inv.protF ? ' Inverter: ' + escHtml(inv.protF) + '.' : '') + '</p>'));
    rows.push(fvCvRow('sa', 'Scaricatore AC (SPD)', 'tipo 2 · Uc ≥ 253 V · In ≥ 5 kA' + (R.spdAc.t1 ? ' + tipo 1 all’arrivo della linea' : ''), cv.lps === 'ns' ? fvTgS('media', 'Da riscontrare') : cv.lps ? fvTgS('info', 'Fatto') : fvTgS('verifica', 'Da fare'),
      '<p>Tensione: oltre 1,1 × 230 V = 253 V. ' + (cv.lps === 'si' ? 'Con il parafulmine serve anche uno scaricatore di tipo 1 al punto di fornitura.' : cv.lps === 'no' ? 'Senza parafulmine basta il tipo 2.' : 'Se c’è un parafulmine serve anche un tipo 1 al punto di fornitura.') + '</p>' +
      '<p class="cvF">Fonte: quaderno tecnico ABB n. 10, par. 6.4.2.2.</p>'));
    // v107: terra e collegamenti
    const T = R.terra, pe = R.pe;
    rows.push(fvCvRow('te', 'Impianto di terra e collegamenti', T.cl2 === 'si' ? 'cornici dei moduli non a terra' + (T.reMax ? ' · Re ≤ ' + fmtInt(T.reMax) + ' Ω' : '') : T.cl2 === 'no' ? 'cornici e strutture a terra' + (T.reMax ? ' · Re ≤ ' + fmtInt(T.reMax) + ' Ω' : '') : T.cl2 === 'ns' ? 'leggi la classe sulla scheda del modulo' : 'rispondi alla domanda',
      T.cl2 ? fvTgS('media', 'Da riscontrare') : fvTgS('verifica', 'Da fare'),
      '<p><b>Lato DC.</b> Il generatore resta isolato da terra: nessun polo dei moduli va collegato a terra. Con un inverter senza trasformatore non si può fare altrimenti.</p>' +
      '<p><b>Cornici e strutture.</b> ' + (T.cl2 === 'si' ? 'Con moduli in classe II (doppio isolamento) le cornici non sono masse: per la sicurezza non si collegano a terra. Si collegano però se il manuale dell’inverter lo chiede per il controllo dell’isolamento verso terra.' :
        T.cl2 === 'no' ? 'Con moduli in classe I le cornici e le strutture metalliche sono masse: vanno collegate all’impianto di terra con il conduttore di protezione.' :
          'Con moduli in classe II (doppio isolamento) non si mettono a terra; con moduli in classe I sì, perché sono masse. La classe è scritta sulla scheda del modulo.') + '</p>' +
      '<p><b>Lato AC.</b> Le masse sono protette dal differenziale se la resistenza di terra rispetta Re ≤ 50 V / Idn' + (T.idn ? ': 50 / ' + fvKs(T.idn) + ' A = <b>' + fmtInt(T.reMax) + ' Ω</b>.' : '. Scegli la sensibilità del differenziale per avere il valore.') + ' Di solito l’edificio ha già il suo impianto di terra: l’inverter e il quadro si collegano a quello.</p>' +
      '<p><b>Conduttori.</b> Nel cavo AC il giallo-verde ha la stessa sezione delle fasi' + (pe.s ? ' (' + fvKs(pe.s) + ' mm²)' : '') + '. Un conduttore di protezione separato non scende sotto 2,5 mm² se è protetto meccanicamente, 4 mm² se non lo è. Il collegamento equipotenziale principale è almeno 6 mm².</p>' +
      (cv.lps === 'si' ? '<p><b>Parafulmine.</b> Le strutture dei moduli si collegano alla barra equipotenziale vicino all’inverter, con un conduttore che corre il più vicino possibile al cavo DC. Distanze e resto si decidono con la CEI 81-10, non letta.</p>' : '') +
      '<p class="cvF">Fonti: Guida CEI 82-25 (ed. 2011): moduli in classe II senza cornici a terra, generatore come sistema IT. Quaderno tecnico ABB n. 10 (ed. italiana): cap. 5, nota 3 e par. 5.2.2 (Re ≤ 50 / Idn); par. 4.4.1 (parafulmine). Sezioni minime: CEI 64-8, art. 543.1.3 e 547.1.1 (progetto Parte 5 del 2023). Da riscontrare con la CEI 64-8 sez. 712 e la CEI 82-25 in vigore.</p>'));
    // v107: contatore dell'energia prodotta
    rows.push(fvCvRow('m2', 'Contatore dell’energia prodotta (M2)', R.m2 === 'si' ? 'serve: lo installa il distributore' : R.m2 === 'no' ? 'non serve un contatore in più' : R.m2 === 'ns' ? 'da chiedere al distributore' : 'rispondi alla domanda',
      R.m2 === 'si' || R.m2 === 'no' ? fvTgS('info', 'Fatto') : R.m2 === 'ns' ? fvTgS('media', 'Da riscontrare') : fvTgS('verifica', 'Da fare'),
      '<p><b>Quando.</b> Il contatore M2 misura l’energia che esce dall’inverter. Si mette solo quando una norma o una regola chiede di misurarla, per esempio quella di un incentivo: non lo decide il calcolo elettrico.' + (R.m2 === 'no' ? ' Senza questa richiesta basta il contatore di scambio M1.' : '') + '</p>' +
      '<p><b>Chi lo mette.</b> In bassa tensione lo installa e lo mantiene il distributore (tranne gli impianti oltre 20 kW entrati in esercizio prima del 27 agosto 2012).</p>' +
      '<p><b>Dove.</b> Il più vicino possibile all’inverter, dentro la proprietà o al suo confine, in un punto dove il distributore lavora in sicurezza e senza mezzi speciali. Prevedi lo spazio accanto all’inverter o nel quadro.</p>' +
      '<p>Se tutta l’energia prodotta va in rete (nessun consumo in casa), il contatore di scambio misura anche la produzione.</p>' +
      '<p class="cvF">Fonte: ARERA, delibera 595/2014, Allegato A, art. 2.1, 3.1, 4.1 e 6.2. Le regole sono state poi riunite nel Testo integrato misura (TIME): da riscontrare la versione in vigore.</p>'));
    return '<div class="sCard cvRis">' + rows.join('') + '</div>';
  }
  // esito per «I passi»
  function fvCvEsito(R) {
    if (!R) return null;
    if (R.dc.iP < 0 || (R.dc.lOk && R.dc.i < 0) || !R.ac.In || R.ac.jP < 0 || (R.ac.lOk && R.ac.j < 0) || R.ac.mtKo || R.fus.some((f) => f.ko)) return 'ko';
    return 'riv';
  }
  // aggiorna solo i risultati mentre si scrive (il campo e il tasto Avanti restano dove sono)
  function fvCvAggiorna() {
    const R = fvCv(), c = $('fvCvRc'), p = $('fvCvRp');
    if (R && c) psPaint(c, fvCvRisCavi(R));
    if (R && p) psPaint(p, fvCvRisProt(R));
    if (!PS.esp) { const o = fvOk(FV.gs); psNavSet($('fviBody'), o[0], o[1]); }
  }
  // pannello del componente scelto nello schema: dati calcolati, scelte precise e una riga che spiega cosa cambia
  function fvPanel(id, L) {
    const D = ORI_FV, x = L.find((y) => y.id === id), m = fvMod(), inv = fvInv(), tg = fvTg(), tot = fvTot();
    const kv = (a, b) => '<div class="sKv"><span>' + escHtml(a) + '</span><b>' + escHtml(b) + '</b></div>';
    let used = []; for (let k = 0; k < inv.n; k++) if (FV.cfg[k].s) used.push(k);
    const vocMax = Math.max(0, ...used.map((k) => fvVerifica(m, inv, tg, FV.cfg[k].n, FV.cfg[k].s, { tMin: FV.tMin }, k).voc));
    const iscMax = Math.max(0, ...used.map((k) => FV.cfg[k].s * m.isc));
    const iac = inv.fasi === 1 ? tg.pac / 230 : tg.pac / (Math.sqrt(3) * 400);
    const TAGLIE = [10, 16, 20, 25, 32, 40, 50, 63], mt = TAGLIE.find((a) => a >= iac) || 63;
    let h = '<div class="sHd"><div><b>' + escHtml(x.t) + '</b><span class="pgZ">' + escHtml(x.zone) + '</span></div><em class="sTg ' + TGL[x.v][1] + '">' + TGL[x.v][0] + '</em></div><p>' + escHtml(x.what) + '</p>';
    if (id === 'mod') {
      h += kv('Moduli', tot + ' × ' + m.p + ' Wp · ' + m.marca) + used.map((k) => kv('Ingresso ' + (k + 1), FV.cfg[k].s + ' × ' + FV.cfg[k].n + ' in serie')).join('') +
        kv('Tensione a vuoto massima', fvK(vocMax, 0) + ' V a ' + FV.tMin + ' °C') + kv('Cavi di stringa', 'H1Z2Z2-K · 4 o 6 mm²') +
        '<div class="fvChoice"><span>Cambia modulo</span><div class="fvChips">' + FX.moduli.map((y) => '<button type="button" data-fm="' + y.id + '"' + (y.id === m.id ? ' class="on"' : '') + '>' + escHtml(y.marca) + ' ' + y.p + '</button>').join('') + '</div></div>' +
        used.map((k) => fvNum('n' + k, FV.cfg[k].n, 'moduli', 'Ingresso ' + (k + 1) + ', in serie')).join('') +
        '<p class="fvWhy">Più moduli in serie alzano la tensione: al freddo non deve superare ' + Math.min(inv.vmax, m.vsys || 1000) + ' V.</p>';
    } else if (id === 'inv') {
      h += kv('Modello', tg.m) + kv('Fasi', inv.fasi === 1 ? 'monofase' : 'trifase') + kv('Tensione massima d’ingresso', inv.vmax + ' V') + kv('Finestra MPPT', (tg.mppt || inv.mppt).join('–') + ' V') +
        kv('Corrente per ingresso', fvK(inv.imp, 1) + ' A' + (inv.imp2 ? ' / ' + fvK(inv.imp2, 1) + ' A' : '')) + kv('Batteria', inv.bat || 'non prevista') + kv('Protezione di interfaccia', 'integrata (CEI 0-21)') +
        '<div class="fvChoice"><span>Taglia</span><div class="fvChips">' + inv.taglie.map((y, i) => '<button type="button" data-fg="' + i + '"' + (y === tg ? ' class="on"' : '') + '>' + fvK(y.pac / 1000, 1) + ' kW</button>').join('') + '</div></div>' +
        '<p class="fvWhy">La taglia va scelta con i moduli tra il 70% e il 120%: adesso ' + Math.round(fvDcAc(m, tot || 0, tg) * 100) + '%.</p>';
    } else if (id === 'qcc') {
      h += kv('Sezionatore DC', 'almeno ' + fvK(iscMax * 1.25, 1) + ' A · almeno ' + fvK(Math.ceil(vocMax / 50) * 50, 0) + ' V') + kv('Fusibili di stringa', used.some((k) => FV.cfg[k].s > 2) ? 'da valutare (più di 2 stringhe)' : 'non servono') + kv('Scaricatore (SPD)', 'tipo 2 · DC') +
        '<p class="fvWhy">Corrente: 1,25 volte la corrente di cortocircuito delle stringhe (' + fvK(iscMax, 2) + ' A). Tensione: almeno quella a vuoto al freddo.</p>';
    } else if (id === 'bat') {
      h += kv('Inverter scelto', inv.bat ? 'adatto: ' + inv.bat : 'non adatto') + x.rows.slice(1).map((r) => kv(r[0], r[1])).join('') +
        (inv.bat ? '' : '<div class="fvChoice"><span>Inverter adatti alla batteria</span><div class="fvChips">' + FX.inverter.filter((y) => y.bat && y.fasi === inv.fasi).map((y) => '<button type="button" data-fi="' + y.id + '">' + escHtml(y.marca + ' ' + y.serie) + '</button>').join('') + '</div></div>') +
        '<p class="fvWhy">La batteria va scelta della stessa marca dell’inverter ibrido, come indicano le schede.</p>';
    } else if (id === 'qca') {
      h += kv('Corrente d’uscita', fvK(iac, 1) + ' A ' + (inv.fasi === 1 ? '(230 V)' : '(400 V trifase)')) + kv('Magnetotermico', 'taglia normale subito sopra: ' + mt + ' A') + x.rows.slice(1).map((r) => kv(r[0], r[1])).join('') +
        '<p class="fvWhy">Il magnetotermico segue la corrente d’uscita dell’inverter: cambia con la taglia.</p>';
    } else if (id === 'rete') {
      h += kv('Tensione', inv.fasi === 1 ? '230 V monofase' : '400 V trifase') + (inv.fasi === 1 ? kv('Limite monofase', '6 kW · ora ' + fvK(tg.pac / 1000, 1) + ' kW') : '') + x.rows.slice(2).map((r) => kv(r[0], r[1])).join('') +
        '<div class="fvChoice"><span>Allaccio</span><div class="fvChips">' + [[1, 'Monofase'], [3, 'Trifase']].map((y) => '<button type="button" data-ff="' + y[0] + '"' + (y[0] === inv.fasi ? ' class="on"' : '') + '>' + y[1] + '</button>').join('') + '</div></div>';
    } else h += x.rows.map((r) => kv(r[0], r[1])).join('');
    return h + '<p class="sNota">' + escHtml(x.norm) + '</p>';
  }
  /* ---------- v71: Fotovoltaico passo passo (js/passi.js) ----------
     Una domanda per schermata, dal tetto al riepilogo. Stessi esempi di moduli e inverter, stessi controlli e stessa proposta automatica.
     La superficie utile del tetto la scrive il progettista: nel modo guidato non parte già data. */
  Object.assign(FV, { gs: 'incl', supOk: false, gKey: '' });
  const FV_STEPS = ['incl', 'orient', 'sup', 'freddo', 'moduli', 'fasi', 'bat', 'inv', 'str', 'ctrl', 'prod', 'cavi', 'prot', 'schema', 'ris'];
  const FV_SNOM = { incl: 'Tetto', orient: 'Tetto', sup: 'Tetto', freddo: 'Luogo', moduli: 'Moduli', fasi: 'Allaccio', bat: 'Batteria', inv: 'Inverter', str: 'Stringhe', ctrl: 'Controlli', prod: 'Produzione', cavi: 'Cavi', prot: 'Protezioni', schema: 'Schema', ris: 'Riepilogo' };
  const FV_ORI = [[0, 'Sud', 'La falda guarda a sud: è la posizione che produce di più'], [-45, 'Sud-Est', 'Sole soprattutto la mattina e a mezzogiorno'], [45, 'Sud-Ovest', 'Sole soprattutto a mezzogiorno e il pomeriggio'],
    [-90, 'Est', 'Sole la mattina'], [90, 'Ovest', 'Sole il pomeriggio']];
  function fvOk(st) {
    if (st === 'sup') return [FV.supOk && FV.sup > 0, 'Scrivi quanti metri quadri di tetto hai per i moduli.'];
    if (st === 'str') return [fvTot() > 0, 'Serve almeno una stringa: tocca «Proponi» o metti tu i moduli.'];
    if (st === 'cavi') return [fvCvOkCavi(), FV.cv.posaAc === 'man' && !(FV.cv.izMan > 0) && FV.cv.lDc > 0 && FV.cv.lAc > 0 ? 'Scrivi la portata del cavo AC.' : 'Scrivi le due lunghezze dei cavi, in metri.'];
    if (st === 'prot') return [fvCvOkProt(), 'Rispondi alle quattro domande: differenziale, parafulmine, classe dei moduli e contatore.'];
    return [true, ''];
  }
  // controlli raggruppati per ingresso: quelli superati stanno in un riquadro che si apre
  function fvCkHtml(ch, inv) {
    const ic = { ok: '✓', warn: '!', err: '✗', info: 'i' };
    const ckRow = (x, t) => '<div class="fvCk ' + x.lv + '"><i>' + ic[x.lv] + '</i><div><b>' + escHtml(t || x.t) + '</b><span>' + escHtml(x.d) + '</span></div></div>';
    let ckH = '';
    for (let k = 0; k < inv.n; k++) {
      const g = ch.filter((x) => x.k === k); if (!g.length) continue;
      const bad = g.filter((x) => x.lv !== 'ok'), okN = g.length - bad.length, lab = 'Ingresso ' + (k + 1) + ': ';
      ckH += bad.map((x) => ckRow(x, x.t)).join('') +
        (okN ? '<details class="fvCkG"><summary>' + ckRow({ lv: 'ok', d: 'tocca per vedere tensioni e correnti' }, lab + (bad.length ? 'gli altri ' + okN + ' controlli superati' : 'tutti gli ' + okN + ' controlli superati')) + '</summary>' +
          g.filter((x) => x.lv === 'ok').map((x) => ckRow(x, x.t.replace(lab, ''))).join('') + '</details>' : '');
    }
    return ckH + ch.filter((x) => x.k === undefined).map((x) => ckRow(x)).join('');
  }
  const FV_PLB = { incl: 'Inclinazione del tetto', orient: 'Orientamento', sup: 'Superficie utile', freddo: 'Temperatura minima', moduli: 'Moduli', fasi: 'Allaccio', bat: 'Batteria', inv: 'Inverter', str: 'Stringhe', ctrl: 'Controlli', prod: 'Produzione', cavi: 'Cavi', prot: 'Protezioni', schema: 'Schema', ris: 'Riepilogo' };
  function fvGuide() {
    const D = ORI_FV, m = fvMod(), inv = fvInv(), tg = fvTg(), tot = fvTot(), kwp = tot * m.p / 1000;
    if (FV_STEPS.indexOf(FV.gs) < 0) FV.gs = 'incl';
    const st = FV.gs, i = FV_STEPS.indexOf(st), dirN = (FV_DIR.find((x) => x[0] === FV.asp) || [0, FV.asp + '°'])[1];
    // al passo delle stringhe l'app propone da sola, ogni volta che sono cambiati tetto, moduli o inverter
    if (st === 'str') { const key = [FV.mod, FV.inv, FV.tg, FV.sup, FV.tMin, window.ttSig ? ttSig() : ''].join('|'); if (FV.gKey !== key) { FV.gKey = key; fvProponi(); } }
    $('fvPj').classList.toggle('gdOff', st !== 'ris');
    let h = psModo() + psTop(i + 1, FV_STEPS.length, FV_SNOM[st]);
    h += psElenco({ key: 'fvi', L: FV_STEPS, lab: FV_PLB, ok: fvOk, cur: st, esito: (x) => { if (x === 'cavi' || x === 'prot') return fvCvEsito(fvCv()); if (x !== 'ctrl' && x !== 'ris') return null; const ch = fvChecks(); return ch.some((c) => c.lv === 'err') ? 'ko' : ch.some((c) => c.lv === 'warn') ? 'riv' : null; } });
    if (st === 'incl') {
      h += psQ('Quanto è inclinato il tetto?', 'L’angolo della falda rispetto all’orizzontale. Un tetto piano è 0°. Parto da 30°: metti quello del tuo tetto.') +
        (typeof fvTtHtml === 'function' ? fvTtHtml() : '') + (FV.tetto && window.ttLegato && ttLegato() ? '<p class="sNota">Inclinazione presa dal disegno: se la cambi qui sotto, la falda del disegno non comanda più.</p>' : '') +
        '<div class="sCard">' + fvNum('ang', FV.ang, '°', 'Inclinazione') + '</div>' +
        psCos('ang', 'Come lo misuro?', 'Dal disegno della sezione, oppure dalla pendenza: una falda al 30% è inclinata di circa 17°, al 50% di circa 27°, al 58% di circa 30°. Nel Luogo, in Energia, puoi misurarla anche con il telefono.');
    } else if (st === 'orient') {
      h += psQ('Verso dove guarda la falda?', 'Il lato del tetto dove metti i moduli. Più guarda a sud, più produce.') +
        (fvPiu() ? '<p class="ttUso">✓ Più falde dal disegno: ognuna ha il suo orientamento. Qui sotto c’è quello della falda ' + (FV.tetto.scelta + 1) + '.</p>' : '') +
        (FV.tetto && window.ttLegato && ttLegato() && !fvPiu() ? '<p class="ttUso">✓ Dal disegno: la falda guarda verso ' + fvDirTx(FV.asp) + ' (' + fvSg(FV.asp) + '). Se scegli qui sotto, cambi a mano.</p>' : '') +
        '<div class="gdOpts">' + FV_ORI.map((x) => psOpt('data-fa="' + x[0] + '"', x[1], x[2], x[0] === FV.asp)).join('') + '</div>';
    } else if (st === 'sup') {
      h += psQ('Quanto tetto hai per i moduli?', 'La parte di falda libera, senza camini, lucernari e i bordi da lasciare liberi. In metri quadri.') +
        (fvPiu() ? '<p class="ttUso">✓ Più falde dal disegno: i moduli che stanno su ogni falda li conto dalla posa (passo dell’inclinazione). Qui sotto la somma delle superfici.</p>' : fvCap1() !== null ? '<p class="ttUso">✓ Dal disegno: sulla falda ci stanno ' + fvCap1() + ' moduli (posa al passo dell’inclinazione). È questo numero che conta nei controlli.</p>' : '') +
        (FV.tetto && window.ttLegato && ttLegato() && !fvPiu() ? '<p class="ttUso">✓ Dal disegno: ' + fvK(FV.sup, 1) + ' m², ostacoli disegnati già tolti. I bordi liberi non sono tolti: se servono, riduci qui.</p>' : '') +
        '<div class="sCard"><div class="pgSup"><button type="button" data-fn="sup" data-d="-1" aria-label="Meno 5 metri quadri">−</button><span><input type="text" inputmode="decimal" id="fvSupIn" value="' + (FV.supOk ? fvK(FV.sup, 1) : '') + '" placeholder="0" aria-label="Superficie utile in metri quadri"> m²</span><button type="button" data-fn="sup" data-d="1" aria-label="Più 5 metri quadri">+</button></div>' +
        '<p class="sNota">Con i moduli di adesso, ogni modulo occupa circa ' + fvK(m.dim[0] * m.dim[1] / 1e6, 1) + ' m².</p></div>';
    } else if (st === 'freddo') {
      h += psQ('Quanto fa freddo d’inverno, lì?', 'Col freddo la tensione dei moduli sale. L’app ne tiene conto per non superare i limiti dell’inverter.') +
        '<div class="gdOpts">' + [[-10, '−10 °C', 'Il valore usato di solito nelle relazioni tecniche'], [-15, '−15 °C', 'Collina alta o zona fredda'], [-20, '−20 °C', 'Montagna']].map((x) => psOpt('data-ft="' + x[0] + '"', x[1], x[2], x[0] === FV.tMin)).join('') + '</div>' +
        psCos('tm', 'Perché conta?', 'Più fa freddo, più alta è la tensione a vuoto dei moduli. Con una temperatura più bassa le stringhe vengono più corte, cioè con meno moduli in serie.');
    } else if (st === 'moduli') {
      h += psQ('Che moduli usi?', 'Sono esempi presi dalle schede dei produttori. Se non hai ancora scelto, lasciane uno simile a quello che userai.') +
        '<div class="gdOpts">' + FX.moduli.map((x) => psOpt('data-fm="' + x.id + '"', escHtml(x.marca) + ' ' + x.p + ' Wp', escHtml(x.m) + ' · ' + x.dim[0] + ' × ' + x.dim[1] + ' mm', x.id === m.id)).join('') + '</div>' +
        (m.nota ? '<p class="sNota">' + escHtml(m.nota) + '</p>' : '') + fvEx(m.fonte) +
        psCos('wp', 'Cosa vuol dire Wp?', 'Watt di picco: la potenza del modulo in condizioni di prova standard. 430 Wp vuol dire che il modulo, in pieno sole e a 25 °C, dà 430 watt.');
    } else if (st === 'fasi') {
      h += psQ('L’allaccio è monofase o trifase?', 'Lo vedi sul contatore o sulla bolletta. Le case di solito sono monofase.') +
        '<div class="gdOpts">' + psOpt('data-ff="1"', 'Monofase', '230 V · inverter fino a 6 kW', FV.fasi === 1) + psOpt('data-ff="3"', 'Trifase', '400 V · per impianti più grandi', FV.fasi === 3) + '</div>';
    } else if (st === 'bat') {
      h += psQ('Vuoi anche una batteria?', 'La batteria conserva l’energia del giorno per la sera. Serve un inverter adatto (ibrido).') +
        '<div class="gdOpts">' + psOpt('data-fvb="0"', 'No, senza batteria', 'Solo moduli e inverter', !FV.bat) + psOpt('data-fvb="1"', 'Sì, con batteria', 'Al passo dopo ti mostro solo gli inverter adatti', FV.bat) + '</div>';
    } else if (st === 'inv') {
      const list = FX.inverter.filter((x) => x.fasi === FV.fasi && (!FV.bat || x.bat));
      h += psQ('Che inverter usi?', 'L’inverter trasforma la corrente dei moduli in quella di casa. Scegli il modello, poi la taglia (la potenza).') +
        '<div class="gdOpts">' + list.map((x) => psOpt('data-fi="' + x.id + '"', escHtml(x.marca), escHtml(x.serie) + ' · ' + x.n + ' ingressi' + (x.bat ? ' · per batteria' : ''), x.id === inv.id)).join('') + '</div>' +
        (FV.bat && !inv.bat ? '<p class="sNota"><b>Questo inverter non regge la batteria:</b> scegline uno dell’elenco.</p>' : '') +
        '<p class="psSub">Taglia</p><div class="sCard"><div class="fvChips">' + inv.taglie.map((x, k) => '<button type="button" data-fg="' + k + '"' + (x === tg ? ' class="on"' : '') + '>' + fvK(x.pac / 1000, 1) + ' kW</button>').join('') + '</div>' +
        '<p class="sNota">Una regola semplice: la potenza dei moduli tra il 70% e il 120% della taglia. Al passo dopo te lo controllo io.</p></div>' + fvEx(inv.fonte);
    } else if (st === 'str') {
      const rg = fvRangeSerie(m, inv, tg, { tMin: FV.tMin }), r = tot ? fvDcAc(m, tot, tg) : 0;
      h += psQ('Come colleghi i moduli?', 'I moduli si mettono in fila (in serie) a formare una stringa. Ti ho già proposto come farlo: se va bene, vai avanti.') +
        '<div class="sCard psRis"><div class="pgBig"><span>Impianto</span><b>' + fvK(kwp, 2) + ' <small>kWp</small></b><span>' + tot + ' moduli · ' + (r ? Math.round(r * 100) + '% della taglia dell’inverter' : 'nessuna stringa') + '</span></div>' +
        (function () { let s = ''; for (let k = 0; k < inv.n; k++) { const c = FV.cfg[k]; if (c.s) s += '<div class="sKv"><span>Ingresso ' + (k + 1) + (fvPiu() ? ' · falda ' + (ttFaldaDi(k) + 1) : '') + '</span><b>' + c.s + (c.s === 1 ? ' stringa' : ' stringhe') + ' da ' + c.n + ' moduli</b></div>'; } return s; })() +
        (fvPiu() ? '<p class="sNota">Ogni ingresso su una falda: la falda la cambi in «Cambia a mano».</p>' : '') +
        '<button type="button" class="sBtn" id="fvAuto">Proponi di nuovo</button></div>' +
        '<details class="psCos" data-k="man"><summary>Cambia a mano</summary><div><div class="fvRg">Con questo modulo e ' + FV.tMin + ' °C: da <b>' + rg.nMin + '</b> a <b>' + rg.nMax + '</b> moduli in serie per stringa.</div>';
      for (let k = 0; k < inv.n; k++) { const c = FV.cfg[k]; h += '<div class="fvIn"><div class="cdT">Ingresso ' + (k + 1) + (c.s ? '' : ' · non usato') + '</div>' + fvNum('n' + k, c.n, 'moduli', 'In serie') + fvNum('s' + k, c.s, c.s === 1 ? 'stringa' : 'stringhe', 'Stringhe in parallelo (max ' + inv.spm + ')') + fvFaldaChips(k) + '</div>'; }
      h += '</div></details>' +
        psCos('mppt', 'Cosa sono stringa e ingresso?', 'Una stringa è una fila di moduli collegati uno dopo l’altro. L’inverter ha uno o più ingressi (MPPT): ognuno regola le sue stringhe. Due ingressi servono anche per due falde con orientamenti diversi.');
    } else if (st === 'ctrl') {
      const ch = fvChecks(), err = ch.filter((x) => x.lv === 'err').length, warn = ch.filter((x) => x.lv === 'warn').length;
      h += psQ(err ? 'Qualcosa non va' : warn ? 'Quasi tutto a posto' : 'Tutto compatibile', err ? 'Le righe con ✗ vanno sistemate: torna indietro e cambia moduli, inverter o stringhe.' : warn ? 'Le righe con ! sono da guardare, ma l’impianto funziona.' : 'Tensioni e correnti stanno nei limiti di inverter e moduli.') +
        '<div class="sCard">' + fvCkHtml(ch, inv) + '</div>' +
        psCos('reg', 'Cosa controllo?', 'Che al freddo la tensione non superi i limiti; che a caldo e a freddo resti nella finestra in cui l’inverter lavora bene; che le correnti stiano nei limiti di ogni ingresso; che la potenza dei moduli sia tra il 70% e il 120% di quella dell’inverter; che i moduli stiano sul tetto. <a href="' + FX.regole.fonte + '" target="_blank" rel="noopener">Esempio di relazione ›</a>');
    } else if (st === 'prod') {
      h += psQ('Quanta energia produce?', 'Chiedo a PVGIS, il servizio della Commissione europea, per il punto del progetto. Serve la rete. Puoi anche saltare questo passo.') +
        '<div class="sCard"><p class="sNota">' + fvPvDesc(kwp, dirN) + ', perdite di sistema 14%.</p>' +
        '<div class="btRow"><button type="button" class="btP" id="fvPvgis"' + (FV.pvBusy || !tot ? ' disabled' : '') + '>' + (FV.pvBusy ? 'Chiedo a PVGIS…' : 'Calcola la produzione') + '</button></div>' +
        (FV.pvErr ? '<p class="pvErr">' + escHtml(FV.pvErr) + '</p>' : '') +
        (FV.pv ? '<div class="pvBig"><div><b>' + fmtInt(FV.pv.ey) + '</b><span>kWh all’anno</span></div><div><b>' + fmtInt(FV.pv.ey / FV.pv.kwp) + '</b><span>kWh per kWp</span></div></div>' +
          (Math.abs(FV.pv.kwp - kwp) > 0.01 ? '<p class="sNota">Calcolato per ' + fvK(FV.pv.kwp, 2) + ' kWp: ricalcola dopo le modifiche.</p>' : '') + fvValuta(kwp, tot) : '') +
        '<p class="sitSrc">PVGIS © Unione europea, JRC. <a href="https://re.jrc.ec.europa.eu/pvg_tools/it/" target="_blank" rel="noopener">Apri PVGIS ›</a></p></div>';
    } else if (st === 'cavi') {
      const R = fvCv();
      h += psQ('Che cavi servono?', 'Dimmi quanto sono lunghi e dove passano: calcolo la sezione dalla corrente e dalla caduta di tensione.') + fvCvDomCavi(true) +
        '<p class="psSub">Risultato</p><div id="fvCvRc">' + (R ? fvCvRisCavi(R) : '<div class="sCard"><p class="sNota">Servono le stringhe: torna al passo Stringhe.</p></div>') + '</div>' +
        psCos('cvsez', 'Perché due verifiche?', 'Il cavo deve reggere la corrente senza scaldarsi troppo (portata) e non deve far perdere troppa tensione lungo la strada (caduta). Si prende la sezione che soddisfa tutte e due.');
    } else if (st === 'prot') {
      const R = fvCv();
      h += psQ('Che protezioni servono?', 'Quattro domande sulle schede e sull’edificio, più una facoltativa; il resto lo calcolo io.') + fvCvDomProt(true) +
        '<p class="psSub">Risultato</p><div id="fvCvRp">' + (R ? fvCvRisProt(R) : '') + '</div>';
    } else if (st === 'schema') {
      const L = D.ALL.filter((x) => FV.bat || x.id !== 'bat'), sel = L.some((x) => x.id === FV.sel) ? FV.sel : 'mod';
      FV.sel = sel;
      h += psQ('Com’è fatto l’impianto, pezzo per pezzo?', 'Lo schema unifilare: dai moduli alla rete. Tocca un pezzo per vedere cosa serve.') +
        '<div class="sCard"><div class="fvChain">' + L.map((x, k) => (k ? '<span class="fvLk ' + (x.c === 'dc' || (L[k - 1] && L[k - 1].c === 'dc' && x.id === 'inv') ? 'dc' : 'ac') + '" aria-hidden="true"></span>' : '') + '<button type="button" data-n="' + x.id + '" class="fvNd' + (x.id === sel ? ' on' : '') + '"><i>' + (k + 1) + '</i>' + escHtml(x.t) + '</button>').join('') + '</div>' +
        '<p class="sLeg"><i class="b" style="border-top-color:#C8902A;border-top-style:solid;margin-left:0"></i>continua (DC) <i class="a" style="border-top-color:var(--acc);margin-left:8px"></i>alternata (AC)</p>' +
        '<div class="fvPanel" id="fvPanel">' + fvPanel(sel, L) + '</div></div>' + fvSchemaHtml() +
        psCos('dcac', 'Continua e alternata?', 'I moduli danno corrente continua (DC): dai moduli all’inverter. L’inverter la trasforma in alternata (AC), quella delle prese di casa e della rete.');
    } else {
      h += psQ('Ecco il tuo impianto', 'Riepilogo, regole di posa e pratica edilizia. Poi salvalo nel progetto.') +
        '<div class="sCard psRis"><div class="pgBig"><span>Impianto</span><b>' + fvK(kwp, 2) + ' <small>kWp</small></b><span>' + tot + ' moduli ' + escHtml(m.marca) + ' da ' + m.p + ' Wp</span></div>' +
        '<div class="sKv"><span>Inverter</span><b>' + escHtml(tg.m) + '</b></div><div class="sKv"><span>Tetto</span><b>' + FV.ang + '° verso ' + escHtml(dirN) + '</b></div>' +
        '<div class="sKv"><span>Batteria</span><b>' + (FV.bat ? 'sì' : 'no') + '</b></div>' +
        (FV.pv ? '<div class="sKv"><span>Produzione (PVGIS)</span><b>' + fmtInt(FV.pv.ey) + ' kWh/anno</b></div>' : '') +
        (FV.pv && FV.pv.ideal && FV.pv.ang === FV.ang && FV.pv.asp === FV.asp && Math.abs(FV.pv.kwp - kwp) <= 0.01 && (FV.pv.key || '') === fvPvKey() ? '<div class="sKv"><span>Voto della produzione</span><b>' + String(Math.round(Math.min(1, FV.pv.ey / FV.pv.ideal.ey) * 100) / 10).replace('.', ',') + ' su 10</b></div>' : '') +
        (function () { const n = fvChecks().filter((x) => x.lv === 'err').length; return n ? '<p class="sNota"><b>' + (n === 1 ? 'Un controllo non è superato' : n + ' controlli non sono superati') + ':</b> guarda il passo dei controlli.</p>' : ''; })() + '</div>' +
        '<p class="psSub">Quanto costa</p>' + fvCoHtml() +
        '<p class="psSub">Posa e titolo edilizio</p><div class="sCard"><p class="sNota">Come vanno messi i moduli perché l’impianto valga per l’obbligo rinnovabili, e che pratica serve.</p>' + D.posa.map((r) => '<div class="sKv"><span>' + escHtml(r[0]) + '</span><b>' + escHtml(r[1]) + '</b></div>').join('') +
        '<button type="button" class="sBtn" id="fvToObb">Quanta potenza chiede la legge</button></div>' +
        '<button type="button" class="sBtn pri" id="fvSave">' + (FV.edit ? 'Salva le modifiche' : 'Salva nel progetto') + '</button>' +
        '<details class="psCos" data-k="fo"><summary>Da dove vengono i numeri</summary><div><p>Posa: D.Lgs. 199/2021, Allegato III, Sezione C (GU n. 15 del 20/1/2026). Titolo: D.Lgs. 190/2024, art. 7 e Allegato A, vigente al 16/11/2026: attività libera se l’impianto è integrato nella copertura con la stessa inclinazione, o a servizio di un edificio fuori dalla zona A. Per alcuni vincoli paesaggistici basta l’autorizzazione (art. 7, c. 4–6).</p>' +
        '<p>Moduli e inverter sono esempi presi dalle schede pubbliche dei produttori (raccolta del 9/12/2026); i marchi sono dei rispettivi proprietari. Fonti delle schede dei componenti lette il 16/11/2026: CEI 0-21 edizione 2026-07; TIME di ARERA (delibera 616/2023 come modificata dalla 325/2024); D.Lgs. 190/2024; quesiti del CEI sulla CEI 64-8:2024. Le voci «Da verificare» dipendono da norme non lette (CEI 64-8 sez. 712, CEI 82-25, CEI 81-10). Il progetto dell’impianto è sempre richiesto (DM 37/2008, art. 5) e questa pagina non lo sostituisce.</p></div></details>';
    }
    const o = fvOk(st);
    h += psNav({ back: i > 0, next: o[0], why: o[1], nextTx: st === 'ris' ? 'Ricomincia dal tetto' : st === 'prod' && !FV.pv ? 'Avanti, senza produzione' : 'Avanti' });
    const y = $('fvi').scrollTop;
    psPaint($('fviBody'), h);
    $('fvi').scrollTop = y;
    if (st === 'ris') pjEditBar('fvPj', 'orientis.impianti', FV.edit);
  }
  // v103: valutazione della produzione, come l'edificio di riferimento: stesso impianto (stessi kWp) con angoli ottimali del luogo
  /* v114 – proposta con più falde: gli ingressi vanno sulle falde più rivolte a sud (a pari orientamento, la più grande),
     una falda per ingresso; ogni ingresso ha le sue stringhe (stesso numero di moduli dentro l'ingresso), e su ogni falda
     non si mettono più moduli di quanti ci stanno. Si cerca la potenza più vicina al 110% della taglia, tra 70% e 120%. */
  function fvProponiPiu(m, inv, tg, R, rg) {
    const T = fvTT(), ord = T.falde.map((f, i) => ttInfo(i)).filter((x) => x.cap >= rg.nMin && Math.abs(x.az) <= 112.5).sort((a, b) => Math.abs(a.az) - Math.abs(b.az) || b.cap - a.cap);
    if (!ord.length) return false;
    let best = null;
    for (let used = 1; used <= Math.min(inv.n, ord.length); used++) {
      const opz = [];
      for (let k = 0; k < used; k++) { const o = []; for (let n = rg.nMin; n <= rg.nMax; n++) for (let s = 1; s <= inv.spm; s++) if (n * s <= ord[k].cap && fvVerifica(m, inv, tg, n, s, R, k).ok) o.push([n, s]); opz.push(o); }
      if (opz.some((o) => !o.length)) continue;
      const giro = (k, sc) => {
        if (k === used) {
          const tot = sc.reduce((a, x) => a + x[0] * x[1], 0), r = tot * m.p / tg.pac;
          if (tot * m.p > tg.pdc || r < FX.regole.dcacMin || r > FX.regole.dcacMax) return;
          const v = Math.abs(r - 1.1) + (used > 1 ? 0 : 0.02);
          if (!best || v < best.v) best = { v: v, sc: sc.slice(), used: used };
          return;
        }
        opz[k].forEach((x) => { sc.push(x); giro(k + 1, sc); sc.pop(); });
      };
      giro(0, []);
    }
    if (!best) return false;
    const cfg = []; for (let k = 0; k < Math.max(2, inv.n); k++) cfg.push(k < best.used ? { n: best.sc[k][0], s: best.sc[k][1], f: ord[k].i } : { n: (FV.cfg[k] && FV.cfg[k].n) || 7, s: 0, f: ord[0].i });
    FV.cfg = cfg; return true;
  }
  // scelta della falda per ogni ingresso (con più falde)
  function fvFaldaChips(k) {
    if (!fvPiu() || !FV.cfg[k] || !FV.cfg[k].s) return '';
    const T = fvTT(), f = ttFaldaDi(k);
    return '<p class="cvQ">Sulla falda</p><div class="fvChips">' + T.falde.map((x, i) => { const n = ttInfo(i); return '<button type="button" data-ttf="' + k + '" data-ttfi="' + i + '"' + (i === f ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + (i + 1) + ' · ' + fvDirTx(n.az) + '</button>'; }).join('') + '</div>';
  }
  function fvDirTx(a) {
    const n = Math.abs(a), l = a < 0 ? 'Est' : 'Ovest';
    return n <= 22 ? 'sud' : n <= 67 ? (a < 0 ? 'sud-est' : 'sud-ovest') : n <= 112 ? l.toLowerCase() : n <= 157 ? (a < 0 ? 'nord-est' : 'nord-ovest') : 'nord';
  }
  const fvSg = (a) => (a > 0 ? '+' : a < 0 ? '−' : '') + Math.abs(Math.round(a)) + '°';
  function fvValuta(kwp, tot) {
    const P = FV.pv; if (!P) return '';
    if (!P.ideal) return '<p class="sNota">Per la valutazione serve il confronto con il caso ideale: tocca «Calcola la produzione» di nuovo.</p>';
    if (P.ang !== FV.ang || P.asp !== FV.asp || Math.abs(P.kwp - kwp) > 0.01 || (P.key || '') !== fvPvKey()) return '<p class="sNota">Hai cambiato tetto o moduli dopo il calcolo: ricalcola la produzione per aggiornare la valutazione.</p>';
    if (P.falde) return fvValutaPiu(P, kwp, tot);
    const ey = P.ey, id = P.ideal, r = Math.min(1, ey / id.ey), pc = Math.round(r * 100);
    const voto = String(Math.round(r * 100) / 10).replace('.', ',');
    const cl = r >= 0.9 ? ['info', r >= 0.95 ? 'Ottimo' : 'Buono'] : r >= 0.8 ? ['media', 'Discreto'] : ['alta', 'Da migliorare'];
    const tEy = P.tilt ? Math.max(ey, Math.min(id.ey, P.tilt.ey)) : ey, perI = Math.round(tEy - ey), perO = Math.round(id.ey - tEy);
    let h = '<h5 class="pvH">Valutazione della produzione</h5><div class="pvVal"><div class="pvVoto"><b>' + voto + '</b><span>su 10</span></div><div><span class="tg ' + cl[0] + '">' + cl[1] + '</span><p class="sNota">Produci il <b>' + pc + '%</b> del caso ideale: lo stesso impianto (' + fvK(kwp, 2) + ' kWp) con ' + Math.round(id.ang) + '° di inclinazione verso ' + fvDirTx(id.asp) + ' (' + fvSg(id.asp) + '), che renderebbe ' + fmtInt(id.ey) + ' kWh all’anno.</p></div></div>';
    const su = [];
    if (perI + perO >= 0.01 * ey) su.push('Rispetto al caso ideale perdi circa ' + fmtInt(perI + perO) + ' kWh all’anno' + (perI > 0 && perO > 0 ? ': ' + fmtInt(perI) + ' per l’inclinazione e ' + fmtInt(perO) + ' per l’orientamento.' : perI > 0 ? ', tutti per l’inclinazione.' : ', tutti per l’orientamento.'));
    if (P.tilt && Math.abs(FV.ang - P.tilt.ang) >= 5 && P.tilt.ey - ey >= 0.01 * ey) {
      const g = Math.round(P.tilt.ey - ey);
      su.push(FV.ang < 8
        ? 'Il tetto è piano: inclinando i moduli di ' + Math.round(P.tilt.ang) + '° con dei supporti (restando verso ' + fvDirTx(FV.asp) + ') guadagni circa ' + fmtInt(g) + ' kWh all’anno (+' + Math.round(g / ey * 100) + '%). Con l’inclinazione le file si fanno ombra: servono distanze tra le file e sul tetto stanno meno moduli. Il calcolo non lo considera: da riscontrare.'
        : 'Con l’inclinazione ottimale di ' + Math.round(P.tilt.ang) + '° (restando verso ' + fvDirTx(FV.asp) + ') guadagneresti circa ' + fmtInt(g) + ' kWh all’anno (+' + Math.round(g / ey * 100) + '%). Su una falda l’inclinazione è quella del tetto: si cambia solo con strutture di supporto.');
    }
    if (perO >= 0.01 * ey && Math.abs(FV.asp - id.asp) >= 20) su.push('La falda guarda a ' + fvDirTx(FV.asp) + ' (' + fvSg(FV.asp) + '): il lato migliore qui è ' + fvDirTx(id.asp) + '. Se hai un’altra falda più rivolta a sud, valuta di metterci i moduli.');
    const m = fvMod(), tg = fvTg(), c1 = fvCap1(), mx = c1 !== null ? c1 : Math.floor(FV.sup / (m.dim[0] * m.dim[1] / 1e6));
    if (tot && mx > tot) {
      const kx = mx * m.p / 1000, gx = Math.round(ey * kx / kwp - ey), okInv = kx * 1000 <= tg.pdc && fvDcAc(m, mx, tg) <= FX.regole.dcacMax;
      su.push('Sul tetto ci stanno ancora fino a ' + mx + ' moduli (' + fvK(kx, 2) + ' kWp), cioè ' + (mx - tot) + ' in più: la produzione crescerebbe di circa ' + fmtInt(gx) + ' kWh all’anno (+' + Math.round(gx / ey * 100) + '%, in proporzione ai kWp). ' + (okInv ? 'Poi controlla stringhe e inverter.' : 'Con l’inverter scelto sarebbe troppo: servirebbe un inverter più grande.'));
    } else if (tot) su.push('I moduli occupano già tutta la superficie utile indicata: più kWp si ottengono solo con moduli di potenza maggiore o con altra superficie.');
    if (perI + perO < 0.01 * ey) su.unshift('L’impianto è già molto vicino al caso ideale.');
    h += '<p class="pvSh">Come migliorare</p><ul class="pvSug">' + su.map((x) => '<li>' + x + '</li>').join('') + '</ul>' +
      '<p class="sNota">Il voto è la produzione rispetto al caso ideale (stessi kWp, angoli ottimali di PVGIS per il luogo): 9,4 vuol dire il 94%. Le parole (Ottimo dal 95%, Buono dal 90%, Discreto dall’80%) sono una scelta dell’app, da riscontrare: nessuna norma le fissa. Non considera consumi di casa, ombre vicine, neve e distanze tra le file.</p>';
    return h;
  }
  // v114: valutazione con più falde: voto rispetto al caso ideale (tutto l'impianto su una falda con gli angoli migliori) e resa di ogni falda
  function fvValutaPiu(P, kwp, tot) {
    const id = P.ideal, r = Math.min(1, P.ey / id.ey), voto = String(Math.round(r * 100) / 10).replace('.', ',');
    const cl = r >= 0.9 ? ['info', r >= 0.95 ? 'Ottimo' : 'Buono'] : r >= 0.8 ? ['media', 'Discreto'] : ['alta', 'Da migliorare'];
    let h = '<h5 class="pvH">Valutazione della produzione</h5><div class="pvVal"><div class="pvVoto"><b>' + voto + '</b><span>su 10</span></div><div><span class="tg ' + cl[0] + '">' + cl[1] + '</span><p class="sNota">Produci il <b>' + Math.round(r * 100) + '%</b> del caso ideale: lo stesso impianto (' + fvK(kwp, 2) + ' kWp) tutto con ' + Math.round(id.ang) + '° verso ' + fvDirTx(id.asp) + ' (' + fvSg(id.asp) + '), che renderebbe ' + fmtInt(id.ey) + ' kWh all’anno.</p></div></div>';
    const rese = P.falde.map((x) => ({ x: x, y: x.ey / x.kwp })), top = Math.max(...rese.map((q) => q.y));
    h += '<p class="pvSh">Falda per falda</p>' + rese.map((q) => '<div class="sKv"><span>Falda ' + (q.x.i + 1) + ' · ' + q.x.ang + '° verso ' + fvDirTx(q.x.asp) + ' · ' + q.x.n + ' moduli</span><b>' + fmtInt(q.x.ey) + ' kWh · ' + fmtInt(q.y) + ' kWh/kWp</b></div>').join('');
    const su = [];
    rese.forEach((q) => { if (q.y < 0.9 * top) su.push('La falda ' + (q.x.i + 1) + ' rende il ' + Math.round((1 - q.y / top) * 100) + '% in meno per kWp della migliore: valuta se spostare moduli sulle falde migliori, se c’è posto.'); });
    const libero = fvPerFalda().reduce((a, x) => a + Math.max(0, x.info.cap - x.n), 0);
    if (libero) su.push('Sulle falde ci sono ancora ' + libero + ' posti liberi per moduli (posa dal disegno): controlla stringhe e inverter prima di aggiungerne.');
    if (!su.length) su.push('Le falde usate rendono in modo simile.');
    return h + '<p class="pvSh">Come migliorare</p><ul class="pvSug">' + su.map((x) => '<li>' + x + '</li>').join('') + '</ul>' +
      '<p class="sNota">Ogni falda è calcolata da PVGIS con i suoi kWp, inclinazione e orientamento; poi si somma. Il voto e le sue parole (Ottimo dal 95%, Buono dal 90%, Discreto dall’80%) sono una scelta dell’app, da riscontrare. Non considera consumi di casa, ombre vicine e neve; con più falde su un solo ingresso le perdite di disaccoppiamento non sono calcolate (qui ogni ingresso sta su una falda).</p>';
  }
  async function fvPvgis() {
    const h = pjHere(); if (h.lat == null) { FV.pvErr = 'Serve un luogo: apri il progetto da un punto sulla mappa.'; fviRender(); return; }
    const kwp = fvTot() * fvMod().p / 1000;
    FV.pvBusy = true; FV.pvErr = ''; fviRender();
    const base = { lat: h.lat.toFixed(5), lon: h.lon.toFixed(5), peakpower: String(Math.round(kwp * 100) / 100), loss: '14', usehorizon: '1' };
    const chiedi = async (extra) => {
      const r = await fetch(CAT_BASE + '/pvgis?' + new URLSearchParams({ ...base, ...extra }).toString()); const j = await r.json();
      const T = j && j.outputs && j.outputs.totals && j.outputs.totals.fixed, F = j && j.inputs && j.inputs.mounting_system && j.inputs.mounting_system.fixed;
      if (!r.ok || !T) throw new Error('risposta non valida');
      return { ey: T.E_y, ang: F && F.slope ? +F.slope.value : null, asp: F && F.azimuth ? +F.azimuth.value : null };
    };
    try {
      if (fvPiu()) {
        // v114: una richiesta per ogni falda usata, con i suoi kWp, inclinazione e orientamento; poi si somma
        const pf = fvPerFalda().filter((x) => x.n), mp = fvMod().p;
        const rs = await Promise.all(pf.map((x) => chiedi({ peakpower: String(Math.round(x.n * mp / 10) / 100), angle: String(x.info.ang), aspect: String(x.info.asp) })));
        const b = await chiedi({ optimalangles: '1' }).catch(() => null);
        const falde = pf.map((x, j) => ({ i: x.i, n: x.n, kwp: x.n * mp / 1000, ang: x.info.ang, asp: x.info.asp, ey: rs[j].ey }));
        FV.pv = { ey: falde.reduce((a, x) => a + x.ey, 0), kwp: kwp, ang: FV.ang, asp: FV.asp, ideal: b && b.ang !== null && b.asp !== null ? b : null, tilt: null, falde: falde, key: fvPvKey() };
      } else {
      const [a, b, c] = await Promise.all([chiedi({ angle: String(FV.ang), aspect: String(FV.asp) }), chiedi({ optimalangles: '1' }).catch(() => null), chiedi({ optimalinclination: '1', aspect: String(FV.asp) }).catch(() => null)]);
      FV.pv = { ey: a.ey, kwp: kwp, ang: FV.ang, asp: FV.asp, ideal: b && b.ang !== null && b.asp !== null ? b : null, tilt: c && c.ang !== null ? c : null };
      }
    } catch (e) { FV.pvErr = 'Calcolo non riuscito: ' + describeError(e) + '. Riprova tra poco.'; }
    FV.pvBusy = false; fviRender();
  }
  function fvLoad(y) {
    FV.edit = y.id; FV.bat = !!y.accumulo; FV.gs = 'ris'; FV.supOk = true; FV.tetto = null; FV.ttErr = ''; if (window.ttReset) ttReset();
    if (y.cfg) Object.assign(FV, JSON.parse(JSON.stringify(y.cfg)));
    FV.cv = Object.assign({}, FV_CV0, y.cfg && y.cfg.cv ? y.cfg.cv : {});
  }
  window.fvLoad = fvLoad;
  fvProponi();
  function pgOpen(p) {
    navPush(p);
    if (p === 'obb') obbRender(); else fviRender();
    setText(p + 'BackTx', NAV_NOMI[navPrev(p)]);
    studioHidePg(); $(p).hidden = false; $(p).scrollTop = 0;
  }
  ['obb', 'fvi'].forEach((p) => $(p + 'Back').addEventListener('click', () => { haptic(); navGo(navPrev(p)); }));
  $('obbBody').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.psesp) { haptic(); psSetEsp(d.psesp === '1'); obbRender(); $('obb').scrollTop = 0; return; }
    if (d.psto) { haptic(); OB.gs = psSalta(OB_STEPS, obOk, d.psto); obbRender(); $('obb').scrollTop = 0; return; }
    if (d.psgo) {
      haptic();
      const i = OB_STEPS.indexOf(OB.gs);
      if (+d.psgo > 0) { if (OB.gs === 'ris') { OB.gs = 'caso'; } else { if (!obOk(OB.gs)[0]) return; OB.gs = OB_STEPS[i + 1]; } }
      else OB.gs = OB_STEPS[Math.max(0, i - 1)];
      obbRender(); $('obb').scrollTop = 0; return;
    }
    if (d.caso !== undefined) { haptic(); OB.caso = +d.caso; OB.cOk = true; obbRender(); return; }   // v80: la scelta resta sul passo; si va avanti con «Avanti»
    if (d.obp !== undefined) { haptic(); OB.pub = d.obp === '1'; OB.pOk = true; obbRender(); return; }
    if (d.sup) { haptic(); OB.sup = Math.max(20, Math.min(5000, (OB.sup || 0) + +d.sup)); obbRender(); return; }
    if (d.oga) { haptic(); navGo('guida'); return; }
    if (d.ofv) { haptic(); pgOpen('fvi'); }
  });
  const obSupRead = (v) => { v = parseFloat(String(v).replace(',', '.')); return isFinite(v) && v > 0 ? Math.max(20, Math.min(5000, Math.round(v))) : 0; };
  $('obbBody').addEventListener('input', (e) => {
    if (e.target.id !== 'obSup' || PS.esp) return;
    OB.sup = obSupRead(e.target.value); const o = obOk(OB.gs); psNavSet($('obbBody'), o[0], o[1]);
  });
  $('obbBody').addEventListener('change', (e) => {
    if (e.target.id === 'obPub') { OB.pub = e.target.checked; OB.pOk = true; obbRender(); }
    // nel modo guidato non si ridisegna: il tocco su Avanti subito dopo aver scritto deve arrivare al tasto
    if (e.target.id === 'obSup') { OB.sup = obSupRead(e.target.value); if (PS.esp) obbRender(); }
  });
  $('fviBody').addEventListener('click', (e) => {
    if (e.target.closest('#fvScV')) { FV.scBig = !FV.scBig; const v = $('fvScV'); v.classList.toggle('big', FV.scBig); v.nextElementSibling.textContent = FV.scBig ? 'Scorri per leggerlo; tocca per rimpicciolire.' : 'Tocca il disegno per ingrandirlo.'; return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'fvScPdf' || b.id === 'fvScDxf') { haptic(); fvScScarica(b.id === 'fvScPdf' ? 'pdf' : 'dxf'); return; }
    const d = b.dataset;
    if (d.fs) { const t = $('fs-' + d.fs); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    haptic();
    if (d.psesp) { psSetEsp(d.psesp === '1'); fviRender(); $('fvi').scrollTop = 0; return; }
    if (d.psto) { FV.gs = psSalta(FV_STEPS, fvOk, d.psto); fviRender(); $('fvi').scrollTop = 0; return; }
    if (d.psgo) {
      const i = FV_STEPS.indexOf(FV.gs);
      if (+d.psgo > 0) { if (FV.gs === 'ris') { FV.gs = 'incl'; FV.edit = null; } else { if (!fvOk(FV.gs)[0]) return; FV.gs = FV_STEPS[Math.min(FV_STEPS.length - 1, i + 1)]; } }
      else FV.gs = FV_STEPS[Math.max(0, i - 1)];
      fviRender(); $('fvi').scrollTop = 0; return;
    }
    if (d.fvb !== undefined) {
      FV.bat = d.fvb === '1';
      if (FV.bat && !fvInv().bat) { const y = FX.inverter.find((x) => x.bat && x.fasi === FV.fasi); if (y) { FV.inv = y.id; FV.tg = Math.min(FV.tg, y.taglie.length - 1); FV.cfg.forEach((c) => { c.s = Math.min(c.s, y.spm); }); } }
      if (!FV.bat && FV.sel === 'bat') FV.sel = 'inv';
      fviRender(); return;
    }
    if (d.cvcd) { FV.cv.cDc = d.cvcd; fviRender(); return; }
    if (d.cvca) { FV.cv.cAc = d.cvca; fviRender(); return; }
    if (d.cvpd) { FV.cv.posaDc = d.cvpd; fviRender(); return; }
    if (d.cvpa) { FV.cv.posaAc = d.cvpa; fviRender(); return; }
    if (d.cvtd) { FV.cv.tDc = +d.cvtd; fviRender(); return; }
    if (d.cvta) { FV.cv.tAc = +d.cvta; fviRender(); return; }
    if (d.cvvd) { FV.cv.dvDc = +d.cvvd; fviRender(); return; }
    if (d.cvva) { FV.cv.dvAc = +d.cvva; fviRender(); return; }
    if (d.cvrcd) { FV.cv.rcd = d.cvrcd; fviRender(); return; }
    if (d.cvlps) { FV.cv.lps = d.cvlps; fviRender(); return; }
    if (d.cvcl2) { FV.cv.cl2 = d.cvcl2; fviRender(); return; }
    if (d.cvm2) { FV.cv.m2 = d.cvm2; fviRender(); return; }
    if (d.cvidn) { FV.cv.idn = FV.cv.idn === +d.cvidn ? 0 : +d.cvidn; fviRender(); return; }
    if (d.cv33) { FV.cv.oltre33 = d.cv33 === '1'; fviRender(); return; }
    if (d.fn === 'cvgr') { const nS = fvCv() ? fvCv().dc.nStr : 1, g = FV.cv.grDc > 0 ? FV.cv.grDc : nS; FV.cv.grDc = Math.max(1, Math.min(9, g + +d.d)); fviRender(); return; }
    if (d.fn === 'cvga') { FV.cv.grAc = Math.max(1, Math.min(9, FV.cv.grAc + +d.d)); fviRender(); return; }
    if (d.fn === 'sup' && !PS.esp) { if (!FV.supOk) { FV.sup = 0; FV.supOk = true; } FV.sup = Math.max(5, Math.min(2000, FV.sup + +d.d * 5)); fviRender(); return; }
    if (d.n) { FV.sel = d.n; $('fvPanel').innerHTML = fvPanel(FV.sel, ORI_FV.ALL.filter((x) => FV.bat || x.id !== 'bat')); $('fviBody').querySelectorAll('.fvNd').forEach((x) => x.classList.toggle('on', x.dataset.n === FV.sel)); return; }
    if (d.fm) FV.mod = d.fm;
    else if (d.fi) { FV.inv = d.fi; const inv = fvInv(); FV.fasi = inv.fasi; FV.tg = Math.min(FV.tg, inv.taglie.length - 1); FV.cfg.forEach((c) => { c.s = Math.min(c.s, inv.spm); }); }
    else if (d.ff) { FV.fasi = +d.ff; if (fvInv().fasi !== FV.fasi || (FV.bat && !fvInv().bat)) { FV.inv = (FX.inverter.find((x) => x.fasi === FV.fasi && (!FV.bat || x.bat)) || FX.inverter.find((x) => x.fasi === FV.fasi)).id; FV.tg = 0; } }
    else if (d.fg) FV.tg = +d.fg;
    else if (d.fa !== undefined) FV.asp = +d.fa;
    else if (d.ft) FV.tMin = +d.ft;
    else if (d.fn) {
      const dd = +d.d, k = d.fn;
      if (k === 'ang') FV.ang = Math.max(0, Math.min(90, FV.ang + dd * 5));
      else if (k === 'sup') FV.sup = Math.max(5, Math.min(2000, FV.sup + dd * 5));
      else if (k[0] === 'n') FV.cfg[+k[1]].n = Math.max(1, Math.min(40, FV.cfg[+k[1]].n + dd));
      else if (k[0] === 's') FV.cfg[+k[1]].s = Math.max(0, Math.min(fvInv().spm, FV.cfg[+k[1]].s + dd));
    }
    else if (b.id === 'fvAuto') { if (!fvProponi()) { toast('Nessuna configurazione va bene con questo inverter, modulo e superficie: prova un’altra taglia.', 3500); return; } toast('Configurazione proposta: controlla i passi 4 e 6.', 2200); }
    else if (b.id === 'fvPvgis') { fvPvgis(); return; }
    else if (b.id === 'fvToObb') { pgOpen('obb'); return; }
    else if (b.id === 'fvSave') {
      const m = fvMod(), tg = fvTg(), tot = fvTot(), kwp = Math.round(tot * m.p / 10) / 100;
      const cfg = { sel: FV.sel, mod: FV.mod, inv: FV.inv, tg: FV.tg, fasi: FV.fasi, cfg: FV.cfg, ang: FV.ang, asp: FV.asp, sup: FV.sup, tMin: FV.tMin, bat: FV.bat, pv: FV.pv, cv: FV.cv, tetto: FV.tetto || null };
      const rec = { id: 'i' + Date.now().toString(36), n: 'Impianto ' + fvK(kwp, 2) + ' kWp · ' + tg.m + (FV.bat ? ' con batteria' : ''), kwp: kwp, moduli: tot + ' × ' + m.p + ' Wp', accumulo: FV.bat, cfg: JSON.parse(JSON.stringify(cfg)), d: new Date().toISOString().slice(0, 10) };
      const nErr = fvChecks().filter((x) => x.lv === 'err').length;
      const id = pjSaveItem('orientis.impianti', rec, FV.edit);
      if (id) { FV.edit = id; if (nErr) setTimeout(() => toast('Salvato, ma ' + (nErr === 1 ? 'un controllo non è superato' : nErr + ' controlli non sono superati') + ': riaprilo e guarda il passo 4.', 4000), 3100); }
      return;
    }
    else return;
    fviRender();
  });
  // superficie utile scritta a mano (modo guidato): Avanti si accende subito, senza ridisegnare
  const FV_CVIN = { fvLdc: 'lDc', fvLac: 'lAc', fvIz: 'izMan', fvIcc: 'iccMan', fvIac: 'iacMan', fvTuDc: 'tuDc', fvWDc: 'wDc', fvHDc: 'hDc', fvTuAc: 'tuAc', fvWAc: 'wAc', fvHAc: 'hAc' };
  $('fviBody').addEventListener('input', (e) => {
    const kk = FV_CVIN[e.target.id];
    if (kk) { const v = parseFloat(String(e.target.value).replace(',', '.')); FV.cv[kk] = isFinite(v) && v > 0 ? Math.min(kk === 'lDc' || kk === 'lAc' ? 500 : 999, v) : 0; fvCvAggiorna(); return; }
    if (e.target.id === 'fvScCom' || e.target.id === 'fvScPro') {
      FV.cv[e.target.id === 'fvScCom' ? 'committente' : 'progettista'] = String(e.target.value).slice(0, 60);
      const d = fvSchemaDati(), v = $('fvScV'); if (d && v) v.innerHTML = FVS.svg(FVS.modello(d));
      return;
    }
    if (e.target.id !== 'fvSupIn') return;
    const v = parseFloat(String(e.target.value).replace(',', '.'));
    FV.supOk = isFinite(v) && v > 0; FV.sup = FV.supOk ? Math.max(1, Math.min(2000, v)) : 0;
    const o = fvOk(FV.gs); psNavSet($('fviBody'), o[0], o[1]);
  });
  $('fviBody').addEventListener('change', (e) => { if (e.target.id === 'fvBat') { FV.bat = e.target.checked; if (!FV.bat && FV.sel === 'bat') FV.sel = 'inv'; fviRender(); } });
