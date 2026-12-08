# banco

**Demo di un gestionale su misura per una piccola attività: magazzino, ordini clienti, riordino, clienti, DDT. Gira tutto nel browser, si prova in un clic.**

👉 **Provalo: [alessiodicomo.github.io/banco](https://alessiodicomo.github.io/banco/)** (dati di fantasia di una ferramenta; le modifiche restano solo nel tuo browser, «Ripristina la demo» riporta tutto all'inizio)

![La schermata «Oggi»: ordini da evadere, in ritardo, articoli da riordinare](assets/oggi.png)

[English below](#english)

## Che cosa fa

| Schermata | |
|---|---|
| **Oggi** | Coda di lavoro: ordini in ritardo, articoli da riordinare, numeri chiave che portano all'elenco filtrato |
| **Ordini clienti** | Elenco con ricerca e filtri; dettaglio con righe, sconti, IVA per aliquota, disponibilità di ogni articolo, storia; nuovo ordine con totali in tempo reale |
| **Articoli** | Giacenza, impegnato, disponibile e scorta minima; scheda con gli ultimi movimenti e registrazione di carichi, scarichi, resi e rettifiche |
| **Da riordinare** | Articoli sotto scorta raggruppati per fornitore, con quantità suggerita e valore; proposta esportabile |
| **Movimenti** | Ogni variazione di giacenza con causale, documento e utente |
| **Clienti** | Anagrafica con controllo del carattere finale della partita IVA e codice destinatario SDI |
| **DDT** | Documento di trasporto stampabile dagli ordini spediti |

Esportazioni CSV pronte per Excel italiano (punto e virgola, virgola decimale, accenti a posto).

![Dettaglio di un ordine confermato](assets/ordine.png)

## Le regole che lo tengono in piedi

Sono quelle che distinguono un gestionale da un foglio di calcolo, e sono tutte in [js/logica.js](js/logica.js), funzioni pure coperte da test:

- **La giacenza non si scrive: si calcola dai movimenti.** Ogni carico, scarico, reso o rettifica ha causale, documento e utente. Un movimento che porterebbe la giacenza sotto zero viene rifiutato con una spiegazione.
- **Disponibile = giacenza − impegnato.** Un ordine confermato impegna la merce subito; quando viene spedito genera da solo gli scarichi con il numero d'ordine come documento.
- **Gli stati dell'ordine seguono un flusso** (bozza → confermato → in preparazione → pronto → spedito → consegnato → fatturato, con sospeso e annullato) e non si saltano passaggi.
- **Totali con IVA per aliquota** e arrotondamenti al centesimo riga per riga.
- **Riordino** quando il disponibile scende alla scorta minima, con quantità suggerita per tornare al doppio della scorta, mai sotto il lotto del fornitore.

## Com'è fatto

HTML, CSS e JavaScript a moduli, **nessuna dipendenza e nessun passaggio di build**: si apre `index.html` da un qualsiasi server statico. Lo stato vive nel `localStorage`; i dati di esempio sono generati con date relative a oggi, così la demo resta sempre attuale.

```bash
python3 -m http.server 8000      # poi http://localhost:8000
npm test                         # test della logica con node --test, nessun pacchetto da installare
```

Nella versione per un cliente vero, la stessa logica sta su un server con database, utenti e permessi, e si collega a fatturazione elettronica, e-commerce e lettore di codici a barre. Questa demo serve a far vedere al titolare come lavorerà, prima di scrivere una riga di backend.

## Della stessa famiglia

- [cruscotto](https://github.com/alessiodicomo/cruscotto): la skill con cui si progettano interfacce come questa
- [previsioni-pmi](https://github.com/alessiodicomo/previsioni-pmi): previsione delle vendite e punto di riordino calcolato dall'errore
- [posta-smistata](https://github.com/alessiodicomo/posta-smistata): classificazione delle email in arrivo

## Licenza

MIT. Ferramenta, clienti e numeri sono di fantasia.

---

## English

**banco** ("counter") is a dependency-free, in-browser demo of a custom back-office for a small Italian business: inventory computed from stock movements, customer orders with a state machine that reserves stock and posts outbound movements on shipping, reorder suggestions grouped by supplier, VAT-number validation, printable delivery notes and Excel-friendly CSV exports. Try it at [alessiodicomo.github.io/banco](https://alessiodicomo.github.io/banco/). Domain logic lives in pure, tested functions in `js/logica.js`.
