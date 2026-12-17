/* Orientis – Fotovoltaico, fase 4a: inverter e moduli DI ESEMPIO, e regole per le stringhe.
   ATTENZIONE: sono valori presi dalle schede tecniche pubbliche dei produttori (o da distributori che le riportano),
   solo come esempio e riferimento. I modelli cambiano versione e dati: prima del progetto vero controlla SEMPRE la scheda
   aggiornata del componente scelto. I marchi appartengono ai rispettivi proprietari; nessun legame con i produttori.
   Raccolta: 9 dicembre 2026; moduli aggiunti il 10 dicembre 2026. v108 (17/12/2026): fusibile massimo e classe di isolamento
   dei moduli (fus, cl2, fusF); interruttore e differenziale indicati dai costruttori degli inverter (mtF, mtTipo, rcd, protF).

   Campi inverter: vmax = tensione massima in ingresso (V); vst = tensione di avvio (V); mppt = [min, max] finestra MPPT (V);
   pieno = [min, max] finestra a piena potenza, se la scheda la dà; imp = corrente massima per MPPT (A); isc = corrente di
   cortocircuito massima per MPPT (A); n = numero di MPPT; spm = stringhe per MPPT; pac = potenza AC nominale (W);
   pdc = potenza FV massima consigliata dal produttore (Wp).
   Campi moduli: p (Wp), voc, vmp (V), isc, imp (A) in condizioni STC; bv = coeff. di temperatura di Voc (%/°C);
   bp = coeff. di Pmax (%/°C, usato per stimare Vmp a caldo); vsys = tensione massima di sistema (V); dim = [L, l, s] mm; kg. */
'use strict';

const FV_ESEMPI = {
  avviso: 'Valori di esempio presi dalle schede dei produttori: controlla sempre la scheda aggiornata del componente scelto.',
  inverter: [
    { id: 'hw-l1', marca: 'Huawei', serie: 'SUN2000-L1', fasi: 1, bat: 'LUNA2000 (stessa marca)', vmax: 600, vst: 100, mppt: [90, 560], pieno: null, imp: 12.5, isc: 18, n: 2, spm: 1,
      taglie: [{ m: 'SUN2000-3KTL-L1', pac: 3000, pdc: 4500 }, { m: 'SUN2000-4KTL-L1', pac: 4000, pdc: 6000 }, { m: 'SUN2000-5KTL-L1', pac: 5000, pdc: 7500 }, { m: 'SUN2000-6KTL-L1', pac: 6000, pdc: 9000 }],
      mtF: { 'SUN2000-3KTL-L1': 25, 'SUN2000-4KTL-L1': 32, 'SUN2000-5KTL-L1': 32, 'SUN2000-6KTL-L1': 32 }, mtTipo: 'consigliato', rcd: { tipo: 'A', min: 0.1, max: 0.3, txt: 'basta un tipo A (l’inverter non immette correnti continue); consigliato 100 mA, massimo 300 mA' }, protF: 'manuale SUN2000-(2KTL-6KTL)-L1 (interruttore AC consigliato); Huawei «Inverter RCD Application Advice» (tipo A, 100 mA consigliati)',
      fonte: 'https://solar.huawei.com/en/products/sun2000-3-4-5-6ktl-l1/specs/' },
    { id: 'sma-sb', marca: 'SMA', serie: 'Sunny Boy 1AV-41', fasi: 1, bat: null, vmax: 600, vst: 125, imp: 15, isc: 20, n: 2, spm: 2,
      taglie: [{ m: 'SB3.0-1AV-41', pac: 3000, pdc: 5500, mppt: [110, 500] }, { m: 'SB3.6-1AV-41', pac: 3680, pdc: 5500, mppt: [130, 500] },
        { m: 'SB4.0-1AV-41', pac: 4000, pdc: 7500, mppt: [140, 500] }, { m: 'SB5.0-1AV-41', pac: 5000, pdc: 7500, mppt: [175, 500] }, { m: 'SB6.0-1AV-41', pac: 6000, pdc: 9000, mppt: [210, 500] }],
      mtF: { all: 32 }, mtTipo: 'massimo', rcd: { tipo: 'AB', min: 0.03, max: null, txt: 'va bene un tipo A o B da 30 mA in su (firmware dalla 3.00.10.R)' }, protF: 'manuale SMA SBxx-1AV-41, «Protective Devices»: protezione massima in uscita 32 A; SMA «RCD Typ A» (tipo A e B da 30 mA)',
      fonte: 'https://manuals.sma.de/SBxx-1AV-41/en-US/4177754251.html' },
    { id: 'fr-gen24p', marca: 'Fronius', serie: 'Primo GEN24 Plus', fasi: 1, bat: 'ingresso batteria dedicato (150–455 V)', vmax: 600, vst: 80, imp: 22, imp2: 12, isc: 41.25, isc2: 22, n: 2, spm: 2,
      taglie: [{ m: 'Primo GEN24 4.6 Plus', pac: 4600, pdc: 6900, mppt: [230, 530] }, { m: 'Primo GEN24 5.0 Plus', pac: 5000, pdc: 7500, mppt: [230, 530] }, { m: 'Primo GEN24 6.0 Plus', pac: 6000, pdc: 9000, mppt: [230, 480] }],
      nota: 'MPPT1 22 A, MPPT2 12 A: le stringhe più lunghe o in parallelo vanno sul primo.',
      mtF: null, rcd: { tipo: 'A', min: 0.1, max: null, txt: 'se serve, un tipo A da almeno 100 mA per inverter; sotto sono possibili scatti indesiderati' }, protF: 'Fronius, «Information RCD Fronius Primo GEN24 / Plus» (19/10/2021); interruttore non indicato nelle pagine lette',
      fonte: 'https://www.fronius.com/en/help-center/solar-energy/products/solar-inverters/gen24/primo-gen24-plus/fronius-primo-gen24-6-0-plus' },
    { id: 'zcs-hp', marca: 'ZCS Azzurro', serie: '1PH HYD ZSS HP (ibrido)', fasi: 1, bat: 'batterie ZCS (stessa marca)', vmax: 600, vst: 100, mppt: [90, 550], imp: 13, isc: 18, n: 2, spm: 1,
      taglie: [{ m: '1PH HYD 3000 ZSS HP', pac: 3000, pdc: 4500, pieno: [160, 500] }, { m: '1PH HYD 3600 ZSS HP', pac: 3600, pdc: 5400, pieno: [180, 500] },
        { m: '1PH HYD 4000 ZSS HP', pac: 4000, pdc: 6000, pieno: [200, 500] }, { m: '1PH HYD 4600 ZSS HP', pac: 4600, pdc: 6900, pieno: [230, 500] },
        { m: '1PH HYD 5000 ZSS HP', pac: 5000, pdc: 7500, pieno: [250, 500] }, { m: '1PH HYD 6000 ZSS HP', pac: 6000, pdc: 9000, pieno: [300, 500] }],
      nota: 'Ibrido: accetta la batteria. Corrente massima assoluta per MPPT 18 A.',
      mtF: { all: 25 }, mtTipo: 'indicato', rcd: { tipo: 'A', min: 0.3, max: 0.3, txt: 'consigliato un differenziale da 300 mA; tipo A ammesso fino a 300 mA' }, protF: 'manuale ZCS 1PH HYD3000-HYD6000-ZSS-HP (interruttore automatico da 25 A AC, differenziale 300 mA); ZCS «Dichiarazione per l’utilizzo di dispositivi RCD»',
      fonte: 'https://zcsazzurro.com/uploads/documetazione/Datasheet-ZCS-1PH-HYD-3000-6000-ZSS-HP-EN.pdf' },
    { id: 'hw-m1', marca: 'Huawei', serie: 'SUN2000-M1 (alta corrente)', fasi: 3, bat: 'LUNA2000 (stessa marca)', vmax: 1100, vst: 200, mppt: [140, 980], imp: 13.5, isc: 19.5, n: 2, spm: 1,
      taglie: [{ m: 'SUN2000-5KTL-M1', pac: 5000, pdc: 7500 }, { m: 'SUN2000-6KTL-M1', pac: 6000, pdc: 9000 }, { m: 'SUN2000-8KTL-M1', pac: 8000, pdc: 12000 }, { m: 'SUN2000-10KTL-M1', pac: 10000, pdc: 15000 }],
      mtF: { 'SUN2000-5KTL-M1': 16, 'SUN2000-6KTL-M1': 16, 'SUN2000-8KTL-M1': 25, 'SUN2000-10KTL-M1': 25 }, mtTipo: 'consigliato', rcd: { tipo: 'A', min: 0.1, max: 0.3, txt: 'basta un tipo A; consigliato 100 mA, massimo 300 mA' }, protF: 'manuale SUN2000-(3KTL-10KTL)-M1 (interruttore trifase consigliato); Huawei «Inverter RCD Application Advice»',
      fonte: 'https://solar.huawei.com/en/products/sun2000-3-4-5-6-8-10ktl-m1/specs/' },
    { id: 'zcs-3hyd', marca: 'ZCS Azzurro', serie: '3PH HYD ZSS (ibrido)', fasi: 3, bat: 'batterie ZCS al litio (stessa marca)', vmax: 1000, vst: 250, mppt: [180, 960], imp: 12.5, isc: 15, n: 2, spm: 1,
      taglie: [{ m: '3PH HYD 5000 ZSS', pac: 5000, pdc: 7500, pieno: [250, 850] }, { m: '3PH HYD 6000 ZSS', pac: 6000, pdc: 9000, pieno: [320, 850] }, { m: '3PH HYD 8000 ZSS', pac: 8000, pdc: 12000, pieno: [360, 850] }],
      mtF: null, rcd: { tipo: 'A', min: null, max: 0.3, txt: 'tipo A ammesso fino a 300 mA' }, protF: 'ZCS «Dichiarazione per l’utilizzo di dispositivi RCD»; interruttore non letto nel manuale',
      fonte: 'https://vpsolar.com/download/catalog/Inverter/ZCSAzzurro/3PH-HYD-ZSS/Datasheet-ZCS-3PH-HYD-5000-8000-ZSS-EN.pdf' }
  ],
  moduli: [
    { id: 'ja-440', marca: 'JA Solar', m: 'JAM54D40-440/LB', p: 440, voc: 38.90, vmp: 32.47, isc: 14.31, imp: 13.55, bv: -0.25, bp: -0.29, vsys: 1500, dim: [1762, 1134, 30], kg: 22,
      fus: 30, cl2: true, fusF: 'scheda JA Solar JAM54D40 LB (DE, 20240909A): «Maximaler Bemessungsstrom bei Reihensicherung 30 A», «Schutzklasse Klasse II»',
      fonte: 'https://portal.segen.co.uk/reseller/docs/JAM54D40%20435-460%20LB%20Black%20Frame%20Global_DE_20240909A__25-yr%20warranty.pdf' },
    { id: 'lg-430', marca: 'LONGi', m: 'LR5-54HTH-430M (Hi-MO 6)', p: 430, voc: 39.13, vmp: 32.84, isc: 14.15, imp: 13.10, bv: -0.23, bp: -0.29, vsys: 1500, dim: [1722, 1134, 30], kg: 20.8,
      fus: 25, cl2: true, fusF: 'scheda LONGi LR5-54HTH Explorer: Maximum Series Fuse Rating 25A, Protection Class Class II',
      fonte: 'https://www.sonnenladen.de/downloads/LNG-06-440-02/Hi-MO%206%20Explorer%20LR5-54HTH-440W%20-%20Datenblatt%20Englisch.pdf' },
    { id: 'jk-440', marca: 'Jinko Solar', m: 'JKM440N-54HL4R-V (Tiger Neo)', p: 440, voc: 39.38, vmp: 32.81, isc: 13.86, imp: 13.41, bv: -0.25, bp: -0.29, vsys: null, dim: [1762, 1134, 30], kg: 21,
      nota: 'Tensione massima di sistema non letta sulla scheda: il calcolo usa 1000 V per prudenza.',
      fus: 25, cl2: true, fusF: 'scheda Jinko JKM425-445N-54HL4R-(V): Maximum series fuse rating 25A; classe II dal manuale di installazione Jinko (2026)',
      fonte: 'https://www.ottofischer.ch/out/media/996641804_4020_Datenblatt.pdf' },
    { id: 'ja-410', marca: 'JA Solar', m: 'JAM54S30-410/MR', p: 410, voc: 37.32, vmp: 31.45, isc: 13.95, imp: 13.04, bv: -0.275, bp: -0.35, vsys: 1500, dim: [1722, 1134, 30], kg: 19.5,
      fus: 25, cl2: true, fusF: 'scheda JA Solar JAM54S30 MR 1500V: Maximum Series Fuse Rating 25A, Safety Class Class II',
      fonte: 'https://lpgtech.ua/assets/uploads/files/03dd3-JA-Solar-JAM54S30-MR.pdf' },
    { id: 'tr-455', marca: 'Trina Solar', m: 'Vertex S+ TSM-NEG9R.28 (455)', p: 455, voc: 53.4, vmp: 45.0, isc: 10.77, imp: 10.11, bv: -0.24, bp: -0.29, vsys: 1500, dim: [1762, 1134, 30], kg: 21.8,
      fus: 20, cl2: null, fusF: 'schede Trina NEG9R.28: 20 A (versione 2023 B) o 25 A (altre versioni): uso il valore più basso; classe di isolamento non letta',
      fonte: 'https://www.mobler.cz/user/related_files/datasheet-vertexs-neg9r28-en-5.pdf' },
    { id: 'ja-500', marca: 'JA Solar', m: 'JAM66S30-500/MR', p: 500, voc: 45.59, vmp: 38.35, isc: 13.93, imp: 13.04, bv: -0.275, bp: -0.35, vsys: 1000, dim: [2093, 1134, 30], kg: 26.3,
      nota: 'La scheda dice «1000 V / 1500 V» senza indicare quale vale per questo modello: il calcolo usa 1000 V per prudenza.',
      fus: 20, cl2: true, fusF: 'schede JA Solar JAM66S30 MR: 25 A in una versione, 20 A e Class II in un’altra: uso il valore più basso',
      fonte: 'https://www.marco-energy.cz/wp-content/uploads/2024/03/JA-Solar-500MR-CZ.pdf' },
    { id: 'jk-575', marca: 'Jinko Solar', m: 'JKM575N-72HL4-V (Tiger Neo)', p: 575, voc: 50.88, vmp: 42.22, isc: 14.39, imp: 13.62, bv: -0.25, bp: -0.30, vsys: 1000, dim: [2278, 1134, 35], kg: 28,
      nota: 'La scheda dice «1000 / 1500 V DC» senza indicare quale vale per questo modello: il calcolo usa 1000 V per prudenza.',
      fus: null, cl2: true, fusF: 'fusibile massimo non letto per questa versione (altre schede della serie: 25 o 30 A); classe II dal manuale di installazione Jinko',
      fonte: 'https://files.keno-energy.com/dokumentacja/files/SYSTEMY%20FOTOWOLTAICZNE/MODULY%20FOTOWOLTAICZNE/Jinko/JKM565N-72HL4-V/Karta%20katalogowa%20EN.pdf' }
  ],
  // Regole di verifica delle stringhe, come nelle relazioni tecniche correnti (es. Comune di Rimini, relazione FV):
  // moduli tra −10 °C e 70 °C; rapporto potenza FV / inverter tra 70% e 120%.
  regole: { tMin: -10, tMax: 70, dcacMin: 0.7, dcacMax: 1.2,
    fonte: 'https://www.comune.rimini.it/sites/default/files/2021-06/CM_R_PDC_IMP_E_02_Relazione%20tecnica%20fotovoltaico.pdf' }
};

/* Verifica di una stringa: n moduli in serie, s stringhe in parallelo sullo stesso MPPT.
   Restituisce i valori calcolati e l'esito di ogni controllo (ok true/false) con una frase semplice. */
function fvVerifica(mod, inv, taglia, n, s, opt, k) {
  const R = Object.assign({}, FV_ESEMPI.regole, opt || {});
  if (k === 1 && inv.imp2) inv = Object.assign({}, inv, { imp: inv.imp2, isc: inv.isc2 });
  const mppt = taglia.mppt || inv.mppt, pieno = taglia.pieno || inv.pieno || null;
  const vsys = mod.vsys || 1000;
  const voc = n * mod.voc * (1 + mod.bv / 100 * (R.tMin - 25));      // Voc della stringa al freddo
  const vmpF = n * mod.vmp * (1 + mod.bv / 100 * (R.tMin - 25));     // Vmp al freddo
  const vmpC = n * mod.vmp * (1 + mod.bp / 100 * (R.tMax - 25));     // Vmp a caldo (stima con il coeff. di Pmax)
  const isc = s * mod.isc, imp = s * mod.imp;
  const r = (x) => Math.round(x * 10) / 10;
  const c = [
    { k: 'vmax', ok: voc < inv.vmax, v: r(voc), lim: inv.vmax, t: 'Tensione a vuoto a ' + R.tMin + ' °C sotto la massima dell’inverter' },
    { k: 'vsys', ok: voc < vsys, v: r(voc), lim: vsys, t: 'Tensione a vuoto a ' + R.tMin + ' °C sotto la massima di sistema del modulo' },
    { k: 'mpptMin', ok: vmpC > mppt[0], v: r(vmpC), lim: mppt[0], t: 'Tensione di lavoro a ' + R.tMax + ' °C sopra il minimo MPPT' },
    { k: 'mpptMax', ok: vmpF < mppt[1], v: r(vmpF), lim: mppt[1], t: 'Tensione di lavoro a ' + R.tMin + ' °C sotto il massimo MPPT' },
    { k: 'avvio', ok: n * mod.voc > inv.vst, v: r(n * mod.voc), lim: inv.vst, t: 'Tensione sufficiente ad avviare l’inverter' },
    { k: 'imp', ok: imp <= inv.imp, v: r(imp), lim: inv.imp, avviso: true, t: 'Corrente di lavoro entro il massimo per MPPT (se la supera, l’inverter taglia un po’ di produzione)' },
    { k: 'isc', ok: isc <= inv.isc, v: r(isc), lim: inv.isc, t: 'Corrente di cortocircuito entro il massimo per MPPT' },
    { k: 'spm', ok: s <= inv.spm, v: s, lim: inv.spm, t: 'Stringhe in parallelo ammesse sull’MPPT' }
  ];
  if (pieno) c.push({ k: 'pieno', ok: vmpC >= pieno[0], v: r(vmpC), lim: pieno[0], avviso: true, t: 'A caldo resta nella finestra a piena potenza (altrimenti l’inverter limita un po’)' });
  return { voc: r(voc), vmpF: r(vmpF), vmpC: r(vmpC), isc: r(isc), imp: r(imp), checks: c, ok: c.every((x) => x.ok || x.avviso) };
}
// Quanti moduli in serie sono ammessi (minimo e massimo) per un inverter e un modulo
function fvRangeSerie(mod, inv, taglia, opt) {
  const R = Object.assign({}, FV_ESEMPI.regole, opt || {});
  const mppt = taglia.mppt || inv.mppt, vsys = mod.vsys || 1000;
  const vocF = mod.voc * (1 + mod.bv / 100 * (R.tMin - 25)), vmpF = mod.vmp * (1 + mod.bv / 100 * (R.tMin - 25)), vmpC = mod.vmp * (1 + mod.bp / 100 * (R.tMax - 25));
  const nMax = Math.min(Math.floor((Math.min(inv.vmax, vsys) - 0.01) / vocF), Math.floor((mppt[1] - 0.01) / vmpF));
  const nMin = Math.max(Math.floor(mppt[0] / vmpC) + 1, Math.floor(inv.vst / mod.voc) + 1);
  return { nMin: nMin, nMax: nMax };
}
// Rapporto tra potenza dei moduli e potenza dell'inverter
function fvDcAc(mod, nTot, taglia) { return Math.round(mod.p * nTot / taglia.pac * 100) / 100; }
