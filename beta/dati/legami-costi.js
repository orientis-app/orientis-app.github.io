/* Orientis – v73: legami tra i materiali della Stratigrafia e le voci del Prezzario Campania 2026.
   Proposta del 10/12/2026 approvata da Filippo («ok», 21:42): claude/costi-stratigrafia-legami.md.
   Per ogni materiale: q = 'ok' (corrisponde), 'vic' (voce vicina, da guardare), 'no' (nessuna voce); n = nota.
   r = regola, uguale per ogni elemento oppure per posizione:
     P = parete con isolante in intercapedine o a pannelli, K = parete a cappotto, C = copertura, S = solaio e pavimento contro terra, '*' = negli altri casi.
   Regola: f = famiglia con voci a spessore (si prende lo spessore uguale o subito superiore);
           c = voce fissa (le altre voci della stessa famiglia si possono scegliere); piu = voci da aggiungere (compensi);
           oltre = [voce, cm]: voce «per ogni cm oltre» i cm della voce principale.
   Le voci a m³ si moltiplicano per lo spessore, quelle a m²/cm per i cm. */
'use strict';
window.ORI_COSTI = (function () {
  const INT_E = { c: 'E16.020.030.B', piu: ['E16.020.030.F'] };
  const INT_I = { c: 'E16.020.030.B' };
  const MASS = { c: 'E07.010.030.A', oltre: ['E07.010.030.B', 4] };
  const CER = { c: 'E13.040.010.I' };
  const LAT = { f: 'E04.020.010' };
  const RINT = { c: 'E01.040.010.A' };
  const XPS = { P: { f: 'E10.010.040' }, K: { f: 'E10.040.030' }, C: { f: 'E10.020.020' }, S: { f: 'E10.030.010' } };
  const XPSn = { P: 'In parete il prezzario non ha XPS: proposto EPS 150 kPa.' };
  const PUR = { P: { f: 'E10.010.050' }, K: { f: 'E10.040.050' }, C: { f: 'E10.020.030' }, S: { f: 'E10.030.030' } };
  const LV = { P: { f: 'E10.010.010' }, K: { f: 'E10.040.010' }, C: { f: 'E10.020.010' } };
  const LR = { P: { f: 'E10.010.070' }, K: { f: 'E10.040.020' }, C: { f: 'E10.020.050' } };
  const SOLAIO = 'È il prezzo del solaio intero, per altezza totale.';
  const no = (n) => ({ q: 'no', n: n || 'Nessuna voce adatta nel prezzario.' });
  const M = {
    // materiali di base
    ie: { q: 'ok', r: INT_E },
    ii: { q: 'ok', r: INT_I },
    epsg: { q: 'ok', r: { '*': { f: 'E10.040.040' } }, n: 'Sistema a cappotto: comprende colla, tasselli e rasatura armata; la finitura è a parte.' },
    alv: { q: 'ok', r: { f: 'E08.020.025' } },
    cer: { q: 'vic', r: CER, n: 'Formato da scegliere: proposto 30×30 con collante.' },
    mas: { q: 'ok', r: MASS },
    eps: { q: 'vic', r: { P: { f: 'E10.010.020' }, K: { f: 'E10.040.040' }, C: { f: 'E10.020.020' }, S: { f: 'E10.030.010' } }, nE: { K: 'Cappotto: proposto EPS con grafite.', C: 'In copertura il prezzario non ha EPS: proposto XPS.', S: 'Sul solaio il prezzario non ha EPS: proposto XPS.' } },
    lat: { q: 'vic', r: LAT, n: SOLAIO + ' Proposti i travetti tralicciati con fondelli; in alternativa E04.010.010 o E04.015.010.' },
    leg: { q: 'vic', r: { c: 'E11.010.030.A' } },
    lmin: { q: 'ok', r: LR },
    bvap: { q: 'ok', r: { c: 'E12.040.020.A' } },
    xps: { q: 'ok', r: XPS, nE: XPSn },
    cls: { q: 'vic', r: { c: 'E03.010.030.A' }, n: 'Solo il calcestruzzo: acciaio e casseforme sono a parte.' },
    // isolanti
    m001: { q: 'ok', r: LV },
    m002: { q: 'vic', r: LV, n: 'Il prezzario ha solo pannelli di lana di vetro.' },
    m003: no('Nessuna voce di insufflaggio.'),
    m004: { q: 'ok', r: LR },
    m005: { q: 'ok', r: PUR }, m006: { q: 'ok', r: PUR }, m007: { q: 'ok', r: PUR }, m008: { q: 'ok', r: PUR },
    m009: no('La lana di legno c’è solo come sovrapprezzo nelle pareti in cartongesso.'),
    m010: { q: 'ok', r: { P: { f: 'E10.010.030' }, K: { f: 'E10.040.040' }, C: { f: 'E10.020.020' }, S: { f: 'E10.030.010' } }, nE: { K: 'Cappotto: proposto EPS con grafite.', C: 'In copertura il prezzario non ha EPS: proposto XPS.', S: 'Sul solaio il prezzario non ha EPS: proposto XPS.' } },
    m011: { q: 'ok', r: XPS, nE: XPSn }, m012: { q: 'ok', r: XPS, nE: XPSn },
    m013: { q: 'vic', r: { c: 'E07.020.010.C' }, n: 'Solo come massetto isolante con perlite.' },
    m014: no(),
    m015: { q: 'vic', r: { c: 'E07.020.010.C' }, n: 'Solo come massetto isolante con perlite.' },
    m016: { q: 'vic', r: { c: 'E07.020.010.A' }, n: 'Solo come massetto isolante con argilla espansa.' },
    m017: { q: 'vic', r: { c: 'E07.020.010.A' }, n: 'Solo come massetto isolante con argilla espansa.' },
    m018: { q: 'vic', r: { c: 'E07.020.010.A' }, n: 'Solo come massetto isolante con argilla espansa.' },
    m019: no(), m020: no(), m021: no(), m022: no(), m023: no(), m024: no(),
    m025: { q: 'vic', r: { c: 'E07.020.010.B' }, n: 'Solo come massetto isolante con vermiculite.' },
    m026: no(), m027: no(), m028: no(),
    m029: { q: 'ok', r: { P: { f: 'E10.010.060' }, K: { f: 'E10.040.060' }, C: { f: 'E10.010.060' } } },
    m052: { q: 'vic', r: { c: 'E07.020.010.A' }, n: 'Solo come massetto isolante con argilla espansa.' },
    // calcestruzzi, massetti e intonaci
    m030: { q: 'ok', r: { f: 'E08.045.010' } },
    m031: { q: 'vic', r: { f: 'E08.045.030' }, n: 'Proposti i blocchi semipieni alleggeriti, i più vicini.' },
    m032: { q: 'vic', r: { c: 'E07.020.030.A' } },
    m033: { q: 'ok', r: { c: 'E03.010.030.A' }, n: 'Solo il calcestruzzo: acciaio e casseforme sono a parte.' },
    m034: { q: 'vic', r: { c: 'E03.010.010.A' } },
    m035: { q: 'ok', r: { c: 'E03.010.030.A' }, n: 'Solo il calcestruzzo: acciaio e casseforme sono a parte.' },
    m036: { q: 'ok', r: MASS },
    m037: { q: 'vic', r: { c: 'E07.020.030.A' } },
    m038: { q: 'ok', r: { f: 'E07.020.020' } },
    m039: { q: 'ok', r: { c: 'E16.030.010.A' } },
    m040: { q: 'ok', r: INT_E },
    m041: { q: 'ok', r: INT_I },
    m042: { q: 'ok', r: { c: 'E16.020.080.A' } },
    // murature, pietre e terreni
    m043: { q: 'ok', r: { c: 'E08.020.020.A' } },
    m044: { q: 'vic', r: { f: 'E08.020.030' } },
    m051: { q: 'vic', r: { c: 'E07.030.010.A' } },
    m061: { q: 'ok', r: { f: 'E08.010.010' } },
    m062: { q: 'vic', r: { c: 'E08.010.090.A' }, n: 'Proposto il pietrame calcareo; per il tufaceo E08.010.085.' },
    m063: { q: 'vic', r: { c: 'E11.020.010.E' }, n: 'Solo come manto di copertura.' },
    m064: { q: 'vic', r: { c: 'E15.050.020.A' }, n: 'Rivestimento in lastre; per i pavimenti nessuna voce.' },
    m073: { q: 'vic', r: RINT }, m101: { q: 'vic', r: { c: 'E07.050.020.A' } }, m102: { q: 'vic', r: RINT },
    // legno
    m045: no(), m046: { q: 'vic', r: { c: 'E11.010.050.A' } }, m047: { q: 'ok', r: { c: 'E11.010.030.A' } }, m048: no(), m049: no(),
    m050: { q: 'vic', r: { c: 'E11.010.060.A' }, n: 'Proposto il tavolato di castagno, il più vicino.' },
    // plastiche, bitumi e metalli
    m053: { q: 'vic', r: { c: 'E13.070.020.A' }, n: 'Solo come pavimento in PVC.' },
    m054: { q: 'ok', r: { f: 'E12.040.030' } },
    m055: no(), m056: no(), m057: no(),
    m058: { q: 'vic', r: { c: 'E16.040.040.A' } },
    m065: no('In un pacchetto sono lamiere o profili: scegli la voce a mano.'), m066: no('In un pacchetto sono lamiere o profili: scegli la voce a mano.'),
    m067: no('In un pacchetto sono lamiere o profili: scegli la voce a mano.'), m068: no('In un pacchetto sono lamiere o profili: scegli la voce a mano.'),
    m097: no('Sta nelle urbanizzazioni (capitolo U), non estratto.'), m099: no('Sta nelle urbanizzazioni (capitolo U), non estratto.'),
    m100: { q: 'vic', r: { c: 'E12.015.040.B' } },
    // cartoni, pavimenti e coperture
    m059: { q: 'vic', r: { c: 'E13.060.030.A' } },
    m060: { q: 'vic', r: CER, n: 'Proposta la ceramica 30×30 con collante.' },
    m069: { q: 'ok', r: { c: 'E22.010.010.I' }, n: 'Placcaggio con lastra singola; per una parete divisoria scegli la voce A.' },
    m070: no(), m071: no(), m072: no(),
    m095: { q: 'ok', r: { c: 'E11.020.010.D' } },
    m096: { q: 'vic', r: { c: 'E11.020.010.C' }, n: 'Proposte le marsigliesi; per i coppi scegli la voce A.' },
    m098: { q: 'ok', r: { f: 'E13.070.010' } },
    // solai e laterizi forati
    m081: { q: 'vic', r: { P: { c: 'E08.025.020.A' }, K: { c: 'E08.025.020.A' }, '*': { c: 'E04.040.010.A' } } },
    m082: { q: 'vic', r: { P: { c: 'E08.025.020.A' }, K: { c: 'E08.025.020.A' }, '*': { c: 'E04.040.010.A' } } },
    m090: { q: 'vic', r: { P: { c: 'E08.025.020.A' }, K: { c: 'E08.025.020.A' }, '*': { c: 'E04.040.010.A' } } },
    m083: { q: 'ok', r: LAT, n: SOLAIO }, m084: { q: 'ok', r: LAT, n: SOLAIO }, m085: { q: 'ok', r: LAT, n: SOLAIO },
    m086: { q: 'ok', r: { f: 'E04.050.030' }, n: SOLAIO }, m087: { q: 'ok', r: { f: 'E04.050.030' }, n: SOLAIO }, m088: { q: 'ok', r: { f: 'E04.050.030' }, n: SOLAIO },
    m089: { q: 'vic', r: LAT, n: SOLAIO },
    m091: no(), m092: no(), m093: no(), m094: no()
  };
  ['m074', 'm075', 'm076', 'm077', 'm078', 'm079', 'm080'].forEach((k) => { M[k] = no('Strato d’aria: non si computa.'); });
  // finitura sopra il cappotto, al posto dell'intonaco a tre strati
  return { M: M, FIN_CAP: { c: 'E16.040.040.A', piu: ['E16.040.040.G'] } };
})();
