/* Orientis – v92: lettore di file DXF (testo), senza librerie esterne e senza toccare la pagina.
   Legge LINE, LWPOLYLINE, CIRCLE, ARC, TEXT, MTEXT e INSERT dallo spazio modello; tutto il resto viene contato e dichiarato, mai ignorato in silenzio.
   Due passaggi:
   - leggi(testo)  → gli elementi come sono nel file (servono alle tappe dopo: lunghezze, curve, apparecchi);
   - stendi(dis)   → i pezzi da disegnare, con i blocchi aperti e le coordinate già al loro posto. */
'use strict';

const DXFL = (function () {
  const LETTI = ['LINE', 'LWPOLYLINE', 'CIRCLE', 'ARC', 'TEXT', 'MTEXT', 'INSERT'];
  const MAX_PEZZI = 400000;      // oltre, un file con blocchi dentro blocchi bloccherebbe il browser
  const num = (v) => { const x = parseFloat(v); return isFinite(x) ? x : 0; };

  /* ---------- dal file al testo ---------- */
  // dalla versione 2007 (AC1021) il DXF è in UTF-8; prima usa la tabella caratteri scritta nell'intestazione
  function decodifica(buf) {
    const b = new Uint8Array(buf);
    const testa = String.fromCharCode.apply(null, b.subarray(0, 22));
    if (testa.indexOf('AutoCAD Binary DXF') === 0) throw new Error('binario');
    if (/^AC1\d\d\d/.test(testa)) throw new Error('dwg');
    if (b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) return new TextDecoder('utf-8').decode(b);
    if ((b[0] === 0xFF && b[1] === 0xFE) || (b[0] === 0xFE && b[1] === 0xFF)) return new TextDecoder(b[0] === 0xFF ? 'utf-16le' : 'utf-16be').decode(b);
    let intest = '';
    const n = Math.min(b.length, 65536);
    for (let i = 0; i < n; i += 8192) intest += String.fromCharCode.apply(null, b.subarray(i, Math.min(n, i + 8192)));
    const ver = (intest.match(/\$ACADVER\s+1\s+AC(\d+)/) || [])[1];
    if (ver && +ver >= 1021) return new TextDecoder('utf-8').decode(b);
    const cp = (intest.match(/\$DWGCODEPAGE\s+3\s+ANSI_(\d+)/i) || [])[1];
    const nome = { 932: 'shift_jis', 936: 'gbk', 949: 'euc-kr', 950: 'big5' }[cp] || 'windows-' + (cp || '1252');
    try { return new TextDecoder(nome).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); }
  }

  /* ---------- testi ---------- */
  const APICI = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', n: 'ⁿ' };
  const PEDICI = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋' };
  const trad = (s, T) => { let o = ''; for (const c of s) { if (!T[c]) return null; o += T[c]; } return o; };
  const uni = (s) => s.replace(/\\U\+([0-9A-Fa-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  // codici %% comuni a TEXT e MTEXT
  const perc = (s) => s.replace(/%%([cdpCDP%])/g, (_, c) => ({ c: 'Ø', d: '°', p: '±', '%': '%' }[c.toLowerCase()])).replace(/%%[uoUOkK]/g, '').replace(/%%(\d{3})/g, (_, n) => String.fromCharCode(+n));
  const testoSemplice = (s) => perc(uni(s)).replace(/\^I/g, ' ').replace(/\^ /g, '^');

  // MTEXT: toglie i codici di formato e restituisce le righe, ognuna con il suo allineamento (l, c, r) se è scritto nel testo
  function righeMtext(src) {
    const s = perc(uni(src)), R = [];
    let cur = '', al = null, i = 0;
    const via = () => { R.push({ s: cur.replace(/\s+$/, ''), al: al }); cur = ''; };
    while (i < s.length) {
      const c = s[i];
      if (c === '{' || c === '}') { i++; continue; }
      if (c === '^') {
        const d = s[i + 1];
        if (d === 'J') { via(); i += 2; continue; }
        if (d === 'I') { cur += ' '; i += 2; continue; }
        if (d === 'M') { i += 2; continue; }
        if (d === ' ') { cur += '^'; i += 2; continue; }
        cur += c; i++; continue;
      }
      if (c !== '\\') { cur += c; i++; continue; }
      const k = s[i + 1];
      if (k === undefined) { i++; continue; }
      if (k === 'P' || k === 'N' || k === 'X') { via(); i += 2; continue; }
      if (k === '~') { cur += ' '; i += 2; continue; }
      if (k === '\\' || k === '{' || k === '}') { cur += k; i += 2; continue; }
      if ('LlOoKk'.indexOf(k) >= 0) { i += 2; continue; }
      if ('ACcHTQWFfpS'.indexOf(k) >= 0) {
        // codici con un valore, chiusi da «;»
        let j = i + 2, v = '';
        while (j < s.length && s[j] !== ';') { if (s[j] === '\\' && k === 'S' && j + 1 < s.length) { v += s[j + 1]; j += 2; } else { v += s[j]; j++; } }
        if (k === 'S') {   // frazioni, apici e pedici
          const m = v.match(/^([^^/#]*)([\^/#])([\s\S]*)$/);
          if (!m) cur += v;
          else {
            const a = m[1].trim(), b = m[3].trim();
            if (m[2] === '^' && a && !b) cur += trad(a, APICI) || '^' + a;
            else if (m[2] === '^' && b && !a) cur += trad(b, PEDICI) || '_' + b;
            else cur += a + (m[2] === '^' ? ' ' : '/') + b;
          }
        } else if (k === 'p') { const q = v.match(/q([lcrjd*])/); if (q) al = q[1] === 'c' ? 'c' : q[1] === 'r' ? 'r' : q[1] === '*' ? null : 'l'; }
        i = j + 1; continue;
      }
      cur += k; i += 2;   // codice sconosciuto: si tiene la lettera
    }
    via();
    while (R.length > 1 && !R[R.length - 1].s) R.pop();
    return R;
  }

  /* ---------- lettura ---------- */
  function leggi(testo) {
    const L = testo.split(/\r\n|\n|\r/), nL = L.length - 1;
    let p = 0;                                   // coppie codice / valore
    const cod = () => parseInt(L[p], 10);
    const D = { ver: '', unita: 0, ltscale: 1, livelli: [], linee: {}, blocchi: {}, ent: [], saltati: {}, fogli: 0, nascosti: 0 };
    const perNome = new Map();
    const livello = (nome) => {
      const k = nome.toLowerCase();
      let x = perNome.get(k);
      if (!x) { x = { i: D.livelli.length, n: nome, c: 7, rgb: null, lt: 'CONTINUOUS', spento: false }; perNome.set(k, x); D.livelli.push(x); }
      return x.i;
    };

    // legge un elemento: p è sulla riga dopo il suo nome; si ferma al prossimo codice 0
    function elemento(t) {
      const e = { t: t, l: '0', c: 256, rgb: null, lt: 'BYLAYER', lts: 1, foglio: false, via: false };
      let nx = 0, ny = 0, nz = 1, stop = false, graffa = false, s3 = '', s1 = null;
      const V = t === 'LWPOLYLINE' ? (e.v = []) : null;
      while (p < nL) {
        const c = cod();
        if (c === 0) break;
        const v = L[p + 1]; p += 2;
        if (c === 101) { stop = true; continue; }                 // oggetto incorporato: ripete i codici con altri significati
        if (c === 102) { graffa = v.trim().charAt(0) === '{'; continue; }
        if (stop || graffa || c >= 1000) continue;
        switch (c) {
          case 8: e.l = v.trim(); break;
          case 62: e.c = parseInt(v, 10); break;
          case 420: e.rgb = parseInt(v, 10) & 0xffffff; break;
          case 6: e.lt = v.trim().toUpperCase(); break;
          case 48: e.lts = num(v) || 1; break;
          case 60: e.via = parseInt(v, 10) === 1; break;
          case 67: e.foglio = parseInt(v, 10) === 1; break;
          case 210: nx = num(v); break;
          case 220: ny = num(v); break;
          case 230: nz = num(v); break;
          case 10: if (V) V.push([num(v), 0, 0]); else e.x = num(v); break;
          case 20: if (V) { if (V.length) V[V.length - 1][1] = num(v); } else e.y = num(v); break;
          case 30: e.z = num(v); break;
          case 38: if (V) e.z = num(v); break;
          case 11: e.x2 = num(v); e.ult = 'dir'; break;
          case 21: e.y2 = num(v); break;
          case 40: e.r = num(v); break;
          case 41: e.c41 = num(v); break;
          case 42: if (V) { if (V.length) V[V.length - 1][2] = num(v); } else e.c42 = num(v); break;
          case 44: e.c44 = num(v); break;
          case 45: e.c45 = num(v); break;
          case 50: e.a = num(v); e.ult = 'ang'; break;
          case 51: e.a2 = num(v); break;
          case 66: e.c66 = parseInt(v, 10); break;
          case 70: e.c70 = parseInt(v, 10); break;
          case 71: e.c71 = parseInt(v, 10); break;
          case 72: e.c72 = parseInt(v, 10); break;
          case 73: e.c73 = parseInt(v, 10); break;
          case 74: e.c74 = parseInt(v, 10); break;
          case 1: s1 = v; break;
          case 2: e.nome = v.trim(); break;
          case 3: s3 += v; break;
          default:
        }
      }
      if (nx !== 0 || ny !== 0 || nz !== 1) e.n = [nx, ny, nz];
      e.s = s3 + (s1 === null ? '' : s1);
      return e;
    }
    // una lista di elementi (ENTITIES o un blocco) fino a ENDSEC o ENDBLK
    function lista(fine, out, conta) {
      let ins = null;
      while (p < nL) {
        if (cod() !== 0) { p += 2; continue; }
        const t = L[p + 1].trim(); p += 2;
        if (t === fine || t === 'EOF') return;
        const e = elemento(t);
        if (t === 'ATTRIB') { if (ins && !(e.c70 & 1) && !e.via) ins.att.push(testoDi(e, 'ATTRIB')); continue; }
        if (t === 'SEQEND' || t === 'VERTEX') continue;
        ins = null;
        if (e.foglio) { if (conta) D.fogli++; continue; }
        if (e.via) { if (conta) D.nascosti++; continue; }
        if (LETTI.indexOf(t) < 0) { if (conta) { D.saltati[t] = (D.saltati[t] || 0) + 1; livello(e.l); } else if (t !== 'ATTDEF') (out.saltati = out.saltati || {})[t] = ((out.saltati || {})[t] || 0) + 1; continue; }
        const o = comune(e);
        if (t === 'LINE') { o.x1 = e.x || 0; o.y1 = e.y || 0; o.x2 = e.x2 || 0; o.y2 = e.y2 || 0; }
        else if (t === 'LWPOLYLINE') { if (e.v.length < 2) continue; o.v = e.v; o.ch = !!(e.c70 & 1); }
        else if (t === 'CIRCLE' || t === 'ARC') { o.x = e.x || 0; o.y = e.y || 0; o.r = e.r || 0; if (t === 'ARC') { o.a1 = e.a || 0; o.a2 = e.a2 || 0; } if (!(o.r > 0)) continue; }
        else if (t === 'TEXT') Object.assign(o, testoDi(e, 'TEXT'));
        else if (t === 'MTEXT') {
          o.x = e.x || 0; o.y = e.y || 0; o.h = e.r || 1; o.larg = e.c41 || 0; o.att9 = e.c71 || 1; o.inter = e.c44 || 1;
          // angolo in radianti (50) oppure direzione (11, 21): vale l'ultimo scritto
          o.ang = e.ult === 'dir' ? Math.atan2(e.y2 || 0, e.x2 || 0) : (e.a || 0);
          o.righe = righeMtext(e.s); o.s = o.righe.map((x) => x.s).join('\n'); delete o.n;
        } else if (t === 'INSERT') {
          o.x = e.x || 0; o.y = e.y || 0; o.nome = e.nome || ''; o.sx = e.c41 || 1; o.sy = e.c42 || 1; o.ang = (e.a || 0) * Math.PI / 180;
          o.col = Math.max(1, e.c70 || 1); o.rig = Math.max(1, e.c71 || 1); o.dc = e.c44 || 0; o.dr = e.c45 || 0; o.att = [];
          if (e.c66 === 1) ins = o;
        }
        if (t === 'LINE') delete o.n;      // la linea è sempre in coordinate del disegno
        out.push(o);
      }
    }
    const comune = (e) => { const o = { t: e.t, l: livello(e.l), c: e.c, rgb: e.rgb, lt: e.lt, lts: e.lts, z: e.z || 0 }; if (e.n) o.n = e.n; return o; };
    function testoDi(e, t) {
      const ha = e.c72 || 0, va = (t === 'ATTRIB' ? e.c74 : e.c73) || 0;
      const o = { x: e.x || 0, y: e.y || 0, h: e.r || 1, ang: (e.a || 0) * Math.PI / 180, ha: ha, va: va, s: testoSemplice(e.s) };
      if (t === 'ATTRIB') { const k = comune(e); Object.assign(k, o); k.t = 'TEXT'; k.tag = e.nome || ''; return fine2(k, e); }
      return fine2(o, e);
    }
    // allineamenti diversi da «in basso a sinistra» usano il secondo punto
    function fine2(o, e) {
      if ((o.ha === 3 || o.ha === 5) && e.x2 !== undefined) { o.ang = Math.atan2((e.y2 || 0) - o.y, e.x2 - o.x); o.ha = 0; }
      else if ((o.ha || o.va) && e.x2 !== undefined) { o.x = e.x2; o.y = e.y2 || 0; if (o.ha === 4) { o.ha = 1; o.va = 2; } }
      return o;
    }

    let visto = false;
    while (p < nL) {
      if (cod() !== 0 || L[p + 1].trim() !== 'SECTION') { p += 2; continue; }
      p += 2;
      const sez = cod() === 2 ? L[p + 1].trim() : ''; p += 2;
      if (sez === 'HEADER') {
        let v = '';
        while (p < nL && cod() !== 0) {
          const c = cod(), x = L[p + 1]; p += 2;
          if (c === 9) v = x.trim();
          else if (v === '$ACADVER' && c === 1) D.ver = x.trim();
          else if (v === '$INSUNITS' && c === 70) D.unita = parseInt(x, 10) || 0;
          else if (v === '$LTSCALE' && c === 40) D.ltscale = num(x) || 1;
        }
      } else if (sez === 'TABLES') {
        while (p < nL) {
          if (cod() !== 0) { p += 2; continue; }
          const t = L[p + 1].trim(); p += 2;
          if (t === 'ENDSEC') break;
          if (t === 'LAYER') {
            let n = null, c = 7, rgb = null, f = 0, lt = 'CONTINUOUS';
            while (p < nL && cod() !== 0) { const k = cod(), x = L[p + 1]; p += 2; if (k === 2) n = x.trim(); else if (k === 62) c = parseInt(x, 10); else if (k === 420) rgb = parseInt(x, 10) & 0xffffff; else if (k === 70) f = parseInt(x, 10); else if (k === 6) lt = x.trim().toUpperCase(); }
            if (n !== null) Object.assign(D.livelli[livello(n)], { n: n, c: Math.abs(c), rgb: rgb, lt: lt, spento: c < 0 || !!(f & 1) });
          } else if (t === 'LTYPE') {
            let n = '', d = []; const q = [];
            while (p < nL && cod() !== 0) { const k = cod(), x = L[p + 1]; p += 2; if (k === 2) n = x.trim().toUpperCase(); else if (k === 49) q.push(num(x)); }
            d = q; if (n) D.linee[n] = d;
          }
        }
      } else if (sez === 'BLOCKS') {
        while (p < nL) {
          if (cod() !== 0) { p += 2; continue; }
          const t = L[p + 1].trim(); p += 2;
          if (t === 'ENDSEC') break;
          if (t !== 'BLOCK') continue;
          const b = elemento('BLOCK'), o = { n: b.nome || '', x: b.x || 0, y: b.y || 0, ent: [] };
          lista('ENDBLK', o.ent, false);
          D.blocchi[o.n.toLowerCase()] = o;
        }
      } else if (sez === 'ENTITIES') { visto = true; lista('ENDSEC', D.ent, true); }
    }
    if (!visto) throw new Error('formato');
    return D;
  }

  /* ---------- geometria ---------- */
  // trasformazioni piane [a, b, c, d, e, f]: x' = a·x + c·y + e, y' = b·x + d·y + f
  const ID = [1, 0, 0, 1, 0, 0];
  const per = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  // elementi disegnati su un piano ruotato: assi ricavati dalla normale («arbitrary axis algorithm» del formato DXF), visti dall'alto
  function piano(n, z) {
    const k = Math.hypot(n[0], n[1], n[2]) || 1, N = [n[0] / k, n[1] / k, n[2] / k];
    let A = Math.abs(N[0]) < 1 / 64 && Math.abs(N[1]) < 1 / 64 ? [N[2], 0, -N[0]] : [-N[1], N[0], 0];
    const q = Math.hypot(A[0], A[1], A[2]) || 1; A = [A[0] / q, A[1] / q, A[2] / q];
    const B = [N[1] * A[2] - N[2] * A[1], N[2] * A[0] - N[0] * A[2]];
    return [A[0], A[1], B[0], B[1], N[0] * z, N[1] * z];
  }
  const simile = (m) => { const a = Math.hypot(m[0], m[1]), b = Math.hypot(m[2], m[3]); return a > 0 && Math.abs(a - b) < 1e-6 * a && Math.abs(m[0] * m[2] + m[1] * m[3]) < 1e-6 * a * a; };
  // arco di una polilinea: dal «bulge» (tangente di un quarto dell'angolo) a centro, raggio e angoli
  function arcoBulge(x1, y1, x2, y2, b) {
    const t = 4 * Math.atan(b), c = Math.hypot(x2 - x1, y2 - y1), r = c / 2 / Math.abs(Math.sin(t / 2));
    const h = (1 - b * b) / (4 * b), cx = (x1 + x2) / 2 - (y2 - y1) * h, cy = (y1 + y2) / 2 + (x2 - x1) * h;
    return { x: cx, y: cy, r: r, a1: Math.atan2(y1 - cy, x1 - cx), da: t };
  }

  // pezzi da disegnare. Ogni pezzo: e = indice dell'elemento toccabile, l = livello, rgb / c = colore, tr = tratteggio, bb = ingombro
  function stendi(D) {
    const P = [], inc = { troppi: false, mancanti: {}, saltati: {} };
    const tratto = (lt, lts, liv) => { let n = lt; if (n === 'BYLAYER' || n === 'BYBLOCK') n = D.livelli[liv].lt; const q = D.linee[n]; return q && q.length ? { n: n, q: q.map((x) => Math.abs(x) * D.ltscale * lts) } : null; };
    function uno(e, i, M, pad, pila) {
      if (P.length >= MAX_PEZZI) { inc.troppi = true; return; }
      const liv = pad && D.livelli[e.l].n === '0' ? pad.l : e.l;
      let c = e.c, rgb = e.rgb;
      if (c === 0 && rgb === null) { if (pad) { c = pad.c; rgb = pad.rgb; } else c = 7; }
      if (c === 256 && rgb === null) { c = D.livelli[liv].c; rgb = D.livelli[liv].rgb; }
      const lt = e.lt === 'BYBLOCK' && pad ? pad.lt : e.lt;
      const m = e.n ? per(M, piano(e.n, e.z)) : M;
      const T = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
      const base = { e: i, l: liv, c: c, rgb: rgb, tr: tratto(lt, e.lts, liv) };
      if (e.t === 'INSERT') {
        const b = D.blocchi[e.nome.toLowerCase()];
        (e.att || []).forEach((a) => uno(a, i, M, pad, pila));
        if (!b) { inc.mancanti[e.nome] = (inc.mancanti[e.nome] || 0) + 1; return; }
        if (pila.indexOf(b) >= 0 || pila.length > 12) return;
        Object.keys(b.ent.saltati || {}).forEach((k) => { inc.saltati[k] = (inc.saltati[k] || 0) + b.ent.saltati[k] * e.col * e.rig; });
        const cs = Math.cos(e.ang), sn = Math.sin(e.ang), figlio = { l: liv, c: c, rgb: rgb, lt: lt };
        for (let r = 0; r < e.rig && !inc.troppi; r++) for (let k = 0; k < e.col && !inc.troppi; k++) {
          const R = per([cs, sn, -sn, cs, e.x, e.y], [e.sx, 0, 0, e.sy, k * e.dc, r * e.dr]);
          const N = per(per(m, R), [1, 0, 0, 1, -b.x, -b.y]);
          for (let j = 0; j < b.ent.length; j++) uno(b.ent[j], i, N, figlio, pila.concat(b));
        }
        return;
      }
      if (e.t === 'TEXT' || e.t === 'MTEXT') {
        const o = T(e.x, e.y), ca = Math.cos(e.ang), sa = Math.sin(e.ang);
        const dx = m[0] * ca + m[2] * sa, dy = m[1] * ca + m[3] * sa, ux = -m[0] * sa + m[2] * ca, uy = -m[1] * sa + m[3] * ca;
        const h = e.h * Math.hypot(ux, uy);
        if (!(h > 0)) return;
        const q = Object.assign(base, { k: 't', x: o[0], y: o[1], a: Math.atan2(dy, dx), h: h, tr: null });
        if (e.t === 'TEXT') { q.righe = [{ s: e.s, al: null }]; q.ha = e.ha === 1 ? 'c' : e.ha === 2 ? 'r' : 'l'; q.va = e.va === 3 ? 't' : e.va === 2 ? 'm' : 'b'; q.larg = 0; q.inter = 1; }
        else { q.righe = e.righe; q.ha = 'lcr'[(e.att9 - 1) % 3]; q.va = 'tmb'[Math.floor((e.att9 - 1) / 3)] || 't'; q.larg = e.larg * Math.hypot(dx, dy); q.inter = e.inter; }
        if (!q.righe.some((x) => x.s.trim())) return;
        // ingombro di massima: serve solo per sapere se il testo è sullo schermo
        const R = h * Math.max(2, q.righe.reduce((s, x) => s + x.s.length, 0));
        q.bb = [q.x - R, q.y - R, q.x + R, q.y + R];
        P.push(q); return;
      }
      if (e.t === 'CIRCLE' || e.t === 'ARC') {
        let a1 = 0, da = 2 * Math.PI;
        if (e.t === 'ARC') { a1 = e.a1 * Math.PI / 180; da = (e.a2 - e.a1) * Math.PI / 180; while (da <= 1e-9) da += 2 * Math.PI; while (da > 2 * Math.PI + 1e-9) da -= 2 * Math.PI; }
        if (simile(m)) {
          const o = T(e.x, e.y), r = e.r * Math.hypot(m[0], m[1]), sp = m[0] * m[3] - m[1] * m[2] < 0;
          const d = [m[0] * Math.cos(a1) + m[2] * Math.sin(a1), m[1] * Math.cos(a1) + m[3] * Math.sin(a1)];
          P.push(scatola(Object.assign(base, { k: 'a', x: o[0], y: o[1], r: r, a1: Math.atan2(d[1], d[0]), da: sp ? -da : da }))); return;
        }
        // cerchio schiacciato (scala diversa in x e y, o visto di taglio): diventa una linea spezzata fitta
        const n = Math.max(8, Math.ceil(Math.abs(da) / (2 * Math.PI) * 128)), v = [];
        for (let k = 0; k <= n; k++) { const a = a1 + da * k / n, q = T(e.x + e.r * Math.cos(a), e.y + e.r * Math.sin(a)); v.push([q[0], q[1], 0]); }
        P.push(scatola(Object.assign(base, { k: 'p', v: v, ch: false }))); return;
      }
      let v, ch = false;
      if (e.t === 'LINE') { const a = T(e.x1, e.y1), b = T(e.x2, e.y2); v = [[a[0], a[1], 0], [b[0], b[1], 0]]; }
      else {
        ch = e.ch;
        const curva = e.v.some((q) => q[2] !== 0);
        if (!curva || simile(m)) { const sg = m[0] * m[3] - m[1] * m[2] < 0 ? -1 : 1; v = e.v.map((q) => { const a = T(q[0], q[1]); return [a[0], a[1], q[2] * sg]; }); }
        else {
          v = []; const n = e.v.length;
          for (let k = 0; k < (ch ? n : n - 1); k++) {
            const a = e.v[k], b = e.v[(k + 1) % n]; const s = T(a[0], a[1]); v.push([s[0], s[1], 0]);
            if (a[2] && (a[0] !== b[0] || a[1] !== b[1])) { const g = arcoBulge(a[0], a[1], b[0], b[1], a[2]), N = Math.max(4, Math.ceil(Math.abs(g.da) / (2 * Math.PI) * 128)); for (let j = 1; j < N; j++) { const w = g.a1 + g.da * j / N, q = T(g.x + g.r * Math.cos(w), g.y + g.r * Math.sin(w)); v.push([q[0], q[1], 0]); } }
          }
          if (!ch) { const u = e.v[n - 1], s = T(u[0], u[1]); v.push([s[0], s[1], 0]); }
        }
      }
      P.push(scatola(Object.assign(base, { k: 'p', v: v, ch: ch })));
    }
    D.ent.forEach((e, i) => uno(e, i, ID, null, []));
    return { pezzi: P, incompleto: inc };
  }
  // ingombro esatto di archi, cerchi e polilinee
  function arcoBB(bb, x, y, r, a1, da) {
    const su = (a) => { const px = x + r * Math.cos(a), py = y + r * Math.sin(a); if (px < bb[0]) bb[0] = px; if (py < bb[1]) bb[1] = py; if (px > bb[2]) bb[2] = px; if (py > bb[3]) bb[3] = py; };
    su(a1); su(a1 + da);
    const lo = Math.min(a1, a1 + da), hi = Math.max(a1, a1 + da), q = Math.PI / 2;
    for (let k = Math.ceil(lo / q); k * q <= hi; k++) su(k * q);
  }
  function scatola(z) {
    const bb = [Infinity, Infinity, -Infinity, -Infinity];
    if (z.k === 'a') arcoBB(bb, z.x, z.y, z.r, z.a1, z.da);
    else {
      const v = z.v, n = v.length;
      for (let i = 0; i < n; i++) {
        const a = v[i]; if (a[0] < bb[0]) bb[0] = a[0]; if (a[1] < bb[1]) bb[1] = a[1]; if (a[0] > bb[2]) bb[2] = a[0]; if (a[1] > bb[3]) bb[3] = a[1];
        if (a[2] && (i < n - 1 || z.ch)) { const b = v[(i + 1) % n]; if (a[0] !== b[0] || a[1] !== b[1]) { const g = arcoBulge(a[0], a[1], b[0], b[1], a[2]); arcoBB(bb, g.x, g.y, g.r, g.a1, g.da); } }
      }
    }
    z.bb = bb;
    return z;
  }
  // zona occupata: tutto, oppure senza i pochi elementi sperduti che rimpicciolirebbero il resto
  function zona(P) {
    let G = P.filter((z) => z.k !== 't'); if (!G.length) G = P;
    if (!G.length) return null;
    const unisci = (A) => A.reduce((b, z) => [Math.min(b[0], z.bb[0]), Math.min(b[1], z.bb[1]), Math.max(b[2], z.bb[2]), Math.max(b[3], z.bb[3])], [Infinity, Infinity, -Infinity, -Infinity]);
    const tutto = unisci(G), lato = (b) => Math.max(b[2] - b[0], b[3] - b[1]);
    if (G.length < 50) return { bb: tutto, tutto: tutto, fuori: 0 };
    const q = (f) => { const s = G.map(f).sort((a, b) => a - b), n = s.length; return [s[Math.floor(n * 0.02)], s[Math.ceil(n * 0.98) - 1]]; };
    const X = q((z) => (z.bb[0] + z.bb[2]) / 2), Y = q((z) => (z.bb[1] + z.bb[3]) / 2), w = Math.max(X[1] - X[0], Y[1] - Y[0], 1e-9);
    const dentro = G.filter((z) => z.bb[0] >= X[0] - w && z.bb[2] <= X[1] + w && z.bb[1] >= Y[0] - w && z.bb[3] <= Y[1] + w);
    const b = dentro.length ? unisci(dentro) : tutto;
    return lato(tutto) > 4 * lato(b) ? { bb: b, tutto: tutto, fuori: G.length - dentro.length } : { bb: tutto, tutto: tutto, fuori: 0 };
  }

  /* ---------- unità ---------- */
  const UNITA = { 1: ['pollici', 0.0254], 2: ['piedi', 0.3048], 4: ['millimetri', 0.001], 5: ['centimetri', 0.01], 6: ['metri', 1], 14: ['decimetri', 0.1] };
  // proposta: si tiene l'unità dell'intestazione se il disegno viene di misura credibile per un edificio (da 2 m a 2 km), altrimenti la prima che torna.
  // È una regola pratica dell'app, non una norma: la conferma è sempre di chi usa il disegno.
  function proponi(unita, lato) {
    const ok = (m) => lato * m >= 2 && lato * m <= 2000, U = UNITA[unita];
    if (U && ok(U[1])) return { m: U[1], da: 'file', dich: U[0] };
    const m = [1, 0.01, 0.001].find(ok);
    return { m: m || (U ? U[1] : 1), da: m ? 'misure' : 'nessuna', dich: U ? U[0] : null };
  }

  /* ---------- colori ACI (la tavolozza numerata del CAD) ---------- */
  function aci(i) {
    const F = { 1: [255, 0, 0], 2: [255, 255, 0], 3: [0, 255, 0], 4: [0, 255, 255], 5: [0, 0, 255], 6: [255, 0, 255], 7: [255, 255, 255], 8: [128, 128, 128], 9: [192, 192, 192], 250: [0, 0, 0], 251: [101, 101, 101], 252: [102, 102, 102], 253: [153, 153, 153], 254: [204, 204, 204], 255: [255, 255, 255] };
    if (F[i]) return F[i];
    if (!(i >= 10 && i <= 249)) return F[7];
    const v = [255, 165, 127, 76, 38][(i % 10) >> 1], lo = i % 2 ? v / 2 : 0, t = (Math.floor(i / 10) - 1) / 4;   // un giro in 24 passi
    const f = (n) => { const k = (n + t) % 6, w = Math.max(0, Math.min(1, Math.min(k, 4 - k))); return Math.floor(v - (v - lo) * w); };
    return [f(5), f(3), f(1)];
  }

  return { LETTI, decodifica, leggi, stendi, zona, proponi, aci, arcoBulge, righeMtext, testoSemplice, UNITA };
})();
if (typeof module !== 'undefined') module.exports = DXFL;
