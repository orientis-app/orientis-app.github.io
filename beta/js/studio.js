/* Orientis – v43: pagina Studio, tasto «‹» indietro e «Pagine recenti».
   La cronologia sta solo nel browser (chiave orientis.cronologia): le ultime 5 pagine visitate, ognuna una volta sola. */
'use strict';

  const NAV_NOMI = { mappa: 'Mappa', guarda: 'Guarda', punto: 'Luogo', archivio: 'Archivio', studio: 'Studio', strat: 'Stratigrafia', miei: 'Miei', obb: 'Obbligo rinnovabili', fvi: 'Fotovoltaico impianto' };
  const NAV = { sess: [], rec: [] };
  try {
    const r = JSON.parse(localStorage.getItem('orientis.cronologia') || '[]');
    if (Array.isArray(r)) NAV.rec = r.filter((x) => x && NAV_NOMI[x.p] && typeof x.t === 'number').slice(0, 5);
  } catch (e) {}
  function navSave() { try { localStorage.setItem('orientis.cronologia', JSON.stringify(NAV.rec)); } catch (e) {} }
  function navPush(p) {
    if (!NAV_NOMI[p]) return;
    if (NAV.sess[NAV.sess.length - 1] !== p) NAV.sess.push(p);
    if (NAV.sess.length > 30) NAV.sess.shift();
    NAV.rec = [{ p: p, t: Date.now() }].concat(NAV.rec.filter((x) => x.p !== p)).slice(0, 5);
    navSave();
  }
  function navAgo(t) {
    const m = Math.floor((Date.now() - t) / 60000);
    if (m < 1) return 'ora';
    if (m < 60) return m + ' min fa';
    const h = Math.floor(m / 60);
    if (h < 24) return h + (h === 1 ? ' ora fa' : ' ore fa');
    const d = Math.floor(h / 24);
    return d === 1 ? 'ieri' : d + ' giorni fa';
  }
  // pagina da cui si è arrivati (l'ultima diversa da Studio nella sessione), altrimenti Luogo
  function navPrev(cur) {
    cur = cur || 'studio';
    for (let i = NAV.sess.length - 1; i >= 0; i--) if (NAV.sess[i] !== cur && !(cur === 'studio' && STU_PG.indexOf(NAV.sess[i]) >= 0)) return NAV.sess[i];
    return cur !== 'studio' ? 'studio' : 'punto';
  }
  const STU_PG = ['strat', 'obb', 'fvi'];
  function studioHidePg() { STU_PG.forEach((p) => { $(p).hidden = true; }); }
  function studioIsOpen() { return !$('studio').hidden || STU_PG.some((p) => !$(p).hidden); }
  function studioClose(silent) {
    if (!studioIsOpen()) return;
    $('studio').hidden = true;
    studioHidePg();
    if (!silent) navPush('punto');
  }
  function studioRender() {
    const p = PU.view === 'pt' ? PT.cur : null;
    const lat = p ? p.lat : S.lat, lon = p ? p.lon : S.lon;
    const g = groundOf(p);
    const q = g !== null ? g : (!p && S.alt !== null && (S.altAcc === null || S.altAcc <= 25) ? Math.round(S.alt) : null);
    setText('stTitle', 'Studio');
    const bits = [];
    if (lat === null) bits.push('in attesa del GPS');
    else {
      bits.push(p ? comOf(p) : comuneText());
      bits.push(fmtCoord(lat, lon));
      if (q !== null) bits.push(q + ' m s.l.m.');
      const sit = sitoFor(p ? p.com : COM.cur, lat, lon, q);
      if (sit && sit.neve && sit.neve.q) bits.push('neve ' + nf(sit.neve.q, 2) + ' kN/m²');
    }
    setText('stSub', bits.join(' · '));
    setText('stBackTx', NAV_NOMI[navPrev()]);
    const tools = [
      ['fv', 'Produzione fotovoltaica', 'Quanta energia dà un impianto qui (PVGIS)', true],
      ['guida', 'Guida all’intervento', 'Energetico ed edilizio, passo per passo', false],
      ['strat', 'Stratigrafia', 'Pareti e solai: trasmittanza U e limite di legge', true],
      ['rinn', 'Obbligo rinnovabili', 'Quanta energia da fonti rinnovabili serve', true],
      ['fvi', 'Fotovoltaico impianto', 'Schema unifilare e schede dei componenti', true]
    ];
    $('stTools').innerHTML = tools.map((t) => '<button type="button" class="stRow' + (t[3] ? '' : ' na') + '" data-t="' + t[0] + '"><b>' + t[1] + '</b><span>' + (t[3] ? t[2] : 'in arrivo · ' + t[2]) + '</span>' + (t[3] ? '<i>›</i>' : '') + '</button>').join('');
    const cur = NAV.sess[NAV.sess.length - 1];
    const rec = NAV.rec.filter((x) => x.p !== cur).slice(0, 5);
    $('stRecWrap').hidden = !rec.length;
    $('stRec').innerHTML = rec.map((x) => '<button type="button" class="stRow" data-p="' + x.p + '"><b>' + NAV_NOMI[x.p] + '</b><span>' + navAgo(x.t) + '</span><i>›</i></button>').join('');
  }
  function studioOpen() {
    studioHidePg();
    navPush('studio');
    studioRender();
    $('studio').hidden = false;
    $('studio').scrollTop = 0;
  }
  function navGo(p) {
    if (p === 'miei') { setTab('archivio'); setTimeout(miOpen, 0); return; }
    if (p === 'obb' || p === 'fvi') {
      if (TAB.cur !== 'punto') setTab('punto');
      pgOpen(p);
    } else if (p === 'strat') {
      if (TAB.cur !== 'punto') setTab('punto');
      stOpen();
    } else if (p === 'studio') {
      if (TAB.cur !== 'punto') setTab('punto');
      studioOpen();
    } else setTab(p);
  }
  $('stBack').addEventListener('click', () => { haptic(); navGo(navPrev()); });
  $('stRec').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { haptic(); navGo(b.dataset.p); } });
  $('stTools').addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]');
    if (!b) return;
    if (b.dataset.t === 'strat') { stOpen(); return; }
    if (b.dataset.t === 'rinn') { pgOpen('obb'); return; }
    if (b.dataset.t === 'fvi') { pgOpen('fvi'); return; }
    if (b.dataset.t === 'fv') { studioClose(); luSubOpen('ene'); setTimeout(() => { $('puPv').open = true; $('puPv').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); return; }
    toast(b.querySelector('b').textContent + ': in arrivo nelle prossime versioni.', 2500);
  });
