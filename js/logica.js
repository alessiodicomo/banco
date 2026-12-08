// Logica di dominio di banco: funzioni pure, senza DOM, testate con node --test.

/** Stati dell'ordine cliente: da dove si può andare e che cosa succede alla merce. */
export const FLUSSO_ORDINE = {
  'Bozza':           { tono: 'neutro',       avanti: ['Confermato', 'Annullato'] },
  'Confermato':      { tono: 'informazione', avanti: ['In preparazione', 'Annullato'], impegna: true },
  'In preparazione': { tono: 'informazione', avanti: ['Pronto', 'Sospeso'], impegna: true },
  'Sospeso':         { tono: 'attenzione',   avanti: ['In preparazione', 'Annullato'], impegna: true },
  'Pronto':          { tono: 'informazione', avanti: ['Spedito'], impegna: true },
  'Spedito':         { tono: 'informazione', avanti: ['Consegnato'], scaricato: true },
  'Consegnato':      { tono: 'successo',     avanti: ['Fatturato'], scaricato: true },
  'Fatturato':       { tono: 'successo',     avanti: [], scaricato: true },
  'Annullato':       { tono: 'neutro',       avanti: [] },
};

export const CAUSALI = {
  'carico-fornitore':   { segno: +1, nome: 'Carico da fornitore' },
  'vendita':            { segno: -1, nome: 'Scarico per vendita' },
  'reso-cliente':       { segno: +1, nome: 'Reso da cliente' },
  'reso-fornitore':     { segno: -1, nome: 'Reso a fornitore' },
  'rettifica-piu':      { segno: +1, nome: 'Rettifica inventario (+)' },
  'rettifica-meno':     { segno: -1, nome: 'Rettifica inventario (−)' },
  'uso-interno':        { segno: -1, nome: 'Uso interno' },
};

/** La giacenza non si scrive: è la somma dei movimenti dell'articolo. */
export function giacenza(codice, movimenti) {
  return movimenti.filter(m => m.articolo === codice)
    .reduce((s, m) => s + CAUSALI[m.causale].segno * m.quantita, 0);
}

/** Quantità promessa ai clienti con ordini ancora da spedire. */
export function impegnato(codice, ordini) {
  return ordini.filter(o => FLUSSO_ORDINE[o.stato]?.impegna)
    .flatMap(o => o.righe).filter(r => r.articolo === codice)
    .reduce((s, r) => s + r.quantita, 0);
}

export function disponibile(codice, movimenti, ordini) {
  return giacenza(codice, movimenti) - impegnato(codice, ordini);
}

/** Articoli da riordinare: disponibile ≤ scorta minima. Quantità suggerita per tornare al doppio della scorta. */
export function daRiordinare(articoli, movimenti, ordini) {
  return articoli.map(a => {
    const disp = disponibile(a.codice, movimenti, ordini);
    return { ...a, disponibile: disp, suggerita: Math.max(a.scortaMin * 2 - disp, a.lotto || 1) };
  }).filter(a => a.disponibile <= a.scortaMin)
    .sort((x, y) => (x.disponibile - x.scortaMin) - (y.disponibile - y.scortaMin));
}

export function puoPassare(da, a) {
  return FLUSSO_ORDINE[da]?.avanti.includes(a) ?? false;
}

/**
 * Avanza un ordine. Quando l'ordine viene spedito, genera i movimenti di scarico.
 * Ritorna { ordine, movimenti } nuovi, senza modificare gli argomenti.
 */
export function avanza(ordine, nuovoStato, { oggi = new Date().toISOString().slice(0, 10), utente = 'banco' } = {}) {
  if (!puoPassare(ordine.stato, nuovoStato)) {
    throw new Error(`Un ordine «${ordine.stato}» non può passare a «${nuovoStato}»`);
  }
  const storia = [...(ordine.storia || []), { stato: nuovoStato, data: oggi, utente }];
  const aggiornato = { ...ordine, stato: nuovoStato, storia };
  const movimenti = nuovoStato === 'Spedito'
    ? ordine.righe.map(r => ({ data: oggi, articolo: r.articolo, causale: 'vendita', quantita: r.quantita, documento: ordine.numero, utente }))
    : [];
  return { ordine: aggiornato, movimenti };
}

const tondo = n => Math.round(n * 100) / 100;

/** Totali di un documento: imponibile e IVA per aliquota, totale. Sconto in percentuale per riga. */
export function totali(righe) {
  const perAliquota = {};
  for (const r of righe) {
    const netto = tondo(r.quantita * r.prezzo * (1 - (r.sconto || 0) / 100));
    const al = r.iva ?? 22;
    perAliquota[al] = perAliquota[al] || { imponibile: 0, iva: 0 };
    perAliquota[al].imponibile = tondo(perAliquota[al].imponibile + netto);
  }
  let imponibile = 0, iva = 0;
  for (const [al, v] of Object.entries(perAliquota)) {
    v.iva = tondo(v.imponibile * Number(al) / 100);
    imponibile = tondo(imponibile + v.imponibile);
    iva = tondo(iva + v.iva);
  }
  return { perAliquota, imponibile, iva, totale: tondo(imponibile + iva) };
}

/** Partita IVA italiana: 11 cifre con carattere di controllo (algoritmo di Luhn). */
export function partitaIvaValida(piva) {
  const s = String(piva).replace(/^IT/i, '').trim();
  if (!/^\d{11}$/.test(s) || /^0{11}$/.test(s)) return false;
  let somma = 0;
  for (let i = 0; i < 10; i++) {
    let c = Number(s[i]);
    if (i % 2 === 1) { c *= 2; if (c > 9) c -= 9; }
    somma += c;
  }
  return (10 - (somma % 10)) % 10 === Number(s[10]);
}

/** Ordini in ritardo: data promessa passata e merce non ancora spedita. */
export function inRitardo(ordini, oggi) {
  return ordini.filter(o => FLUSSO_ORDINE[o.stato]?.impegna && o.consegna < oggi);
}

/** CSV per Excel italiano: punto e virgola, virgola decimale, BOM. */
export function csv(colonne, righe) {
  const q = v => {
    const s = typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? '');
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '﻿' + [colonne.map(c => q(c.etichetta)), ...righe.map(r => colonne.map(c => q(r[c.campo])))]
    .map(r => r.join(';')).join('\r\n');
}

export function prossimoNumero(ordini, anno) {
  const n = ordini.filter(o => o.numero.startsWith(`OC-${anno}/`))
    .map(o => Number(o.numero.split('/')[1])).reduce((m, x) => Math.max(m, x), 0);
  return `OC-${anno}/${n + 1}`;
}
