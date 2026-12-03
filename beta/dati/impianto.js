/* Orientis – dati di «Fotovoltaico impianto» e «Obbligo rinnovabili» (v46), presi dalle tavole del canvas.
   Fonti nelle note delle pagine: D.Lgs. 199/2021 All. III (come modificato dal D.Lgs. 5/2026), DM 28/10/2025, CEI 0-21 ed. 2026-07, D.Lgs. 190/2024, letti il 16/11/2026. */
window.ORI_FV = {
 "ALL": [
  {
   "id": "mod",
   "t": "Moduli e stringhe",
   "s": "2 stringhe da 7 moduli",
   "zone": "Campo fotovoltaico · DC",
   "c": "dc",
   "d": "M3 7 H21 V17 H3 Z M3 12 H21 M9 7 V17 M15 7 V17",
   "v": "ok",
   "what": "Trasformano la luce in corrente continua. I moduli collegati in serie formano una stringa; qui ogni stringa va a un ingresso dell’inverter.",
   "rows": [
    [
     "Moduli",
     "14 × 430 Wp"
    ],
    [
     "Tensione a vuoto di stringa",
     "271 V · 295 V a −10 °C"
    ],
    [
     "Corrente di corto circuito",
     "14,25 A"
    ],
    [
     "Cavi di stringa",
     "H1Z2Z2-K · 4 o 6 mm²"
    ]
   ],
   "norm": "Scheda del modulo d’esempio. Cavi: CEI 64-8:2024, art. 712.521.101, e CEI EN 50618."
  },
  {
   "id": "qcc",
   "t": "Quadro di campo",
   "s": "Sezionatore e scaricatore",
   "zone": "Lato corrente continua · DC",
   "c": "dc",
   "d": "M5 4 H19 V20 H5 Z M9 8 H15 M9 12 H15 M9 16 H12",
   "v": "no",
   "what": "Permette di staccare le stringhe dall’inverter e le protegge dalle sovratensioni. Con una stringa per ingresso non servono fusibili. Spesso il sezionatore è già dentro l’inverter.",
   "rows": [
    [
     "Sezionatore DC",
     "almeno 18 A · 600 V"
    ],
    [
     "Fusibili di stringa",
     "non servono"
    ],
    [
     "Scaricatore (SPD)",
     "tipo 2 · DC"
    ]
   ],
   "norm": "Il modulo ammette 25 A di corrente inversa: i fusibili servono da 3 stringhe in parallelo. Margine 1,25 sulla corrente e scaricatore: CEI 64-8 sez. 712 e CEI 81-10, non lette."
  },
  {
   "id": "bat",
   "t": "Accumulo",
   "s": "Batteria, 5 kWh (esempio)",
   "zone": "Lato corrente continua · DC",
   "c": "dc",
   "d": "M4 8 H18 V16 H4 Z M18 11 H21 V13 H18 M8 10 V14 M11 10 V14",
   "v": "part",
   "what": "Immagazzina l’energia in eccesso per usarla la sera. Per la rete conta come un generatore. Ha un proprio sezionamento e un sistema di gestione (BMS).",
   "rows": [
    [
     "Capacità utile",
     "5 kWh (esempio)"
    ],
    [
     "Tensione",
     "secondo il prodotto"
    ],
    [
     "Contatore di produzione",
     "bidirezionale"
    ]
   ],
   "norm": "CEI 0-21, par. 3.76 e 12.1.1. Taglia e tensione della batteria: senza fonte."
  },
  {
   "id": "inv",
   "t": "Inverter",
   "s": "Monofase 6 kW",
   "zone": "Da DC ad AC",
   "c": "mix",
   "d": "M3 5 H21 V19 H3 Z M7 14 H11 M13 9 C14.5 7 16 7 17 9 C18 11 19.5 11 21 9",
   "v": "ok",
   "what": "Converte la corrente continua in alternata a 230 V e la sincronizza con la rete. Fino a 11,08 kW contiene anche la protezione di interfaccia, che stacca l’impianto se la rete ha un problema.",
   "rows": [
    [
     "Potenza nominale",
     "6 kW · monofase"
    ],
    [
     "Tensione massima d’ingresso",
     "550–600 V"
    ],
    [
     "Campo di lavoro (MPPT)",
     "circa 90–560 V"
    ],
    [
     "Corrente per ingresso",
     "almeno 13,3 A"
    ],
    [
     "Protezione di interfaccia",
     "integrata"
    ]
   ],
   "norm": "CEI 0-21, par. 8.2.2, 8.3 e 8.6.2. Valori dalle schede di quattro inverter da 6 kW."
  },
  {
   "id": "qca",
   "t": "Quadro in alternata",
   "s": "Magnetotermico e differenziale",
   "zone": "Lato corrente alternata · AC",
   "c": "ac",
   "d": "M5 4 H19 V20 H5 Z M9 8 H15 M9 12 H15 M12 15 V18",
   "v": "part",
   "what": "Protegge la linea tra inverter e impianto di casa. Qui sta anche il dispositivo generale: è dell’utente e stacca tutto l’impianto dalla rete.",
   "rows": [
    [
     "Magnetotermico",
     "32 A"
    ],
    [
     "Differenziale",
     "secondo il costruttore"
    ],
    [
     "Sensibilità tipica",
     "100–300 mA"
    ],
    [
     "Scaricatore (SPD)",
     "tipo 2 · AC"
    ]
   ],
   "norm": "Dispositivo generale: CEI 0-21, par. 7.4.4. Gli inverter letti danno al massimo 27–30 A. Differenziale: istruzioni di due costruttori; CEI 64-8 non letta."
  },
  {
   "id": "cpr",
   "t": "Contatore di produzione",
   "s": "Misura l’energia prodotta",
   "zone": "Lato corrente alternata · AC",
   "c": "ac",
   "d": "M12 4 A8 8 0 1 0 12 20 A8 8 0 1 0 12 4 M12 12 L16 8 M8 17 H16",
   "v": "part",
   "what": "Conta i kWh prodotti dall’impianto, prima dell’uso in casa. Lo fornisce e lo installa il distributore.",
   "rows": [
    [
     "Chi lo installa",
     "il distributore"
    ],
    [
     "Con accumulo",
     "bidirezionale"
    ],
    [
     "Posizione",
     "dopo l’inverter"
    ]
   ],
   "norm": "CEI 0-21, par. 12.1.1 e 12.4–12.5. Quando è obbligatorio (regole ARERA): non verificato."
  },
  {
   "id": "rete",
   "t": "Punto di connessione",
   "s": "Contatore di scambio e rete",
   "zone": "Rete di distribuzione",
   "c": "ac",
   "d": "M12 3 V21 M6 7 H18 M7 12 H17 M9 17 H15",
   "v": "ok",
   "what": "È il collegamento con la rete pubblica. Il contatore di scambio misura quanta energia immetti e quanta prelevi. Lo scambio sul posto è chiuso per i nuovi impianti: l’energia immessa si cede con il ritiro dedicato o si condivide in una comunità energetica.",
   "rows": [
    [
     "Tensione",
     "230 V monofase"
    ],
    [
     "Limite monofase",
     "6 kW"
    ],
    [
     "Corrente continua immessa",
     "entro lo 0,5%"
    ],
    [
     "Fattore di potenza",
     "1 di norma"
    ]
   ],
   "norm": "CEI 0-21, par. 8.3 (il distributore può portare il limite a 10 kW), 8.4.4.1 e 8.4.4.2. Scambio sul posto: delibera ARERA 78/2025."
  }
 ],
 "checks": [
  {
   "a": "Tensione massima, a freddo",
   "b": "295 V a −10 °C, sotto i 550–600 V ammessi dagli inverter.",
   "v": "ok",
   "tag": "Va bene"
  },
  {
   "a": "Tensione minima, a caldo",
   "b": "Circa 196 V con moduli a 70 °C, sopra i 90 V minimi. Alcuni inverter danno piena potenza solo oltre 300 V.",
   "v": "part",
   "tag": "Dipende"
  },
  {
   "a": "Corrente del modulo",
   "b": "13,3 A di lavoro e 14,25 A di corto circuito. Gli ingressi degli inverter letti accettano da 11 a 20 A: scegliere un modello adatto.",
   "v": "part",
   "tag": "Dipende"
  }
 ],
 "posa": [
  [
   "Tetto a falda",
   "aderenti o integrati"
  ],
  [
   "Inclinazione e orientamento",
   "quelli della falda"
  ],
  [
   "Tetto piano",
   "non oltre la balaustra"
  ],
  [
   "Senza balaustra",
   "massimo 30 cm"
  ],
  [
   "A terra",
   "non vale per l’obbligo"
  ],
  [
   "Titolo edilizio",
   "attività libera"
  ],
  [
   "Con vincoli",
   "PAS"
  ]
 ],
 "CASI": [
  {
   "id": "Nuova costruzione",
   "chip": "Edificio nuovo",
   "t": "Nuova costruzione",
   "s": "Anche demolizione e ricostruzione, e ampliamento oltre il 15% del volume o 500 m³",
   "acs": 60,
   "tot": 60,
   "totN": "Acqua calda, inverno, estate",
   "k": 0.05,
   "kT": "0,05"
  },
  {
   "id": "1° livello",
   "chip": "Edificio esistente",
   "t": "Ristrutturazione importante di 1° livello",
   "s": "Oltre il 50% dell’involucro e impianto termico dell’intero edificio",
   "acs": 40,
   "tot": 40,
   "totN": "Acqua calda, inverno, estate",
   "k": 0.025,
   "kT": "0,025"
  },
  {
   "id": "2° livello",
   "chip": "Edificio esistente",
   "t": "Ristrutturazione importante di 2° livello",
   "s": "Oltre il 25% dell’involucro",
   "acs": null,
   "tot": 15,
   "totN": "Inverno ed estate",
   "k": 0.025,
   "kT": "0,025"
  },
  {
   "id": "Impianto termico",
   "chip": "Edificio esistente",
   "t": "Ristrutturazione dell’impianto termico",
   "s": "Generatore insieme a distribuzione o emissione, dove è fattibile",
   "acs": null,
   "tot": 15,
   "totN": "Inverno ed estate",
   "k": 0.025,
   "kT": "0,025"
  }
 ],
 "posa2": [
  {
   "tag": "Dove",
   "st": "ap",
   "v": "Sull’edificio o nelle pertinenze",
   "n": "Dentro o sopra l’edificio, oppure nell’area confinante fino al triplo dell’impronta a terra. Il fotovoltaico a terra non conta."
  },
  {
   "tag": "Falda",
   "st": "ap",
   "v": "Tetto inclinato",
   "n": "Moduli aderenti o integrati nel tetto, con la stessa inclinazione e lo stesso orientamento della falda."
  },
  {
   "tag": "Piano",
   "st": "ap",
   "v": "Tetto piano",
   "n": "Asse mediano dei moduli non più alto della balaustra; senza balaustra, non oltre 30 cm dal piano."
  },
  {
   "tag": "Non vale",
   "st": "no",
   "v": "Calore da resistenze elettriche",
   "n": "L’elettricità rinnovabile usata solo per scaldare con resistenze non conta, tranne che nelle unità in classe B o superiore."
  }
 ],
 "vie": [
  {
   "tag": "Esonero",
   "st": "cond",
   "v": "Teleriscaldamento efficiente",
   "n": "Le quote non si applicano se la rete copre tutto il fabbisogno di riscaldamento o di raffrescamento."
  },
  {
   "tag": "Deroga",
   "st": "cond",
   "v": "Impossibilità o non convenienza",
   "n": "Tecnica o economica, da motivare esaminando tutte le tecnologie. Per edifici nuovi e 1° livello resta un limite di energia primaria non rinnovabile, calcolato con le efficienze 1,54 (inverno), 1,28 (estate) e 1,28 (acqua calda)."
  },
  {
   "tag": "Pratica",
   "st": "ap",
   "v": "Relazione energetica",
   "n": "Calcoli e verifiche nella relazione dell’art. 8, c. 1, del D.Lgs. 192/2005. Una copia va al GSE; la verifica è del Comune."
  },
  {
   "tag": "Da quando",
   "st": "no",
   "v": "Titoli richiesti dal 3 agosto 2026",
   "n": "Per i titoli richiesti prima vale il testo precedente dell’Allegato, non riportato qui."
  }
 ]
};
