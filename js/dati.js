// Dati di esempio di banco: una ferramenta di fantasia. Le date sono relative a «oggi», così la demo resta viva.
import { FLUSSO_ORDINE } from './logica.js';

function casuale(seme) { // mulberry32: stessa sequenza a ogni avvio
  return () => {
    seme |= 0; seme = seme + 0x6D2B79F5 | 0;
    let t = Math.imul(seme ^ seme >>> 15, 1 | seme);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function conControllo(dieci) { // completa 10 cifre con il carattere di controllo della P.IVA
  let s = 0;
  for (let i = 0; i < 10; i++) { let c = Number(dieci[i]); if (i % 2) { c *= 2; if (c > 9) c -= 9; } s += c; }
  return dieci + ((10 - s % 10) % 10);
}

const giorni = (oggi, n) => { const d = new Date(oggi); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

export const FORNITORI = ['Rossi Forniture', 'Bianchi & C.', 'Elettro Centro', 'IdroSud', 'Colorificio Nord'];

const ARTICOLI = [
  ['ART-1001', 'Viti autofilettanti 4x30 (conf. 200)', 'Ferramenta', 'Rossi Forniture', 4.2, 9.9, 20, 10],
  ['ART-1002', 'Tasselli nylon 8 mm (conf. 100)', 'Ferramenta', 'Rossi Forniture', 3.1, 7.5, 20, 10],
  ['ART-1003', 'Silicone neutro trasparente 280 ml', 'Edilizia', 'Colorificio Nord', 3.9, 8.2, 15, 12],
  ['ART-1004', 'Nastro americano 50 m', 'Consumo', 'Bianchi & C.', 4.6, 9.0, 10, 6],
  ['ART-1005', 'Guanti nitrile L (conf. 100)', 'Antinfortunistica', 'Bianchi & C.', 7.8, 14.9, 12, 10],
  ['ART-1006', 'Disco taglio inox 115 mm', 'Utensili', 'Rossi Forniture', 1.4, 3.5, 30, 25],
  ['ART-1007', 'Punta HSS 6 mm', 'Utensili', 'Rossi Forniture', 0.9, 2.4, 25, 10],
  ['ART-1008', 'Cavo FG16 3x2,5 (m)', 'Elettrico', 'Elettro Centro', 1.85, 3.9, 100, 50],
  ['ART-1009', 'Morsetti a leva 3 poli (conf. 50)', 'Elettrico', 'Elettro Centro', 11.5, 22.0, 6, 5],
  ['ART-1010', 'Raccordo ottone 1/2" F-F', 'Idraulica', 'IdroSud', 2.3, 5.2, 20, 10],
  ['ART-1011', 'Teflon 12 m', 'Idraulica', 'IdroSud', 0.6, 1.8, 40, 20],
  ['ART-1012', 'Valvola a sfera 3/4"', 'Idraulica', 'IdroSud', 6.4, 13.5, 8, 6],
  ['ART-1013', 'Pittura murale bianca 14 l', 'Vernici', 'Colorificio Nord', 24.0, 49.0, 6, 4],
  ['ART-1014', 'Rullo antigoccia 23 cm', 'Vernici', 'Colorificio Nord', 3.2, 7.9, 10, 10],
  ['ART-1015', 'Mascherina FFP2 (conf. 20)', 'Antinfortunistica', 'Bianchi & C.', 5.5, 11.0, 10, 10],
  ['ART-1016', 'Lampadina LED E27 9W', 'Elettrico', 'Elettro Centro', 1.6, 4.5, 30, 20],
  ['ART-1017', 'Prolunga 10 m 3 prese', 'Elettrico', 'Elettro Centro', 8.9, 18.0, 5, 4],
  ['ART-1018', 'Colla vinilica 1 kg', 'Edilizia', 'Colorificio Nord', 3.4, 6.9, 10, 6],
  ['ART-1019', 'Stucco in polvere 5 kg', 'Edilizia', 'Colorificio Nord', 5.1, 10.5, 8, 4],
  ['ART-1020', 'Chiave inglese 250 mm', 'Utensili', 'Rossi Forniture', 9.8, 19.9, 4, 2],
  ['ART-1021', 'Metro a nastro 5 m', 'Utensili', 'Rossi Forniture', 3.6, 7.9, 8, 6],
  ['ART-1022', 'Lucchetto ottone 40 mm', 'Ferramenta', 'Bianchi & C.', 4.9, 10.9, 6, 6],
  ['ART-1023', 'Tubo multistrato 16 mm (m)', 'Idraulica', 'IdroSud', 1.25, 2.9, 50, 50],
  ['ART-1024', 'Scarpe antinfortunistiche S3 n. 42', 'Antinfortunistica', 'Bianchi & C.', 31.0, 59.0, 2, 2],
];

const CLIENTI = [
  ['Edilnova srl', 'Pistoia'], ['Studio Tecnico Verdi', 'Prato'], ['Impianti Gialli snc', 'Quarrata'],
  ['Condominio Le Querce', 'Pistoia'], ['Bar Centrale', 'Montecatini Terme'], ['Agriturismo Il Poggio', 'Serravalle Pistoiese'],
  ['Officina Neri', 'Agliana'], ['Falegnameria Conti', 'Pescia'], ['Hotel Belvedere', 'Montecatini Terme'], ['Termoidraulica Galli', 'Prato'],
];

export function datiEsempio(oggi = new Date().toISOString().slice(0, 10)) {
  const r = casuale(2026);
  const scegli = a => a[Math.floor(r() * a.length)];

  const articoli = ARTICOLI.map(([codice, descrizione, categoria, fornitore, costo, prezzo, scortaMin, lotto]) =>
    ({ codice, descrizione, categoria, fornitore, costo, prezzo, scortaMin, lotto, iva: 22, um: descrizione.includes('(m)') ? 'm' : 'pz' }));

  const clienti = CLIENTI.map(([nome, citta], i) => ({
    id: `C${String(i + 1).padStart(3, '0')}`, nome, citta,
    piva: conControllo(String(1000000000 + Math.floor(r() * 8999999999)).slice(0, 10)),
    sdi: scegli(['M5UXCR1', 'KRRH6B9', 'T9K4ZHO', '0000000']), pagamento: scegli(['Rimessa diretta', 'Bonifico 30 gg', 'Bonifico 60 gg fm', 'Ri.Ba. 30 gg']),
  }));

  // carico iniziale 60 giorni fa, poi vendite al banco sparse; alcuni articoli finiscono sotto scorta di proposito
  const movimenti = [];
  const sottoScorta = new Set(['ART-1005', 'ART-1009', 'ART-1013', 'ART-1017', 'ART-1024']);
  for (const a of articoli) {
    const carico = a.scortaMin * (3 + Math.floor(r() * 3));
    movimenti.push({ data: giorni(oggi, -60), articolo: a.codice, causale: 'carico-fornitore', quantita: carico, documento: `DDT fornitore ${100 + movimenti.length}`, utente: 'magazzino' });
    let venduto = 0;
    const obiettivo = sottoScorta.has(a.codice) ? carico - Math.max(a.scortaMin - 1 - Math.floor(r() * a.scortaMin / 2), 0) : Math.floor(carico * (0.2 + r() * 0.4));
    while (venduto < obiettivo) {
      const q = Math.min(obiettivo - venduto, 1 + Math.floor(r() * Math.max(a.scortaMin / 3, 2)));
      venduto += q;
      movimenti.push({ data: giorni(oggi, -Math.floor(r() * 55) - 1), articolo: a.codice, causale: 'vendita', quantita: q, documento: 'Banco', utente: 'banco' });
    }
  }
  movimenti.push({ data: giorni(oggi, -7), articolo: 'ART-1011', causale: 'rettifica-meno', quantita: 3, documento: 'Inventario', utente: 'magazzino', nota: 'Confezioni rovinate' });

  const statiDemo = ['Bozza', 'Confermato', 'Confermato', 'In preparazione', 'Sospeso', 'Pronto', 'Spedito', 'Consegnato', 'Consegnato', 'Fatturato', 'Confermato', 'In preparazione', 'Annullato', 'Fatturato'];
  const percorso = s => { // stati attraversati per arrivare a s
    const ordine = ['Bozza', 'Confermato', 'In preparazione', 'Pronto', 'Spedito', 'Consegnato', 'Fatturato'];
    if (s === 'Sospeso') return ['Bozza', 'Confermato', 'In preparazione', 'Sospeso'];
    if (s === 'Annullato') return ['Bozza', 'Confermato', 'Annullato'];
    return ordine.slice(0, ordine.indexOf(s) + 1);
  };
  const anno = oggi.slice(0, 4);
  const ordini = statiDemo.map((stato, i) => {
    const creato = -20 + i;
    const righe = Array.from({ length: 1 + Math.floor(r() * 4) }, () => {
      const a = scegli(articoli.filter(x => !sottoScorta.has(x.codice) && x.scortaMin >= 8));
      return { articolo: a.codice, descrizione: a.descrizione, quantita: 1 + Math.floor(r() * Math.min(6, a.scortaMin / 3)), prezzo: a.prezzo, sconto: scegli([0, 0, 5, 10]), iva: 22 };
    });
    const storia = percorso(stato).map((s, k) => ({ stato: s, data: giorni(oggi, Math.min(creato + k * 2, 0)), utente: scegli(['Sara', 'Marco', 'banco']) }));
    return {
      numero: `OC-${anno}/${412 + i}`, data: giorni(oggi, creato), cliente: clienti[i % clienti.length].id, stato,
      consegna: giorni(oggi, i === 1 || i === 4 ? -3 : Math.max(creato + 12, 2 + i)), righe, storia, note: '',
    };
  });
  // gli ordini già spediti hanno scaricato la merce
  for (const o of ordini.filter(o => FLUSSO_ORDINE[o.stato].scaricato)) {
    const spedito = o.storia.find(s => s.stato === 'Spedito').data;
    for (const r2 of o.righe) movimenti.push({ data: spedito, articolo: r2.articolo, causale: 'vendita', quantita: r2.quantita, documento: o.numero, utente: 'magazzino' });
  }
  movimenti.sort((a, b) => a.data.localeCompare(b.data));
  return { versione: 1, azienda: { nome: 'Ferramenta Esempio', sede: 'Via Esempio 1, 51100 Pistoia (PT)', piva: conControllo('0123456789') }, articoli, clienti, movimenti, ordini };
}
