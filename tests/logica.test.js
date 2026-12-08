import { test } from 'node:test';
import assert from 'node:assert/strict';
import { giacenza, impegnato, disponibile, daRiordinare, avanza, puoPassare, totali, partitaIvaValida, inRitardo, csv, prossimoNumero } from '../js/logica.js';
import { datiEsempio } from '../js/dati.js';

const mov = [
  { articolo: 'A', causale: 'carico-fornitore', quantita: 50 },
  { articolo: 'A', causale: 'vendita', quantita: 12 },
  { articolo: 'A', causale: 'rettifica-meno', quantita: 3 },
  { articolo: 'B', causale: 'carico-fornitore', quantita: 5 },
];
const ord = [
  { numero: 'OC-2026/1', stato: 'Confermato', consegna: '2026-12-01', righe: [{ articolo: 'A', quantita: 10 }] },
  { numero: 'OC-2026/2', stato: 'Spedito', consegna: '2026-12-01', righe: [{ articolo: 'A', quantita: 99 }] },
  { numero: 'OC-2026/3', stato: 'Bozza', consegna: '2026-12-20', righe: [{ articolo: 'B', quantita: 4 }] },
];

test('la giacenza è la somma dei movimenti', () => {
  assert.equal(giacenza('A', mov), 35);
  assert.equal(giacenza('Z', mov), 0);
});

test('impegnato conta solo gli ordini confermati e non spediti', () => {
  assert.equal(impegnato('A', ord), 10);
  assert.equal(impegnato('B', ord), 0); // la bozza non impegna
  assert.equal(disponibile('A', mov, ord), 25);
});

test('da riordinare: disponibile sotto scorta, ordinati per urgenza', () => {
  const art = [{ codice: 'A', scortaMin: 30 }, { codice: 'B', scortaMin: 12 }];
  const r = daRiordinare(art, mov, ord);
  assert.deepEqual(r.map(x => x.codice), ['B', 'A']);
  assert.equal(r[0].suggerita, 19);
});

test('il flusso dell\'ordine rifiuta i salti e scarica la merce alla spedizione', () => {
  assert.equal(puoPassare('Bozza', 'Spedito'), false);
  assert.throws(() => avanza(ord[0], 'Fatturato'));
  const pronto = { ...ord[0], stato: 'Pronto' };
  const { ordine, movimenti } = avanza(pronto, 'Spedito', { oggi: '2026-12-08' });
  assert.equal(ordine.stato, 'Spedito');
  assert.equal(ordine.storia.at(-1).data, '2026-12-08');
  assert.deepEqual(movimenti.map(m => [m.articolo, m.causale, m.quantita, m.documento]), [['A', 'vendita', 10, 'OC-2026/1']]);
  assert.equal(pronto.stato, 'Pronto'); // nessuna modifica all'originale
});

test('totali con sconti e aliquote diverse', () => {
  const t = totali([
    { quantita: 3, prezzo: 10, sconto: 10, iva: 22 },
    { quantita: 1, prezzo: 100, iva: 10 },
  ]);
  assert.equal(t.perAliquota[22].imponibile, 27);
  assert.equal(t.perAliquota[22].iva, 5.94);
  assert.equal(t.imponibile, 127);
  assert.equal(t.iva, 15.94);
  assert.equal(t.totale, 142.94);
});

test('partita IVA: carattere di controllo', () => {
  assert.equal(partitaIvaValida('12345678903'), true);
  assert.equal(partitaIvaValida('IT12345678903'), true);
  assert.equal(partitaIvaValida('12345678901'), false);
  assert.equal(partitaIvaValida('1234567890'), false);
  assert.equal(partitaIvaValida('00000000000'), false);
});

test('in ritardo e numerazione', () => {
  assert.deepEqual(inRitardo(ord, '2026-12-08').map(o => o.numero), ['OC-2026/1']);
  assert.equal(prossimoNumero(ord, 2026), 'OC-2026/4');
});

test('CSV per Excel italiano', () => {
  const s = csv([{ campo: 'n', etichetta: 'Nome' }, { campo: 'p', etichetta: 'Prezzo' }], [{ n: 'Viti; 4x30', p: 3.5 }]);
  assert.ok(s.startsWith('﻿Nome;Prezzo'));
  assert.ok(s.includes('"Viti; 4x30";3,5'));
});

test('i dati di esempio sono coerenti', () => {
  const d = datiEsempio('2026-12-08');
  const codici = new Set(d.articoli.map(a => a.codice));
  for (const m of d.movimenti) assert.ok(codici.has(m.articolo), m.articolo);
  for (const o of d.ordini) for (const r of o.righe) assert.ok(codici.has(r.articolo), r.articolo);
  for (const a of d.articoli) assert.ok(giacenza(a.codice, d.movimenti) >= 0, `${a.codice} in negativo`);
  for (const c of d.clienti) assert.ok(partitaIvaValida(c.piva), `${c.nome}: P.IVA non valida`);
  assert.ok(daRiordinare(d.articoli, d.movimenti, d.ordini).length >= 3, 'servono articoli da riordinare per la demo');
  assert.ok(inRitardo(d.ordini, '2026-12-08').length >= 1, 'serve almeno un ordine in ritardo');
});
