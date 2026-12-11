/* Orientis – v48 (passo 4): Guida all'intervento, come la tavola «Guida» del canvas.
   I contenuti (domande, casi, righe, note) sono quelli della tavola, verificati il 13/11/2026 (parte edilizia)
   e il 15-16/11/2026 (parte energetica): vedi claude/guida-intervento.md. Qui sono copiati senza modifiche.
   Il caso scelto con «Usa per il progetto» resta nel browser (orientis.guidaCaso) e compare nello Studio. */
'use strict';
(function () {
    // icone
    const I = {
      nuovo: 'M4 20 V9 L12 4 L20 9 V20 Z M10 20 V14 H14 V20',
      amplia: 'M4 20 V10 H12 V20 Z M12 14 H20 V20 H12 M16 4 V10 M13 7 H19',
      esiste: 'M3 11 L12 4 L21 11 M5 10 V20 H19 V10 M9 20 V14 H15 V20',
      impianto: 'M12 3 C8 8 6 11 6 14 A6 6 0 0 0 18 14 C18 11 16 8 12 3 Z',
      percent: 'M5 19 L19 5 M7 7 A1.6 1.6 0 1 0 7 7.1 M17 17 A1.6 1.6 0 1 0 17 17.1',
      si: 'M5 12.5 L10 17.5 L19 7.5',
      no: 'M6 6 L18 18 M18 6 L6 18',
      pennello: 'M4 20 L9 19 L19 9 L15 5 L5 15 Z M13 7 L17 11',
      muro: 'M3 6 H21 V18 H3 Z M3 12 H21 M9 6 V12 M15 12 V18',
      struttura: 'M4 20 H20 M7 20 V8 M17 20 V8 M4 8 H20 M12 8 V4',
      cambio: 'M4 8 H17 M13 4 L17 8 L13 12 M20 16 H7 M11 12 L7 16 L11 20',
      cantiere: 'M3 20 H21 M6 20 V10 L12 4 L18 10 V20 M10 20 V15 H14 V20'
    };

    const E = {
      q1: { q: 'Che cosa fai?', why: 'Parto da qui per capire se è un edificio nuovo o un intervento su uno esistente.', opts: [
        { t: 'Costruisco un edificio nuovo', s: 'Anche demolizione e ricostruzione', d: I.nuovo, to: 'r_nuova' },
        { t: 'Amplio un edificio esistente', s: 'Nuovo volume, sopraelevazione o recupero di volumi mai climatizzati', d: I.amplia, to: 'q_amp' },
        { t: 'Intervengo su un edificio esistente', s: 'Involucro, serramenti, coperture', d: I.esiste, to: 'q_sup' },
        { t: 'Cambio solo l’impianto', s: 'Generatore, pompa di calore, regolazione', d: I.impianto, to: 'r_imp' }] },
      q_amp: { q: 'Quanto è grande l’ampliamento?', why: 'Oltre certe soglie conta come edificio nuovo, ma solo per la parte aggiunta.', opts: [
        { t: 'Oltre il 15% del volume o 500 m³', s: 'Rispetto al volume lordo climatizzato esistente', d: I.amplia, to: 'q_unit' },
        { t: 'Entro il 15% e 500 m³', s: 'Si tratta come intervento sull’esistente', d: I.esiste, to: 'q_sup' }] },
      q_unit: { q: 'La parte nuova è annessa a unità esistenti?', why: 'Per il Ministero conta il legame catastale: l’ampliamento è legato a unità esistenti, le nuove unità a sé sono edifici nuovi.', opts: [
        { t: 'Sì, è annessa a unità esistenti', s: 'Sottotetti, garage, nuove stanze di un’unità', d: I.amplia, to: 'q_impa' },
        { t: 'No, forma unità a sé', s: 'Anche se già accatastata (per esempio F/3) e mai climatizzata', d: I.nuovo, to: 'r_unita' }] },
      q_impa: { q: 'Che impianto serve la parte nuova?', why: 'Cambia l’elenco delle verifiche (Tab. 7 dell’Allegato 1).', opts: [
        { t: 'Si collega all’impianto esistente', s: 'Nessun nuovo impianto per la parte aggiunta', d: I.esiste, to: 'r_amp_ex' },
        { t: 'Ha impianti nuovi', s: 'Generatore e distribuzione propri', d: I.impianto, to: 'r_amp' }] },
      q_sup: { q: 'Quanta superficie disperdente tocchi?', why: 'Conta la parte di involucro che rifai o isoli, rispetto a tutta la superficie che disperde calore.', opts: [
        { t: 'Oltre il 50%', s: 'Pareti, coperture, pavimenti, serramenti', d: I.percent, to: 'q_imp' },
        { t: 'Tra il 25% e il 50%', s: '', d: I.percent, to: 'r_2' },
        { t: 'Fino al 25%', s: 'Interventi puntuali', d: I.percent, to: 'r_riq' }] },
      q_imp: { q: 'Rifai l’impianto termico di tutto l’edificio?', why: 'Con oltre il 50% di involucro e impianto rifatto si è nel primo livello.', opts: [
        { t: 'Sì, impianto dell’intero edificio', s: '', d: I.si, to: 'r_1' },
        { t: 'No, o solo in parte', s: '', d: I.no, to: 'r_2' }] }
    };
    const rowsAmpFer = [
      { v: 'Rinnovabili', tag: 'Non previste', st: 'no', n: 'Per le Indicazioni del MASE (giugno 2026) ampliamenti e recuperi di volumi non sono soggetti agli obblighi del D.Lgs. 199/2021. Il par. 3.3 c.6 del DM, richiamato dal capitolo 3, resta da riconciliare con questa indicazione' },
      { v: 'nZEB', tag: 'Non richiesto', st: 'no', n: 'Per le Indicazioni del MASE ampliamenti e recuperi non sono soggetti al target nZEB. Indicazione ministeriale, non norma' }
    ];
    const rowsNuova = (pre, amp) => [
      { v: 'Involucro', tag: 'Si applica', st: 'ap', n: pre + 'H’T entro la Tab. 10 (secondo zona e rapporto S/V). Le U dell’App. A sono quelle dell’edificio di riferimento, non limiti per componente' },
      { v: 'Area solare e inerzia', tag: 'Si applica', st: 'ap', n: pre + 'Area solare estiva ≤ 0,030 per gli edifici residenziali E.1 e ≤ 0,040 per gli altri (Tab. 12). Inerzia estiva dove l’irradianza è almeno 290 W/m², non in zona F né per E.6 ed E.8: pareti verticali (escluso il quadrante NO-N-NE) con massa oltre 230 kg/m² o YIE sotto 0,10; strutture orizzontali e inclinate YIE sotto 0,18' },
      { v: 'Ponti termici', tag: 'Si applica', st: 'ap', n: 'Nell’edificio di riferimento: balcone, davanzale, spalla, architrave, cassonetto' },
      { v: 'Indici EP', tag: 'Si applica', st: 'ap', n: 'Invernale, estivo e globale sotto l’edificio di riferimento' },
      { v: 'Impianti', tag: 'Si applica', st: 'ap', n: 'Efficienze sopra quelle di riferimento (Tab. 7 e 8); non residenziali: BACS di classe B' },
      ...(amp ? rowsAmpFer : [
        { v: 'Rinnovabili', tag: 'Si applica', st: 'ap', n: 'Allegato III del D.Lgs. 199/2021: fonti rinnovabili per il 60% dell’acqua calda e per il 60% della somma di acqua calda, inverno ed estate. Potenza elettrica minima: 0,05 kW per ogni m² in pianta' },
        { v: 'nZEB', tag: 'Si applica', st: 'ap', n: 'Edificio a energia quasi zero (par. 3.4): tutti i requisiti del par. 3.3 c.2 lett. b più gli obblighi di rinnovabili validi per i nuovi edifici' }]),
      { v: 'Condensa e muffe', tag: 'Si applica', st: 'ap', n: 'Verifica secondo UNI EN ISO 13788' },
      { v: 'Teleriscaldamento', tag: 'Se c’è', st: 'cond', n: 'Predisposizione se la rete è entro 1000 m e conviene' },
      { v: 'Ricarica elettrica', tag: 'Si applica', st: 'ap', n: 'Requisiti del capitolo 6 dell’Allegato 1' },
      { v: 'Divisori tra unità', tag: 'Si applica', st: 'ap', n: pre + 'U non oltre 0,8 W/m²K (par. 3.3 c.5) nelle zone C, D, E, F, anche per le pareti che separano unità immobiliari; non per la categoria E.8' },
      { v: 'Altre prescrizioni', tag: 'Si applica', st: 'ap', n: 'Par. 3.2: valutazione di sicurezza (NTC 2018), sistemi alternativi ad alta efficienza, regolazione per locale o zona con compensazione climatica, misurazione intelligente, contabilizzazione per impianti a più unità' }
    ];
    const RE = {
      r_nuova: { label: 'Nuova costruzione', chips: ['Appendice A', 'Intero edificio'], desc: 'Verifichi tutto l’edificio rispetto all’edificio di riferimento.', tabTitle: 'Cosa verificare', rows: rowsNuova(''), tog: false },
      r_amp: { label: 'Ampliamento con impianti nuovi', chips: ['Appendice A', 'Solo la parte nuova'], desc: 'Parte nuova annessa a unità esistenti, oltre il 15% o 500 m³, con impianti nuovi: requisiti dell’edificio nuovo sul solo volume aggiunto (Tab. 7). Il Ministero esclude però rinnovabili e nZEB per ampliamenti e recuperi.', tabTitle: 'Cosa verificare', rows: rowsNuova('Sulla parte ampliata: ', true), tog: false },
      r_amp_ex: { label: 'Ampliamento sull’impianto esistente', chips: ['Tab. 7', 'Solo la parte nuova'], desc: 'Parte nuova annessa a unità esistenti, oltre il 15% o 500 m³, collegata all’impianto esistente: elenco ridotto della Tab. 7, sul solo volume aggiunto.', tabTitle: 'Cosa verificare', tog: false, rows: [
        { v: 'Prescrizioni comuni', tag: 'Si applica', st: 'ap', n: 'Capitolo 2: relazione tecnica, condensa e muffe (UNI EN ISO 13788) e le altre prescrizioni comuni' },
        { v: 'Paragrafo 3.2', tag: 'Si applica', st: 'ap', n: 'Capoversi 7 e 10, richiamati dalla Tab. 7 (richiamo da leggere con cautela: il capoverso 7 riguarda il teleriscaldamento cogenerativo)' },
        { v: 'Involucro', tag: 'Si applica', st: 'ap', n: 'Sulla parte ampliata: H’T entro la Tab. 10 (secondo zona e rapporto S/V)' },
        { v: 'Area solare', tag: 'Si applica', st: 'ap', n: 'Area solare estiva ≤ 0,030 per gli edifici residenziali E.1 e ≤ 0,040 per gli altri (Tab. 12)' },
        { v: 'Ricarica elettrica', tag: 'Verifica', st: 'cond', n: 'Capitolo 6 dell’Allegato 1, se i posti auto raggiungono le soglie' },
        ...rowsAmpFer] },
      r_unita: { label: 'Unità nuove in volumi esistenti', chips: ['Due letture', 'Da motivare'], desc: 'Parte nuova che forma unità a sé (anche già accatastata, per esempio F/3, e mai climatizzata). Per il MASE (giugno 2026) le nuove unità immobiliari ricavate da volumi esistenti sono edifici nuovi; il DM 1.3 tratta il recupero di volumi mai climatizzati come ampliamento. Nessuna fonte letta decide il caso.', tabTitle: 'Le due letture', tog: false, rows: [
        { v: 'Lettura MASE', tag: 'Edificio nuovo', st: 'ap', n: 'Requisiti minimi dell’edificio nuovo e target nZEB, con rinnovabili (Allegato III del D.Lgs. 199/2021): vale l’elenco della nuova costruzione' },
        { v: 'Lettura DM 1.3', tag: 'Ampliamento', st: 'cond', n: 'Recupero di volumi mai climatizzati: requisiti dell’ampliamento sulla sola parte nuova; per il MASE, senza nZEB né rinnovabili' },
        { v: 'Unità già in catasto', tag: 'Da motivare', st: 'cond', n: 'Il MASE parla di unità con nuova iscrizione catastale: le unità già accatastate (F/3) non sono nuove iscrizioni, ma sono autonome e non annesse a unità esistenti' },
        { v: 'Verifiche di base', tag: 'Si applica', st: 'ap', n: 'Con impianti propri, sulla parte nuova valgono in entrambe le letture i capitoli 2 e 3 (Tab. 7): H’T, area solare, indici EP, efficienze, regolazione, contabilizzazione, BACS di classe B per il non residenziale' },
        { v: 'Cosa fare', tag: 'Relazione', st: 'cond', n: 'Motivare la scelta nella relazione tecnica; verificare se il progetto rispetta comunque nZEB e rinnovabili. La decisione è del progettista' }] },
      r_1: { label: 'Ristrutturazione importante di 1° livello', chips: ['Appendice A', 'Intero edificio'], desc: 'Oltre il 50% della superficie disperdente e ristrutturazione dell’impianto di climatizzazione invernale o estiva dell’intero edificio: requisiti come per l’edificio nuovo, per i servizi interessati.', tabTitle: 'Cosa verificare', tog: false, rows: [
        { v: 'Involucro', tag: 'Si applica', st: 'ap', n: 'H’T entro la Tab. 11; il limite dipende dal rapporto vetrato/totale prima dei lavori' },
        { v: 'Area solare e inerzia', tag: 'Si applica', st: 'ap', n: 'Area solare estiva (Tab. 12) e inerzia estiva, come per la nuova costruzione' },
        { v: 'Ponti termici', tag: 'Si applica', st: 'ap', n: 'Come per la nuova costruzione' },
        { v: 'Indici EP', tag: 'Si applica', st: 'ap', n: 'Sotto l’edificio di riferimento, per il servizio interessato' },
        { v: 'Impianti', tag: 'Si applica', st: 'ap', n: 'Efficienze sopra quelle di riferimento; non residenziali: BACS di classe B' },
        { v: 'Rinnovabili', tag: 'Si applica', st: 'ap', n: 'Allegato III del D.Lgs. 199/2021: fonti rinnovabili per il 40% dell’acqua calda e per il 40% della somma di acqua calda, inverno ed estate. Potenza elettrica minima: 0,025 kW per ogni m² in pianta' },
        { v: 'Condensa e muffe', tag: 'Si applica', st: 'ap', n: 'Verifica secondo UNI EN ISO 13788' },
        { v: 'Ricarica elettrica', tag: 'Verifica', st: 'cond', n: 'Capitolo 6 dell’Allegato 1' }] },
      r_2: { label: 'Ristrutturazione importante di 2° livello', chips: ['Appendice B', 'Parti toccate'], desc: 'Oltre il 25% della superficie disperdente, anche oltre il 50% se non ristrutturi l’impianto dell’intero edificio: limiti dell’Appendice B, solo per le parti toccate. Nessun confronto con l’edificio di riferimento.', tabTitle: 'Cosa verificare', tog: true, rows: [
        { v: 'Involucro', tag: 'Si applica', st: 'ap', n: 'U entro le tabelle dell’Appendice B; fattore solare dei serramenti 0,35' },
        { v: 'Ponti termici', tag: 'Si applica', st: 'ap', n: 'U media comprensiva dei ponti termici, con i coefficienti delle Tab. 5–7 dell’Appendice B' },
        { v: 'H’T massimo', tag: 'Non prevista', st: 'no', n: 'Nessuna verifica di H’T al 2° livello in questo testo del DM 28/10/2025' },
        { v: 'Impianti', tag: 'Se toccato', st: 'cond', n: 'Paragrafo 5.3, solo per gli impianti interessati; con isolamento o nuovi serramenti: valvole termostatiche' },
        { v: 'Rinnovabili', tag: 'Si applica', st: 'ap', n: 'Allegato III del D.Lgs. 199/2021: fonti rinnovabili per il 15% della somma di inverno ed estate. Potenza elettrica minima: 0,025 kW per ogni m² in pianta' },
        { v: 'Condensa e muffe', tag: 'Si applica', st: 'ap', n: 'Strutture opache verso l’esterno' },
        { v: 'Ricarica elettrica', tag: 'Verifica', st: 'cond', n: 'Capitolo 6 dell’Allegato 1' }] },
      r_riq: { label: 'Riqualificazione energetica', chips: ['Appendice B', 'Solo componenti toccati'], desc: 'Fino al 25% o intervento impiantistico parziale: contano solo i componenti e gli impianti su cui lavori.', tabTitle: 'Cosa verificare', tog: true, rows: [
        { v: 'Involucro', tag: 'Si applica', st: 'ap', n: 'U in sezione corrente entro le tabelle 1–4 dell’Appendice B, per i componenti toccati; fattore solare dei serramenti 0,35' },
        { v: 'Ponti termici', tag: 'Non inclusi', st: 'no', n: 'Non rientrano nel calcolo della U' },
        { v: 'Regolazione', tag: 'Se toccato', st: 'cond', n: 'Con isolamento delle pareti o nuovi serramenti: valvole termostatiche o termoregolazione per ambiente o unità, con compensazione climatica del generatore (par. 5.2)' },
        { v: 'Generatore', tag: 'Se sostituito', st: 'cond', n: 'Regolazione per vano o zona, se fattibile e con ritorno sotto 6 anni' },
        { v: 'Condensa e muffe', tag: 'Si applica', st: 'ap', n: 'Strutture opache verso l’esterno' },
        { v: 'Solo finiture', tag: 'Esclusi', st: 'no', n: 'Tinteggiature e intonaci sotto il 10% della superficie disperdente: nessun limite (par. 1.4.3)' }] },
      r_imp: { label: 'Riqualificazione dell’impianto', chips: ['Paragrafo 5.3', 'Solo impianto'], desc: 'Lavori sul solo impianto: l’involucro non è coinvolto.', tabTitle: 'Cosa verificare', tog: false, rows: [
        { v: 'Involucro', tag: 'Non richiesto', st: 'no', n: 'Nessuna verifica di trasmittanza' },
        { v: 'Rinnovabili', tag: 'Se rifatto', st: 'cond', n: 'Se è una ristrutturazione dell’impianto termico (generatore insieme a distribuzione o emissione): fonti rinnovabili per il 15% della somma di inverno ed estate, dove è fattibile (Allegato III del D.Lgs. 199/2021)' },
        { v: 'Generatore', tag: 'Se sostituito', st: 'cond', n: 'Regolazione per vano o zona, se fattibile e con ritorno sotto 6 anni' },
        { v: 'Pompe di calore e macchine frigorifere', tag: 'Se installate', st: 'cond', n: 'Requisiti dai regolamenti di prodotto europei' },
        { v: 'Caldaie', tag: 'Se sostituite', st: 'cond', n: 'Rendimento almeno 90 + 2 log Pn (Appendice B, 1.3.1)' },
        { v: 'Diagnosi energetica', tag: 'Da 100 kW', st: 'cond', n: 'Per impianti da 100 kW in su' },
        { v: 'Contatore acqua calda', tag: 'Oltre 35 kW', st: 'cond', n: 'Impianti invernali di nuova installazione oltre 35 kW' }] }
    };

    const D = {
      d_q1: { q: 'Che cosa fai?', why: 'Dal tipo di lavori dipende la pratica edilizia da presentare.', opts: [
        { t: 'Riparazioni e finiture', s: 'Tinteggiare, sostituire pavimenti, infissi e sanitari, riparare impianti', d: I.pennello, to: 'r_ord' },
        { t: 'Opere interne', s: 'Spostare tramezzi, unire o dividere unità, senza toccare strutture e prospetti', d: I.muro, to: 'r_cila' },
        { t: 'Strutture, prospetti o tutto l’edificio', s: 'Muri portanti, solai, nuove aperture, demolizione e ricostruzione', d: I.struttura, to: 'd_q2' },
        { t: 'Cambio la destinazione d’uso', s: 'Per esempio da magazzino ad abitazione', d: I.cambio, to: 'r_uso' },
        { t: 'Nuovo volume o nuovo edificio', s: 'Ampliamento fuori sagoma, sopraelevazione, costruzione', d: I.cantiere, to: 'r_nuovo' }] },
      d_q2: { q: 'Quanto cambia l’edificio?', why: 'Il titolo dipende da cosa resta dell’edificio di prima e dai vincoli (D.P.R. 380/2001, artt. 10 e 22).', opts: [
        { t: 'Resta lo stesso edificio', s: 'Opere su parti strutturali o sui prospetti', d: I.no, to: 'r_scia' },
        { t: 'Diventa in tutto o in parte diverso', s: 'Anche demolizione e ricostruzione, a pari volumetria complessiva', d: I.cambio, to: 'r_ristr' },
        { t: 'Cambia la volumetria complessiva', s: 'Oppure zona A con cambio d’uso, o immobile tutelato', d: I.si, to: 'r_ristr_pdc' }] }
    };
    const RD = {
      r_ord: { label: 'Manutenzione ordinaria', chips: ['Edilizia libera'], desc: 'Riparazione, rinnovo e sostituzione delle finiture e opere per tenere in efficienza gli impianti esistenti: nessun titolo edilizio.', tabTitle: 'Cosa serve', tog: false, rows: [
        { v: 'Pratica edilizia', tag: 'Libera', st: 'no', n: 'Nessun titolo edilizio (art. 6, c. 1, lett. a)' },
        { v: 'Vincoli', tag: 'Verifica', st: 'cond', n: 'Restano le norme di settore: paesaggio e beni culturali (D.Lgs. 42/2004), sismica, sicurezza, igiene, energia' },
        { v: 'Piano e regolamenti', tag: 'Verifica', st: 'cond', n: 'Valgono le prescrizioni degli strumenti urbanistici comunali' }] },
      r_cila: { label: 'Manutenzione straordinaria leggera', chips: ['CILA'], desc: 'Manutenzione straordinaria, o restauro e risanamento conservativo, che non tocca le parti strutturali né i prospetti. La CILA copre ciò che non è edilizia libera, SCIA o permesso.', tabTitle: 'Cosa serve', tog: false, rows: [
        { v: 'Pratica edilizia', tag: 'CILA', st: 'ap', n: 'Comunicazione di inizio lavori asseverata, prima dei lavori (art. 6-bis)' },
        { v: 'Tecnico abilitato', tag: 'Serve', st: 'ap', n: 'Assevera la conformità a piani e regolamenti, a sismica ed energia, e che non si toccano le strutture' },
        { v: 'Senza CILA', tag: 'Sanzione', st: 'cond', n: '1.000 euro, ridotti di due terzi se la presenti spontaneamente a lavori in corso' },
        { v: 'Parti strutturali', tag: 'Non toccate', st: 'no', n: 'Altrimenti si passa alla SCIA' },
        { v: 'In Campania', tag: 'Regione', st: 'cond', n: 'Con CILA anche muri di cinta, opere pertinenziali, terrazzamenti e serre fisse agricole (L.R. 13/2022, art. 2, c. 3)' },
        { v: 'Vincoli', tag: 'Verifica', st: 'cond', n: 'Paesaggio, beni culturali, vincolo idrogeologico' }] },
      r_scia: { label: 'Manutenzione straordinaria pesante', chips: ['SCIA'], desc: 'Manutenzione straordinaria su parti strutturali o prospetti, oppure restauro e risanamento conservativo su parti strutturali (art. 22, c. 1, lett. a e b).', tabTitle: 'Cosa serve', tog: false, rows: [
        { v: 'Pratica edilizia', tag: 'SCIA', st: 'ap', n: 'Segnalazione certificata di inizio attività' },
        { v: 'Pratica sismica', tag: 'Se strutture', st: 'cond', n: 'Autorizzazione o deposito, secondo la zona sismica' },
        { v: 'Tecnico abilitato', tag: 'Serve', st: 'ap', n: 'Progetto e asseverazione' },
        { v: 'Prospetti', tag: 'Limiti', st: 'cond', n: 'Nella manutenzione straordinaria solo modifiche necessarie per agibilità o accesso, e non su immobili tutelati' },
        { v: 'In Campania', tag: 'Regione', st: 'cond', n: 'Con SCIA anche ascensori esterni per le barriere, piscine pertinenziali fino a 24 m², parcheggi pertinenziali interrati (L.R. 13/2022, art. 2, c. 5)' },
        { v: 'Vincoli', tag: 'Verifica', st: 'cond', n: 'Paesaggio, beni culturali, vincolo idrogeologico' }] },
      r_ristr: { label: 'Ristrutturazione edilizia', chips: ['SCIA'], desc: 'L’edificio diventa in tutto o in parte diverso, anche con demolizione e ricostruzione, fuori dai casi che richiedono il permesso (art. 22, c. 1, lett. c).', tabTitle: 'Cosa serve', tog: false, rows: [
        { v: 'Pratica edilizia', tag: 'SCIA', st: 'ap', n: 'SCIA ordinaria (art. 22)' },
        { v: 'Zona A e immobili tutelati', tag: 'Verifica', st: 'cond', n: 'Demolizione e ricostruzione restano ristrutturazione solo con stessi sagoma, prospetti, sedime e volume (art. 3, c. 1, lett. d)' },
        { v: 'Pratica sismica', tag: 'Se strutture', st: 'cond', n: 'Autorizzazione o deposito, secondo la zona sismica' },
        { v: 'Vincoli', tag: 'Verifica', st: 'cond', n: 'Paesaggio, beni culturali, vincolo idrogeologico' }] },
      r_ristr_pdc: { label: 'Ristrutturazione edilizia «pesante»', chips: ['Permesso di costruire', 'o SCIA alternativa'], desc: 'Ristrutturazione che porta a un organismo diverso con modifica della volumetria complessiva; in zona A anche con cambio d’uso; su immobili tutelati con modifica di sagoma, volumetria o prospetti (art. 10, c. 1, lett. c).', tabTitle: 'Cosa serve', tog: false, rows: [
        { v: 'Pratica edilizia', tag: 'PdC', st: 'ap', n: 'Permesso di costruire, oppure SCIA alternativa al permesso (art. 23, c. 01, lett. a)' },
        { v: 'Oneri di costruzione', tag: 'Dovuti', st: 'ap', n: 'Contributo di costruzione, anche con la SCIA alternativa' },
        { v: 'Pratica sismica', tag: 'Se strutture', st: 'cond', n: 'Autorizzazione o deposito: dipende da zona sismica e rilevanza dell’intervento (art. 94-bis)' },
        { v: 'Vincoli', tag: 'Verifica', st: 'cond', n: 'Paesaggio, beni culturali, vincolo idrogeologico: assensi prima dei lavori' },
        { v: 'In Campania', tag: 'Regione', st: 'cond', n: 'SCIA alternativa prevista anche dalla L.R. 13/2022, art. 2, c. 6 e 8' }] },
      r_uso: { label: 'Cambio di destinazione d’uso', chips: ['Art. 23-ter'], desc: 'Conta se cambi categoria funzionale: residenziale, turistico-ricettiva, produttiva e direzionale, commerciale, rurale.', tabTitle: 'Cosa serve', tog: false, rows: [
        { v: 'Stessa categoria', tag: 'Ammesso', st: 'ap', n: 'Per la singola unità è sempre consentito, salvo condizioni fissate dal Comune' },
        { v: 'Categoria diversa', tag: 'Verifica', st: 'cond', n: 'Singola unità in zona A, B o C: ammesso tra le categorie non rurali, con le condizioni del Comune. Piano terra e seminterrati: regole regionali' },
        { v: 'Pratica edilizia', tag: 'SCIA', st: 'ap', n: 'Senza opere, o con opere libere o da CILA: SCIA. Con altre opere: il titolo richiesto per quelle opere' },
        { v: 'Urbanistica', tag: 'Verifica', st: 'cond', n: 'Destinazione ammessa dal PUC e dalle norme di zona' },
        { v: 'Standard e oneri', tag: 'Verifica', st: 'cond', n: 'Singola unità in zona A, B, C: niente nuove aree a standard né parcheggi; resta il contributo di urbanizzazione secondaria' },
        { v: 'In Campania', tag: 'Regione', st: 'cond', n: 'Libero se non aumenta il fabbisogno di standard (L.R. 13/2022, art. 2, c. 4); SCIA alternativa se rilevante (c. 6); permesso nei casi della L.R. 19/2001, come le zone agricole' }] },
      r_nuovo: { label: 'Nuova costruzione', chips: ['Permesso di costruire'], desc: 'Nuovo edificio, ampliamento fuori dalla sagoma o altra trasformazione che non rientra nelle categorie precedenti (art. 3, c. 1, lett. e).', tabTitle: 'Cosa serve', tog: false, rows: [
        { v: 'Pratica edilizia', tag: 'Permesso', st: 'ap', n: 'Permesso di costruire (art. 10, c. 1, lett. a)' },
        { v: 'SCIA alternativa', tag: 'Se c’è piano', st: 'cond', n: 'Con piano attuativo o strumento generale che fissa precise disposizioni plano-volumetriche (art. 23, c. 01, lett. b e c)' },
        { v: 'Oneri di costruzione', tag: 'Dovuti', st: 'ap', n: 'Contributo di costruzione (art. 16)' },
        { v: 'Pratica sismica', tag: 'Serve', st: 'ap', n: 'Denuncia e deposito del progetto; autorizzazione preventiva solo per gli interventi «rilevanti» (art. 94-bis)' },
        { v: 'Vincoli', tag: 'Verifica', st: 'cond', n: 'Paesaggio, beni culturali, vincolo idrogeologico' }] }
    };
    const LIB = [
      'Pavimenti, rivestimenti, intonaci e tinteggiature, interni ed esterni',
      'Riparazione e sostituzione di serramenti, infissi, grondaie, ringhiere',
      'Impianti esistenti: riparazione, integrazione, messa a norma',
      'Barriere architettoniche, senza ascensori esterni né modifiche di sagoma',
      'Vetrate panoramiche amovibili (VEPA), tende e pergotende, senza chiudere spazi',
      'Pavimentazioni esterne entro l’indice di permeabilità; arredi da giardino',
      'Fotovoltaico sul tetto e pompe di calore: ora D.Lgs. 190/2024; con vincoli può servire la PAS',
      'In Campania anche recinzioni in legno o metallo e cancelli (L.R. 13/2022)'
    ];

    /* v72: «?» sui termini tecnici. Spiegazioni di significato, senza valori di norma: i numeri restano nelle righe dei casi. */
    const G = {
      vol: ['Cos’è il volume lordo climatizzato?', 'È il volume dell’edificio contato fino alle superfici esterne che racchiudono gli spazi riscaldati o raffrescati. Si misura col muro compreso, non solo dentro le stanze.'],
      amp: ['Cos’è un ampliamento?', 'È una parte nuova che si aggiunge a un edificio esistente: un volume in più, una sopraelevazione, oppure uno spazio che prima non era riscaldato e ora lo diventa (per esempio un sottotetto o un garage).'],
      catas: ['Perché conta il catasto?', 'Il Ministero guarda se la parte nuova resta legata alle unità che già c’erano oppure forma un’unità a sé, con una sua scheda catastale. Nel primo caso è un ampliamento, nel secondo si tratta come edificio nuovo.'],
      f3: ['Cos’è la categoria F/3?', 'È una categoria catastale “provvisoria”: indica un’unità in corso di costruzione. Un piano al rustico accatastato F/3 non è ancora un’abitazione finita e non è mai stato riscaldato.'],
      impa: ['Impianto esistente o nuovo?', '“Si collega all’esistente” vuol dire che per la parte nuova non installi un generatore tuo (caldaia o pompa di calore) e usi quello che c’è. “Impianti nuovi” vuol dire che la parte nuova ha generatore e distribuzione propri.'],
      disp: ['Cos’è la superficie disperdente?', 'Sono tutte le superfici dell’edificio che separano gli ambienti riscaldati dall’esterno, dal terreno o da ambienti non riscaldati: pareti, tetto, pavimento sul terreno o su cantina, finestre. La percentuale è la parte di queste superfici su cui lavori.'],
      toc: ['Come conto la parte che tocco?', 'Conta la superficie di involucro che rifai o su cui aggiungi isolante o cambi i serramenti. Tinteggiature e intonaci non contano.'],
      imp: ['Che differenza c’è tra impianto e involucro?', 'L’involucro è la “scatola” dell’edificio: pareti, tetto, pavimenti, finestre. L’impianto è ciò che produce e distribuisce caldo e freddo: caldaia, pompa di calore, tubi, radiatori.'],
      rif: ['Cos’è l’edificio di riferimento?', 'È un edificio “virtuale” con la stessa forma, lo stesso orientamento e le stesse dimensioni del tuo, ma con i valori di isolamento e di impianto fissati dal decreto. Il tuo progetto non deve consumare più di lui.'],
      appA: ['Cosa sono Appendice A e Appendice B?', 'Sono due allegati del DM 28/10/2025. L’Appendice A fornisce i valori dell’edificio di riferimento, a cui ti confronti nell’insieme. L’Appendice B fornisce invece dei limiti da rispettare componente per componente (per esempio una parete).'],
      ht: ['Cos’è H’T?', 'È il coefficiente medio di scambio termico per trasmissione: dice quanto calore passa in totale attraverso l’involucro, diviso la sua superficie. Più è basso, meglio l’edificio trattiene il calore.'],
      nzeb: ['Cos’è nZEB?', 'Vuol dire edificio a energia quasi zero: consuma pochissimo e copre buona parte del fabbisogno con fonti rinnovabili.'],
      rin: ['Cosa sono gli obblighi sulle rinnovabili?', 'Una parte dell’energia per acqua calda, riscaldamento e raffrescamento deve venire da fonti rinnovabili (per esempio pompa di calore o fotovoltaico), insieme a una potenza elettrica minima in funzione dei metri quadri. Il calcolo lo trovi nello strumento «Obbligo rinnovabili».'],
      liv: ['Cosa vuol dire “livello” di ristrutturazione?', 'Il decreto distingue le ristrutturazioni “importanti” secondo quanta superficie disperdente tocchi. Al primo livello i requisiti sono quelli dell’edificio nuovo, al secondo valgono i limiti per le sole parti toccate.'],
      lette: ['Perché “due letture”?', 'Per le unità nuove ricavate in volumi esistenti le fonti non dicono la stessa cosa, e nessuna decide il caso F/3. L’app ti mostra entrambe e la scelta, motivata nella relazione tecnica, resta tua.'],
      ord: ['Cos’è la manutenzione ordinaria?', 'Sono le riparazioni e i rinnovi delle finiture, e i lavori per mantenere in efficienza ciò che già c’è. Non toccano le strutture e non cambiano la distribuzione degli ambienti.'],
      str: ['Cos’è la manutenzione straordinaria?', 'Sono lavori più importanti: sostituire o rinnovare parti dell’edificio, anche strutturali, oppure cambiare la distribuzione interna. Non cambiano volume né destinazione d’uso.'],
      parti: ['Cosa sono le parti strutturali e i prospetti?', 'Le parti strutturali sono quelle che reggono l’edificio: muri portanti, pilastri, travi, solai. I prospetti sono le facciate viste da fuori: aperture, colori, materiali, sagoma.'],
      cila: ['Cosa sono CILA e SCIA?', 'Sono pratiche presentate al Comune da un tecnico abilitato. La CILA (comunicazione) si usa per lavori leggeri e si presenta prima di iniziare. La SCIA (segnalazione) serve per lavori più importanti e i lavori possono partire alla presentazione. Il permesso di costruire richiede invece l’approvazione espressa del Comune.'],
      ristr: ['Cos’è la ristrutturazione edilizia?', 'È un insieme di lavori che porta a un edificio in tutto o in parte diverso dal precedente. Può comprendere anche la demolizione e ricostruzione.'],
      vol2: ['Cosa sono volumetria, sagoma e sedime?', 'La volumetria è il volume complessivo costruito. La sagoma è il contorno dell’edificio visto da fuori. Il sedime è l’impronta a terra, cioè il punto in cui poggia sul terreno.'],
      zonaA: ['Cos’è la zona A e cosa vuol dire immobile tutelato?', 'La zona A è la parte storica del paese, individuata dal piano urbanistico. Un immobile tutelato è uno che ha un vincolo di tutela culturale o paesaggistica: per modificarlo servono autorizzazioni in più.'],
      uso: ['Cos’è la destinazione d’uso?', 'È la funzione per cui l’immobile è autorizzato: abitazione, ufficio, negozio, magazzino e così via. Si parla di cambio rilevante quando passi da una categoria funzionale a un’altra.'],
      nuovo: ['Cosa vuol dire fuori sagoma?', 'Un ampliamento è fuori sagoma quando esce dal contorno che l’edificio ha adesso: aggiunge volume invece di rimodellare quello che c’è.'],
      sism: ['Cos’è la pratica sismica?', 'È l’autorizzazione o il deposito del progetto strutturale, richiesti quando i lavori toccano le strutture. Dipende dalla zona sismica del Comune.']
    };
    const GQ = {
      q1: ['imp'], q_amp: ['vol', 'amp'], q_unit: ['catas', 'f3'], q_impa: ['impa'], q_sup: ['disp', 'toc'], q_imp: ['imp'],
      d_q1: ['ord', 'str', 'parti', 'cila'], d_q2: ['ristr', 'vol2', 'zonaA']
    };
    const GR = {
      r_nuova: ['rif', 'appA', 'ht', 'nzeb', 'rin'], r_amp: ['rif', 'appA', 'ht', 'amp', 'rin'], r_amp_ex: ['ht', 'amp', 'impa'], r_unita: ['lette', 'f3', 'catas', 'nzeb'],
      r_1: ['liv', 'rif', 'ht', 'rin'], r_2: ['liv', 'appA', 'disp'], r_riq: ['appA', 'disp', 'imp'], r_imp: ['imp', 'appA'],
      r_ord: ['ord'], r_cila: ['cila', 'str', 'parti'], r_scia: ['cila', 'parti', 'sism'], r_ristr: ['ristr', 'vol2', 'zonaA', 'sism'], r_ristr_pdc: ['ristr', 'vol2', 'zonaA', 'cila'], r_uso: ['uso', 'cila'], r_nuovo: ['nuovo', 'cila', 'sism']
    };
    const gdCos = (keys, titolo) => keys.length ? '<div class="gdCosW">' + (titolo ? '<div class="cdT">' + titolo + '</div>' : '') + keys.map((k) => psCos('gd_' + k, esc(G[k][0]), esc(G[k][1]))).join('') + '</div>' : '';

  const GD = { part: 'E', node: 'q1', hist: [], int: false, all: false, res: true, pick: false };
  const TGC = { ap: 'si', no: 'verifica', cond: 'media' };
  const RLIST = { E: ['r_nuova', 'r_amp', 'r_amp_ex', 'r_unita', 'r_1', 'r_2', 'r_riq', 'r_imp'], D: ['r_ord', 'r_cila', 'r_scia', 'r_ristr', 'r_ristr_pdc', 'r_uso', 'r_nuovo'] };
  const BACS = 'BACS di classe B se l’impianto termico supera 290 kW, ove fattibile e con ritorno sotto 6 anni';
  function adapt(n) {
    if (GD.part !== 'E') return n;
    const res = GD.res;
    let t = n;
    t = t.replace('Area solare estiva ≤ 0,030 per gli edifici residenziali E.1 e ≤ 0,040 per gli altri (Tab. 12)', res ? 'Area solare estiva ≤ 0,030 per gli edifici residenziali E.1 (Tab. 12)' : 'Area solare estiva ≤ 0,040 per gli edifici non residenziali (Tab. 12)');
    t = t.replace(', non in zona F né per E.6 ed E.8:', res ? ', non in zona F:' : ', non in zona F; esclusi gli edifici sportivi (E.6) e industriali o artigianali (E.8):');
    t = t.replace('; non residenziali: BACS di classe B', res ? '' : '; ' + BACS);
    t = t.replace(', BACS di classe B per il non residenziale', res ? '' : ', ' + BACS);
    t = t.replace('; non per la categoria E.8', res ? '' : '; non per gli edifici industriali o artigianali (E.8)');
    return t;
  }
  const esc = (x) => escHtml(String(x));
  const ico = (d) => '<span class="pgIc"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"></path></svg></span>';
  function gdRender() {
    const P = GD.part, Q = P === 'E' ? E : D, R = P === 'E' ? RE : RD, node = GD.node, isRes = node.startsWith('r_');
    let h = '<div class="sg3" style="--n:2" role="group">' + [['E', 'Energetico'], ['D', 'Edilizio']].map((x) => '<button type="button" data-gp="' + x[0] + '"' + (x[0] === P ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><span>' + x[1] + '</span></button>').join('') + '</div>';
    if (GD.pick) {
      h += '<div class="cd"><div class="cdT">Scegli il caso · ' + (P === 'E' ? 'energetico' : 'edilizio') + '</div><div class="gdOpts">' +
        RLIST[P].map((k) => '<button type="button" class="gdOpt psOpt' + (GD.sel === k ? ' on' : '') + '" data-gr="' + k + '" aria-pressed="' + (GD.sel === k) + '"><span class="ibT"><b>' + esc(R[k].label) + '</b><span>' + esc(R[k].chips.join(' · ')) + '</span></span><i aria-hidden="true">' + (GD.sel === k ? '✓' : '›') + '</i></button>').join('') +
        '</div><button type="button" class="btP gdNext" data-ga="next"' + (GD.sel ? '' : ' disabled') + '>Mostra il caso ›</button><button type="button" class="gdLink" data-ga="pick0">‹ Torna alle domande</button></div>';
    } else if (!isRes) {
      const q = Q[node];
      const totQ = P === 'E' ? ((GD.hist.includes('q_amp') || node === 'q_amp') ? 4 : 3) : 2;
      const cur = Math.min(GD.hist.length + 1, totQ);
      h += '<div class="gdDots">' + Array.from({ length: totQ }, (_, i) => '<i class="' + (i === cur - 1 ? 'c' : i < cur ? 'd' : '') + '"></i>').join('') + '<span>Domanda ' + cur + ' · ' + (P === 'E' ? 'energetico' : 'edilizio') + '</span></div>';
      h += '<div class="cd gdQ"><div class="gdQt"><b>' + esc(q.q) + '</b><span>' + esc(q.why) + '</span></div><div class="gdOpts">' +
        q.opts.map((o) => '<button type="button" class="gdOpt psOpt' + (GD.sel === o.to ? ' on' : '') + '" data-gt="' + o.to + '" aria-pressed="' + (GD.sel === o.to) + '">' + ico(o.d) + '<span class="ibT"><b>' + esc(o.t) + '</b>' + (o.s ? '<span>' + esc(o.s) + '</span>' : '') + '</span><i aria-hidden="true">' + (GD.sel === o.to ? '✓' : '›') + '</i></button>').join('') + '</div>' +
        '<button type="button" class="btP gdNext" data-ga="next"' + (GD.sel ? '' : ' disabled') + '>Avanti ›</button>' +
        (GD.hist.length ? '<button type="button" class="gdLink" data-ga="back">‹ Indietro</button>' : '') + '</div>';
      h += gdCos(GQ[node] || [], 'Se un termine non ti è chiaro');
      h += '<button type="button" class="gdBar" data-ga="pick1"><span>Preferisci scegliere direttamente il caso, senza domande?</span><b>Scegli il caso ›</b></button>';
    } else {
      const r = R[node], limits = GD.int && r.tog;
      const all = r.rows.map((w) => ({ ...w, n: (w.v === 'Involucro' && limits) ? adapt(w.n) + ' · limiti +30% con isolamento interno' : adapt(w.n) }));
      const canC = all.length > 7, rows = canC && !GD.all ? all.filter((w, i) => i < 4 || w.v === 'Rinnovabili' || w.v === 'nZEB') : all;
      h += '<div class="cd"><div class="cdT">Il tuo caso</div><div class="gdLbl">' + esc(r.label) + '</div><div class="luChips">' + r.chips.map((c) => '<span class="chp gdChip">' + esc(c) + '</span>').join('') + '</div>' +
        '<div class="cdTx">' + esc(r.desc) + '</div>' +
        (P === 'E' ? '<div class="segW"><span>L’edificio è</span><div class="sg3" style="--n:2" role="group">' + [[1, 'Residenziale'], [0, 'Non residenziale']].map((x) => '<button type="button" data-gu="' + x[0] + '"' + (!!x[0] === GD.res ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><span>' + x[1] + '</span></button>').join('') + '</div></div>' : '') +
        (r.tog ? '<button type="button" class="gdTog" data-ga="int" aria-pressed="' + GD.int + '"><span class="ibT"><b>Isolamento dall’interno o in intercapedine</b><span>I limiti di trasmittanza salgono del 30%</span></span><i class="sw' + (GD.int ? ' on' : '') + '"></i></button>' : '') + '</div>';
      h += '<div class="cd list"><div class="cdH">' + esc(r.tabTitle) + '</div>' + rows.map((w) => '<div class="ibRow gdRw"><em class="tg ' + TGC[w.st] + '">' + esc(w.tag) + '</em><span class="ibT"><b>' + esc(w.v) + '</b><span>' + esc(w.n) + '</span></span></div>').join('') +
        (canC ? '<button type="button" class="gdMore" data-ga="all">' + (GD.all ? 'Mostra meno' : 'Mostra tutte le ' + all.length + ' verifiche ›') + '</button>' : '') + '</div>';
      if (P === 'E' && ['r_riq', 'r_amp', 'r_amp_ex'].indexOf(node) < 0) h += '<button type="button" class="pgRow stu" data-ga="obb"><span class="pgT"><b>Obbligo rinnovabili</b><span>Quote da coprire e potenza minima, con il calcolo</span></span><i aria-hidden="true">›</i></button>';
      if (P === 'D') h += '<div class="cd list"><div class="cdH">In edilizia libera · esempi</div>' + LIB.map((t) => '<div class="ibRow gdLib"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5 L10 17.5 L19 7.5"></path></svg><span>' + esc(t) + '</span></div>').join('') +
        '<button type="button" class="gdMore" data-ga="lib">Vedi la lista completa ›</button></div>';
      h += '<div class="btRow"><button type="button" class="btP" data-ga="use">Usa per il progetto</button><button type="button" class="btO" data-ga="restart">Rifai le domande</button></div>';
    }
    if (isRes && !GD.pick) h += gdCos(GR[node] || [], 'Cosa vuol dire');
    h += '<div class="cd gdNote"><div class="cdT">Note</div>' + [
      ['Parte edilizia', 'Verificata il 13/11/2026 su D.P.R. 380/2001 (testo aggiornato alla L. 182/2025), glossario DM 2/3/2018 e L.R. Campania 13/2022.'],
      ['Parte energetica (DM 28/10/2025)', 'Verificata sul testo coordinato (BibLus, con allegati GU n. 283 del 5/12/2025).<br>In vigore dal 3 giugno 2026 (art. 11: 180 giorni dalla pubblicazione del 5/12/2025).<br>Non prevede norme transitorie per le pratiche già presentate: da verificare con le norme regionali della Campania o con una fonte di prassi.<br>Tabelle del capitolo 6 da ricontrollare.'],
      ['Rinnovabili', 'Allegato III del D.Lgs. 199/2021, come modificato dal D.Lgs. 5/2026 (GU n. 15 del 20/1/2026), letto il 16/11/2026.<br>Vale per i titoli richiesti dal 3 agosto 2026 (data da calcolo e da prassi).<br>I Comuni possono porre condizioni proprie.'],
      ['Ampliamenti, recuperi e unità nuove', 'Indicazioni agli operatori del MASE sul DM 28/10/2025 (giugno 2026), lette solo per estratti con lettura automatica. Sono indicazioni ministeriali, non norme.<br>Il caso delle unità già accatastate F/3 non è deciso da nessuna fonte letta.'],
      ['Avvertenza', 'Non sostituisce il parere del progettista.']].map((x) => '<div class="gdN"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>').join('') + '</div>';
    $('gdBody').innerHTML = h;

  }
  function go(to) { GD.sel = null; GD.hist.push(GD.node); GD.node = to; GD.all = false; GD.pick = false; gdRender(); $('guida').scrollTop = 0; }
  function restart(part) { GD.sel = null; GD.part = part || GD.part; GD.node = GD.part === 'E' ? 'q1' : 'd_q1'; GD.hist = []; GD.int = false; GD.all = false; GD.pick = false; gdRender(); $('guida').scrollTop = 0; }
  function gdOpen() {
    navPush('guida');
    studioHidePg();
    try { const c = JSON.parse(localStorage.getItem('orientis.guidaCaso') || 'null'); if (c && c.node && !GD.touched) { GD.part = c.part; GD.node = c.node; GD.res = c.res !== false; GD.int = !!c.int; } } catch (e) {}
    gdRender();
    $('guida').hidden = false; $('guida').scrollTop = 0;
  }
  function gdCaso() {
    try { const c = JSON.parse(localStorage.getItem('orientis.guidaCaso') || 'null'); return c && c.label ? c.label : null; } catch (e) { return null; }
  }
  $('guida').addEventListener('click', (e) => {
    const b = e.target.closest('[data-gp],[data-gt],[data-gr],[data-gu],[data-ga]');
    if (!b) return;
    haptic(); GD.touched = true;
    if (b.dataset.gp) { restart(b.dataset.gp); return; }
    if (b.dataset.gt) { GD.sel = b.dataset.gt; gdRender(); return; }   // v80: si sceglie, poi «Avanti»
    if (b.dataset.gr) { GD.sel = b.dataset.gr; gdRender(); return; }
    if (b.dataset.gu !== undefined) { GD.res = b.dataset.gu === '1'; gdRender(); return; }
    const a = b.dataset.ga;
    if (a === 'next') { const t = GD.sel; if (!t) return; if (GD.pick) { GD.sel = null; GD.hist = []; GD.node = t; GD.all = false; GD.pick = false; gdRender(); $('guida').scrollTop = 0; } else go(t); return; }
    if (a === 'back') { GD.sel = null; GD.node = GD.hist.pop() || (GD.part === 'E' ? 'q1' : 'd_q1'); GD.all = false; gdRender(); return; }
    if (a === 'pick1') { GD.sel = null; GD.pick = true; gdRender(); $('guida').scrollTop = 0; return; }
    if (a === 'pick0') { GD.sel = null; GD.pick = false; gdRender(); return; }
    if (a === 'int') { GD.int = !GD.int; gdRender(); return; }
    if (a === 'all') { GD.all = !GD.all; gdRender(); return; }
    if (a === 'restart') { restart(); return; }
    if (a === 'obb') { pgOpen('obb'); return; }
    if (a === 'lib') { toast('Lista completa dell’edilizia libera: in arrivo nelle prossime versioni.', 2500); return; }
    if (a === 'use') {
      const R = GD.part === 'E' ? RE : RD;
      const c = { part: GD.part, node: GD.node, res: GD.res, int: GD.int, label: (GD.part === 'E' ? 'energetico · ' : 'edilizio · ') + R[GD.node].label };
      try { localStorage.setItem('orientis.guidaCaso', JSON.stringify(c)); } catch (er) {}
      toast('Caso salvato: lo trovi nello Studio.', 2500);
      navGo('studio');
    }
  });
  $('gdBack').addEventListener('click', () => { haptic(); navGo(navPrev('guida')); });
  window.gdOpen = gdOpen;
  window.gdCaso = gdCaso;
})();
