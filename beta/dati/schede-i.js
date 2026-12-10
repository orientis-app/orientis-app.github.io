/* Orientis – schede «i» («Come funziona»), v76. Come la tavola 20 «Scheda i» del canvas.
   Ogni scheda: modo (E = Esplora, S = Studio), titolo, introduzione, righe [sigla, testo, valore, tono], nota,
   «Come si legge», «Perché conta per il progetto», fonte e collegamento.
   Toni: hi (rosso), mid (ambra), inf (verde), no (grigio), stu (petrolio).
   Testi di significato: i numeri sono solo quelli letti sulle fonti indicate (date nei documenti del progetto). */
'use strict';

window.ORI_SCHEDE = {
  'sismica': {
    m: 'E', t: 'La zona sismica, in parole semplici',
    intro: 'Le Regioni mettono ogni Comune in una zona, dalla 1 (la più pericolosa) alla 4, secondo la probabilità di forti terremoti.',
    rows: [['Zona 1', 'Forte terremoto probabile', '0,25–0,35 g', 'hi'], ['Zona 2', 'Forti terremoti possibili', '0,15–0,25 g', 'mid'],
      ['Zona 3', 'Forti terremoti meno probabili', '0,05–0,15 g', 'inf'], ['Zona 4', 'Probabilità molto bassa', '≤ 0,05 g', 'no']],
    note: 'ag: accelerazione su terreno rigido con il 10% di probabilità di essere superata in 50 anni. Alcune Regioni usano sottozone.',
    read: 'La zona vale per il Comune intero, o per sue parti se la Regione lo divide. Per calcolare la struttura non si usa la zona: dal 2009 si usa la pericolosità del punto esatto, su una griglia di 5 km.',
    why: 'La zona serve a Regione e Genio civile per pratiche e controlli. Il calcolo segue le NTC 2018 con i valori del punto, che si leggono sulla mappa INGV.',
    src: 'Dipartimento della Protezione Civile, «Classificazione sismica» (OPCM 3274/2003 e 3519/2006, elenco aggiornato a maggio 2025). Letta il 10/12/2026.',
    url: 'https://rischi.protezionecivile.gov.it/it/sismico/attivita/classificazione-sismica/'
  },
  'neve e vento': {
    m: 'E', t: 'Neve e vento, in parole semplici',
    intro: 'Le NTC 2018 dividono l’Italia in zone di neve e di vento. I valori crescono con la quota del terreno: per questo l’app usa la quota del punto.',
    rows: [['Neve I-A', 'Zona I Alpina', '1,50', 'hi'], ['Neve I-M', 'Zona I Mediterranea', '1,50', 'hi'],
      ['Neve II', 'Zona II', '1,00', 'mid'], ['Neve III', 'Zona III', '0,60', 'inf']],
    note: 'Neve al suolo in kN/m² fino a 200 m di quota; più in alto cresce, per esempio in zona II: 0,85 [1 + (quota/481)²].',
    read: 'Neve: carico sul terreno (1 kN/m² sono circa 100 kg per m²). Vento: velocità di base a 10 m dal suolo su terreno aperto, con ritorno di 50 anni.',
    why: 'Sul tetto il carico è s = μ · CE · Ct · qsk: dipende da forma, esposizione e temperatura. Il vento dà le pressioni su pareti e copertura e serve anche per fissare i pannelli.',
    src: 'NTC 2018 (DM 17/1/2018), §3.3 vento e §3.4 neve. Formula della zona II riscontrata il 10/12/2026.',
    url: 'https://www.gazzettaufficiale.it/eli/id/2018/02/20/18A00716/sg'
  },
  'radon': {
    m: 'E', t: 'Il radon, in parole semplici',
    intro: 'Il radon è un gas radioattivo naturale che sale dal terreno e si accumula nei locali chiusi, soprattutto in basso. Le Regioni indicano le aree prioritarie, dove è più probabile trovarne molto.',
    rows: [['Casa', 'Abitazioni esistenti', '300', 'mid'], ['Casa nuova', 'Costruite dopo il 31/12/2024', '200', 'inf'], ['Lavoro', 'Luoghi di lavoro', '300', 'mid']],
    note: 'Livelli di riferimento in Bq/m³, media annua in aria (D.Lgs 101/2020, art. 12).',
    read: '«Area prioritaria» riguarda il Comune, non il singolo edificio: il valore vero di una casa lo dice solo una misura della media annua.',
    why: 'Nei luoghi di lavoro in area prioritaria si misura anche al piano terra e nei seminterrati. Per i nuovi edifici il Piano nazionale punta a restare sotto 200 Bq/m³: vespaio aerato, barriere e sigillature verso il terreno.',
    src: 'D.Lgs 101/2020 (artt. 12, 16–18), Piano nazionale d’azione per il radon 2023–2032; elenco delle aree prioritarie raccolto da ARPA Lombardia.',
    url: 'https://www.normattiva.it/uri-res/N2Ls?urn%3Anir%3Astato%3Adecreto.legislativo%3A2020-07-31%3B101'
  },
  'clima futuro': {
    m: 'E', t: 'Clima futuro, in parole semplici',
    intro: 'Quanto cambierà il clima qui verso il 2036–2065, rispetto agli anni 1981–2010. Dipende da quanto il mondo ridurrà le emissioni: per questo ci sono tre scenari.',
    rows: [['RCP2.6', 'Il mondo riduce molto le emissioni', '', 'inf'], ['RCP4.5', 'Riduzione a metà strada', '', 'mid'], ['RCP8.5', 'Le emissioni continuano a crescere', '', 'hi']],
    note: 'Nella scheda i numeri sono quelli della cella più vicina al punto scelto.',
    read: '«Oggi» è la media 1981–2010. «Cambia» dice di quanto varia: «+12» notti tropicali vuol dire 12 notti calde in più all’anno. Sono medie di zona, non previsioni del singolo anno.',
    why: 'Meno riscaldamento e più raffrescamento: aiuta a scegliere involucro e impianti ed è la base della verifica climatica e del DNSH.',
    src: 'ISPRA, indicatori del Piano nazionale di adattamento (PNACC 2024), dati CMCC: modelli EURO-CORDEX, celle di circa 12 km; clima di oggi E-OBS.',
    url: 'https://climadat.isprambiente.it/pnacc/dati-indicatori-mappe-pnacc/aree-terrestri/'
  },
  'zona climatica': {
    m: 'E', t: 'La zona climatica, in parole semplici',
    intro: 'Il DPR 412/93 divide i Comuni in sei zone, dalla A (la più calda) alla F (la più fredda), secondo i gradi giorno.',
    rows: [['A', 'fino a 600 GG', '6 h', 'inf'], ['B', 'da 601 a 900 GG', '8 h', 'inf'], ['C', 'da 901 a 1.400 GG', '10 h', 'inf'],
      ['D', 'da 1.401 a 2.100 GG', '12 h', 'mid'], ['E', 'da 2.101 a 3.000 GG', '14 h', 'mid'], ['F', 'oltre 3.000 GG', 'senza limite', 'hi']],
    note: 'Ore: accensione massima del riscaldamento al giorno (DPR 74/2013).',
    read: 'I gradi giorno sommano, giorno per giorno della stagione, quanto la temperatura media esterna sta sotto 20 °C. Più sono, più fa freddo.',
    why: 'La zona decide quali valori del DM requisiti minimi si usano e i periodi di accensione degli impianti.',
    src: 'DPR 412/93, art. 2 e Tabella A; DPR 74/2013 per i periodi di accensione.',
    url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1993-08-26;412'
  },
  'requisiti minimi': {
    m: 'E', t: 'I requisiti minimi, in parole semplici',
    intro: 'Il DM 28/10/2025 fissa le prestazioni energetiche minime. Quali valori si usano dipende dal tipo di intervento.',
    rows: [['App. A', 'Nuove costruzioni e 1° livello', 'riferimento', 'stu'], ['H′T', 'Nuove costruzioni: dispersione per forma', 'massimo', 'stu'],
      ['App. B', '2° livello e riqualificazione', 'U massima', 'mid'], ['+30%', 'Isolamento interno o in intercapedine', 'App. B', 'no']],
    note: 'I valori della scheda sono quelli della zona climatica del Comune.',
    read: 'In Appendice A le U servono a costruire l’edificio di riferimento, uguale al progetto, con cui si confronta il fabbisogno: non sono limiti per la singola parete. In Appendice B le U sono limiti veri, elemento per elemento.',
    why: 'Prima di disegnare la stratigrafia serve sapere quale appendice vale: la Guida all’intervento aiuta a capirlo.',
    src: 'DM 28/10/2025, GU n. 283 del 5/12/2025, in vigore dal 3/6/2026: Allegato 1, Appendici A e B (letto il 15/11/2026).',
    url: 'https://www.gazzettaufficiale.it/eli/gu/2025/12/05/283/sg'
  },
  'frane PAI': {
    m: 'E', t: 'Frane PAI, in parole semplici',
    intro: 'Le autorità di bacino disegnano le aree dove sono possibili frane; ISPRA le riunisce in una mappa nazionale con classi uguali per tutta Italia.',
    rows: [['P4', 'Molto elevata', '', 'hi'], ['P3', 'Elevata', '', 'hi'], ['P2', 'Media', '', 'mid'], ['P1', 'Moderata', '', 'inf'], ['AA', 'Area di attenzione', '', 'no']],
    note: 'AA: area da approfondire, senza classe assegnata.',
    read: 'La classe riguarda il terreno, non l’edificio, e indica quanto è pericolosa l’area.',
    why: 'In P3 e P4 i vincoli sono i più restrittivi. Cosa si può fare in ogni classe lo dicono le norme del Piano dell’autorità di bacino: vanno lette per il caso concreto.',
    src: 'ISPRA, mosaicatura nazionale della pericolosità da frana dei PAI (v. 5.0, 2024). Consultata il 17/11/2026. Mappe su IdroGEO.',
    url: 'https://idrogeo.isprambiente.it/app/'
  },
  'alluvioni PAI': {
    m: 'E', t: 'Alluvioni PAI, in parole semplici',
    intro: 'Le aree che si possono allagare sono divise in tre classi secondo la frequenza delle piene; ISPRA le riunisce in una mappa nazionale.',
    rows: [['P3', 'Frequente', '20–50 anni', 'hi'], ['P2', 'Poco frequente', '100–200 anni', 'mid'], ['P1', 'Rara', 'eventi estremi', 'inf']],
    note: 'Gli anni sono il tempo di ritorno: in media una piena così ogni tanti anni.',
    read: 'Un tempo di ritorno di 100 anni non vuol dire «tra 100 anni»: la piena può arrivare in qualsiasi anno, con una probabilità bassa ma reale.',
    why: 'In P3 i vincoli sono i più forti. Cosa si può fare lo dicono le norme del Piano dell’autorità di bacino, da leggere per il caso concreto.',
    src: 'ISPRA, mosaicatura della pericolosità idraulica; D.Lgs 49/2010, art. 6. Consultati il 17/11/2026.',
    url: 'https://idrogeo.isprambiente.it/app/'
  },
  'frane censite': {
    m: 'E', t: 'Frane censite, in parole semplici',
    intro: 'IFFI è la banca dati nazionale e ufficiale delle frane avvenute, fatta da ISPRA con Regioni e Province autonome. Qui vedi quelle entro circa 300 m dal punto.',
    rows: [['Attiva', 'Attiva, riattivata o sospesa: si muove o si è mossa da poco', '', 'hi'],
      ['Quiescente', 'Ferma, ma può ripartire', '', 'mid'], ['Stabilizzata', 'Non si ritiene possibile che riparta', '', 'inf']],
    note: 'Per ogni frana l’app mostra distanza, tipo di movimento e stato.',
    read: 'Una frana censita è un fatto già accaduto, non una previsione: dice che quel versante si è già mosso. La pericolosità dell’area la dà il PAI.',
    why: 'Frane attive o quiescenti vicino al lotto vanno approfondite con il geologo e sulle mappe IdroGEO prima di progettare.',
    src: 'ISPRA, Inventario dei Fenomeni Franosi in Italia (IFFI), con Regioni e Province autonome; stato di attività secondo la terminologia del progetto IFFI.',
    url: 'https://www.progettoiffi.isprambiente.it/'
  },
  'indicatori del Comune': {
    m: 'E', t: 'Il Comune a rischio, in parole semplici',
    intro: 'ISPRA stima quanti residenti di ogni Comune vivono nelle aree a pericolosità da frana e da alluvione.',
    rows: [['Frana', 'Aree P3–P4', '', 'hi'], ['Frana', 'Aree P1–P2', '', 'mid'], ['Alluvione', 'Aree P3', '', 'hi'], ['Alluvione', 'Aree P2', '', 'mid']],
    note: 'Accanto al numero, la percentuale sul totale dei residenti.',
    read: 'Sono abitanti, non edifici: dicono quanto il territorio comunale è esposto.',
    why: 'Danno il quadro del Comune; per il singolo lotto vale la classe PAI del punto, nelle schede sopra.',
    src: 'ISPRA, indicatori di rischio da frana e alluvione (piattaforma IdroGEO, rapporto sul dissesto idrogeologico).',
    url: 'https://idrogeo.isprambiente.it/app/'
  },
  'storia e cultura': {
    m: 'E', t: 'Storia e cultura, in parole semplici',
    intro: 'Il riassunto viene dalla voce di Wikipedia del luogo, con la foto se c’è e il collegamento al sito ufficiale indicato da Wikidata.',
    rows: [['Wikipedia', 'Testo e foto della voce', '', 'inf'], ['Sito', 'Sito ufficiale, se indicato', '', 'no']],
    note: 'Per leggere tutto si apre la voce completa.',
    read: 'È un testo enciclopedico scritto da volontari: utile per orientarsi, da controllare su fonti storiche prima di citarlo.',
    why: 'Aiuta a capire il contesto per relazioni storiche e paesaggistiche. I vincoli veri stanno negli strumenti urbanistici e presso la Soprintendenza.',
    src: 'Wikipedia in italiano (testi CC BY-SA) e Wikidata.',
    url: 'https://it.wikipedia.org/'
  },
  'nei dintorni': {
    m: 'E', t: 'Nei dintorni, in parole semplici',
    intro: 'Fino a 10 voci di Wikipedia con coordinate entro 10 km dal punto, in ordine di distanza.',
    rows: [['Distanza', 'In linea d’aria dal punto', '', 'inf'], ['Filtri', 'Chiese, castelli, musei…', '', 'no']],
    note: 'I filtri si basano sul titolo della voce.',
    read: 'Compaiono solo i luoghi che su Wikipedia hanno le coordinate: qualcosa di importante può mancare.',
    why: 'Utile per conoscere i beni e i luoghi vicini; per i vincoli sui beni culturali serve la Soprintendenza.',
    src: 'Wikipedia in italiano, ricerca per coordinate (testi CC BY-SA).',
    url: 'https://it.wikipedia.org/'
  },
  'progetto': {
    m: 'S', t: 'Il progetto, in parole semplici',
    intro: 'Qui parti da un intervento nel punto scelto: la Guida fa poche domande e dice che caso è, oppure scegli tu il caso.',
    rows: [['Alta', 'Da guardare per primo', '', 'hi'], ['Media', 'Da considerare nel progetto', '', 'mid'], ['Info', 'Nessun problema segnalato', '', 'inf'], ['Verifica', 'Dato mancante o da controllare', '', 'no']],
    note: 'Ogni riga apre la scheda di Esplora da cui viene il dato.',
    read: 'Le righe cambiano con il caso scelto: lotto, nuova costruzione, ristrutturazione o fotovoltaico.',
    why: 'È la lista di partenza: zona sismica, vincoli, energia e strumenti utili per quell’intervento, con il resoconto in PDF.',
    src: 'Orientis: ogni riga riprende la scheda di Esplora da cui viene, con la sua fonte.',
    url: ''
  }
};
