/* Orientis – v68: «Scarichi», acque reflue interne con la UNI EN 12056-2 (sistemi di scarico a gravità).
   Diramazione (senza ventilazione), colonna (ventilazione primaria) e collettore.
   Valori presi da fonti pubbliche che li riportano dalla norma e coincidono tra loro (vedi «Fonti» in fondo alla pagina):
   da riscontrare una volta sulla norma originale. Predimensionamento: non sostituisce il progettista dell'impianto. */
'use strict';

  // unità di scarico DU in l/s per sistema [I, II, III, IV]; 'x' = non ammesso, '-' = nessun dato; [a, b] = secondo il tipo di WC
  const SC_APP = [
    ['lav', 'Lavabo, bidè', [0.5, 0.3, 0.3, 0.3]],
    ['dsn', 'Doccia senza tappo', [0.6, 0.4, 0.4, 0.4]],
    ['dct', 'Doccia con tappo', [0.8, 0.5, 1.3, 0.5]],
    ['vas', 'Vasca da bagno', [0.8, 0.6, 1.3, 0.5]],
    ['wc6', 'WC, cassetta 6 l', [2.0, 1.8, [1.2, 1.7], 2.0], 1],
    ['wc7', 'WC, cassetta 7,5 l', [2.0, 1.8, [1.4, 1.8], 2.0], 1],
    ['wc9', 'WC, cassetta 9 l', [2.5, 2.0, [1.6, 2.0], 2.5], 1],
    ['wc4', 'WC, cassetta 4 l', ['x', 1.8, 'x', 'x'], 1],
    ['lcu', 'Lavello da cucina', [0.8, 0.6, 1.3, 0.5]],
    ['lst', 'Lavastoviglie domestica', [0.8, 0.6, 0.2, 0.5]],
    ['lv6', 'Lavatrice fino a 6 kg', [0.8, 0.6, 0.6, 0.5]],
    ['lv12', 'Lavatrice fino a 12 kg', [1.5, 1.2, 1.2, 1.0]],
    ['orc', 'Orinatoio con cassetta', [0.8, 0.5, 0.4, 0.5]],
    ['orv', 'Orinatoio con valvola di cacciata', [0.5, 0.3, '-', 0.3]],
    ['orp', 'Orinatoio a parete, per persona', [0.2, 0.2, 0.2, 0.2]],
    ['p50', 'Pozzetto a terra DN 50', [0.8, 0.9, '-', 0.6]],
    ['p70', 'Pozzetto a terra DN 70', [1.5, 0.9, '-', 1.0]],
    ['p100', 'Pozzetto a terra DN 100', [2.0, 1.2, '-', 1.3]]];
  const SC_SIS = [['I', 'Diramazioni riempite al 50%. Pratica tedesca, svizzera e austriaca'], ['II', 'Diramazioni di piccolo diametro riempite al 70%. Pratica scandinava'],
    ['III', 'Diramazioni a piena sezione. Pratica britannica'], ['IV', 'Colonne separate per acque nere (WC, orinatoi) e grigie (il resto). Pratica francese']];
  /* ---------- v90: vademecum dei sistemi di scarico I-IV (UNI EN 12056-2) ----------
     Descrizioni dalla presentazione per l'Ordine degli Ingegneri di Napoli e dalle fonti già usate dall'app; per le prassi dei Paesi vale quanto scritto in SC_SIS. Da riscontrare sulla norma e sui suoi allegati nazionali. */
  function scSchema(i) {   // piccoli schemi a linee: colonna, diramazioni, apparecchi
    const c = 'currentColor', f = 'rgba(31,107,122,.35)';
    const st = (x, y1, y2, w) => '<line x1="' + x + '" y1="' + y1 + '" x2="' + x + '" y2="' + y2 + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>';
    const br = (x, y, len, w, fill) => (fill ? '<rect x="' + (x - len) + '" y="' + (y - w / 2) + '" width="' + len + '" height="' + w + '" fill="' + f + '" stroke="' + c + '" stroke-width="1.4"/>' : '<rect x="' + (x - len) + '" y="' + (y - w / 2) + '" width="' + len + '" height="' + w + '" fill="none" stroke="' + c + '" stroke-width="1.4"/>');
    const app = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="4" fill="' + c + '"/>';
    let s = '<svg viewBox="0 0 300 130" width="100%" role="img" aria-label="Schema del sistema ' + SC_SIS[i][0] + '" style="max-width:340px;color:#244">';
    if (i === 3) {
      s += st(70, 14, 116, 7) + st(190, 14, 116, 7);
      s += br(70, 40, 44, 7, true) + app(24, 40) + br(70, 80, 44, 7, true) + app(24, 80);
      s += br(190, 40, 44, 7, true) + app(144, 40) + br(190, 80, 44, 7, true) + app(144, 80);
      s += '<text x="70" y="127" font-size="11" text-anchor="middle" fill="' + c + '">acque nere</text><text x="190" y="127" font-size="11" text-anchor="middle" fill="' + c + '">acque grigie</text>';
      s += '<text x="26" y="30" font-size="9" fill="' + c + '">WC</text><text x="146" y="30" font-size="9" fill="' + c + '">lavabo</text>';
    } else {
      const w = i === 1 ? 4 : 7;
      s += st(140, 14, 116, 7);
      s += br(140, 44, 70, w, i === 2) + app(66, 44) + br(140, 88, 70, w, i === 2) + app(66, 88);
      s += '<line x1="146" y1="14" x2="146" y2="6" stroke="' + c + '" stroke-width="2"/>';
      if (i === 2) s += '<line x1="90" y1="44" x2="90" y2="22" stroke="' + c + '" stroke-width="1.6" stroke-dasharray="3 2"/><line x1="90" y1="88" x2="90" y2="66" stroke="' + c + '" stroke-width="1.6" stroke-dasharray="3 2"/><text x="94" y="30" font-size="9" fill="' + c + '">sfiato</text>';
      s += '<text x="150" y="127" font-size="10" text-anchor="middle" fill="' + c + '">' + (i === 0 ? 'tubo a metà, riempito al 50%' : i === 1 ? 'tubo sottile, riempito al 70%' : 'tubo pieno, con sfiato') + '</text>';
    }
    return s + '</svg>';
  }
  function scVadem() {
    const T = [
      ['Il sistema normale in Italia', 'Una colonna sola, con le diramazioni (i tubi dei bagni) che scorrono a metà, riempite al 50% circa. È quello che trovi nei calcoli italiani consultati. Nella norma è associato alla pratica tedesca, svizzera e austriaca.', 'Quando: progetto ordinario in Italia, salvo richieste diverse del capitolato o del committente.', 'Nell’app: completo (diramazioni con e senza ventilazione, colonne, collettori).'],
      ['Piccolo diametro, caso particolare', 'Una colonna sola, con diramazioni sottili, riempite al 70%. Nella norma è associato alla pratica scandinava.', 'Quando: solo se un capitolato, un costruttore o la norma di un altro Paese lo prescrive. In Italia è raro.', 'Nell’app: diramazioni e colonne con ventilazione primaria o secondaria; la parte ventilata viene da un solo manuale: da riscontrare.'],
      ['Diramazioni a piena sezione, caso particolare', 'Una colonna sola, con diramazioni che lavorano piene d’acqua e hanno un proprio sfiato. Nella norma è associato alla pratica britannica.', 'Quando: progetti su norme britanniche o richiesta esplicita del committente. In Italia è raro.', 'Nell’app: solo apparecchi, colonna con ventilazione primaria e collettore. Mancano le tabelle delle diramazioni e delle ventilazioni: servono dal testo della norma.'],
      ['Colonne separate, caso particolare', 'Due reti: una per le acque nere (WC e orinatoi) e una per quelle grigie (lavabi, docce e il resto). Nella norma è associato alla pratica francese.', 'Quando: richiesta di capitolato o del committente, per esempio per recuperare le acque grigie. In Italia è raro.', 'Nell’app: solo apparecchi, colonna con ventilazione primaria e collettore. Mancano le tabelle delle diramazioni e delle ventilazioni.']];
    let h = '<details class="psCos" data-k="vadem"><summary>Vademecum: i quattro sistemi di scarico</summary><div>' +
      '<p>Un «sistema» è il modo in cui la norma immagina i tubi di scarico: quanto sono pieni, se hanno un tubo di aria e se acque nere e grigie vanno insieme. I Paesi europei ne usano uno diverso. Il calcolo dipende dal sistema, perché cambiano le tabelle.</p>';
    T.forEach((t, i) => {
      h += '<details class="psCos" data-k="vad' + i + '"><summary>Sistema ' + SC_SIS[i][0] + ' · ' + t[0] + '</summary><div>' + scSchema(i) + '<p>' + t[1] + '</p><p>' + t[2] + '</p><p>' + t[3] + '</p></div></details>';
    });
    h += '<p><b>Come scegliere.</b></p><p>1. Progetto in Italia senza indicazioni diverse: <b>sistema I</b>.</p><p>2. Il capitolato, il committente o un costruttore indica una norma o una pratica straniera: usa il sistema di quel Paese (II scandinavo, III britannico, IV francese).</p>' +
      '<p>3. Vuoi separare acque nere e grigie, per esempio per riuso: è un uso possibile del sistema IV, ma non è un obbligo della norma. Controlla il regolamento locale.</p>' +
      '<p class="sNota">Le descrizioni vengono dalla presentazione della norma per l’Ordine degli Ingegneri di Napoli e dalle altre fonti già usate dall’app. Il modo in cui ogni Paese usa un sistema sta negli allegati nazionali della norma, che non ho potuto leggere: <b>da riscontrare sulla norma UNI EN 12056-2</b>.</p></div></details>';
    return h;
  }
  /* v91: perché senza ventilazione la diramazione va divisa */
  function scPerche() {
    const D = SC_DIR[SC.sis];
    const mx = D && D.t ? D.t[D.t.length - 1] : null;
    return '<details class="psCos" data-k="scperche"><summary>Perché senza ventilazione bisogna dividere?</summary><div>' +
      '<p><b>Il motivo.</b> Un tubo di scarico non ventilato non ha aria che entra dietro l’acqua che scende. Se l’acqua riempie la sezione, spinge l’aria davanti e ne lascia il vuoto dietro: la pressione nel tubo oscilla. Quelle oscillazioni possono aspirare l’acqua dei sifoni (il tappo d’acqua che ferma gli odori) o spingerla fuori. Per questo la norma ammette il tubo non ventilato solo se resta poco pieno, corto e con poche curve.</p>' +
      '<p><b>La formula.</b> Portata di calcolo: Q = K · √(somma delle UD), con K = ' + scN(SC.k, 1) + ' per l’uso scelto (UD = unità di scarico di ogni apparecchio). Se Q è sopra la portata massima che la tabella dà per il tubo più grande non ventilato' + (mx ? ' (' + scN(mx[0], 2) + ' l/s, DN ' + mx[1] + ')' : '') + ', un solo tubo non basta. Se la portata di un singolo apparecchio è più alta di Q, vale quella.</p>' +
      '<p><b>Cosa fare.</b> Dividi gli apparecchi su due o più diramazioni: ognuna ha la sua Q, calcolata con la stessa formula ma con meno apparecchi, quindi più bassa. Oppure scegli il tubo ventilato, che accetta portate maggiori.</p>' +
      '<p><b>I limiti del tubo non ventilato</b> (sistema ' + SC_SIS[SC.sis][0] + '): ' + (D ? D.lim.map((l) => l[0].toLowerCase() + ' ' + l[1]).join('; ') : '') + '.</p>' +
      '<p class="sNota">Norma: UNI EN 12056-2, parte sulle diramazioni di scarico non ventilate. Il numero del paragrafo non è verificato, perché il testo della norma non è consultabile qui. Il motivo fisico è la spiegazione generale della ventilazione, non una citazione della norma. Valori delle tabelle da riscontrare sulla norma originale.</p></div></details>';
  }
  /* v91: tabella delle diramazioni consultabile, con la riga usata in evidenza */
  function scTabD(vv, dn) {
    const D = (vv ? SC_DIRV : SC_DIR)[SC.sis]; if (!D) return '';
    const NT = { nowc: 'solo senza WC', wc2: 'al massimo 2 WC', wc1: 'al massimo 1 WC' };
    const rows = D.t.map((x) => '<tr' + (x[1] === dn ? ' class="on"' : '') + '><td>' + scN(x[0], 2) + '</td><td>DN ' + x[1] + '</td>' + (vv ? '<td>DN ' + x[3] + '</td>' : '') + '<td>' + (NT[x[2]] || '') + '</td></tr>').join('');
    return '<details class="psCos" data-k="sctd"><summary>Vedi la tabella usata</summary><div>' +
      '<p>Diramazioni ' + (vv ? 'ventilate' : 'senza ventilazione') + ', sistema ' + SC_SIS[SC.sis][0] + '. Il tubo giusto è il primo con una portata massima uguale o più alta della portata di progetto' + (dn ? '; è evidenziato' : '') + '.</p>' +
      '<div class="tbV"><table><thead><tr><th>Portata max l/s</th><th>Diametro</th>' + (vv ? '<th>Ventilazione</th>' : '') + '<th>Vincolo</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="sNota">Valori da riscontrare sulla norma originale (UNI EN 12056-2).</p></div></details>';
  }
  const SC_K = [[0.5, 'Intermittente', 'Abitazioni, locande, uffici'], [0.7, 'Frequente', 'Ospedali, scuole, ristoranti, alberghi'],
    [1.0, 'Molto frequente', 'Bagni e docce aperti al pubblico'], [1.2, 'Speciale', 'Laboratori']];
  // diramazioni senza ventilazione: [Qmax l/s, DN, vincolo]; nowc = senza WC, wc2 = massimo due WC, wc1 = massimo un WC
  const SC_DIR = {
    0: { t: [[0.5, 40], [0.8, 50], [1.0, 60], [1.5, 70], [2.0, 80, 'nowc'], [2.25, 90, 'wc2'], [2.5, 100]],
      lim: [['Lunghezza massima', '4,0 m'], ['Curve a 90° al massimo', '3 (senza la curva di raccordo)'], ['Dislivello massimo (tratti a 45° o più)', '1,0 m'], ['Pendenza minima', '1%']] },
    1: { t: [[0.4, 30], [0.5, 40], [1.0, 50], [1.5, 60], [2.0, 70, 'nowc'], [2.25, 80, 'wc1'], [2.5, 90]],
      lim: [['Lunghezza massima', '10,0 m'], ['Curve a 90° al massimo', '1 (senza la curva di raccordo)'], ['Dislivello massimo', 'da riscontrare sulla norma'], ['Pendenza minima', '1,5%']] } };
  /* v85: diramazioni ventilate: [Qmax l/s, DN, vincolo, DN della ventilazione]. Sistema I: manuali HT3 (2012, tab. 7-8, diametri esterni) e SML (tab. 4-5), portate uguali.
     Sistema II: solo il manuale SML. Da riscontrare sulla norma (prospetti 6 e 7). */
  const SC_DIRV = {
    0: { t: [[0.75, 50, null, 40], [1.5, 60, null, 40], [2.25, 70, null, 50], [3.0, 80, 'nowc', 50], [3.4, 90, 'wc2', 60], [3.75, 100, null, 60]],
      lim: [['Lunghezza massima', '10,0 m'], ['Curve a 90°', 'nessun limite'], ['Dislivello massimo (tratti a 45° o più)', '3,0 m'], ['Pendenza minima', '0,5%']] },
    1: { t: [[0.6, 30, null, 30], [0.75, 40, null, 30], [1.5, 50, null, 30], [2.25, 60, null, 30], [3.0, 70, null, 40], [3.4, 80, 'nowc', 40], [3.75, 90, null, 50]],
      lim: [['Lunghezza massima', 'nessun limite'], ['Curve a 90°', 'nessun limite'], ['Dislivello massimo (tratti a 45° o più)', '3,0 m'], ['Pendenza minima', '0,5%']] } };
  // colonna con ventilazione secondaria, sistemi I-II: [DN colonna, DN colonna di ventilazione, Qmax braga a squadra, Qmax braga ad angolo]
  // DN 70, 80, 200: SML; DN 60 e 90: solo HT3; DN 100, 125, 150: le due fonti differiscono, qui il valore più basso
  const SC_COLS = [[60, 50, 0.7, 0.9], [70, 50, 2.0, 2.6], [80, 50, 2.6, 3.4], [90, 50, 3.5, 4.6], [100, 50, 5.2, 7.3], [125, 70, 7.6, 10.0], [150, 80, 12.4, 18.3], [200, 100, 21.0, 27.3]];
  const scVent = (t) => !!(SC.vt && SC.vt[t]);
  const scNote = (f) => (f === 'nowc' ? ' · solo senza WC' : f === 'wc2' ? ' · al massimo due WC e cambi di direzione per 90° in tutto' : f === 'wc1' ? ' · al massimo un WC' : '');
  // colonna con ventilazione primaria, sistemi I-IV: [DN, Qmax braga a squadra, Qmax braga ad angolo]
  const SC_COL = [[60, 0.5, 0.7], [70, 1.5, 2.0], [80, 2.0, 2.6], [90, 2.7, 3.5], [100, 4.0, 5.2], [125, 5.8, 7.6], [150, 9.5, 12.4], [200, 16.0, 21.0]];
  // collettori (equazione di Colebrook-White, kb = 1 mm): per pendenza i in cm/m, coppie [Qmax l/s, v m/s] per DN 100, 125, 150, 200, 225, 250, 300
  const SC_CDN = [100, 125, 150, 200, 225, 250, 300];
  const SC_CO = {
    0.5: [[0.5, 1.8, 0.5, 2.8, 0.5, 5.4, 0.6, 10.0, 0.8, 15.9, 0.8, 18.9, 0.9, 34.1, 1.0], [1.0, 2.5, 0.7, 4.1, 0.8, 7.7, 0.9, 14.2, 1.1, 22.5, 1.2, 26.9, 1.2, 48.3, 1.4],
      [1.5, 3.1, 0.8, 5.0, 1.0, 9.4, 1.1, 17.4, 1.3, 27.6, 1.5, 32.9, 1.5, 59.2, 1.8], [2.0, 3.5, 1.0, 5.7, 1.1, 10.9, 1.3, 20.1, 1.5, 31.9, 1.7, 38.1, 1.8, 68.4, 2.0],
      [2.5, 4.0, 1.1, 6.4, 1.2, 12.2, 1.5, 22.5, 1.7, 35.7, 1.9, 42.6, 2.0, 76.6, 2.3], [3.0, 4.4, 1.2, 7.1, 1.4, 13.3, 1.6, 24.7, 1.9, 38.9, 2.1, 46.7, 2.2, 83.9, 2.5],
      [3.5, 4.7, 1.3, 7.6, 1.5, 14.4, 1.7, 26.6, 2.0, 42.3, 2.2, 50.4, 2.3, 90.7, 2.7], [4.0, 5.0, 1.4, 8.2, 1.6, 15.4, 1.8, 28.5, 2.1, 45.2, 2.4, 53.9, 2.5, 96.9, 2.9],
      [4.5, 5.3, 1.5, 8.7, 1.7, 16.3, 2.0, 30.2, 2.3, 48.0, 2.5, 57.2, 2.7, 102.8, 3.1], [5.0, 5.6, 1.6, 9.1, 1.8, 17.2, 2.1, 31.9, 2.4, 50.6, 2.7, 60.3, 2.8, 108.4, 3.2]],
    0.7: [[0.5, 2.9, 0.5, 4.8, 0.6, 9.0, 0.7, 16.7, 0.8, 26.5, 0.9, 31.6, 1.0, 56.8, 1.1], [1.0, 4.2, 0.8, 6.8, 0.9, 12.8, 1.0, 23.7, 1.2, 37.6, 1.3, 44.9, 1.4, 80.6, 1.6],
      [1.5, 5.1, 1.0, 8.3, 1.1, 15.7, 1.3, 29.1, 1.5, 46.2, 1.6, 55.0, 1.7, 98.8, 2.0], [2.0, 5.9, 1.1, 9.6, 1.2, 18.2, 1.5, 33.6, 1.7, 53.3, 1.9, 63.6, 2.0, 114.2, 2.3],
      [2.5, 6.7, 1.2, 10.8, 1.4, 20.3, 1.6, 37.6, 1.9, 59.7, 2.1, 71.1, 2.2, 127.7, 2.6], [3.0, 7.3, 1.3, 11.8, 1.5, 22.3, 1.8, 41.2, 2.1, 65.4, 2.3, 77.9, 2.4, 140.0, 2.8],
      [3.5, 7.9, 1.5, 12.8, 1.6, 24.1, 1.9, 44.5, 2.2, 70.6, 2.5, 84.2, 2.6, 151.2, 3.0], [4.0, 8.4, 1.6, 13.7, 1.8, 25.8, 2.1, 47.6, 2.4, 75.5, 2.7, 90.0, 2.8, 161.7, 3.2],
      [4.5, 8.9, 1.7, 14.5, 1.9, 27.3, 2.2, 50.5, 2.5, 80.1, 2.8, 95.5, 3.0, 171.5, 3.4], [5.0, 9.4, 1.7, 15.3, 2.0, 28.8, 2.3, 53.3, 2.7, 84.5, 3.0, 100.7, 3.1, 180.8, 3.6]] };
  // diametro esterno commerciale in polietilene corrispondente al DN (stessa fonte, prospetto dei diametri)
  const SC_OD = { 30: 32, 40: 40, 50: 50, 56: 56, 60: 63, 70: 75, 90: 90, 100: 110, 125: 125, 150: 160, 200: 200, 250: 250, 300: 315 };

  /* ---------- acque meteoriche (UNI EN 12056-3) ---------- */
  // intensità minime del prospetto 1, l/(s·m²)
  const SM_R = [0.010, 0.015, 0.020, 0.025, 0.030, 0.040, 0.050, 0.060];
  const SM_FR = [[1.0, 'Gronda esterna', 'Se trabocca, l’acqua cade fuori'], [1.5, 'Gronda esterna in punto delicato', 'Per esempio sopra l’ingresso di un edificio pubblico'],
    [2.0, 'Gronda interna', 'Se trabocca o il pluviale si ostruisce, l’acqua entra'], [3.0, 'Gronda interna, protezione eccezionale', 'Ospedali, teatri, telecomunicazioni, opere d’arte, sostanze pericolose']];
  // pluviali verticali: [diametro interno mm, capacità f 0,20, capacità f 0,33] (l/s); oltre 300 mm la formula di Wyly-Eaton
  const SM_PL = [[50, 0.7, 1.7], [55, 0.9, 2.2], [60, 1.2, 2.7], [65, 1.5, 3.4], [70, 1.8, 4.1], [75, 2.2, 5.0], [80, 2.6, 5.9], [85, 3.0, 6.9], [90, 3.5, 8.1], [95, 4.0, 9.3], [100, 4.6, 10.7],
    [110, 6.0, 13.8], [120, 7.6, 17.4], [130, 9.4, 21.6], [140, 11.4, 26.3], [150, 13.7, 31.6], [160, 16.3, 37.5], [170, 19.1, 44.1], [180, 22.3, 51.4], [190, 25.7, 59.3], [200, 29.5, 68.0],
    [220, 38.1, 87.7], [240, 48.0, 110.6], [260, 59.4, 137.0], [280, 72.4, 166.9], [300, 87.1, 200.6]];
  // gronde lunghe: coefficiente F_L per L/W (righe da 50 a 500 ogni 25) e pendenza 0-3, 4, 6, 8, 10 mm/m
  const SM_GP = [0, 4, 6, 8, 10];
  const SM_FL = [[1.00, 1.00, 1.00, 1.00, 1.00], [0.97, 1.02, 1.04, 1.07, 1.09], [0.93, 1.03, 1.08, 1.13, 1.18], [0.90, 1.05, 1.12, 1.20, 1.27], [0.86, 1.07, 1.17, 1.27, 1.37],
    [0.83, 1.08, 1.21, 1.33, 1.46], [0.80, 1.10, 1.25, 1.40, 1.55], [0.78, 1.10, 1.25, 1.40, 1.55], [0.77, 1.10, 1.25, 1.40, 1.55], [0.75, 1.10, 1.25, 1.40, 1.55], [0.73, 1.10, 1.25, 1.40, 1.55],
    [0.72, 1.10, 1.25, 1.40, 1.55], [0.70, 1.10, 1.25, 1.40, 1.55], [0.68, 1.10, 1.25, 1.40, 1.55], [0.67, 1.10, 1.25, 1.40, 1.55], [0.65, 1.10, 1.25, 1.40, 1.55], [0.63, 1.10, 1.25, 1.40, 1.55],
    [0.62, 1.10, 1.25, 1.40, 1.55], [0.60, 1.10, 1.25, 1.40, 1.55]];
  /* v83: pioggia locale dai rapporti VAPI (CNR-GNDCI), ricopiata da relazioni di progetto pubbliche su va.mite.gov.it. DA RISCONTRARE sui rapporti originali.
     Campania (Rossi e Villani 1994): mu[I(d)] = mu[I0] / (1 + d/dc)^beta, beta = C - D*z (d in ore, z quota m s.l.m.); h = KT * mu.
       Righe: [area, mu(I0) mm/h, dc ore, C, D*1e5]. La fonte letta elenca anche un'area 7 con valori uguali alla 2.
     Puglia (Copertino e Fiorentino 1994; Politecnico di Bari 2001): x(t) = a * t^n, t in ore, n = (c0 + c1*z)/3,178 (zone 1, 3, 5, 6) oppure n fisso (zone 2 e 4); h = KT * x.
       KT = a + b ln T: zone 1-4 (Puglia settentrionale) 0,5648 + 0,415 ln T; zone 5-6 (centro-meridionale) 0,1599 + 0,5166 ln T.
       Sotto l'ora: regola di Bell h(t)/h(60) = 0,54 t^0,25 - 0,5 (t in minuti), da riscontrare. */
  const VP_AR = [[1, 77.08, 0.3661, 0.7995, 8.6077], [2, 83.75, 0.3312, 0.7031, 7.7381], [3, 116.7, 0.0976, 0.736, 8.73], [4, 78.61, 0.3846, 0.81, 24.874], [5, 231.8, 0.0508, 0.8351, 10.8], [6, 87.87, 0.2205, 0.7265, 8.8476]];
  const VP_T = [[2, 0.87], [5, 1.16], [10, 1.38], [20, 1.64], [50, 2.03], [100, 2.36], [200, 2.71]];
  const VP_PU = [{ z: 1, a: 28.66, c0: 0.720, c1: 0.000503 }, { z: 2, a: 22.23, n: 0.247 }, { z: 3, a: 25.325, c0: 0.696, c1: 0.000531 }, { z: 4, a: 24.70, n: 0.256 }, { z: 5, a: 28.2, c0: 0.628, c1: 0.0002 }, { z: 6, a: 33.7, c0: 0.488, c1: 0.0022 }];
  const VP_TP = [5, 10, 20, 50, 100, 200];
  const vpTs = (v) => (v && v.r === 'p' ? VP_TP : VP_T.map((x) => x[0]));
  const vpNz = (v) => (v && v.r === 'p' ? VP_PU : VP_AR).length;
  function smVapi(M) {
    const v = M.vp; if (!v || !v.a || !v.T) return null;
    if (v.r === 'p') {
      const zn = VP_PU[v.a - 1]; if (!zn || VP_TP.indexOf(v.T) < 0) return null;
      const kt = v.a <= 4 ? 0.5648 + 0.415 * Math.log(v.T) : 0.1599 + 0.5166 * Math.log(v.T);
      const h60 = kt * zn.a;                                        // mm in 60 minuti: a 1 ora x = a, la quota entra solo nell'esponente
      return h60 * (0.54 * Math.pow(5, 0.25) - 0.5) * 12;           // mm/h per 5 minuti (Bell)
    }
    if (!(v.z > 0)) return null;
    const a = VP_AR[v.a - 1], t = VP_T.filter((x) => x[0] === v.T)[0]; if (!a || !t) return null;
    const be = a[3] - a[4] * 1e-5 * v.z; if (be <= 0) return null;
    return a[1] * t[1] / Math.pow(1 + (5 / 60) / a[2], be);   // mm/h per 5 minuti
  }
  const SM0 = { L: 0, B: 0, H: 0, ar: 'b', par: 0, rv: null, rmm: 0, vp: null, vu: null, fr: 1.0, f: 0.33, boc: 'e', gp: 0, ic: 1 };

  const SC = { g: 'r', m: Object.assign({}, SM0), t: 'd', sis: 0, k: 0.5, br: 'sq', i: 2, hd: 0.5, vt: { d: 0, c: 0 }, n: { d: {}, c: {}, o: {} }, rep: { c: 1, o: 1 }, qc: { c: 0, o: 0 }, nm: '', edit: null, arm: false, gs: 'cosa' };
  try { const s = JSON.parse(localStorage.getItem('orientis.scarichiBozza') || 'null'); if (s && s.n) { Object.assign(SC, s); SC.m = Object.assign({}, SM0, s.m || {}); SC.vt = Object.assign({ d: 0, c: 0 }, s.vt || {}); } } catch (e) {}
  function scSave() { try { localStorage.setItem('orientis.scarichiBozza', JSON.stringify(SC)); } catch (e) {} }
  const scN = (x, d) => (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d).replace('.', ',');
  const scDN = (dn) => 'DN ' + dn + (SC_OD[dn] ? ' · tubo Ø ' + SC_OD[dn] : '');
  function scDU(a) { const v = a[2][SC.sis]; return Array.isArray(v) ? v[1] : v; }
  // portata di progetto del tratto corrente
  function scCalc() {
    const t = SC.t, cnt = SC.n[t] || {}, rep = t === 'd' ? 1 : Math.max(1, SC.rep[t] || 1);
    let sum = 0, max = 0, wc = 0, napp = 0;
    SC_APP.forEach((a) => {
      const c = cnt[a[0]] || 0, du = scDU(a);
      if (!c || typeof du !== 'number') return;
      sum += c * du; max = Math.max(max, du); napp += c; if (a[3]) wc += c;
    });
    sum *= rep; wc *= rep;
    const qww = SC.k * Math.sqrt(sum), qc = t === 'd' ? 0 : Math.max(0, SC.qc[t] || 0), qt = qww + qc;
    return { sum: sum, max: max, wc: wc, napp: napp, rep: rep, qww: qww, qc: qc, qt: qt, q: Math.max(qt, max) };
  }
  function scLin(i, hd) {
    const T = SC_CO[hd];
    if (i < T[0][0] || i > T[T.length - 1][0]) return null;
    let j = 0; while (j < T.length - 2 && i > T[j + 1][0]) j++;
    const a = T[j], b = T[j + 1], f = (i - a[0]) / (b[0] - a[0]);
    return SC_CDN.map((dn, n) => ({ dn: dn, q: a[1 + 2 * n] + f * (b[1 + 2 * n] - a[1 + 2 * n]), v: a[2 + 2 * n] + f * (b[2 + 2 * n] - a[2 + 2 * n]) }));
  }
  // only: elenco di sigle da mostrare (modo guidato); senza, tutti gli apparecchi e il tasto per copiarli dal tratto prima
  function scApp(only) {
    const t = SC.t, cnt = SC.n[t] || (SC.n[t] = {});
    let h = '';
    SC_APP.forEach((a) => {
      if (only && only.indexOf(a[0]) < 0) return;
      const v = a[2][SC.sis];
      if (v === 'x' || v === '-') { if (cnt[a[0]]) delete cnt[a[0]]; return; }
      const c = cnt[a[0]] || 0, du = Array.isArray(v) ? scN(v[0], 1) + '–' + scN(v[1], 1) + ' (uso ' + scN(v[1], 1) + ')' : scN(v, 1);
      h += '<div class="scRw' + (c ? ' on' : '') + '"><span><b>' + a[1] + '</b><small>DU ' + du + ' l/s</small></span><div class="scSt"><button type="button" data-sn="' + a[0] + '" data-sd="-1" aria-label="Uno in meno: ' + a[1] + '"' + (c ? '' : ' disabled') + '>−</button><b>' + c + '</b><button type="button" data-sn="' + a[0] + '" data-sd="1" aria-label="Uno in più: ' + a[1] + '">+</button></div></div>';
    });
    if (only) return h;
    const prev = t === 'c' ? ['d', 'diramazione'] : t === 'o' ? ['c', 'colonna'] : null;
    const empty = !Object.keys(cnt).some((k) => cnt[k] > 0);
    if (prev && Object.keys(SC.n[prev[0]] || {}).some((k) => SC.n[prev[0]][k] > 0)) h += '<button type="button" class="sBtn" data-scp="' + prev[0] + '">' + (empty ? 'Copia gli apparecchi della ' + prev[1] : 'Sostituisci con gli apparecchi della ' + prev[1]) + '</button>';
    return h;
  }
  function smCalc() {
    const M = SC.m, L = Math.max(0, M.L || 0), B = Math.max(0, M.B || 0), H = Math.max(0, M.H || 0);
    const A0 = M.ar === 'v' ? L * (B + H / 2) : M.ar === 't' ? L * Math.sqrt(B * B + H * H) : L * B, A = A0 + 0.5 * Math.max(0, M.par || 0);
    const r = M.rv !== null && SM_R[M.rv] ? SM_R[M.rv] * M.fr : M.rmm > 0 ? M.rmm / 3600 : null;
    const o = { A0: A0, A: A, r: r, q: r !== null ? r * A : null };
    if (!o.q) return o;
    // pluviale
    const col = M.f === 0.2 ? 1 : 2, row = SM_PL.find((x) => x[col] >= o.q - 1e-9);
    o.pl = row ? row[0] : Math.ceil(Math.pow(o.q / (2.5e-4 * Math.pow(0.25, -0.167) * Math.pow(M.f, 1.667)), 1 / 2.667));
    o.plCap = row ? row[col] : null;
    // gronda semicircolare, scarico libero; se lunga si applica F_L
    const qg = M.boc === 'c' ? o.q / 2 : o.q, lg = (M.boc === 'c' ? L / 2 : L) * 1000, gi = Math.max(0, SM_GP.indexOf(M.gp));
    let fl = 1, ae = 0, d = 0, x = 0, ok = true;
    for (let k = 0; k < 30; k++) {
      ae = Math.pow(qg / (0.9 * 2.78e-5 * fl), 0.8); d = Math.sqrt(8 * ae / Math.PI); x = lg / (d / 2);
      let nf;
      if (x <= 50) nf = 1; else if (x > 500) { ok = false; nf = SM_FL[SM_FL.length - 1][gi]; } else { const j = Math.min(SM_FL.length - 2, Math.floor((x - 50) / 25)), t = (x - 50 - 25 * j) / 25; nf = SM_FL[j][gi] + t * (SM_FL[j + 1][gi] - SM_FL[j][gi]); }
      if (Math.abs(nf - fl) < 1e-4) { fl = nf; break; }
      fl = nf;
    }
    o.g = { q: qg, ae: ae, d: d, lw: x, fl: fl, ok: ok };
    // connessione di scarico (riempimento 70%), non meno di DN 100 e del pluviale
    const Lc = scLin(M.ic, 0.7);
    o.cn = Lc ? Lc.find((y) => y.q >= o.q - 1e-9 && y.dn >= Math.max(100, o.pl)) || null : null;
    return o;
  }
  function smVpHtml(M) {
    const v = M.vp || { r: 'c', a: 0, T: 0, z: 0 }, pu = v.r === 'p', i = smVapi(M), usato = M.vu && i && M.rmm > 0 && Math.abs(M.rmm - Math.round(i * 10) / 10) < 0.05;
    const zdip = !pu;
    return '<div class="smVp"><p class="sNota"><b>Dai dati VAPI</b>: pioggia di 5 minuti. Scegli la regione, ' + (pu ? 'la zona' : 'l’area omogenea') + ', il tempo di ritorno' + (zdip ? ' e scrivi la quota del sito' : '') + '.</p>' +
      '<div class="smR smR2">' + [['c', 'Campania'], ['p', 'Puglia']].map((x) => '<button type="button" data-vpr="' + x[0] + '"' + ((v.r || 'c') === x[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><b>' + x[1] + '</b></button>').join('') + '</div>' +
      '<p class="sNota">' + (pu ? 'Zona' : 'Area omogenea') + '</p><div class="smR">' + Array.from({ length: vpNz(v) }, (_, k) => '<button type="button" data-vpa="' + (k + 1) + '"' + (v.a === k + 1 ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><b>' + (pu ? 'Zona ' : 'Area ') + (k + 1) + '</b></button>').join('') + '</div>' +
      '<p class="sNota">Tempo di ritorno</p><div class="smR">' + vpTs(v).map((t) => '<button type="button" data-vpt="' + t + '"' + (v.T === t ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><b>' + t + '</b><span>anni</span></button>').join('') + '</div>' +
      (zdip ? '<div class="smGr">' + smIn('smZ', v.z, 'Quota del sito', 'm s.l.m.') + '</div>' : '<p class="sNota">In Puglia il valore a 1 ora non dipende dalla quota: la quota cambia solo l’andamento sulle altre durate.</p>') +
      (i ? '<div class="sKv"><span>Pioggia di 5 minuti, T = ' + v.T + ' anni</span><b>' + scN(i, 1) + ' mm/h</b></div><button type="button" class="sBtn" data-vpuse="1">' + (usato ? '✓ In uso' : 'Usa questo valore') + '</button>' : '<p class="sNota">Scegli ' + (pu ? 'zona' : 'area') + ', tempo di ritorno' + (zdip ? ' e quota' : '') + ': compare il valore.</p>') +
      (pu ? '<p class="sNota">Puglia: curve del VAPI (zone 1-4 Puglia settentrionale, 5-6 centro-meridionale) per le piogge da 1 a 24 ore. Sotto l’ora uso la regola di Bell, perché la formula del rapporto non è leggibile nelle fonti: dà valori diversi da altre regole. Nelle zone 5 e 6, per T sotto i 50 anni, la formula approssimata di K<sub>T</sub> può sbagliare anche oltre il 10%. La carta delle zone non è nell’app: la zona di Ariano non è confermata.</p>'
        : '<p class="sNota">Ariano Irpino sta tra due bacini e la carta delle aree non è nell’app: l’unico riscontro vicino è una relazione di progetto per Lacedonia (AV, circa 750 m), che cade nell’area 3. Sotto l’ora la formula è un’estrapolazione.</p>') +
      '<p class="sNota"><b>Da riscontrare sui rapporti VAPI originali</b> (Rossi e Villani 1994 per la Campania, Copertino e Fiorentino 1994 per la Puglia): i valori sono ricopiati da relazioni di progetto pubbliche.</p></div>';
  }
  const smIn = (id, v, lab, un) => '<label class="smIn"><span>' + lab + '</span><span><input id="' + id + '" type="text" inputmode="decimal" value="' + (v ? scN(v, 2).replace(/,?0+$/, '') : '') + '" placeholder="0" autocomplete="off"><em>' + un + '</em></span></label>';
  function smHtml() {
    const M = SC.m, o = smCalc();
    let h = '<div class="sCard scSum" aria-live="polite">' + (!o.q ? '<p class="sNota">' + (!o.A ? 'Scrivi le misure della copertura' : 'Scegli l’intensità di pioggia') + ': qui compare il pluviale.</p>' :
      '<div><span>Pluviale</span><b>Ø int. ' + o.pl + ' mm</b></div><div><span>Portata</span><b>' + scN(o.q, 2) + ' l/s</b></div>') + '</div>';
    h += '<p class="sNota">Descrivi la parte di tetto che scarica in <b>un solo pluviale</b>. Per più pluviali, fai un calcolo per ciascuno.</p>';
    // copertura
    h += '<h3>Copertura</h3><div class="sCard"><div class="smGr">' + smIn('smL', M.L, 'Lunghezza lungo la gronda L<sub>R</sub>', 'm') + smIn('smB', M.B, 'Larghezza in pianta, gronda-colmo B<sub>R</sub>', 'm') +
      smIn('smH', M.H, 'Altezza gronda-colmo H<sub>R</sub>', 'm') + smIn('smP', M.par, 'Parete che versa sul tetto', 'm²') + '</div>' +
      '<p class="sNota">Tetto piano: altezza 0. Parete: la pioggia spinta dal vento su una parete che scarica in questa gronda; se ne conta metà.</p>' +
      '<div class="scK">' + [['b', 'Senza vento', 'A = L · B'], ['v', 'Vento, pioggia a 26°', 'A = L · (B + H/2)'], ['t', 'Pioggia perpendicolare alla falda', 'A = L · T, con T la falda vera']].map((x) => '<button type="button" data-sma="' + x[0] + '"' + (x[0] === M.ar ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><b>' + x[1] + '</b><span>' + x[2] + '</span></button>').join('') + '</div>' +
      '<div class="sKv"><span>Area effettiva A' + (M.par ? ' (con metà parete)' : '') + '</span><b>' + scN(o.A, 1) + ' m²</b></div></div>';
    // pioggia
    h += '<h3>Pioggia</h3><div class="sCard"><p class="sNota">Senza dati locali la norma fa scegliere un’intensità minima, da moltiplicare per il coefficiente di rischio. Una volta si usava 0,030 l/(s·m²); alcuni regolamenti locali chiedono 0,050 e oltre.</p>' +
      '<div class="smR">' + SM_R.map((v, i) => '<button type="button" data-smr="' + i + '"' + (i === M.rv ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><b>' + scN(v, 3) + '</b><span>' + Math.round(v * 3600) + ' mm/h</span></button>').join('') + '</div>' +
      '<p class="sNota">l/(s·m²), con l’equivalente in mm/h.</p>' +
      (M.rv !== null ? '<div class="scK">' + SM_FR.map((x) => '<button type="button" data-smf="' + x[0] + '"' + (x[0] === M.fr ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><b>× ' + scN(x[0], 1) + ' · ' + x[1] + '</b><span>' + x[2] + '</span></button>').join('') + '</div>' : '') +
      '<details class="psCos" data-k="vp"' + (M.vp && M.vp.a ? ' open' : '') + '><summary>Pioggia del luogo (VAPI)</summary><div>' + smVpHtml(M) + '</div></details>' +
      '<div class="smGr">' + smIn('smM', M.rmm, 'Oppure da relazione idrologica', 'mm/h') + '</div>' +
      '<p class="sNota">' + (M.rmm > 0 && M.rv === null ? 'Con dati locali il rischio si mette scegliendo il tempo di ritorno: il coefficiente non si applica. Serve la pioggia di pochi minuti.' : 'Scrivendo un valore qui, sostituisce la scelta sopra.') + '</p>' +
      (o.r !== null ? '<div class="sKv"><span>Intensità di progetto r</span><b>' + scN(o.r, 4) + ' l/(s·m²)</b></div>' : '') + '</div>';
    if (o.q) {
      h += '<h3>Portata</h3><div class="sCard"><div class="sKv"><span>Q = r × A × C = ' + scN(o.r, 4) + ' × ' + scN(o.A, 1) + ' × 1</span><b>' + scN(o.q, 2) + ' l/s</b></div>' +
        '<p class="sNota">C vale 1, salvo regolamenti nazionali o locali diversi.</p></div>';
      // pluviale
      h += '<h3>Pluviale</h3><div class="sCard"><div class="stCasi" role="group" aria-label="Riempimento del pluviale">' + [[0.33, 'Riempito al 33%'], [0.2, 'Riempito al 20%']].map((x) => '<button type="button" data-smp="' + x[0] + '"' + (x[0] === M.f ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[1] + '</button>').join('') + '</div>' +
        '<p class="sNota">Si usa il 33%, salvo regolamenti che chiedano un valore tra 20% e 33%.</p>' +
        '<div class="pgBig"><span>Pluviale verticale</span><b>Ø int. ' + o.pl + ' <small>mm</small></b><span>' + (o.plCap ? 'Porta fino a ' + scN(o.plCap, 1) + ' l/s' : 'Oltre la tabella: diametro dalla formula di Wyly-Eaton') + '</span></div>' +
        (o.pl > 200 ? '<p class="sNota"><b>Diametro molto grande:</b> conviene dividere il tetto su più pluviali e fare un calcolo per ciascuno.</p>' : '') +
        '<p class="sNota">È il diametro <b>interno</b>. Un pluviale non circolare vale come uno tondo della stessa sezione. Se un tratto scende con meno di 10° sull’orizzontale, si calcola come un tubo orizzontale riempito al 70%.</p></div>';
      // gronda
      const g = o.g;
      h += '<h3>Gronda semicircolare</h3><div class="sCard"><div class="stCasi" role="group" aria-label="Bocchettone">' + [['e', 'Bocchettone in fondo'], ['c', 'Bocchettone al centro']].map((x) => '<button type="button" data-smb="' + x[0] + '"' + (x[0] === M.boc ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[1] + '</button>').join('') + '</div>' +
        '<p class="sNota">Pendenza della gronda verso il bocchettone</p><div class="smR smG">' + SM_GP.map((v) => '<button type="button" data-smg="' + v + '"' + (v === M.gp ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><b>' + (v ? v + ' mm/m' : '0–3 mm/m') + '</b></button>').join('') + '</div>' +
        (g.ok ? '<div class="pgBig"><span>Diametro minimo</span><b>' + Math.ceil(g.d) + ' <small>mm</small></b><span>Sezione ' + Math.round(g.ae).toLocaleString('it-IT') + ' mm² · porta ' + scN(g.q, 2) + ' l/s' + (M.boc === 'c' ? ' per lato' : '') + (g.lw > 50 ? ' · gronda lunga, coefficiente F<sub>L</sub> ' + scN(g.fl, 2) : ' · gronda corta') + '</span></div>'
          : '<p>Gronda troppo lunga per la tabella (lunghezza oltre 500 volte l’altezza dell’acqua): aggiungi un bocchettone.</p>') +
        '<p class="sNota">Q<sub>L</sub> = 0,9 × 2,78·10⁻⁵ × A<sub>E</sub><sup>1,25</sup>, con scarico libero al bocchettone. L’altezza dell’acqua è il raggio. Gronde rettangolari o trapezoidali: non ancora in app.</p></div>';
      // connessione
      h += '<h3>Raccordo a terra</h3><div class="sCard"><p class="sNota">Pendenza del tubo orizzontale</p>' +
        '<div class="pgSup"><button type="button" data-smi="-0.5" aria-label="Pendenza minore">−</button><span><input type="text" inputmode="decimal" id="smI" value="' + scN(M.ic, 1) + '" aria-label="Pendenza in centimetri al metro"> cm/m</span><button type="button" data-smi="0.5" aria-label="Pendenza maggiore">+</button></div>' +
        (o.cn ? '<div class="pgBig"><span>Connessione di scarico</span><b>' + scDN(o.cn.dn) + '</b><span>Porta fino a ' + scN(o.cn.q, 1) + ' l/s riempita al 70%</span></div>' : '<p>Oltre la tabella a questa pendenza.</p>') +
        '<p class="sNota">Non meno di DN 100 e non meno del pluviale. Se acque piovane e nere vanno nello stesso tubo, i pluviali vogliono il sifone. Un piccolo tetto o un balcone può scaricare nella colonna delle acque nere solo con sifone, colonna di almeno DN 100 e al massimo 1,0 l/s.</p></div>';
    }
    return h;
  }
  function scRender() {
    if (!PS.esp) { scGuide(); return; }
    const G = psModo() + '<div class="stCasi smSeg" role="group" aria-label="Acque">' + [['r', 'Acque reflue'], ['m', 'Acque meteoriche']].map((x) => '<button type="button" data-scg="' + x[0] + '"' + (x[0] === SC.g ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[1] + '</button>').join('') + '</div>';
    if (SC.g === 'm') { smRender(G); return; }
    const T = [['d', 'Diramazione'], ['c', 'Colonna'], ['o', 'Collettore']];
    const r = scCalc();
    let h = G + '<div class="stCasi csSeg" role="group" aria-label="Tratto">' + T.map((x) => '<button type="button" data-sct="' + x[0] + '"' + (x[0] === SC.t ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[1] + '</button>').join('') + '</div>';
    h += '<p class="sNota">' + (SC.t === 'd' ? 'Il tubo che raccoglie gli apparecchi di un locale e li porta alla colonna.' :
      SC.t === 'c' ? 'Il tubo verticale che raccoglie le diramazioni dei piani.' : 'Il tubo orizzontale al piede delle colonne, verso la fognatura.') + '</p>';
    // riassunto sempre in vista: si aggiorna a ogni tocco
    const pk = r.napp ? scPick(r) : null, NOM = { d: 'Diramazione', c: 'Colonna', o: 'Collettore' };
    h += '<div class="sCard scSum" aria-live="polite">' + (!pk ? '<p class="sNota">Conta gli apparecchi qui sotto: qui compare il diametro.</p>' :
      '<div><span>' + NOM[SC.t] + '</span><b>' + (pk.dn ? scDN(pk.dn) : 'Da rivedere') + '</b></div><div><span>Portata di progetto</span><b>' + scN(r.q, 2) + ' l/s</b></div>' +
      (pk.dn ? '' : '<p class="sNota">' + pk.no.charAt(0).toUpperCase() + pk.no.slice(1) + ': vedi «Diametro» più sotto.</p>')) + '</div>';
    // impostazioni comuni
    h += '<h3>Sistema e uso</h3><div class="sCard"><div class="stCasi scSis" role="group" aria-label="Sistema">' + SC_SIS.map((s, i) => '<button type="button" data-scs="' + i + '"' + (i === SC.sis ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>Sistema ' + s[0] + '</button>').join('') + '</div>' +
      '<p class="sNota">' + SC_SIS[SC.sis][1] + '. Gli esempi italiani consultati usano il sistema I.</p>' + scVadem() +
      '<div class="scK">' + SC_K.map((k) => '<button type="button" data-sck="' + k[0] + '"' + (k[0] === SC.k ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><b>K ' + scN(k[0], 1) + ' · ' + k[1] + '</b><span>' + k[2] + '</span></button>').join('') + '</div>' +
      '<p class="sNota">K tiene conto che gli apparecchi non scaricano tutti insieme.</p></div>';
    // apparecchi
    h += '<h3>Apparecchi' + (SC.t === 'd' ? ' sulla diramazione' : SC.t === 'c' ? ' di un piano o di un alloggio' : ' di una colonna o di un alloggio') + '</h3><div class="sCard scApp">' + scApp() + '</div>';
    if (SC.t !== 'd') {
      h += '<div class="sCard"><p class="sNota">' + (SC.t === 'c' ? 'Quante volte si ripetono sulla colonna (piani o alloggi)' : 'Quante volte si ripetono sul collettore (colonne o alloggi)') + '</p>' +
        '<div class="pgSup"><button type="button" data-scr="-1" aria-label="Uno in meno">−</button><span><input type="text" inputmode="numeric" id="scRep" value="' + r.rep + '" aria-label="Ripetizioni"> volte</span><button type="button" data-scr="1" aria-label="Uno in più">+</button></div>' +
        '<label class="pjName"><span>Altre portate continue o pompate (l/s)</span><input id="scQc" type="text" inputmode="decimal" value="' + (SC.qc[SC.t] ? scN(SC.qc[SC.t], 2) : '') + '" placeholder="0" autocomplete="off"></label>' +
        '<p class="sNota">Per esempio una pompa di sollevamento o uno scarico di condensa continuo. Si sommano alla portata degli apparecchi.</p></div>';
    }
    // portata
    let pp = '';
    h += '<h3>Portata</h3><div class="sCard">';
    if (!r.napp) h += '<p class="sNota">Aggiungi almeno un apparecchio.</p>';
    else {
      h += '<div class="sKv"><span>Somma delle unità di scarico ΣDU' + (r.rep > 1 ? ' (× ' + r.rep + ')' : '') + '</span><b>' + scN(r.sum, 1) + ' l/s</b></div>' +
        '<div class="sKv"><span>Q<sub>ww</sub> = K × √ΣDU = ' + scN(SC.k, 1) + ' × √' + scN(r.sum, 1) + '</span><b>' + scN(r.qww, 2) + ' l/s</b></div>' +
        (r.qc ? '<div class="sKv"><span>Più portate continue o pompate</span><b>' + scN(r.qc, 2) + ' l/s</b></div>' : '') +
        '<div class="sKv"><span>Unità di scarico più grande</span><b>' + scN(r.max, 1) + ' l/s</b></div>' ;
      pp = '<div class="pgBig"><span>Portata di progetto</span><b>' + scN(r.q, 2) + ' <small>l/s</small></b><span>' + (r.q > r.qt + 1e-9 ? 'Vale l’apparecchio più grande: la formula darebbe di meno.' : 'Il tubo deve portare almeno questa portata.') + '</span></div>';
    }
    h += pp + '</div>';
    if (r.napp) h += SC.t === 'd' ? scDir(r) : SC.t === 'c' ? scCol(r) : scColl(r);
    if (r.napp) h += scSaveHtml();
    h += '<h3>Fonti</h3><div class="sCard">' + scFonti() + '</div>';
    scPaint(h, r.napp);
  }
  function scFonti() {
    return '<p class="sNota"><b>Norma.</b> UNI EN 12056-2:2001, sistemi di scarico funzionanti a gravità all’interno degli edifici. Prospetti delle unità di scarico, del coefficiente K, delle diramazioni senza ventilazione e ventilate, delle colonne con ventilazione primaria e secondaria e dei collettori (Colebrook-White, scabrezza 1 mm).</p>' +
      '<p class="sNota"><b>Da dove vengono i valori.</b> Non dalla norma originale, ma da tre fonti pubbliche che la riportano e che coincidono tra loro: G. Del Giudice, presentazione per l’Ordine degli Ingegneri di Napoli (2024); manuale tecnico del sistema HT3 (2012); Geberit per CIBSE, versione britannica BS EN 12056-2. Letti il 10/12/2026.</p>' +
      '<p class="sNota"><b>Scelte dell’app.</b> Per i WC del sistema III la norma dà un intervallo secondo il tipo: qui si usa il valore più alto. Per i collettori i valori tra due pendenze della tabella sono interpolati.</p>' +
      '<p class="sNota"><b>Da riscontrare</b> una volta sulla norma originale. Non sono ancora in app: diramazioni ventilate e ventilazione secondaria dei sistemi III e IV, diramazioni dei sistemi III e IV, ventilazione ad anello, valvole di aerazione.</p>' +
      '<p class="sNota"><b>Cosa manca sulla ventilazione.</b> Non ho trovato tabelle numeriche leggibili per i sistemi III e IV (sono i sistemi usati altrove in Europa, rari in Italia) né per la ventilazione ad anello, e per le valvole di aerazione delle colonne la portata d’aria minima. Per le valvole delle diramazioni uso il rapporto con la portata totale (1 volte nei sistemi I e IV, 2 volte nei II e III) da una relazione di progetto che cita il prospetto 10. Il manuale Bampi (2017) conferma solo che le valvole sono ammesse in alternativa ai tubi, se conformi alla EN 12380. Se ti servono questi casi, il testo della norma resta l’unica fonte sicura.</p>' +
      '<p class="sNota"><b>Ventilazione.</b> Diramazioni ventilate e colonne con ventilazione secondaria vengono da due manuali di produttori letti il 12/12/2026: HT3 (2012, in diametri esterni) e SML (in DN). Per le diramazioni ventilate del sistema I le portate coincidono; il sistema II è solo nel manuale SML. Per la ventilazione secondaria DN 70, 80 e 200 sono confermati o hanno una fonte; per DN 100, 125 e 150 le due fonti differiscono e l’app usa il valore più basso. DN 60 e 90 sono solo nel manuale HT3.</p>' +
      '<p class="sNota"><b>Avvertenza.</b> È un predimensionamento: non sostituisce il progetto dell’impianto né i regolamenti locali.</p>';
  }
  function scSaveHtml() {
    return '<h3>Salva</h3><div class="sCard"><div id="scPj" class="pjBar"></div><label class="pjName"><span>Nome del calcolo</span><input id="scNm" type="text" value="' + scEsc(SC.nm) + '" placeholder="' + scEsc(scDef()) + '" autocomplete="off"></label>' +
      '<button type="button" class="sBtn pri" id="scSave">' + (SC.edit ? 'Salva le modifiche' : 'Salva nel progetto') + '</button>' +
      '<button type="button" class="sBtn' + (SC.arm ? ' csArm' : '') + '" id="scNew">' + (SC.arm ? 'Tocca di nuovo: svuoto il calcolo' + (SC.edit ? ' (quello salvato resta nel progetto)' : '') : 'Svuota e inizia un nuovo calcolo') + '</button></div>';
  }
  // scrive la pagina tenendo il fuoco nei campi di testo
  function scPaint(h, canSave) {
    psPaint($('scaBody'), h);
    if (canSave && $('scPj') && typeof pjEditBar === 'function') pjEditBar('scPj', 'orientis.scarichi', SC.edit);
    setText('scaBackTx', NAV_NOMI[navPrev('sca')]);
  }
  function smFonti() {
    return '<p class="sNota"><b>Norma.</b> UNI EN 12056-3:2001, sistemi per l’evacuazione delle acque meteoriche: portata Q = r·A·C, intensità minime e coefficienti di rischio (prospetti 1 e 2), area effettiva con il vento, gronde semicircolari e coefficiente F<sub>L</sub> per gronde lunghe (prospetto 6), pluviali (prospetto 8, Wyly-Eaton con scabrezza 0,25 mm), connessioni di scarico.</p>' +
      '<p class="sNota"><b>Da dove vengono i valori.</b> Da due fonti pubbliche che riportano la norma e coincidono: G. Del Giudice, presentazione per l’Ordine degli Ingegneri di Napoli (2024); Onduline, «Teoria e progettazione delle coperture discontinue», cap. 12 (2023). Letti il 10/12/2026. Le formule rifanno le tabelle dei pluviali e delle gronde a meno di qualche punto percentuale.</p>' +
      '<p class="sNota"><b>Differenza tra le fonti.</b> Onduline elenca anche le intensità 0,035, 0,045 e 0,055: qui ci sono quelle comuni alle due fonti; per un altro valore scrivilo in mm/h.</p>' +
      '<p class="sNota"><b>Da riscontrare</b> sulla norma originale. Non ancora in app: gronde rettangolari e trapezoidali (coefficienti di altezza e di forma), compluvi e parapetti, bocche di efflusso, coperture piane con bocchettoni, sistemi a depressione (sifonici).</p>' +
      '<p class="sNota"><b>Pioggia del luogo.</b> La norma non dà un valore per l’Italia: rimanda ai dati locali. Per la pioggia di pochi minuti l’app ha i dati VAPI di Campania e Puglia (ricopiati da relazioni pubbliche, da riscontrare sui rapporti originali, CNR-GNDCI 1994); in alternativa serve la relazione idrologica o i dati dell’Autorità di bacino.</p>' +
      '<p class="sNota"><b>Avvertenza.</b> È un predimensionamento: non sostituisce il progetto dell’impianto né i regolamenti locali.</p>';
  }
  function smRender(G) {
    const o = smCalc();
    let h = G + smHtml();
    if (o.q) h += scSaveHtml();
    h += '<h3>Fonti</h3><div class="sCard">' + smFonti() + '</div>';
    scPaint(h, !!o.q);
  }
  // diametro scelto per il tratto corrente: {dn, cap, v} oppure {no: motivo}
  function scPick(r) {
    if (SC.t === 'd') {
      const D = scVent('d') ? SC_DIRV[SC.sis] : SC_DIR[SC.sis]; if (!D) return { no: 'tabella non ancora in app per il sistema ' + SC_SIS[SC.sis][0] };
      const row = D.t.find((x) => x[0] >= r.q - 1e-9 && !(x[2] === 'nowc' && r.wc > 0) && !(x[2] === 'wc2' && r.wc > 2) && !(x[2] === 'wc1' && r.wc > 1));
      return row ? { dn: row[1], cap: row[0], row: row, vent: row[3] } : { no: 'oltre la tabella' };
    }
    if (SC.t === 'c') {
      const ang = SC.br === 'an', min = r.wc ? (SC.sis === 1 ? 80 : 100) : 0;
      if (scVent('c') && SC.sis > 1) return { no: 'tabella non ancora in app per il sistema ' + SC_SIS[SC.sis][0] };
      if (scVent('c')) {
        const rs = SC_COLS.find((x) => (ang ? x[3] : x[2]) >= r.q - 1e-9 && x[0] >= min);
        return rs ? { dn: rs[0], cap: ang ? rs[3] : rs[2], min: min, vent: rs[1] } : { no: 'oltre la tabella' };
      }
      const row = SC_COL.find((x) => (ang ? x[2] : x[1]) >= r.q - 1e-9 && x[0] >= min);
      return row ? { dn: row[0], cap: ang ? row[2] : row[1], min: min } : { no: 'oltre la tabella' };
    }
    const L = scLin(SC.i, SC.hd); if (!L) return { no: 'pendenza fuori tabella' };
    const row = L.find((x) => x.q >= r.q - 1e-9);
    return row ? { dn: row.dn, cap: row.q, v: row.v } : { no: 'oltre la tabella', L: L };
  }
  // interruttore della ventilazione (diramazione e colonna)
  function scVentTog(t) {
    const v = scVent(t) ? 1 : 0, L = t === 'd' ? [[0, 'Senza ventilazione'], [1, 'Ventilata']] : [[0, 'Ventilazione primaria'], [1, 'Ventilazione secondaria']];
    return '<div class="stCasi" role="group" aria-label="Ventilazione">' + L.map((b) => '<button type="button" data-scv="' + b[0] + '"' + (b[0] === v ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + b[1] + '</button>').join('') + '</div>';
  }
  function scDir(r) {
    const vv = scVent('d'), D = vv ? SC_DIRV[SC.sis] : SC_DIR[SC.sis];
    let h = '<h3>Diametro</h3><div class="sCard">' + scVentTog('d') +
      '<p class="sNota">' + (vv ? 'La diramazione ventilata ha un tubo in più che porta aria: porta più acqua a parità di diametro e non ha limiti di curve.' : 'Senza ventilazione la diramazione deve restare corta e con poche curve.') + '</p>';
    if (!D) return h + '<p class="sNota">Per il sistema ' + SC_SIS[SC.sis][0] + ' la tabella delle diramazioni' + (vv ? ' ventilate' : '') + ' non è ancora in app.</p></div>';
    const row = scPick(r).row;
    if (!row) h += '<p>Oltre la tabella delle diramazioni ' + (vv ? 'ventilate' : 'senza ventilazione') + ' (' + scN(D.t[D.t.length - 1][0], 2) + ' l/s al massimo' + (r.wc ? ', con i vincoli sui WC' : '') + ').</p><p class="sNota">Dividi gli apparecchi su più diramazioni' + (vv ? '.' : ' o prova con la diramazione ventilata.') + '</p>' + (vv ? '' : scPerche());
    else {
      h += '<div class="pgBig"><span>Diramazione ' + (vv ? 'ventilata' : 'senza ventilazione') + '</span><b>' + scDN(row[1]) + '</b><span>Porta fino a ' + scN(row[0], 2) + ' l/s' + scNote(row[2]) + '</span></div>';
      if (vv) h += '<div class="sKv"><span>Tubo di ventilazione</span><b>DN ' + row[3] + '</b></div>';
      h += D.lim.map((l) => '<div class="sKv"><span>' + l[0] + '</span><b>' + l[1] + '</b></div>').join('');
      if (!vv && r.wc && row[1] < 100) h += '<p class="sNota">Con un WC su una diramazione senza ventilazione sotto DN 100: nessun altro apparecchio può essere collegato entro 1 m sopra il raccordo a un sistema ventilato.</p>';
      h += vv ? '<p class="sNota">I valori delle diramazioni ventilate vengono da due manuali di produttori (sistema II: da uno solo): da riscontrare sulla norma.</p>' : '<p class="sNota">Se la diramazione non rispetta questi limiti serve la ventilazione: tocca «Ventilata» qui sopra.</p>';
    }
    return h + '</div>' + scTabD(vv, row ? row[1] : 0);
  }
  function scCol(r) {
    const ang = SC.br === 'an', vv = scVent('c'), min = r.wc ? (SC.sis === 1 ? 80 : 100) : 0;
    const pk = scPick(r), row = pk.dn ? (vv ? SC_COLS : SC_COL).find((x) => x[0] === pk.dn) : null;
    let h = '<h3>Diametro</h3><div class="sCard">' + scVentTog('c') +
      '<p class="sNota">' + (vv ? 'La ventilazione secondaria è una seconda colonna, parallela, collegata a quella di scarico: la colonna porta più acqua.' : 'La ventilazione primaria è la colonna stessa, prolungata fino a sopra il tetto.') + '</p>' +
      '<div class="stCasi" role="group" aria-label="Braga">' +
      [['sq', 'Braga a squadra (87,5°)'], ['an', 'Braga ad angolo (45°)']].map((b) => '<button type="button" data-scb="' + b[0] + '"' + (b[0] === SC.br ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + b[1] + '</button>').join('') + '</div>' +
      '<p class="sNota">È il pezzo che innesta le diramazioni nella colonna: quella ad angolo fa passare più acqua.</p>';
    if (vv && SC.sis > 1) return h + '<p class="sNota">Per il sistema ' + SC_SIS[SC.sis][0] + ' la tabella della ventilazione secondaria non è ancora in app.</p></div>';
    if (!row) h += '<p>Oltre la tabella delle colonne con ventilazione ' + (vv ? 'secondaria' : 'primaria') + ' (' + scN(vv ? (ang ? 27.3 : 21) : (ang ? 21 : 16), 1) + ' l/s con DN 200).</p><p class="sNota">' + (vv ? 'Servono più colonne.' : 'Servono più colonne o la ventilazione secondaria: tocca «Ventilazione secondaria» qui sopra.') + '</p>';
    else {
      const cap = vv ? (ang ? row[3] : row[2]) : (ang ? row[2] : row[1]);
      h += '<div class="pgBig"><span>Colonna con ventilazione ' + (vv ? 'secondaria' : 'primaria') + '</span><b>' + scDN(row[0]) + '</b><span>Porta fino a ' + scN(cap, 1) + ' l/s</span></div>';
      if (vv) h += '<div class="sKv"><span>Colonna di ventilazione</span><b>DN ' + row[1] + '</b></div><p class="sNota">Valori da due manuali di produttori: per DN 70, 80 e 200 coincidono o ce n’è uno solo; per DN 100, 125 e 150 differiscono e qui c’è il più basso. Da riscontrare sulla norma.</p>';
      if (min && row[0] === min && cap - r.q > 0.3) h += '<p class="sNota">Con WC collegati la colonna non può essere più piccola di DN ' + min + (SC.sis === 1 ? ' (sistema II)' : ' (sistemi I, III e IV)') + ': per la sola portata basterebbe meno.</p>';
    }
    h += '<p class="sNota">Colonne più alte di 10 m con sola ventilazione primaria: al piede si forma una zona di sovrapressione alta fino a circa 5 m. Gli apparecchi dei piani bassi vanno scaricati a parte.</p>';
    return h + '</div>';
  }
  function scColl(r) {
    const L = scLin(SC.i, SC.hd);
    let h = '<h3>Diametro</h3><div class="sCard"><p class="sNota">Pendenza del collettore</p>' +
      '<div class="pgSup"><button type="button" data-sci="-0.5" aria-label="Pendenza minore">−</button><span><input type="text" inputmode="decimal" id="scI" value="' + scN(SC.i, 1) + '" aria-label="Pendenza in centimetri al metro"> cm/m</span><button type="button" data-sci="0.5" aria-label="Pendenza maggiore">+</button></div>' +
      '<p class="sNota">1 cm/m = 1%. La tabella va da 0,5 a 5 cm/m.</p>' +
      '<div class="stCasi" role="group" aria-label="Riempimento">' + [[0.5, 'Riempito al 50%'], [0.7, 'Riempito al 70%']].map((b) => '<button type="button" data-sch2="' + b[0] + '"' + (b[0] === SC.hd ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + b[1] + '</button>').join('') + '</div>' +
      '<p class="sNota">Quanto può essere pieno il tubo. Al 50% è più prudente; la fonte riporta entrambe le tabelle.</p>';
    if (!L) h += '<p>Pendenza fuori dalla tabella: scegli tra 0,5 e 5 cm/m.</p>';
    else {
      const row = L.find((x) => x.dn === scPick(r).dn);
      if (!row) h += '<p>Oltre la tabella (' + scN(L[L.length - 1].q, 1) + ' l/s con DN 300 a questa pendenza).</p>';
      else h += '<div class="pgBig"><span>Collettore</span><b>' + scDN(row.dn) + '</b><span>Porta fino a ' + scN(row.q, 1) + ' l/s · velocità circa ' + scN(row.v, 1) + ' m/s</span></div>';
      h += '<p class="sNota">La tabella parte da DN 100.</p>';
    }
    return h + '</div>';
  }
  /* ---------- v69: modo guidato, una domanda per schermata ---------- */
  const SC_GNOM = { d: 'Diramazione', c: 'Colonna', o: 'Collettore', m: 'Pluviale e gronda' };
  // passi del percorso scelto
  function scSteps() {
    if (SC.g === 'm') return ['cosa', 'tetto', 'falda', 'pioggia', 'rischio', 'gronda', 'terra', 'ris'];
    return ['cosa', 'uso', 'app'].concat(SC.t !== 'd' ? ['rip'] : [], SC.t === 'c' ? ['braga'] : [], SC.t !== 'o' ? ['vent'] : [], SC.t === 'o' ? ['pend'] : [], ['ris']);
  }
  // si può andare avanti? [sì/no, perché no]
  function scOk(st) {
    const M = SC.m;
    if (st === 'app') return [scCalc().napp > 0, 'Aggiungi almeno un apparecchio con il tasto + per andare avanti.'];
    if (st === 'pend') return [!!scLin(SC.i, SC.hd), 'Scegli una pendenza tra 0,5 e 5 cm/m.'];
    if (st === 'tetto') return [M.L > 0 && M.B > 0, 'Scrivi la lunghezza e la larghezza del tetto.'];
    if (st === 'falda') return [M.pd === 'p' || (M.pd === 'i' && M.H > 0), M.pd === 'i' ? 'Scrivi quanto è alto il colmo sopra la gronda.' : 'Scegli una delle due risposte.'];
    if (st === 'pioggia') return [M.rv !== null || M.rmm > 0, 'Scegli un valore di pioggia, oppure scrivi quello della relazione idrologica.'];
    return [true, ''];
  }
  // disegno dell'edificio: il tubo che si sta calcolando è colorato
  function scDraw(part) {
    const c = (k) => ' class="' + (k === part ? 'on' : 'tb') + '"';
    return '<svg class="scDr" viewBox="0 0 320 176" role="img" aria-label="Schema: ' + escHtml(SC_GNOM[part] || '') + ' colorato">' +
      '<path class="hs" d="M8 140 H312 M40 56 V140 H200 V56 M40 97 H200 M28 58 L120 16 L212 58"></path>' +
      '<path class="hs" d="M56 80 h18 v10 h-18 z M56 123 h18 v10 h-18 z"></path>' +
      '<path' + c('d') + ' d="M74 88 L170 92 M74 131 L170 135"></path>' +
      '<path' + c('c') + ' d="M170 24 V152"></path>' +
      '<path' + c('o') + ' d="M170 152 H296 M288 146 L296 152 L288 158"></path>' +
      '<path' + c('m') + ' d="M205 58 a8 8 0 0 0 16 0 M216 66 V140 V166 H296"></path>' +
      '<text x="300" y="156" class="lb">fogna</text></svg>';
  }
  const SC_DRN = { d: 'Colorato: il tubo che dagli apparecchi va alla colonna.', c: 'Colorato: la colonna, che scende tra i piani e sale fino al tetto per prendere aria.', o: 'Colorato: il collettore, sotto il piano terra, verso la fogna.', m: 'Colorato: gronda, pluviale e tubo a terra.' };
  function scStep(st) {
    const M = SC.m, part = SC.g === 'm' ? 'm' : SC.t;
    let h = '';
    if (st === 'cosa') {
      h += psQ('Che cosa vuoi calcolare?', 'Scegli il tubo che ti serve e tocca «Avanti». Ti farò qualche domanda e alla fine ti dico il diametro.');
      h += '<div class="sCard psDraw">' + scDraw(part) + '<p class="sNota">' + SC_DRN[part] + '</p></div>';
      h += '<div class="gdOpts">' + [['d', 'Il tubo di un bagno o di una cucina', 'Porta l’acqua degli apparecchi di un locale fino alla colonna. Si chiama diramazione.'],
        ['c', 'La colonna che scende tra i piani', 'Il tubo verticale che raccoglie i tubi di tutti i piani. Si chiama colonna di scarico.'],
        ['o', 'Il tubo sotto l’edificio, verso la fogna', 'Raccoglie le colonne in basso e va alla fogna. Si chiama collettore.'],
        ['m', 'Il pluviale e la gronda di un tetto', 'Per l’acqua piovana: gronda, pluviale e tubo a terra.']].map((x) => psOpt('data-scw="' + x[0] + '"', x[1], x[2], x[0] === part)).join('') + '</div>';
      return h;
    }
    if (st === 'uso') {
      h += psQ('In che tipo di edificio è?', 'Serve a capire quanti apparecchi possono scaricare nello stesso momento.');
      h += '<div class="gdOpts">' + [[0.5, 'Casa, ufficio o locanda', 'Gli apparecchi si usano ogni tanto · K 0,5'], [0.7, 'Ospedale, scuola, ristorante o albergo', 'Si usano spesso · K 0,7'],
        [1.0, 'Bagni e docce aperti al pubblico', 'Si usano di continuo · K 1,0'], [1.2, 'Laboratorio', 'Uso speciale · K 1,2']].map((x) => psOpt('data-sck="' + x[0] + '"', x[1], x[2], x[0] === SC.k)).join('') + '</div>';
      h += psCos('k', 'Cos’è K?', 'Non tutti gli apparecchi scaricano insieme: è difficile che in una casa si tirino tutti gli sciacquoni nello stesso secondo. K tiene conto di questo. Più l’edificio è usato, più K è alto e più il tubo viene grande.');
      h += scVadem();
      h += '<details class="psCos" data-k="sis"><summary>Sistema di scarico: ' + SC_SIS[SC.sis][0] + ' · cambialo solo se sai che serve</summary><div>' +
        '<div class="stCasi scSis" role="group" aria-label="Sistema">' + SC_SIS.map((x, i) => '<button type="button" data-scs="' + i + '"' + (i === SC.sis ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>Sistema ' + x[0] + '</button>').join('') + '</div>' +
        '<p>' + SC_SIS[SC.sis][1] + '.</p><p>Il sistema dice come sono pensati i tubi in ogni Paese. Gli esempi italiani consultati usano il sistema I.</p></div></details>';
      return h;
    }
    if (st === 'vent') {
      h += psQ(SC.t === 'd' ? 'Il tubo ha una ventilazione propria?' : 'Come prende aria la colonna?',
        SC.t === 'd' ? 'La ventilazione è un piccolo tubo che porta aria alla diramazione: serve quando il tubo è lungo o ha molte curve.' : 'Serve aria nella colonna perché l’acqua scenda senza creare sbalzi di pressione.');
      h += '<div class="gdOpts">' + (SC.t === 'd'
        ? [[0, 'No, senza ventilazione', 'Più semplice, ma il tubo deve essere corto, con poche curve e poco dislivello'], [1, 'Sì, ventilata', 'Ha un tubo che porta aria: porta più acqua e si può allungare e piegare di più']]
        : [[0, 'Solo dalla cima (ventilazione primaria)', 'Il caso più semplice: la colonna sale fino a sopra il tetto e prende aria da lì'], [1, 'Con una seconda colonna (ventilazione secondaria)', 'Un secondo tubo parallelo, per i palazzi alti o con tanta acqua: la colonna porta di più']])
        .map((x) => psOpt('data-scv="' + x[0] + '"', x[1], x[2], (scVent(SC.t) ? 1 : 0) === x[0])).join('') + '</div>';
      h += psCos('vt', 'Cos’è la ventilazione?', 'Quando l’acqua scende in un tubo trascina l’aria con sé e crea una depressione che può svuotare i sifoni (e far salire cattivi odori). La ventilazione porta aria dall’esterno e tiene la pressione stabile.');
      return h;
    }
    if (st === 'app') {
      const r = scCalc();
      h += psQ(SC.t === 'd' ? 'Quali apparecchi scaricano in questo tubo?' : SC.t === 'c' ? 'Quali apparecchi ci sono in un piano?' : 'Quali apparecchi scaricano in una colonna?',
        SC.t === 'd' ? 'Conta gli apparecchi del bagno o della cucina che finiscono in questo tubo. Tocca + per aggiungerne uno, − per toglierlo.'
          : SC.t === 'c' ? 'Conta solo quelli di un piano, o di un alloggio. Al passo dopo mi dici quanti piani ci sono.' : 'Conta quelli di una colonna, o di un alloggio. Al passo dopo mi dici quante volte si ripetono.');
      const RARI = ['lv12', 'orc', 'orv', 'orp', 'p50', 'p70', 'p100'], cnt = SC.n[SC.t] || {}, usati = RARI.some((k) => cnt[k] > 0);
      const prev = SC.t === 'c' ? ['d', 'del tubo del bagno (diramazione)'] : SC.t === 'o' ? ['c', 'della colonna'] : null;
      if (prev && Object.keys(SC.n[prev[0]] || {}).some((k) => SC.n[prev[0]][k] > 0)) h += '<button type="button" class="sBtn" data-scp="' + prev[0] + '">' + (r.napp ? 'Rimetti' : 'Copia') + ' gli apparecchi ' + prev[1] + '</button>';
      h += '<div class="sCard scApp">' + scApp(SC_APP.map((a) => a[0]).filter((k) => RARI.indexOf(k) < 0)) + '</div>';
      const rari = scApp(RARI);
      if (rari) h += '<details class="psCos" data-k="rari"' + (usati ? ' open' : '') + '><summary>Altri apparecchi: lavatrici grandi, orinatoi, pozzetti a terra</summary><div class="scApp">' + rari + '</div></details>';
      h += '<p class="psCnt">' + (r.napp ? 'Hai contato ' + r.napp + (r.napp === 1 ? ' apparecchio.' : ' apparecchi.') : 'Ancora nessun apparecchio.') + '</p>';
      h += psCos('du', 'Cosa vuol dire «DU»?', 'È l’unità di scarico: quanta acqua manda nel tubo ogni apparecchio, in litri al secondo. Il WC è quello che ne manda di più. L’app somma le DU di tutti gli apparecchi.');
      return h;
    }
    if (st === 'rip') {
      const r = scCalc();
      h += psQ(SC.t === 'c' ? 'Quanti piani scaricano in questa colonna?' : 'Quante colonne arrivano a questo collettore?',
        SC.t === 'c' ? 'Se ogni piano ha gli stessi apparecchi, scrivi quanti piani (o alloggi) ci sono sulla colonna.' : 'Se ogni colonna porta gli stessi apparecchi, scrivi quante colonne (o alloggi) arrivano qui.');
      h += '<div class="sCard"><div class="pgSup"><button type="button" data-scr="-1" aria-label="Uno in meno">−</button><span><input type="text" inputmode="numeric" id="scRep" value="' + r.rep + '" aria-label="Quante volte"> volte</span><button type="button" data-scr="1" aria-label="Uno in più">+</button></div></div>';
      h += '<details class="psCos" data-k="qc"><summary>C’è una pompa o uno scarico che va sempre?</summary><div>' +
        '<label class="pjName"><span>Portata continua o pompata (l/s)</span><input id="scQc" type="text" inputmode="decimal" value="' + (SC.qc[SC.t] ? scN(SC.qc[SC.t], 2) : '') + '" placeholder="0" autocomplete="off"></label>' +
        '<p>Per esempio una pompa di sollevamento o la condensa di una caldaia che scarica di continuo. Si aggiunge alla portata degli apparecchi. Se non c’è, lascia vuoto.</p></div></details>';
      return h;
    }
    if (st === 'braga') {
      h += psQ('Come entrano nella colonna i tubi dei piani?', 'Il pezzo che li innesta si chiama braga. Guarda come è fatto, o come lo vuoi mettere.');
      h += '<div class="gdOpts">' + psOpt('data-scb="sq"', 'A squadra (87,5°)', 'Il tubo del piano entra quasi ad angolo retto', SC.br === 'sq') + psOpt('data-scb="an"', 'Ad angolo (45°)', 'Il tubo entra inclinato: fa passare più acqua', SC.br === 'an') + '</div>';
      h += psCos('br', 'Cos’è la braga?', 'È il raccordo a forma di T o di Y che unisce il tubo del piano alla colonna. Se non lo sai ancora, lascia «a squadra»: è il caso più prudente, perché fa passare meno acqua.');
      return h;
    }
    if (st === 'pend') {
      h += psQ('Quanto pende il collettore?', 'Ogni metro di tubo, di quanti centimetri scende verso la fogna. 1 cm/m è uguale all’1%.');
      h += '<div class="sCard"><div class="pgSup"><button type="button" data-sci="-0.5" aria-label="Pendenza minore">−</button><span><input type="text" inputmode="decimal" id="scI" value="' + scN(SC.i, 1) + '" aria-label="Pendenza in centimetri al metro"> cm/m</span><button type="button" data-sci="0.5" aria-label="Pendenza maggiore">+</button></div>' +
        '<p class="sNota">Puoi scegliere da 0,5 a 5 cm/m: è quello che copre la tabella.</p></div>';
      h += '<details class="psCos" data-k="hd"><summary>Quanto può essere pieno il tubo: ' + (SC.hd === 0.7 ? '70%' : '50%') + '</summary><div>' +
        '<div class="stCasi" role="group" aria-label="Riempimento">' + [[0.5, 'Al 50%'], [0.7, 'Al 70%']].map((b) => '<button type="button" data-sch2="' + b[0] + '"' + (b[0] === SC.hd ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + b[1] + '</button>').join('') + '</div>' +
        '<p>Il tubo non va mai riempito tutto: resta spazio per l’aria. Al 50% è più prudente; la fonte riporta tutte e due le tabelle.</p></div></details>';
      return h;
    }
    if (st === 'tetto') {
      h += psQ('Quanto è grande il tetto che scarica in questo pluviale?', 'Se il tetto ha più pluviali, misura solo la parte che finisce in questo. Per gli altri fai un altro calcolo.');
      h += '<div class="sCard"><svg class="scDr scRoof" viewBox="0 0 320 120" aria-hidden="true"><path class="hs" d="M40 20 H280 V90 H40 Z"></path><path class="on" d="M40 96 H280"></path><path class="tb" d="M40 20 H280"></path>' +
        '<text x="160" y="112" class="lb" text-anchor="middle">L · lungo la gronda</text><path class="ar" d="M292 20 V90"></path><text x="300" y="58" class="lb">B</text><text x="160" y="14" class="lb" text-anchor="middle">colmo</text></svg>' +
        '<div class="smGr">' + smIn('smL', M.L, 'L · lunghezza della gronda', 'm') + smIn('smB', M.B, 'B · dalla gronda al colmo, vista dall’alto', 'm') + '</div>' +
        '<p class="sNota">Misure in pianta, come sulla tavola: non lungo la falda inclinata.</p></div>';
      return h;
    }
    if (st === 'falda') {
      h += psQ('Il tetto è inclinato?', 'Se è inclinato, il vento può spingere la pioggia contro la falda e il tetto ne raccoglie di più.');
      h += '<div class="gdOpts">' + psOpt('data-scpd="p"', 'No, è piano', 'Terrazzo o tetto quasi orizzontale', M.pd === 'p') + psOpt('data-scpd="i"', 'Sì, è a falda', 'Ti chiedo quanto è alto il colmo', M.pd === 'i') + '</div>';
      if (M.pd === 'i') {
        h += '<div class="sCard"><div class="smGr">' + smIn('smH', M.H, 'H · altezza del colmo sopra la gronda', 'm') + '</div>' +
          '<p class="sNota">Come conto la pioggia?</p><div class="gdOpts">' + [['b', 'Cade dritta', 'Conto il tetto visto dall’alto: A = L × B'], ['v', 'Con vento, inclinata di 26°', 'Si aggiunge mezza altezza: A = L × (B + H/2)'], ['t', 'Perpendicolare alla falda', 'Conto il tetto vero, inclinato: A = L × falda']]
            .map((x) => psOpt('data-sma="' + x[0] + '"', x[1], x[2], x[0] === M.ar)).join('') + '</div></div>';
        h += psCos('vt', 'Quale scelgo?', 'La norma fa scegliere al progettista. Senza vento è il caso più semplice; con vento il tetto raccoglie più acqua e il risultato è più prudente.');
      }
      h += '<details class="psCos" data-k="par"><summary>C’è un muro più alto che butta acqua su questo tetto?</summary><div>' + '<div class="smGr">' + smIn('smP', M.par, 'Superficie del muro', 'm²') + '</div>' +
        '<p>Con il vento la pioggia colpisce il muro e scende sul tetto. Se ne conta metà. Se non c’è, lascia vuoto.</p></div></details>';
      return h;
    }
    if (st === 'pioggia') {
      h += psQ('Quanta pioggia devo considerare?', 'È la pioggia più forte che il tetto deve smaltire, in litri al secondo per ogni metro quadro. Sotto c’è anche in millimetri all’ora.');
      h += '<div class="sCard"><div class="smR">' + SM_R.map((v, i) => '<button type="button" data-smr="' + i + '"' + (i === M.rv && !(M.rmm > 0) ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><b>' + scN(v, 3) + '</b><span>' + Math.round(v * 3600) + ' mm/h</span></button>').join('') + '</div></div>';
      h += psCos('pg', 'Quale scelgo?', 'La norma non dà un valore per l’Italia: va scelto dal progettista, o preso dai dati del luogo. Una volta si usava 0,030; alcuni regolamenti locali chiedono 0,050 e oltre. Se il Comune o il gestore della fogna dà un valore, usa quello.');
      h += '<details class="psCos" data-k="vp"' + (M.vp && M.vp.a ? ' open' : '') + '><summary>Calcolo la pioggia del luogo (VAPI Campania e Puglia)</summary><div>' + smVpHtml(M) + '</div></details>';
      h += '<details class="psCos" data-k="rmm"' + (M.rmm > 0 ? ' open' : '') + '><summary>Ho il valore della relazione idrologica</summary><div><div class="smGr">' + smIn('smM', M.rmm, 'Pioggia di progetto', 'mm/h') + '</div>' +
        '<p>Serve la pioggia di pochi minuti. Scrivendo un valore qui, sostituisce la scelta sopra e il passo del rischio si salta: il rischio è già nel tempo di ritorno.</p></div></details>';
      return h;
    }
    if (st === 'rischio' && SC.m.rmm > 0 && SC.m.rv === null) {
      h += psQ('Il rischio è già compreso', 'Hai scritto la pioggia della relazione idrologica: il rischio sta già nel tempo di ritorno scelto lì. Qui non c’è niente da scegliere: vai avanti.');
      return h;
    }
    if (st === 'rischio') {
      h += psQ('Cosa succede se la gronda trabocca?', 'Più il danno sarebbe grave, più pioggia si mette in conto: il valore che hai scelto si moltiplica per questo numero.');
      h += '<div class="gdOpts">' + SM_FR.map((x) => psOpt('data-smf="' + x[0] + '"', x[1] + ' · × ' + scN(x[0], 1), x[2], x[0] === M.fr)).join('') + '</div>';
      h += psCos('fr', 'Gronda esterna o interna?', 'Esterna: sta fuori dal muro, e se trabocca l’acqua cade fuori. Interna: sta dentro il perimetro dell’edificio, per esempio tra due falde o dietro un parapetto; se trabocca, l’acqua entra in casa.');
      return h;
    }
    if (st === 'gronda') {
      h += psQ('Com’è fatta la gronda?', 'Due cose: dove scarica nel pluviale e quanto pende.');
      h += '<div class="gdOpts">' + psOpt('data-smb="e"', 'Il bocchettone è in fondo', 'Tutta l’acqua corre verso un capo', M.boc === 'e') + psOpt('data-smb="c"', 'Il bocchettone è al centro', 'L’acqua arriva dai due lati: ogni metà porta metà acqua', M.boc === 'c') + '</div>';
      h += '<p class="psSub">Quanto pende la gronda verso il bocchettone?</p><div class="sCard"><div class="smR smG">' + SM_GP.map((v) => '<button type="button" data-smg="' + v + '"' + (v === M.gp ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><b>' + (v ? v + ' mm/m' : '0–3 mm/m') + '</b></button>').join('') + '</div></div>';
      h += psCos('bc', 'Cos’è il bocchettone?', 'È il foro sul fondo della gronda dove l’acqua entra nel pluviale. Se non sai la pendenza, lascia 0–3 mm/m: è il caso più prudente.');
      return h;
    }
    if (st === 'terra') {
      h += psQ('Quanto pende il tubo a terra?', 'È il tubo orizzontale che porta l’acqua dal piede del pluviale al pozzetto o alla fogna. Ogni metro, di quanti centimetri scende?');
      h += '<div class="sCard"><div class="pgSup"><button type="button" data-smi="-0.5" aria-label="Pendenza minore">−</button><span><input type="text" inputmode="decimal" id="smI" value="' + scN(M.ic, 1) + '" aria-label="Pendenza in centimetri al metro"> cm/m</span><button type="button" data-smi="0.5" aria-label="Pendenza maggiore">+</button></div>' +
        '<p class="sNota">1 cm/m è uguale all’1%. Puoi scegliere da 0,5 a 5 cm/m.</p></div>';
      return h;
    }
    return h;
  }
  // ultimo passo: il risultato
  function scRis() {
    let h = '';
    if (SC.g === 'm') {
      const M = SC.m, o = smCalc();
      if (!o.q) return psQ('Manca qualcosa', 'Torna indietro e completa le misure del tetto e la pioggia.');
      h += psQ('Ecco il risultato', 'Per il tetto di ' + scN(o.A, 1) + ' m² che scarica in questo pluviale.');
      h += '<div class="sCard psRis"><div class="pgBig"><span>Pluviale</span><b>Ø int. ' + o.pl + ' <small>mm</small></b><span>' + (o.plCap ? 'Porta fino a ' + scN(o.plCap, 1) + ' l/s' : 'Oltre la tabella: diametro dalla formula di Wyly-Eaton') + '</span></div>' +
        (o.g.ok ? '<div class="sKv"><span>Gronda semicircolare, diametro minimo</span><b>' + Math.ceil(o.g.d) + ' mm</b></div>' : '<p class="sNota"><b>Gronda troppo lunga</b> per la tabella: aggiungi un bocchettone.</p>') +
        '<div class="sKv"><span>Tubo a terra</span><b>' + (o.cn ? scDN(o.cn.dn) : 'oltre la tabella') + '</b></div>' +
        '<div class="sKv"><span>Acqua da smaltire</span><b>' + scN(o.q, 2) + ' l/s</b></div>' +
        (o.pl > 200 ? '<p class="sNota"><b>Pluviale molto grande:</b> conviene dividere il tetto su più pluviali e fare un calcolo per ciascuno.</p>' : '') +
        '<p class="sNota">Il pluviale è dato come diametro <b>interno</b>. Il tubo a terra non è mai meno di DN 100 né meno del pluviale.</p></div>';
      if (SC.t === 'd') h += scTabD(scVent('d'), pk.dn || 0);
    h += '<details class="psCos" data-k="cm"><summary>Come l’ho calcolato</summary><div>' +
        '<div class="sKv"><span>Area del tetto A' + (M.par ? ' (con metà muro)' : '') + '</span><b>' + scN(o.A, 1) + ' m²</b></div>' +
        '<div class="sKv"><span>Pioggia di progetto r' + (M.rv !== null && !(M.rmm > 0) ? ' = ' + scN(SM_R[M.rv], 3) + ' × ' + scN(M.fr, 1) : '') + '</span><b>' + scN(o.r, 4) + ' l/(s·m²)</b></div>' +
        (M.vu && M.rmm > 0 ? '<div class="sKv"><span>Pioggia da VAPI ' + (M.vu.r === 'p' ? 'Puglia, zona ' : 'Campania, area ') + M.vu.a + ', T ' + M.vu.T + ' anni' + (M.vu.z > 0 ? ', quota ' + scN(M.vu.z, 0) + ' m' : '') + '</span><b>da riscontrare</b></div>' : '') +
        '<div class="sKv"><span>Q = r × A</span><b>' + scN(o.q, 2) + ' l/s</b></div>' +
        (o.g.ok ? '<div class="sKv"><span>Gronda: sezione ' + (o.g.lw > 50 ? ', lunga (F<sub>L</sub> ' + scN(o.g.fl, 2) + ')' : ', corta') + '</span><b>' + Math.round(o.g.ae).toLocaleString('it-IT') + ' mm²</b></div>' : '') +
        (o.cn ? '<div class="sKv"><span>Tubo a terra pieno al 70%, pendenza ' + scN(M.ic, 1) + ' cm/m</span><b>fino a ' + scN(o.cn.q, 1) + ' l/s</b></div>' : '') +
        '<p>Il pluviale è scelto dalla tabella della norma con il tubo pieno al ' + (M.f === 0.2 ? '20' : '33') + '%. Per la gronda: Q<sub>L</sub> = 0,9 × 2,78·10⁻⁵ × A<sub>E</sub><sup>1,25</sup>, con scarico libero al bocchettone.</p></div></details>';
      h += '<details class="psCos" data-k="f"><summary>Riempimento del pluviale: ' + (M.f === 0.2 ? '20%' : '33%') + '</summary><div><div class="stCasi" role="group" aria-label="Riempimento del pluviale">' +
        [[0.33, 'Al 33%'], [0.2, 'Al 20%']].map((x) => '<button type="button" data-smp="' + x[0] + '"' + (x[0] === M.f ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[1] + '</button>').join('') + '</div>' +
        '<p>Si usa il 33%, salvo regolamenti che chiedano un valore tra 20% e 33%. Con il 20% il pluviale viene più grande.</p></div></details>';
      h += '<p class="psSub">Da sapere</p><div class="sCard"><p class="sNota">Se acque piovane e nere vanno nello stesso tubo, i pluviali vogliono il sifone. Gronde rettangolari o trapezoidali: non ancora in app.</p></div>';
      h += scSaveHtml();
      h += '<details class="psCos" data-k="fo"><summary>Da dove vengono i numeri</summary><div>' + smFonti() + '</div></details>';
      return h;
    }
    const r = scCalc(), pk = scPick(r), ang = SC.br === 'an';
    h += psQ(pk.dn ? 'Ecco il risultato' : 'Il tubo non sta nella tabella', pk.dn ? 'Il diametro più piccolo che porta tutta l’acqua di questo tubo.' : 'Leggi qui sotto cosa puoi fare.');
    if (pk.dn) {
      const vv = scVent(SC.t);
      const sub = SC.t === 'd' ? (vv ? 'Ventilata (tubo di ventilazione DN ' + pk.vent + ')' : 'Senza ventilazione') + (pk.row && pk.row[2] === 'nowc' ? ' · solo senza WC' : pk.row && pk.row[2] === 'wc2' ? ' · al massimo due WC' : pk.row && pk.row[2] === 'wc1' ? ' · al massimo un WC' : '')
        : SC.t === 'c' ? (vv ? 'Con ventilazione secondaria (colonna di ventilazione DN ' + pk.vent + ')' : 'Con ventilazione primaria') + ' · braga ' + (ang ? 'ad angolo' : 'a squadra') : 'Pendenza ' + scN(SC.i, 1) + ' cm/m · pieno al ' + (SC.hd === 0.7 ? '70' : '50') + '%';
      h += '<div class="pgBig pgBox"><span>' + SC_GNOM[SC.t] + '</span><b>' + scDN(pk.dn) + '</b><span>' + sub + '</span><span class="pgBoxQ">Portata <b>' + scN(r.q, 2) + ' l/s</b></span></div><div class="sCard psRis">' +
        '<div class="sKv"><span>Questo tubo porta fino a</span><b>' + scN(pk.cap, SC.t === 'c' || SC.t === 'o' ? 1 : 2) + ' l/s</b></div>' +
        (SC.t === 'o' && pk.v ? '<div class="sKv"><span>Velocità dell’acqua</span><b>circa ' + scN(pk.v, 1) + ' m/s</b></div>' : '');
      if (SC.t === 'c' && pk.min && pk.dn === pk.min && pk.cap - r.q > 0.3) h += '<p class="sNota">Con i WC collegati la colonna non può essere più piccola di DN ' + pk.min + ': per la sola acqua basterebbe meno.</p>';
    } else {
      h += '<div class="sCard psRis"><p class="sNota">' + (SC.t === 'd' ? ((scVent('d') ? SC_DIRV : SC_DIR)[SC.sis] ? 'Troppa acqua per un solo tubo' + (scVent('d') ? '. Dividi gli apparecchi su più tubi.' : ' senza ventilazione. Dividi gli apparecchi su più tubi, o torna indietro e scegli il tubo ventilato.') : 'Per il sistema ' + SC_SIS[SC.sis][0] + ' la tabella di questi tubi non è ancora in app.')
        : SC.t === 'c' ? (pk.no && pk.no.indexOf('tabella non ancora') === 0 ? 'Per il sistema ' + SC_SIS[SC.sis][0] + ' la tabella della ventilazione secondaria non è ancora in app.' : scVent('c') ? 'Troppa acqua anche per la colonna con ventilazione secondaria. Servono più colonne.' : 'Troppa acqua per una colonna con sola ventilazione primaria. Torna indietro e scegli la ventilazione secondaria, oppure usa più colonne.')
        : pk.no === 'pendenza fuori tabella' ? 'La pendenza è fuori tabella: scegli tra 0,5 e 5 cm/m.' : 'Troppa acqua anche per il DN 300 a questa pendenza: aumenta la pendenza o dividi su più collettori.') + '</p>' +
        '<div class="sKv"><span>Acqua da portare</span><b>' + scN(r.q, 2) + ' l/s</b></div>';
    }
    h += '</div>';
    if (SC.t === 'd' && !pk.dn && !scVent('d') && SC_DIR[SC.sis]) h += scPerche();
    // regole da rispettare
    if (SC.t === 'd' && pk.dn) {
      const D = scVent('d') ? SC_DIRV[SC.sis] : SC_DIR[SC.sis];
      h += '<p class="psSub">Regole per questo tubo</p><div class="sCard">' + D.lim.map((l) => '<div class="sKv"><span>' + l[0] + '</span><b>' + l[1] + '</b></div>').join('') +
        '<p class="sNota">' + (scVent('d') ? 'I valori dei tubi ventilati sono da riscontrare sulla norma.' : 'Se il tubo non rispetta queste regole serve la ventilazione: torna indietro e scegli il tubo ventilato.') + (!scVent('d') && r.wc && pk.dn < 100 ? ' Con un WC su un tubo sotto DN 100: nessun altro apparecchio collegato entro 1 m sopra il raccordo.' : '') + '</p></div>';
    }
    if (SC.t === 'd' && pk.dn) {
      const kA = [1, 2, 2, 1][SC.sis], qa = r.q * kA;
      h += '<p class="psSub">Valvola di aerazione al posto del tubo di ventilazione</p><div class="sCard"><div class="sKv"><span>Aria che la valvola deve poter dare, almeno</span><b>' + scN(qa, 2) + ' l/s</b></div>' +
        '<p class="sNota">Una valvola di aerazione omologata (UNI EN 12380) può sostituire il tubo di ventilazione della diramazione. La portata d’aria minima è ' + (kA === 1 ? 'uguale alla' : 'il doppio della') + ' portata totale del tubo. Il valore viene da una relazione di progetto che cita il prospetto 10 della norma: da riscontrare. Scegli la valvola dalla scheda del produttore, che dice quanta aria dà (per esempio ' + 'in l/s a –250 Pa).</p></div>';
    }
    if (SC.t === 'c' && !scVent('c')) h += '<p class="psSub">Da sapere</p><div class="sCard"><p class="sNota">Colonne più alte di 10 m con sola ventilazione primaria: in basso si forma una zona con pressione più alta, fino a circa 5 m. Gli apparecchi dei piani bassi vanno scaricati a parte.</p></div>';
    if (SC.t === 'o' && pk.dn) h += '<p class="psSub">Da sapere</p><div class="sCard"><p class="sNota">La tabella dei collettori parte da DN 100.</p></div>';
    h += '<details class="psCos" data-k="cm"><summary>Come l’ho calcolato</summary><div>' +
      '<div class="sKv"><span>Somma delle DU' + (r.rep > 1 ? ' (× ' + r.rep + ')' : '') + '</span><b>' + scN(r.sum, 1) + ' l/s</b></div>' +
      '<div class="sKv"><span>Q<sub>ww</sub> = K × √ΣDU = ' + scN(SC.k, 1) + ' × √' + scN(r.sum, 1) + '</span><b>' + scN(r.qww, 2) + ' l/s</b></div>' +
      (r.qc ? '<div class="sKv"><span>Più pompa o scarico continuo</span><b>' + scN(r.qc, 2) + ' l/s</b></div>' : '') +
      '<div class="sKv"><span>Apparecchio più grande</span><b>' + scN(r.max, 1) + ' l/s</b></div>' +
      '<p>' + (r.q > r.qt + 1e-9 ? 'Vale l’apparecchio più grande, perché la formula darebbe di meno.' : 'Vale il risultato della formula.') + ' Poi l’app prende dalla tabella della norma il primo diametro che porta almeno questa acqua' + (scVent(SC.t) ? ' (tabella con ventilazione ' + (SC.t === 'c' ? 'secondaria' : 'del tubo') + ')' : '') + '. Sistema ' + SC_SIS[SC.sis][0] + '.</p></div></details>';
    h += scSaveHtml();
    h += '<details class="psCos" data-k="fo"><summary>Da dove vengono i numeri</summary><div>' + scFonti() + '</div></details>';
    return h;
  }
  // v100: nomi dei passi ed esito del risultato per «I passi»
  const SC_PLB = { cosa: 'Che cosa calcoli', uso: 'Tipo di edificio (K)', app: 'Apparecchi', rip: 'Quante volte si ripete', braga: 'Braga', vent: 'Ventilazione', pend: 'Pendenza e riempimento',
    tetto: 'Misure del tetto', falda: 'Falda', pioggia: 'Pioggia', rischio: 'Rischio', gronda: 'Gronda', terra: 'Raccordo a terra', ris: 'Diametro' };
  function scEsito(st) {
    if (st !== 'ris' || SC.g === 'm') return null;
    const pk = scPick(scCalc());
    return pk.no ? 'ko' : scVent(SC.t) ? 'riv' : null;
  }
  function scGuide() {
    const L = scSteps();
    if (L.indexOf(SC.gs) < 0) SC.gs = 'cosa';
    const i = L.indexOf(SC.gs), st = SC.gs, part = SC.g === 'm' ? 'm' : SC.t;
    let h = psModo() + (st === 'cosa' ? psTop(1, 0, '') : psTop(i + 1, L.length, SC_GNOM[part]));
    h += psElenco({ key: 'sca-' + part, L: L, lab: SC_PLB, ok: scOk, cur: st, esito: scEsito });
    h += st === 'ris' ? scRis() : scStep(st);
    const ok = scOk(st);
    h += psNav({ back: i > 0, next: ok[0], why: ok[1], nextTx: st === 'ris' ? 'Calcola un altro tubo' : 'Avanti' });
    scPaint(h, st === 'ris');
  }
  const scEsc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const SC_NOM = { d: 'Diramazione', c: 'Colonna', o: 'Collettore' };
  const scDef = () => SC.g === 'm' ? 'Pluviale · ' + scN(SC.m.L || 0, 1) + ' × ' + scN(SC.m.B || 0, 1) + ' m' : SC_NOM[SC.t] + (scVent(SC.t) ? (SC.t === 'c' ? ' con ventilazione secondaria' : ' ventilata') : '') + ' · sistema ' + SC_SIS[SC.sis][0];
  // riapre un calcolo salvato (Progetto, Archivio)
  function scLoadRec(x) {
    if (x.t === 'm') { SC.g = 'm'; SC.m = Object.assign({}, SM0, x.m || {}); if (!SC.m.pd) SC.m.pd = SC.m.H > 0 ? 'i' : 'p'; SC.gs = x.id ? 'ris' : 'cosa'; SC.nm = x.n || ''; SC.edit = x.id || null; SC.arm = false; scSave(); return; }
    SC.g = 'r';
    const t = x.t === 'c' || x.t === 'o' ? x.t : 'd';
    SC.t = t; SC.sis = x.sis >= 0 && x.sis <= 3 ? x.sis : 0; SC.k = [0.5, 0.7, 1.0, 1.2].indexOf(x.k) >= 0 ? x.k : 0.5; SC.br = x.br === 'an' ? 'an' : 'sq';
    SC.i = x.i >= 0.5 && x.i <= 5 ? x.i : 2; SC.hd = x.hd === 0.7 ? 0.7 : 0.5;
    SC.vt = SC.vt || { d: 0, c: 0 }; if (t !== 'o') SC.vt[t] = x.v ? 1 : 0;
    SC.n[t] = Object.assign({}, x.app || {}); SC.rep[t] = x.rep > 0 ? x.rep : 1; SC.qc[t] = x.qc > 0 ? x.qc : 0;
    SC.nm = x.n || ''; SC.edit = x.id || null; SC.arm = false; SC.gs = x.id ? 'ris' : 'cosa'; scSave();
  }
  window.scLoadRec = scLoadRec;
  function scOpen() {
    navPush('sca');
    studioHidePg(); $('studio').hidden = true;
    $('sca').hidden = false; $('sca').scrollTop = 0;
    scRender();
  }
  window.scOpen = scOpen;
  function scNum(s) { s = String(s).trim().replace(',', '.'); const v = parseFloat(s); return isFinite(v) ? v : null; }

  $('scaBack').addEventListener('click', () => { haptic(); navGo(navPrev('sca')); });
  $('scaBody').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    haptic();
    if (b.id !== 'scNew') SC.arm = false;
    if (b.id === 'scSave' && SC.g === 'm') {
      const o = smCalc(); if (!o.q) return;
      const rec = { id: 's' + Date.now().toString(36), n: SC.nm.trim() || scDef(), t: 'm', m: Object.assign({}, SC.m), q: Math.round(o.q * 100) / 100, pl: o.pl, dn: o.cn ? o.cn.dn : null,
        fonte: 'UNI EN 12056-3 (valori da fonti pubbliche, da riscontrare)', d: new Date().toISOString().slice(0, 10) };
      const id = pjSaveItem('orientis.scarichi', rec, SC.edit);
      if (id) { SC.edit = id; SC.nm = rec.n; scSave(); }
      return;
    }
    if (b.id === 'scSave') {
      const r = scCalc(); if (!r.napp) return;
      const pk = scPick(r);
      const rec = { id: 's' + Date.now().toString(36), n: SC.nm.trim() || scDef(), t: SC.t, sis: SC.sis, k: SC.k, br: SC.br, i: SC.i, hd: SC.hd, v: scVent(SC.t) ? 1 : 0, app: Object.assign({}, SC.n[SC.t]), rep: r.rep, qc: r.qc,
        q: Math.round(r.q * 100) / 100, dn: pk.dn || null, fonte: 'UNI EN 12056-2 (valori da fonti pubbliche, da riscontrare)', d: new Date().toISOString().slice(0, 10) };
      const id = pjSaveItem('orientis.scarichi', rec, SC.edit);
      if (id) { SC.edit = id; SC.nm = rec.n; scSave(); }
      return;
    }
    if (b.id === 'scNew' && SC.g === 'm') { if (!SC.arm) { SC.arm = true; scRender(); return; } SC.arm = false; SC.m = Object.assign({}, SM0); SC.nm = ''; SC.edit = null; scSave(); scRender(); return; }
    if (b.id === 'scNew') { if (!SC.arm) { SC.arm = true; scRender(); return; } SC.arm = false; SC.n[SC.t] = {}; SC.rep[SC.t] = 1; SC.qc[SC.t] = 0; SC.nm = ''; SC.edit = null; scSave(); scRender(); return; }
    if (d.psesp) { psSetEsp(d.psesp === '1'); scRender(); $('sca').scrollTop = 0; return; }
    if (d.psto) { SC.gs = psSalta(scSteps(), scOk, d.psto); scSave(); scRender(); $('sca').scrollTop = 0; return; }
    if (d.psgo) {
      const L = scSteps(), i = Math.max(0, L.indexOf(SC.gs));
      if (+d.psgo > 0) {
        if (SC.gs === 'ris') { SC.gs = 'cosa'; SC.edit = null; SC.nm = ''; }
        else { if (!scOk(SC.gs)[0]) return; SC.gs = L[Math.min(L.length - 1, i + 1)]; }
      } else SC.gs = L[Math.max(0, i - 1)];
      scSave(); scRender(); $('sca').scrollTop = 0; return;
    }
    if (d.scw) {
      const g = d.scw === 'm' ? 'm' : 'r';
      if (SC.g !== g || (g === 'r' && SC.t !== d.scw)) { SC.edit = null; SC.nm = ''; }
      SC.g = g; if (g === 'r') SC.t = d.scw;
      scSave(); scRender(); return;   // v80: la scelta resta sul passo; si va avanti col tasto «Avanti»
    }
    if (d.scpd) { SC.m.pd = d.scpd; if (d.scpd === 'p') { SC.m.H = 0; SC.m.ar = 'b'; } scSave(); scRender(); return; }
    if (d.scg) { if (SC.g !== d.scg) { SC.g = d.scg; SC.edit = null; SC.nm = ''; } scSave(); scRender(); $('sca').scrollTop = 0; return; }
    if (d.sma) { SC.m.ar = d.sma; scSave(); scRender(); return; }
    if (d.smr !== undefined) { SC.m.rv = SC.m.rv === +d.smr ? null : +d.smr; SC.m.rmm = 0; SC.m.vu = null; scSave(); scRender(); return; }
    if (d.vpr !== undefined) { const M = SC.m; M.vp = M.vp || { r: 'c', a: 0, T: 0, z: 0 }; if (M.vp.r !== d.vpr) { M.vp.r = d.vpr; M.vp.a = 0; if (vpTs(M.vp).indexOf(M.vp.T) < 0) M.vp.T = 0; } scSave(); scRender(); return; }
    if (d.vpa !== undefined || d.vpt !== undefined || d.vpuse !== undefined) {
      const M = SC.m; M.vp = M.vp || { r: 'c', a: 0, T: 0, z: 0 };
      if (d.vpa !== undefined) M.vp.a = M.vp.a === +d.vpa ? 0 : +d.vpa;
      else if (d.vpt !== undefined) M.vp.T = M.vp.T === +d.vpt ? 0 : +d.vpt;
      else { const i = smVapi(M); if (i) { M.rmm = Math.round(i * 10) / 10; M.rv = null; M.vu = { r: M.vp.r || 'c', a: M.vp.a, T: M.vp.T, z: M.vp.z }; } }
      scSave(); scRender(); return;
    }
    if (d.smf) { SC.m.fr = +d.smf; scSave(); scRender(); return; }
    if (d.smp) { SC.m.f = +d.smp; scSave(); scRender(); return; }
    if (d.smb) { SC.m.boc = d.smb; scSave(); scRender(); return; }
    if (d.smg !== undefined) { SC.m.gp = +d.smg; scSave(); scRender(); return; }
    if (d.smi) { SC.m.ic = Math.max(0.5, Math.min(5, Math.round((SC.m.ic + +d.smi) * 10) / 10)); scSave(); scRender(); return; }
    if (d.sct) { SC.t = d.sct; SC.edit = null; SC.nm = ''; scSave(); scRender(); $('sca').scrollTop = 0; return; }
    if (d.scs !== undefined) { SC.sis = +d.scs; scSave(); scRender(); return; }
    if (d.sck) { SC.k = +d.sck; scSave(); scRender(); return; }
    if (d.scv !== undefined) { SC.vt = SC.vt || { d: 0, c: 0 }; SC.vt[SC.t] = +d.scv ? 1 : 0; scSave(); scRender(); return; }
    if (d.scb) { SC.br = d.scb; scSave(); scRender(); return; }
    if (d.sch2) { SC.hd = +d.sch2; scSave(); scRender(); return; }
    if (d.sci) { SC.i = Math.max(0.5, Math.min(5, Math.round((SC.i + +d.sci) * 10) / 10)); scSave(); scRender(); return; }
    if (d.scr) { SC.rep[SC.t] = Math.max(1, Math.min(200, (SC.rep[SC.t] || 1) + +d.scr)); scSave(); scRender(); return; }
    if (d.scp) { SC.n[SC.t] = Object.assign({}, SC.n[d.scp]); scSave(); scRender(); return; }
    if (d.sn) { const c = SC.n[SC.t] || (SC.n[SC.t] = {}); c[d.sn] = Math.max(0, Math.min(99, (c[d.sn] || 0) + +d.sd)); if (!c[d.sn]) delete c[d.sn]; scSave(); scRender(); }
  });
  $('scaBody').addEventListener('input', (e) => {
    const id = e.target.id;
    if (id === 'scNm') { SC.nm = e.target.value; scSave(); return; }
    if (PS.esp || ['smL', 'smB', 'smH', 'smM'].indexOf(id) < 0) return;
    const v = scNum(e.target.value), k = { smL: 'L', smB: 'B', smH: 'H', smM: 'rmm' }[id];
    SC.m[k] = v && v > 0 ? v : 0;
    if (id === 'smM' && SC.m.rmm) SC.m.rv = null;
    scSave();
    const ok = scOk(SC.gs); psNavSet($('scaBody'), ok[0], ok[1]);
  });
  // «Salva come nuovo» e «Apri ›» nella riga del progetto
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#scPj [data-pe]'); if (!b) return;
    haptic();
    if (b.dataset.pe === 'open') { pjOpen(b.dataset.id); return; }
    SC.edit = null; scSave(); scRender();
  });
  $('scaBody').addEventListener('change', (e) => {
    const id = e.target.id, v = scNum(e.target.value);
    if (id === 'scRep') SC.rep[SC.t] = v ? Math.max(1, Math.min(200, Math.round(v))) : 1;
    else if (id === 'scQc') SC.qc[SC.t] = v && v > 0 ? Math.min(100, v) : 0;
    else if (id === 'scI') SC.i = v ? Math.max(0.5, Math.min(5, Math.round(v * 10) / 10)) : SC.i;
    else if (id === 'smL') SC.m.L = v && v > 0 ? Math.min(500, v) : 0;
    else if (id === 'smB') SC.m.B = v && v > 0 ? Math.min(200, v) : 0;
    else if (id === 'smH') SC.m.H = v && v > 0 ? Math.min(100, v) : 0;
    else if (id === 'smP') SC.m.par = v && v > 0 ? Math.min(5000, v) : 0;
    else if (id === 'smM') { SC.m.rmm = v && v > 0 ? Math.min(1000, v) : 0; SC.m.vu = null; if (SC.m.rmm) SC.m.rv = null; }
    else if (id === 'smZ') { SC.m.vp = SC.m.vp || { r: 'c', a: 0, T: 0, z: 0 }; SC.m.vp.z = v && v > 0 ? Math.min(3000, v) : 0; scSave(); scRender(); return; }
    else if (id === 'smI') SC.m.ic = v ? Math.max(0.5, Math.min(5, Math.round(v * 10) / 10)) : SC.m.ic;
    else return;
    scSave();
    // nel modo guidato non si ridisegna: il tocco su «Avanti» subito dopo aver scritto deve arrivare al tasto
    if (PS.esp) scRender(); else { const ok = scOk(SC.gs); psNavSet($('scaBody'), ok[0], ok[1]); }
  });
  // v97: la striscia sopra la pastiglia fissa si vede solo quando la pastiglia è incollata in alto
  (function () {
    const sca = $('sca'); if (!sca) return;
    const agg = () => {
      const e = sca.querySelector('.scSum'); if (!e) return;
      const z = parseFloat(getComputedStyle(e).top) || 0;
      e.classList.toggle('stk', e.getBoundingClientRect().top <= z + 0.5 && sca.scrollTop > 0);
    };
    sca.addEventListener('scroll', agg, { passive: true });
    new MutationObserver(agg).observe(sca, { childList: true, subtree: true });
  })();
