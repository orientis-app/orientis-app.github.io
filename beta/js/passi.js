/* Orientis – v69: guida passo passo comune agli strumenti dello Studio.
   Una domanda per schermata, «Passo n di m», «Cos'è?» per i termini tecnici, Indietro e Avanti fissi in basso, riepilogo alla fine.
   «Modo esperto» (ricordato nel browser, vale per tutti gli strumenti) mostra invece la pagina con tutto in vista. */
'use strict';

  const PS = { esp: false };
  try { PS.esp = localStorage.getItem('orientis.esperto') === '1'; } catch (e) {}
  function psSetEsp(v) { PS.esp = !!v; try { localStorage.setItem('orientis.esperto', PS.esp ? '1' : '0'); } catch (e) {} }
  const psE = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // interruttore tra modo guidato e modo esperto
  function psModo() {
    return '<div class="psModo"><button type="button" data-psesp="' + (PS.esp ? '0' : '1') + '">' + (PS.esp ? '‹ Torna al modo guidato' : 'Modo esperto: tutto in una pagina') + '</button></div>';
  }
  // avanzamento: pallini, «Passo n di m» e che cosa si sta calcolando
  function psTop(n, m, cosa) {
    if (!m) return '<div class="gdDots psDots"><span>Passo ' + n + (cosa ? ' · ' + psE(cosa) : '') + '</span></div>';
    return '<div class="gdDots psDots">' + Array.from({ length: m }, (_, i) => '<i class="' + (i === n - 1 ? 'c' : i < n - 1 ? 'd' : '') + '"></i>').join('') +
      '<span>Passo ' + n + ' di ' + m + (cosa ? ' · ' + psE(cosa) : '') + '</span></div>';
  }
  // la domanda del passo, con una frase semplice sotto
  function psQ(domanda, spiega) {
    return '<div class="gdQt psQt"><b>' + domanda + '</b>' + (spiega ? '<span>' + spiega + '</span>' : '') + '</div>';
  }
  // «Cos'è?»: si apre e si chiude toccando; resta aperto anche quando la pagina si aggiorna
  function psCos(k, titolo, testo) {
    return '<details class="psCos" data-k="' + k + '"><summary>' + titolo + '</summary><div>' + testo + '</div></details>';
  }
  // scelta grande, con il segno di spunta se è quella attiva
  function psOpt(attr, titolo, sotto, on) {
    return '<button type="button" class="gdOpt psOpt' + (on ? ' on' : '') + '" ' + attr + ' aria-pressed="' + (on ? 'true' : 'false') + '"><span class="ibT"><b>' + titolo + '</b>' + (sotto ? '<span>' + sotto + '</span>' : '') + '</span>' +
      '<i aria-hidden="true">' + (on ? '✓' : '') + '</i></button>';
  }
  // Indietro e Avanti, fissi in basso; se Avanti è spento si dice perché
  function psNav(o) {
    return '<div class="psNav">' + '<p class="psWhy"' + (o.next || !o.why ? ' hidden' : '') + '>' + (o.why || '') + '</p>' +
      '<div class="psNb">' + (o.back ? '<button type="button" class="psB" data-psgo="-1">‹ Indietro</button>' : '') +
      '<button type="button" class="psN" data-psgo="1"' + (o.next ? '' : ' disabled') + '>' + (o.nextTx || 'Avanti') + ' ›</button></div></div>';
  }
  // accende o spegne Avanti senza ridisegnare la pagina (mentre si scrive in un campo)
  function psNavSet(el, ok, why) {
    const n = el.querySelector('.psN'), w = el.querySelector('.psWhy');
    if (n) n.disabled = !ok;
    if (w) { w.hidden = ok || !why; if (why) w.textContent = why; }
  }
  // scrive la pagina tenendo aperti i «Cos'è?» e il fuoco nei campi di testo
  function psPaint(el, h) {
    const open = Array.from(el.querySelectorAll('details[open][data-k]')).map((d) => d.dataset.k);
    const a = document.activeElement, fid = a && a.id && el.contains(a) && a.type === 'text' ? a.id : null, fo = fid ? a.selectionStart : null;
    el.innerHTML = h;
    open.forEach((k) => { const d = el.querySelector('details[data-k="' + k + '"]'); if (d) d.open = true; });
    if (fid) { const e = document.getElementById(fid); if (e) { e.focus(); try { e.setSelectionRange(fo, fo); } catch (er) {} } }
  }

  /* ---------- v100: «I passi» in cima alla parte guidata, con i semafori dell'app (sempre con la parola) ----------
     Un passo è «Fatto» quando l'hai visto e il suo dato c'è; il risultato è «Fatto» quando tutti i passi prima sono a posto.
     esito(passo) può dire 'ko' (verifica non superata: rosso «Non va») o 'riv' (usa valori da riscontrare: giallo).
     I passi visti si ricordano nel browser (orientis.passiVisti), per strumento e variante. */
  const PS_VIS = (function () { try { const o = JSON.parse(localStorage.getItem('orientis.passiVisti') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } })();
  function psVisto(key, st) {
    const a = PS_VIS[key] || (PS_VIS[key] = []);
    if (a.indexOf(st) < 0) { a.push(st); try { localStorage.setItem('orientis.passiVisti', JSON.stringify(PS_VIS)); } catch (e) {} }
  }
  const PS_SEM = { ok: ['info', 'Fatto'], riv: ['media', 'Da riscontrare'], ko: ['alta', 'Non va'], fare: ['verifica', 'Da fare'] };
  function psStati(key, L, okFn, esito) {
    const vis = PS_VIS[key] || [];
    let prima = true;
    return L.map((st) => {
      const ok = okFn(st)[0], ris = st === 'ris';
      let s = 'fare';
      if (prima && (ris || (ok && vis.indexOf(st) >= 0))) { const e = esito ? esito(st) : null; s = e === 'ko' ? 'ko' : e === 'riv' ? 'riv' : 'ok'; }
      const r = { st: st, s: s, va: prima };
      if (!ok) prima = false;
      return r;
    });
  }
  // o: { key, L (passi), lab (nomi), ok (funzione), cur (passo attuale), esito (facoltativa) }
  function psElenco(o) {
    psVisto(o.key, o.cur);
    const S = psStati(o.key, o.L, o.ok, o.esito), fatti = S.filter((x) => x.s !== 'fare').length, ko = S.some((x) => x.s === 'ko');
    const primo = o.cur === o.L[0];
    return '<details class="psEl" data-k="psel-' + o.cur + '"' + (primo ? ' open' : '') + '><summary><b>I passi</b><span>' + fatti + ' di ' + S.length + ' fatti' + (ko ? ' · uno non va' : '') + '</span></summary><div class="psElL">' +
      S.map((x) => { const t = PS_SEM[x.s]; return '<button type="button" data-psto="' + x.st + '"' + (x.st === o.cur ? ' class="on" aria-current="step"' : '') + (x.va ? '' : ' aria-disabled="true"') + '>' +
        '<em class="tg ' + t[0] + '">' + t[1] + '</em><span>' + psE(o.lab[x.st] || x.st) + (x.st === o.cur ? '<small>sei qui</small>' : '') + '</span></button>'; }).join('') +
      '</div><p class="psElN">Tocca un passo per andarci. Se un passo prima non è completo, ti porto lì.</p></details>';
  }
  // dove si arriva toccando un passo: lì, o al primo passo prima che non è completo
  function psSalta(L, okFn, to) {
    const i = L.indexOf(to); if (i < 0) return L[0];
    for (let j = 0; j < i; j++) if (!okFn(L[j])[0]) return L[j];
    return to;
  }

