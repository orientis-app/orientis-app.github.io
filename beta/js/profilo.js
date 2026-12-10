/* Orientis – v48 (passo 5): Profilo, I tuoi dati e Tutorial, come le tavole Profilo, Dati e Tutorial del canvas.
   Tutto resta nel browser: orientis.profilo (dati, immagine, voci spuntate, timbro). Il Tutorial sostituisce le vecchie pagine «Come funziona». */
'use strict';
(function () {
  const IC = [
    ['Compasso', 'M12 3.5 A1.6 1.6 0 1 0 12 6.7 A1.6 1.6 0 1 0 12 3.5 M11.3 6.6 L7 20 M12.7 6.6 L17 20 M8.8 14.5 C11 15.6 13 15.6 15.2 14.5', '#E4E9EC', '#4B5B63'],
    ['Ponte', 'M2 11 H22 M3 11 V19 M21 11 V19 M6 19 C6 14 18 14 18 19 M3 7 H21 M3 7 V11 M7.5 7 V11 M12 7 V11 M16.5 7 V11 M21 7 V11 M1.5 21 C4 20 6 22 8.5 21 C11 20 13 22 15.5 21 C18 20 20 22 22.5 21', '#E0EFF1', '#2C6E73'],
    ['Casa', 'M4 11 L12 4 L20 11 V20 H4 Z M10 20 V14 H14 V20', '#E1F0F3', '#1F6B78'],
    ['Montagna', 'M3 19 L9.5 8 L13.5 14.5 L16 11 L21 19 Z', '#E3F0E8', '#36704F'],
    ['Bussola', 'M12 3.5 A8.5 8.5 0 1 0 12 20.5 A8.5 8.5 0 1 0 12 3.5 M15 9 L13.3 13.3 L9 15 L10.7 10.7 Z', '#E2ECF6', '#2F5F8A'],
    ['Squadra', 'M4 4 V20 H20 Z M8 12 V16 H12 Z', '#EDE7F3', '#5E4B7A'],
    ['Foglia', 'M5 19 C5 10 10 5 19 5 C19 14 14 19 5 19 Z M5 19 L13 11', '#E6F2DF', '#3F7A2E'],
    ['Sole', 'M12 8 A4 4 0 1 0 12 16 A4 4 0 1 0 12 8 M12 2.5 V4.5 M12 19.5 V21.5 M2.5 12 H4.5 M19.5 12 H21.5 M5.3 5.3 L6.7 6.7 M17.3 17.3 L18.7 18.7 M5.3 18.7 L6.7 17.3 M17.3 6.7 L18.7 5.3', '#FFF1D6', '#9A6200'],
    ['Edificio storico', 'M3 9 L12 4 L21 9 Z M5 9 V18 M9.5 9 V18 M14.5 9 V18 M19 9 V18 M3 18 H21 M2.5 21 H21.5', '#EFEAE2', '#6E5A44'],
    ['Albero', 'M12 21 V13 M12 3 C8 3 5.5 6 6.5 9.5 C4.5 11.5 6 15 9 14.5 C10 16 14 16 15 14.5 C18 15 19.5 11.5 17.5 9.5 C18.5 6 16 3 12 3 Z', '#E1EFE9', '#2E6B57']
  ];
  const G = [
    ['Chi sei', [['tit', 'Titolo', 'Arch., Ing., Geom., Dott.…'], ['nome', 'Nome e cognome', 'Mario Rossi'], ['albo', 'Ordine o collegio e numero', 'Ordine degli Architetti di …, n. …']]],
    ['Studio e fisco', [['studio', 'Nome dello studio', 'Studio …'], ['ind', 'Indirizzo', 'Via …, CAP, Comune (Provincia)'], ['piva', 'Partita IVA', '01234567890'], ['cf', 'Codice fiscale', 'RSSMRA…']]],
    ['Contatti', [['tel', 'Telefono', '+39 …'], ['mail', 'Email', 'nome@…'], ['pec', 'PEC', 'nome@pec.…']]],
    ['Firma', [['timbro', 'Timbro e firma', 'Carica un’immagine']]]
  ];
  const PERSON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 12 A4 4 0 1 0 12 4 A4 4 0 1 0 12 12 M4.5 20.5 C5.5 16.8 8.4 15 12 15 C15.6 15 18.5 16.8 19.5 20.5"></path></svg>';
  function pfGet() { try { const p = JSON.parse(localStorage.getItem('orientis.profilo') || 'null'); if (p && typeof p === 'object') return Object.assign({ mode: 'ini', icon: 0, v: {}, off: {} }, p); } catch (e) {} return { mode: 'ini', icon: 0, v: {}, off: {} }; }
  function pfSave(p) { try { localStorage.setItem('orientis.profilo', JSON.stringify(p)); return true; } catch (e) { return false; } }
  const PF = { p: pfGet() };
  function ini(p) { const n = String(p.v.nome || '').trim().split(/\s+/).filter(Boolean); return n.length ? (n[0][0] + (n.length > 1 ? n[n.length - 1][0] : '')).toUpperCase() : ''; }
  // immagine del profilo: iniziali, titolo + iniziali, icona; senza nome resta la sagoma di persona
  function avHtml(p, big) {
    const i = ini(p);
    if (p.mode === 'ico') { const c = IC[p.icon] || IC[0]; return { cls: 'ico', st: 'background:' + c[2] + ';color:' + c[3], h: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + c[1] + '"></path></svg>' }; }
    if (!i) return { cls: '', st: '', h: PERSON };
    if (p.mode === 'tit' && p.v.tit) return { cls: 'tit', st: '', h: '<small>' + escHtml(String(p.v.tit).trim()) + '</small><b>' + escHtml(i) + '</b>' };
    return { cls: 'ini', st: '', h: '<b>' + escHtml(i) + '</b>' };
  }
  function avPaint() {
    const a = avHtml(PF.p);
    document.querySelectorAll('.pfAv').forEach((el) => { el.className = 'pfAv ' + a.cls + (el.dataset.sz ? ' ' + el.dataset.sz : ''); el.setAttribute('style', a.st); el.innerHTML = a.h; });
    ['luProf', 'stProf'].forEach((id) => { const el = $(id); if (!el) return; el.classList.toggle('av', !!a.cls); el.setAttribute('style', a.st); el.innerHTML = a.cls ? a.h : PERSON; });
    const hm = document.querySelector('.hmAv'); if (hm) { hm.setAttribute('style', a.st); hm.innerHTML = a.cls === 'ico' ? a.h : a.cls ? '<b>' + escHtml(ini(PF.p)) + '</b>' : PERSON.replace(/20/g, '16'); hm.classList.toggle('av', !!a.cls); }
  }
  /* ---------- Profilo ---------- */
  const DENS_N = { 1: 'Pochi', 2: 'Normali', 3: 'Molti' };
  function prRender() {
    const p = PF.p, th = window.panoTheme ? window.panoTheme.get() : 'auto';
    const sub = [p.v.tit, p.v.albo].filter((x) => x && !p.off[x === p.v.tit ? 'tit' : 'albo']).join(' · ');
    let h = '<button type="button" class="cd prMe" data-pr="dati"><span class="pfAv" data-sz="l"></span><span class="ibT"><b>' + escHtml(p.v.nome || 'Il tuo nome') + '</b><span>' + escHtml(sub || 'Titolo · Albo e numero') + '</span></span><em>Modifica ›</em></button>' +
      '<p class="ftN prNo">Studio, partita IVA, contatti e timbro finiranno nei documenti; le voci non spuntate restano fuori.</p>';
    h += '<div class="cdT pad">Aspetto</div><div class="cd prL"><div class="prR"><span>Tema</span><div class="prSeg">' + [['auto', 'Auto'], ['light', 'Chiaro'], ['dark', 'Scuro']].map((x) => '<button type="button" data-th="' + x[0] + '"' + (x[0] === th ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</div></div>' +
      '<button type="button" class="prR" data-pr="txt"><span>Dimensione del testo</span><em>Normale ›</em></button></div>';
    h += '<div class="cdT pad">Preferenze</div><div class="cd prL">' +
      '<button type="button" class="prR" data-pr="reg"><span>Regione di lavoro</span><em>dal punto ›</em></button>' +
      '<button type="button" class="prR" data-pr="open"><span>Apri l’app in</span><em>Home ›</em></button>' +
      '<button type="button" class="prR" data-pr="dens"><span>Nomi in Guarda</span><em>' + (DENS_N[F.dens] || 'Normali') + ' ›</em></button>' +
      '<button type="button" class="prR" data-pr="tuto"><span>Rivedi come funziona</span><em>›</em></button></div>';
    h += '<div class="cdT pad">Dati</div><div class="cd prL">' +
      '<button type="button" class="prR" data-pr="bak"><span>Copia di sicurezza</span><em>›</em></button>' +
      '<button type="button" class="prR" data-pr="exp"><span>Esporta archivio</span><em>›</em></button>' +
      '<button type="button" class="prR" data-pr="adv"><span>Avanzate (chiavi, server)</span><em>›</em></button></div>' +
      '<p class="ftN prNo">I dati restano solo su questo telefono: fai una copia di sicurezza prima di cambiarlo.</p>';
    $('prBody').innerHTML = h;
    avPaint();
  }
  function prOpen() { prRender(); $('prof').hidden = false; $('prof').scrollTop = 0; }
  function prClose() { $('prof').hidden = true; $('dati').hidden = true; }
  // copia di sicurezza: un file con quello che l'app tiene nel browser (non le foto, che stanno a parte)
  function prBackup() {
    const o = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^(orientis\.|pano\.)/.test(k)) o[k] = localStorage.getItem(k); }
    const blob = new Blob([JSON.stringify({ app: 'Orientis', v: 48, data: new Date().toISOString(), voci: o }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'orientis-copia-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('Copia scaricata: profilo, punti, stratigrafie, materiali, impianti, computi e scarichi. Le foto restano nella galleria.', 5000);
  }
  $('prof').addEventListener('click', (e) => {
    const t = e.target.closest('[data-th]');
    if (t) { haptic(); window.panoTheme.set(t.dataset.th); prRender(); return; }
    const b = e.target.closest('[data-pr]');
    if (!b) return;
    haptic();
    const k = b.dataset.pr;
    if (k === 'dati') { daOpen(); return; }
    if (k === 'dens') { F.dens = F.dens >= 3 ? 1 : F.dens + 1; saveSettings(); prRender(); return; }
    if (k === 'tuto') { tuOpen('Esplora'); return; }
    if (k === 'bak') { prBackup(); return; }
    if (k === 'reg') { toast('La Regione si ricava dal punto scelto (norme regionali, radon, schede climatiche).', 4000); return; }
    if (k === 'open') { toast('L’app si apre dalla Home: su iPhone serve un tocco per i permessi. Scelta in arrivo.', 4000); return; }
    toast(b.querySelector('span').textContent + ': in arrivo nelle prossime versioni.', 2500);
  });
  $('prBack').addEventListener('click', () => { haptic(); prClose(); });
  /* ---------- I tuoi dati ---------- */
  function daRender() {
    const p = PF.p;
    let h = '<div class="cd daAv"><div class="daAvT"><span class="pfAv" data-sz="xl"></span><span class="ibT"><b>Immagine del profilo</b><span>Scegli come vuoi apparire</span></span></div>' +
      '<div class="prSeg w3">' + [['ini', 'Iniziali'], ['tit', 'Titolo + iniziali'], ['ico', 'Icona']].map((x) => '<button type="button" data-am="' + x[0] + '"' + (x[0] === p.mode ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</div>' +
      (p.mode === 'ico' ? '<div class="daIc">' + IC.map((c, i) => '<button type="button" data-ai="' + i + '" aria-label="' + c[0] + '" class="' + (i === p.icon ? 'on' : '') + '" style="background:' + c[2] + ';color:' + c[3] + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + c[1] + '"></path></svg></button>').join('') + '</div>' : '') + '</div>';
    h += '<p class="ftN daNo">Spunta le voci da usare nei documenti. Quelle senza spunta non compaiono, e non restano spazi vuoti.</p>';
    h += G.map((g) => '<div class="cdT pad">' + g[0] + '</div><div class="cd prL">' + g[1].map((f) => {
      const on = !p.off[f[0]];
      const box = '<button type="button" class="daChk' + (on ? ' on' : '') + '" data-ck="' + f[0] + '" aria-pressed="' + on + '" aria-label="Usa nei documenti: ' + f[1] + '"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5 L6.5 12 L13 4.5"></path></svg></button>';
      if (f[0] === 'timbro') return '<div class="daF' + (on ? '' : ' off') + '">' + box + '<label class="daL"><span>' + f[1] + '</span>' + (p.timbro ? '<img class="daTim" src="' + p.timbro + '" alt="Timbro e firma">' : '<em>' + f[2] + '</em>') + '<input type="file" accept="image/*" id="daTimF" hidden></label>' + (p.timbro ? '<button type="button" class="daX" data-tx="1">Togli</button>' : '') + '</div>';
      return '<div class="daF' + (on ? '' : ' off') + '">' + box + '<label class="daL"><span>' + f[1] + '</span><input type="text" data-fv="' + f[0] + '" placeholder="' + escHtml(f[2]) + '" value="' + escHtml(p.v[f[0]] || '') + '" autocomplete="off"' + (f[0] === 'mail' || f[0] === 'pec' ? ' inputmode="email"' : f[0] === 'tel' ? ' inputmode="tel"' : '') + '></label></div>';
    }).join('') + '</div>').join('');
    $('daBody').innerHTML = h;
    avPaint();
  }
  function daOpen() { daRender(); $('dati').hidden = false; $('dati').scrollTop = 0; }
  function daClose() { $('dati').hidden = true; if (!$('prof').hidden) prRender(); avPaint(); }
  $('dati').addEventListener('click', (e) => {
    const b = e.target.closest('[data-am],[data-ai],[data-ck],[data-tx]');
    if (!b) return;
    haptic();
    if (b.dataset.am) PF.p.mode = b.dataset.am;
    if (b.dataset.ai) PF.p.icon = +b.dataset.ai;
    if (b.dataset.ck) PF.p.off[b.dataset.ck] = !PF.p.off[b.dataset.ck];
    if (b.dataset.tx) delete PF.p.timbro;
    pfSave(PF.p); daRender();
  });
  $('dati').addEventListener('input', (e) => { const f = e.target.dataset && e.target.dataset.fv; if (!f) return; PF.p.v[f] = e.target.value; pfSave(PF.p); avPaint(); });
  // timbro: immagine ridotta (lato massimo 600 px) per stare nella memoria del browser
  $('dati').addEventListener('change', (e) => {
    if (e.target.id !== 'daTimF' || !e.target.files || !e.target.files[0]) return;
    const fr = new FileReader();
    fr.onload = () => { const im = new Image(); im.onload = () => {
      const k = Math.min(1, 600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      PF.p.timbro = c.toDataURL('image/png');
      if (!pfSave(PF.p)) { delete PF.p.timbro; toast('Immagine troppo grande per la memoria del browser.', 3500); }
      daRender();
    }; im.src = fr.result; };
    fr.readAsDataURL(e.target.files[0]);
  });
  $('daBack').addEventListener('click', () => { haptic(); daClose(); });
  $('daDone').addEventListener('click', () => { haptic(); daClose(); });
  /* ---------- Tutorial ---------- */
  const TU_SVG = ["<rect width=\"346\" height=\"300\" fill=\"#a9c9de\"></rect>\n      <path d=\"M0 190 L44 156 L88 172 L132 120 L172 146 L212 104 L252 138 L296 120 L346 150 L346 300 L0 300 Z\" fill=\"#8199ad\"></path>\n      <path d=\"M0 222 L80 200 L160 218 L240 188 L346 214 L346 300 L0 300 Z\" fill=\"#62806b\"></path>\n      <path d=\"M-6 252 C 46 246, 88 236, 138 238 S 218 228, 258 222 S 318 214, 352 212\" fill=\"none\" stroke=\"#9fcbe6\" stroke-width=\"3.5\" stroke-linecap=\"round\"></path>\n      <path d=\"M0 268 L346 256 L346 300 L0 300 Z\" fill=\"#334a39\"></path>\n      <g class=\"tu-sway\">\n        <rect x=\"118\" y=\"62\" width=\"110\" height=\"200\" rx=\"22\" fill=\"rgba(10,14,20,0.18)\" stroke=\"#ffffff\" stroke-width=\"2.5\"></rect>\n        <rect x=\"150\" y=\"72\" width=\"46\" height=\"10\" rx=\"5\" fill=\"#ffffff\" opacity=\"0.9\"></rect>\n        <path d=\"M122 186 L146 164 L168 176 L190 142 L224 168\" fill=\"none\" stroke=\"#ffffff\" stroke-width=\"1.4\" stroke-dasharray=\"4 4\"></path>\n        <rect x=\"138\" y=\"118\" width=\"70\" height=\"20\" rx=\"10\" fill=\"#ffffff\" fill-opacity=\"0.85\"></rect>\n        <text x=\"173\" y=\"132\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"600\" fill=\"#1d1d1f\">Montevergine</text>\n        <path d=\"M173 138 V152\" stroke=\"#ffffff\" stroke-width=\"1\"></path>\n        <rect x=\"166\" y=\"194\" width=\"50\" height=\"20\" rx=\"10\" fill=\"#ffffff\" fill-opacity=\"0.85\"></rect>\n        <text x=\"191\" y=\"208\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"600\" fill=\"#1d1d1f\">Ufita</text>\n        <path d=\"M191 214 V229\" stroke=\"#ffffff\" stroke-width=\"1\"></path>\n      </g>", "<rect width=\"346\" height=\"300\" fill=\"#a9c9de\"></rect>\n      <path d=\"M0 170 L40 134 L86 154 L130 98 L172 128 L214 86 L254 120 L296 104 L346 132 L346 300 L0 300 Z\" fill=\"#8199ad\"></path>\n      <path d=\"M0 206 L74 184 L150 202 L226 172 L346 198 L346 300 L0 300 Z\" fill=\"#62806b\"></path>\n      <path d=\"M0 262 L346 250 L346 300 L0 300 Z\" fill=\"#334a39\"></path>\n      <polyline class=\"tu-slide\" points=\"-16,170 24,134 70,154 114,98 156,128 198,86 238,120 280,104 330,132\" fill=\"none\" stroke=\"#8fd3ff\" stroke-width=\"2.2\" stroke-dasharray=\"6 5\" stroke-linejoin=\"round\"></polyline>\n      <path d=\"M40 60 H110 M96 50 L110 60 L96 70\" fill=\"none\" stroke=\"#ffffff\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path>\n      <rect x=\"196\" y=\"40\" width=\"108\" height=\"30\" rx=\"15\" fill=\"#ffffff\" fill-opacity=\"0.9\"></rect>\n      <text x=\"250\" y=\"60\" text-anchor=\"middle\" font-size=\"12\" font-weight=\"600\" fill=\"#1d1d1f\">Allinea</text>", "<rect width=\"346\" height=\"300\" fill=\"#a9c9de\"></rect>\n      <path d=\"M0 200 L50 160 L100 182 L150 130 L196 160 L240 120 L290 156 L346 138 L346 300 L0 300 Z\" fill=\"#8199ad\"></path>\n      <path d=\"M0 240 L90 218 L180 238 L270 208 L346 230 L346 300 L0 300 Z\" fill=\"#62806b\"></path>\n      <path d=\"M0 276 L346 266 L346 300 L0 300 Z\" fill=\"#334a39\"></path>\n      <g class=\"tu-pop\"><circle cx=\"173\" cy=\"228\" r=\"26\" fill=\"#f5f5f7\" stroke=\"#ffffff\" stroke-width=\"3\"></circle><path d=\"M165 223 H170 L172 220 H178 L180 223 H185 V236 H165 Z\" fill=\"none\" stroke=\"#334a39\" stroke-width=\"2\" stroke-linejoin=\"round\"></path><circle cx=\"175\" cy=\"229\" r=\"3.6\" fill=\"none\" stroke=\"#334a39\" stroke-width=\"2\"></circle></g>\n      <rect x=\"78\" y=\"40\" width=\"190\" height=\"120\" rx=\"12\" fill=\"#ffffff\" fill-opacity=\"0.92\"></rect>\n      <path d=\"M92 130 L120 100 L146 116 L176 78 L206 110 L254 90 L254 140 L92 140 Z\" fill=\"#8199ad\"></path>\n      <rect x=\"132\" y=\"62\" width=\"62\" height=\"16\" rx=\"8\" fill=\"#ffffff\" stroke=\"#8199ad\" stroke-width=\"1\"></rect>\n      <text x=\"163\" y=\"74\" text-anchor=\"middle\" font-size=\"9\" font-weight=\"600\" fill=\"#1d1d1f\">Montevergine</text>\n      <path d=\"M92 150 H190\" stroke=\"#8199ad\" stroke-width=\"2\" stroke-linecap=\"round\"></path>", "<rect x=\"40\" y=\"34\" width=\"266\" height=\"232\" rx=\"18\" fill=\"{{k.sf}}\"></rect>\n      <rect x=\"58\" y=\"52\" width=\"130\" height=\"10\" rx=\"5\" fill=\"{{k.tx}}\" opacity=\"0.8\"></rect>\n      <rect x=\"58\" y=\"70\" width=\"92\" height=\"7\" rx=\"3.5\" fill=\"{{k.tx2}}\" opacity=\"0.5\"></rect>\n      <g class=\"tu-pop\"><rect x=\"58\" y=\"94\" width=\"230\" height=\"44\" rx=\"12\" fill=\"{{m.fill}}\"></rect><rect x=\"72\" y=\"108\" width=\"16\" height=\"16\" rx=\"5\" fill=\"{{m.on}}\" opacity=\"0.9\"></rect><rect x=\"98\" y=\"110\" width=\"100\" height=\"8\" rx=\"4\" fill=\"{{m.on}}\"></rect><rect x=\"98\" y=\"123\" width=\"70\" height=\"6\" rx=\"3\" fill=\"{{m.on}}\" opacity=\"0.7\"></rect></g>\n      <rect x=\"58\" y=\"150\" width=\"230\" height=\"38\" rx=\"12\" fill=\"{{m.tint}}\"></rect>\n      <rect x=\"72\" y=\"164\" width=\"90\" height=\"8\" rx=\"4\" fill=\"{{m.acc}}\"></rect>\n      <rect x=\"58\" y=\"198\" width=\"230\" height=\"38\" rx=\"12\" fill=\"{{m.tint}}\"></rect>\n      <rect x=\"72\" y=\"212\" width=\"110\" height=\"8\" rx=\"4\" fill=\"{{m.acc}}\"></rect>", "<rect x=\"40\" y=\"48\" width=\"140\" height=\"170\" rx=\"6\" fill=\"{{k.sf}}\"></rect>\n      <rect x=\"46\" y=\"54\" width=\"14\" height=\"158\" fill=\"{{k.tx2}}\" opacity=\"0.35\"></rect>\n      <rect x=\"60\" y=\"54\" width=\"34\" height=\"158\" fill=\"#C8902A\" opacity=\"0.55\"></rect>\n      <rect x=\"94\" y=\"54\" width=\"62\" height=\"158\" fill=\"{{k.tx2}}\" opacity=\"0.5\"></rect>\n      <rect x=\"156\" y=\"54\" width=\"18\" height=\"158\" fill=\"{{k.tx2}}\" opacity=\"0.25\"></rect>\n      <rect x=\"200\" y=\"48\" width=\"106\" height=\"78\" rx=\"14\" fill=\"{{k.sf}}\"></rect>\n      <text x=\"216\" y=\"72\" font-size=\"11\" font-weight=\"600\" fill=\"{{k.tx2}}\">U</text>\n      <text x=\"216\" y=\"108\" font-size=\"30\" font-weight=\"700\" fill=\"{{m.acc}}\">0,22</text>\n      <rect x=\"200\" y=\"138\" width=\"106\" height=\"12\" rx=\"6\" fill=\"{{k.sf}}\"></rect>\n      <g class=\"tu-pop\"><rect x=\"200\" y=\"138\" width=\"62\" height=\"12\" rx=\"6\" fill=\"{{m.fill}}\"></rect></g>\n      <rect x=\"200\" y=\"164\" width=\"106\" height=\"54\" rx=\"14\" fill=\"{{k.sf}}\"></rect>\n      <circle cx=\"226\" cy=\"191\" r=\"13\" fill=\"{{m.tint}}\"></circle><path d=\"M220 191 L225 196 L233 186\" fill=\"none\" stroke=\"{{m.acc}}\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path>\n      <rect x=\"246\" y=\"184\" width=\"46\" height=\"7\" rx=\"3.5\" fill=\"{{m.acc}}\"></rect>\n      <rect x=\"246\" y=\"196\" width=\"34\" height=\"6\" rx=\"3\" fill=\"{{k.tx2}}\" opacity=\"0.5\"></rect>\n      <path d=\"M40 244 H306\" stroke=\"{{k.tx2}}\" stroke-width=\"1.5\" opacity=\"0.4\"></path>", "<g class=\"tu-pop\"><path d=\"M98 36 H202 L248 82 V262 H98 Z\" fill=\"{{k.sf}}\"></path><path d=\"M202 36 V82 H248\" fill=\"{{m.tint}}\"></path></g>\n      <rect x=\"116\" y=\"104\" width=\"100\" height=\"9\" rx=\"4.5\" fill=\"{{k.tx}}\" opacity=\"0.75\"></rect>\n      <rect x=\"116\" y=\"124\" width=\"116\" height=\"6\" rx=\"3\" fill=\"{{k.tx2}}\" opacity=\"0.45\"></rect>\n      <rect x=\"116\" y=\"138\" width=\"106\" height=\"6\" rx=\"3\" fill=\"{{k.tx2}}\" opacity=\"0.45\"></rect>\n      <rect x=\"116\" y=\"162\" width=\"116\" height=\"38\" rx=\"10\" fill=\"{{m.tint}}\"></rect>\n      <rect x=\"126\" y=\"174\" width=\"60\" height=\"7\" rx=\"3.5\" fill=\"{{m.acc}}\"></rect>\n      <rect x=\"126\" y=\"186\" width=\"40\" height=\"6\" rx=\"3\" fill=\"{{m.acc}}\" opacity=\"0.6\"></rect>\n      <rect x=\"116\" y=\"214\" width=\"116\" height=\"30\" rx=\"10\" fill=\"{{m.fill}}\"></rect>\n      <rect x=\"150\" y=\"226\" width=\"48\" height=\"7\" rx=\"3.5\" fill=\"{{m.on}}\"></rect>"];
  const TU_P = {
    Esplora: [
      { h1: 'Punta il telefono', h2: 'verso il paesaggio', p: 'Tienilo dritto, in verticale. Paesi, vette e fiumi compaiono al loro posto; al centro del mirino trovi nome, quota e distanza.' },
      { h1: 'Allinea', h2: 'sul profilo dei monti', p: 'Se i nomi sono spostati, tocca Bussola, poi Allinea, e trascina finché la linea tratteggiata combacia con le creste. Col sole visibile si corregge da sola.' },
      { h1: 'Fotografa', h2: 'e ritrova', p: 'Lo scatto salva la foto con i nomi e il punto di ripresa. Nella galleria puoi ritagliare, raddrizzare e condividere, con le fonti dei dati.' }],
    Studio: [
      { h1: 'Scegli', h2: 'che intervento è', p: 'Rispondi a poche domande: ti dico che caso è, quali limiti valgono e quali pratiche servono.' },
      { h1: 'Misura', h2: 'e calcola', p: 'Stratigrafie con la trasmittanza in tempo reale, fotovoltaico passo per passo e lo schema dell’impianto.' },
      { h1: 'Documenta', h2: 'e consegna', p: 'Salva il lavoro nel progetto, prepara il resoconto in PDF e i documenti per il cliente.' }]
  };
  const TU = { mode: 'Esplora', page: 0 };
  function tuRender() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    const k = dark ? { sf: '#1C1C1E', tx: '#F5F5F7', tx2: '#98989F' } : { sf: '#FFFFFF', tx: '#1D1D1F', tx2: '#5F6368' };
    const e = dark ? { acc: '#45B07C', fill: '#2E6B4A', tint: '#1E3A2C', on: '#F1FAF5' } : { acc: '#36704F', fill: '#36704F', tint: '#E3F0E8', on: '#FFFFFF' };
    const s = dark ? { acc: '#5BAAB6', fill: '#2A6470', tint: '#233B41', on: '#F2FAFB' } : { acc: '#1F6B78', fill: '#1F6B78', tint: '#E1F0F3', on: '#FFFFFF' };
    const st = TU.mode === 'Studio', m = st ? s : e, idx = (st ? 3 : 0) + TU.page, pg = TU_P[TU.mode][TU.page];
    const svg = TU_SVG[idx].replace(/\{\{(k|m)\.(\w+)\}\}/g, (x, a, b) => (a === 'k' ? k : m)[b]);
    $('tuMod').innerHTML = ['Esplora', 'Studio'].map((n) => '<button type="button" data-tm="' + n + '"' + (n === TU.mode ? ' class="on" style="background:' + (n === 'Studio' ? s.fill : e.fill) + ';color:' + (n === 'Studio' ? s.on : e.on) + '"' : '') + '>' + n + '</button>').join('');
    $('tuArt').style.background = st ? s.tint : '#a9c9de';
    $('tuArt').innerHTML = '<svg viewBox="0 0 346 300" aria-hidden="true">' + svg + '</svg>';
    $('tuTxt').innerHTML = '<h2>' + pg.h1 + '<br>' + pg.h2 + '</h2><p>' + pg.p + '</p>';
    $('tuDots').innerHTML = [0, 1, 2].map((i) => '<i style="width:' + (i === TU.page ? 22 : 8) + 'px;background:' + (i === TU.page ? m.fill : dark ? '#39393D' : '#C9CFCB') + '"></i>').join('');
    $('tuDots').setAttribute('aria-label', 'Pagina ' + (TU.page + 1) + ' di 3');
    $('tuBack').style.color = m.acc;
    $('tuNext').textContent = TU.page === 2 ? 'Avvia' : 'Avanti ›';
    $('tuNext').style.background = m.fill; $('tuNext').style.color = m.on;
  }
  function tuOpen(mode) { TU.mode = mode || 'Esplora'; TU.page = 0; tuRender(); $('tuto').hidden = false; }
  function tuClose() { $('tuto').hidden = true; }
  $('tuMod').addEventListener('click', (e) => { const b = e.target.closest('[data-tm]'); if (!b) return; haptic(); TU.mode = b.dataset.tm; TU.page = 0; tuRender(); });
  $('tuBack').addEventListener('click', () => { haptic(); if (TU.page) { TU.page--; tuRender(); } else tuClose(); });
  $('tuSkip').addEventListener('click', () => { haptic(); tuClose(); });
  $('tuNext').addEventListener('click', () => {
    haptic();
    if (TU.page < 2) { TU.page++; tuRender(); return; }
    tuClose();
    if (!$('start').hidden) startApp(TU.mode === 'Studio' ? 'studio' : 'guarda');   // dalla Home: Avvia apre la modalità scelta
  });
  // collegamenti: Home (Come funziona, Profilo), avatar di Luogo e Studio
  ['luProf', 'stProf'].forEach((id) => { const el = $(id); const c = el.cloneNode(true); el.replaceWith(c); c.addEventListener('click', () => { haptic(); prOpen(); }); });
  window.prOpen = prOpen; window.prClose = prClose; window.tuOpen = tuOpen; window.avPaint = avPaint; window.daOpen = daOpen;
  avPaint();
})();
