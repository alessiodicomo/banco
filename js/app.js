// banco: interfaccia. Stato nel localStorage, viste disegnate da stringhe con testo sempre escapato.
import { FLUSSO_ORDINE, CAUSALI, giacenza, impegnato, disponibile, daRiordinare, avanza, totali, partitaIvaValida, inRitardo, csv, prossimoNumero } from './logica.js';
import { datiEsempio } from './dati.js';

const CHIAVE = 'banco-demo-v1';
const oggi = () => new Date().toISOString().slice(0, 10);
const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
const num = new Intl.NumberFormat('it-IT', { useGrouping: 'always', maximumFractionDigits: 2 });
const dataIt = d => new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);
const conta = (n, uno, tanti) => `${num.format(n)} ${n === 1 ? uno : tanti}`;
const creato = d => { const t = dataIt(d); return /^(1|8|11) /.test(t) ? `creato l'${t}` : `creato il ${t}`; };

let D = carica();
function carica() {
  try { const s = JSON.parse(localStorage.getItem(CHIAVE)); if (s?.versione === 1) return s; } catch { /* dati rovinati: si riparte */ }
  return datiEsempio(oggi());
}
function salva() { try { localStorage.setItem(CHIAVE, JSON.stringify(D)); } catch { /* navigazione privata: si lavora in memoria */ } }
function avvisa(testo) {
  const a = document.createElement('div'); a.className = 'avviso'; a.setAttribute('role', 'status'); a.textContent = testo;
  document.body.appendChild(a); setTimeout(() => a.remove(), 2600);
}
const articolo = c => D.articoli.find(a => a.codice === c);
const cliente = id => D.clienti.find(c => c.id === id);
const stato = s => `<span class="st ${FLUSSO_ORDINE[s]?.tono || 'neutro'}">${esc(s)}</span>`;
function scarica(nome, testo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([testo], { type: 'text/csv;charset=utf-8' }));
  a.download = `${nome}-${oggi()}.csv`; a.click();
}

// ---------- viste ----------
const VISTE = {
  oggi() {
    const daEvadere = D.ordini.filter(o => ['Confermato', 'In preparazione', 'Pronto'].includes(o.stato));
    const ritardo = inRitardo(D.ordini, oggi());
    const riordino = daRiordinare(D.articoli, D.movimenti, D.ordini);
    const valore = D.articoli.reduce((s, a) => s + giacenza(a.codice, D.movimenti) * a.costo, 0);
    const mese = oggi().slice(0, 7);
    const fatturato = D.ordini.filter(o => o.stato === 'Fatturato' && o.storia.at(-1).data.startsWith(mese)).reduce((s, o) => s + totali(o.righe).imponibile, 0);
    return `
      <div class="testata"><div><h1>Oggi, ${esc(new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()))}</h1>
      <p class="sotto">Che cosa c'è da fare adesso</p></div><div class="azioni"><a class="btn primario" href="#/ordini/nuovo">Nuovo ordine</a></div></div>
      <section class="kpi" aria-label="Numeri chiave">
        <a href="#/ordini?stato=da-evadere"><div class="e">Ordini da evadere</div><div class="v">${daEvadere.length}</div></a>
        <a href="#/ordini?stato=ritardo"><div class="e">In ritardo</div><div class="v ${ritardo.length ? 'male' : ''}">${ritardo.length}</div></a>
        <a href="#/riordino"><div class="e">Articoli da riordinare</div><div class="v ${riordino.length ? 'male' : ''}">${riordino.length}</div></a>
        <a href="#/articoli"><div class="e">Valore di magazzino (al costo)</div><div class="v">${euro.format(valore)}</div></a>
        <a href="#/ordini?stato=Fatturato"><div class="e">Fatturato del mese (imponibile)</div><div class="v">${euro.format(fatturato)}</div></a>
      </section>
      <div class="griglia-2">
        <section class="pannello"><h2>Ordini in ritardo</h2>${ritardo.length ? `<ul class="coda">${ritardo.map(o => `
          <li><div class="chi"><b>${esc(o.numero)}</b> · ${esc(cliente(o.cliente)?.nome)}<small>promesso il ${dataIt(o.consegna)} · ${esc(o.stato)}</small></div>
          <a class="btn" href="#/ordini/${encodeURIComponent(o.numero)}">Apri</a></li>`).join('')}</ul>` : '<p class="vuoto">Nessun ordine in ritardo.</p>'}</section>
        <section class="pannello"><h2>Da riordinare</h2>${riordino.length ? `<ul class="coda">${riordino.slice(0, 6).map(a => `
          <li><div class="chi"><b>${esc(a.descrizione)}</b><small>disponibili ${num.format(a.disponibile)} · scorta minima ${a.scortaMin} · ${esc(a.fornitore)}</small></div>
          <span class="st attenzione">ordina ${num.format(a.suggerita)}</span></li>`).join('')}</ul>
          <p><a href="#/riordino">Tutti gli articoli da riordinare</a></p>` : '<p class="vuoto">Scorte in ordine.</p>'}</section>
      </div>
      <p class="nota-demo">Demo con dati di fantasia: le modifiche restano solo in questo browser.</p>`;
  },

  ordini(q) {
    const filtro = q.get('stato') || '';
    const testo = (q.get('cerca') || '').toLowerCase();
    let elenco = D.ordini;
    if (filtro === 'da-evadere') elenco = elenco.filter(o => ['Confermato', 'In preparazione', 'Pronto'].includes(o.stato));
    else if (filtro === 'ritardo') elenco = inRitardo(elenco, oggi());
    else if (filtro) elenco = elenco.filter(o => o.stato === filtro);
    if (testo) elenco = elenco.filter(o => `${o.numero} ${cliente(o.cliente)?.nome}`.toLowerCase().includes(testo));
    elenco = [...elenco].sort((a, b) => b.numero.localeCompare(a.numero, 'it', { numeric: true }));
    const opzioni = [['', 'Tutti gli stati'], ['da-evadere', 'Da evadere'], ['ritardo', 'In ritardo'], ...Object.keys(FLUSSO_ORDINE).map(s => [s, s])];
    const rit = new Set(inRitardo(D.ordini, oggi()).map(o => o.numero));
    return `
      <div class="testata"><div><h1>Ordini clienti</h1></div><div class="azioni">
        <button class="btn" type="button" data-azione="esporta-ordini">Esporta CSV</button><a class="btn primario" href="#/ordini/nuovo">Nuovo ordine</a></div></div>
      <div class="barra" role="search">
        <input type="search" placeholder="Cerca" aria-label="Cerca per numero o cliente" value="${esc(q.get('cerca') || '')}" data-filtro="cerca">
        <select aria-label="Stato" data-filtro="stato">${opzioni.map(([v, t]) => `<option value="${esc(v)}" ${v === filtro ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
        <span class="conta">${conta(elenco.length, 'ordine', 'ordini')}</span></div>
      <div class="tabella"><table><thead><tr><th>Numero</th><th>Data</th><th>Cliente</th><th>Stato</th><th class="n">Righe</th><th class="n">Totale</th><th>Consegna promessa</th></tr></thead><tbody>
      ${elenco.map(o => `<tr class="cliccabile" data-vai="#/ordini/${encodeURIComponent(o.numero)}">
        <td><a href="#/ordini/${encodeURIComponent(o.numero)}">${esc(o.numero)}</a></td><td>${dataIt(o.data)}</td><td>${esc(cliente(o.cliente)?.nome)}</td>
        <td>${stato(o.stato)}</td><td class="n">${o.righe.length}</td><td class="n">${euro.format(totali(o.righe).totale)}</td>
        <td>${rit.has(o.numero) ? `<span class="ev">${dataIt(o.consegna)} · in ritardo</span>` : dataIt(o.consegna)}</td></tr>`).join('')
        || '<tr><td colspan="7" class="vuoto">Nessun ordine con questi criteri.</td></tr>'}
      </tbody></table></div>`;
  },

  ordine(numero) {
    const o = D.ordini.find(x => x.numero === numero);
    if (!o) return `<h1>Ordine non trovato</h1><p><a href="#/ordini">Torna agli ordini</a></p>`;
    const t = totali(o.righe), c = cliente(o.cliente);
    const prossimi = FLUSSO_ORDINE[o.stato].avanti;
    return `
      <div class="testata"><div><h1>${esc(o.numero)} ${stato(o.stato)}</h1><p class="sotto">${esc(c?.nome)} · ${creato(o.data)} · consegna promessa ${dataIt(o.consegna)}</p></div>
      <div class="azioni">${prossimi.map(s => `<button type="button" class="btn ${s === 'Annullato' ? '' : 'primario'}" data-azione="avanza" data-stato="${esc(s)}">${s === 'Annullato' ? 'Annulla ordine' : `Segna «${esc(s)}»`}</button>`).join('')}
        ${FLUSSO_ORDINE[o.stato].scaricato ? `<a class="btn" href="#/ordini/${encodeURIComponent(o.numero)}/ddt">DDT</a>` : ''}</div></div>
      <div class="tabella"><table><thead><tr><th>Articolo</th><th>Descrizione</th><th class="n">Quantità</th><th class="n">Disponibili</th><th class="n">Prezzo</th><th class="n">Sconto</th><th class="n">IVA</th><th class="n">Totale riga</th></tr></thead><tbody>
      ${o.righe.map(r => { const disp = disponibile(r.articolo, D.movimenti, D.ordini); const fuori = FLUSSO_ORDINE[o.stato].impegna && disp < 0;
        return `<tr><td>${esc(r.articolo)}</td><td>${esc(r.descrizione)}</td><td class="n">${num.format(r.quantita)}</td>
        <td class="n">${fuori ? `<span class="ev" title="Disponibile negativo: manca merce">${num.format(disp)}</span>` : num.format(disp)}</td><td class="n">${euro.format(r.prezzo)}</td>
        <td class="n">${r.sconto ? r.sconto + '%' : '—'}</td><td class="n">${r.iva}%</td><td class="n">${euro.format(r.quantita * r.prezzo * (1 - (r.sconto || 0) / 100))}</td></tr>`; }).join('')}
      </tbody></table></div>
      <div class="totali">${Object.entries(t.perAliquota).map(([al, v]) => `<div><span>Imponibile ${al}%</span><span>${euro.format(v.imponibile)}</span></div><div><span>IVA ${al}%</span><span>${euro.format(v.iva)}</span></div>`).join('')}
        <div class="tot"><span>Totale</span><span>${euro.format(t.totale)}</span></div></div>
      <div class="griglia-2" style="margin-top:16px">
        <section class="pannello"><h2>Cliente</h2><dl class="scheda"><dt>Ragione sociale</dt><dd>${esc(c?.nome)}</dd><dt>Città</dt><dd>${esc(c?.citta)}</dd>
          <dt>P.IVA</dt><dd>${esc(c?.piva)}</dd><dt>Codice SDI</dt><dd>${esc(c?.sdi)}</dd><dt>Pagamento</dt><dd>${esc(c?.pagamento)}</dd></dl></section>
        <section class="pannello"><h2>Storia</h2><ol class="storia">${o.storia.map(s => `<li><b>${esc(s.stato)}</b> · ${dataIt(s.data)} · ${esc(s.utente)}</li>`).join('')}</ol></section>
      </div>`;
  },

  nuovoOrdine() {
    const opz = D.articoli.map(a => `<option value="${esc(a.codice)}">${esc(a.codice)} · ${esc(a.descrizione)} (disp. ${num.format(disponibile(a.codice, D.movimenti, D.ordini))})</option>`).join('');
    const consegna = new Date(); consegna.setDate(consegna.getDate() + 7);
    return `
      <div class="testata"><div><h1>Nuovo ordine</h1><p class="sotto">Numero ${esc(prossimoNumero(D.ordini, oggi().slice(0, 4)))}</p></div></div>
      <form class="modulo" id="modulo-ordine" style="max-width:none" novalidate>
        <div class="griglia-2"><label>Cliente<select name="cliente" required>${D.clienti.map(c => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join('')}</select></label>
        <label>Consegna promessa<input type="date" name="consegna" required value="${consegna.toISOString().slice(0, 10)}" min="${oggi()}"></label></div>
        <div class="tabella righe-doc"><table><thead><tr><th style="width:50%">Articolo</th><th class="n">Quantità</th><th class="n">Sconto %</th><th></th></tr></thead>
        <tbody id="righe"></tbody></table></div>
        <template id="riga"><tr><td><select name="articolo">${opz}</select></td><td><input name="quantita" type="number" min="1" value="1" inputmode="numeric"></td>
          <td><input name="sconto" type="number" min="0" max="50" value="0" inputmode="numeric"></td><td><button type="button" class="btn" data-azione="togli-riga" aria-label="Togli riga">Togli</button></td></tr></template>
        <div><button type="button" class="btn" data-azione="aggiungi-riga">Aggiungi riga</button></div>
        <div class="totali" id="totali-nuovo"></div>
        <div class="azioni"><button type="submit" class="btn" name="come" value="Bozza">Salva come bozza</button><button type="submit" class="btn primario" name="come" value="Confermato">Conferma ordine</button></div>
      </form>`;
  },

  articoli(q) {
    const testo = (q.get('cerca') || '').toLowerCase(), cat = q.get('categoria') || '';
    const cats = [...new Set(D.articoli.map(a => a.categoria))].sort();
    const el = D.articoli.filter(a => (!cat || a.categoria === cat) && (!testo || `${a.codice} ${a.descrizione}`.toLowerCase().includes(testo)));
    return `
      <div class="testata"><div><h1>Articoli</h1><p class="sotto">La giacenza è calcolata dai movimenti; il disponibile toglie quanto promesso negli ordini aperti.</p></div>
        <div class="azioni"><button class="btn" type="button" data-azione="esporta-articoli">Esporta CSV</button></div></div>
      <div class="barra" role="search"><input type="search" placeholder="Cerca" aria-label="Cerca articolo" value="${esc(q.get('cerca') || '')}" data-filtro="cerca">
        <select aria-label="Categoria" data-filtro="categoria"><option value="">Tutte le categorie</option>${cats.map(c => `<option ${c === cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        <span class="conta">${conta(el.length, 'articolo', 'articoli')}</span></div>
      <div class="tabella"><table><thead><tr><th>Codice</th><th>Descrizione</th><th>Categoria</th><th class="n">Giacenza</th><th class="n">Impegnato</th><th class="n">Disponibile</th><th class="n">Scorta min.</th><th class="n">Prezzo</th></tr></thead><tbody>
      ${el.map(a => { const g = giacenza(a.codice, D.movimenti), i = impegnato(a.codice, D.ordini), d = g - i;
        return `<tr class="cliccabile" data-vai="#/articoli/${encodeURIComponent(a.codice)}"><td><a href="#/articoli/${encodeURIComponent(a.codice)}">${esc(a.codice)}</a></td><td>${esc(a.descrizione)}</td><td>${esc(a.categoria)}</td>
        <td class="n">${num.format(g)}</td><td class="n">${i ? num.format(i) : '—'}</td><td class="n">${d <= a.scortaMin ? `<span class="ev" title="Sotto scorta">${num.format(d)}</span>` : num.format(d)}</td>
        <td class="n">${a.scortaMin}</td><td class="n">${euro.format(a.prezzo)}</td></tr>`; }).join('') || '<tr><td colspan="8" class="vuoto">Nessun articolo trovato.</td></tr>'}
      </tbody></table></div>`;
  },

  articolo(codice) {
    const a = articolo(codice);
    if (!a) return `<h1>Articolo non trovato</h1><p><a href="#/articoli">Torna agli articoli</a></p>`;
    const mov = D.movimenti.filter(m => m.articolo === codice).slice().reverse();
    return `
      <div class="testata"><div><h1>${esc(a.descrizione)}</h1><p class="sotto">${esc(a.codice)} · ${esc(a.categoria)} · fornitore ${esc(a.fornitore)}</p></div></div>
      <section class="kpi"><a href="#/articoli/${encodeURIComponent(codice)}"><div class="e">Giacenza</div><div class="v">${num.format(giacenza(codice, D.movimenti))} ${esc(a.um)}</div></a>
        <a href="#/ordini?stato=da-evadere"><div class="e">Impegnato negli ordini</div><div class="v">${num.format(impegnato(codice, D.ordini))}</div></a>
        <a href="#/riordino"><div class="e">Disponibile · scorta minima ${a.scortaMin}</div><div class="v ${disponibile(codice, D.movimenti, D.ordini) <= a.scortaMin ? 'male' : ''}">${num.format(disponibile(codice, D.movimenti, D.ordini))}</div></a></section>
      <div class="griglia-2">
        <section class="pannello"><h2>Registra un movimento</h2>
          <form class="modulo" id="modulo-movimento" novalidate>
            <label>Causale<select name="causale">${Object.entries(CAUSALI).map(([k, c]) => `<option value="${k}">${esc(c.nome)}</option>`).join('')}</select></label>
            <label>Quantità (${esc(a.um)})<input name="quantita" type="number" min="1" required inputmode="numeric"><span class="errore" id="errore-q" hidden></span></label>
            <label>Documento <span class="aiuto">facoltativo: DDT, numero d'ordine, inventario</span><input name="documento"></label>
            <div><button class="btn primario" type="submit">Registra</button></div></form></section>
        <section class="pannello"><h2>Ultimi movimenti</h2><div class="tabella" style="max-height:320px"><table><thead><tr><th>Data</th><th>Causale</th><th class="n">Quantità</th><th>Documento</th></tr></thead><tbody>
          ${mov.slice(0, 30).map(m => `<tr><td>${dataIt(m.data)}</td><td>${esc(CAUSALI[m.causale].nome)}</td><td class="n">${CAUSALI[m.causale].segno > 0 ? '+' : '−'}${num.format(m.quantita)}</td><td>${esc(m.documento)}</td></tr>`).join('')}
        </tbody></table></div></section></div>`;
  },

  riordino() {
    const el = daRiordinare(D.articoli, D.movimenti, D.ordini);
    const per = {};
    for (const a of el) (per[a.fornitore] ||= []).push(a);
    return `
      <div class="testata"><div><h1>Da riordinare</h1><p class="sotto">Articoli con disponibile pari o sotto la scorta minima, raggruppati per fornitore. Quantità suggerita: fino al doppio della scorta, arrotondata al lotto.</p></div>
        <div class="azioni"><button class="btn" type="button" data-azione="esporta-riordino" ${el.length ? '' : 'disabled'}>Esporta proposta CSV</button></div></div>
      ${Object.entries(per).map(([f, art]) => `<section class="pannello" style="margin-bottom:12px"><h2>${esc(f)} · ${conta(art.length, 'articolo', 'articoli')} · ${euro.format(art.reduce((s, a) => s + a.suggerita * a.costo, 0))}</h2>
        <div class="tabella"><table><thead><tr><th>Codice</th><th>Descrizione</th><th class="n">Disponibile</th><th class="n">Scorta min.</th><th class="n">Da ordinare</th><th class="n">Costo</th></tr></thead><tbody>
        ${art.map(a => `<tr><td>${esc(a.codice)}</td><td>${esc(a.descrizione)}</td><td class="n"><span class="ev">${num.format(a.disponibile)}</span></td><td class="n">${a.scortaMin}</td><td class="n"><b>${num.format(a.suggerita)}</b></td><td class="n">${euro.format(a.suggerita * a.costo)}</td></tr>`).join('')}
        </tbody></table></div></section>`).join('') || '<p class="vuoto">Niente da riordinare: tutte le scorte sono sopra il minimo.</p>'}`;
  },

  movimenti(q) {
    const caus = q.get('causale') || '';
    const el = D.movimenti.filter(m => !caus || m.causale === caus).slice().reverse();
    return `
      <div class="testata"><div><h1>Movimenti di magazzino</h1><p class="sotto">Ogni variazione di giacenza, con causale e documento. Nessuna giacenza scritta a mano.</p></div>
        <div class="azioni"><button class="btn" type="button" data-azione="esporta-movimenti">Esporta CSV</button></div></div>
      <div class="barra"><select aria-label="Causale" data-filtro="causale"><option value="">Tutte le causali</option>${Object.entries(CAUSALI).map(([k, c]) => `<option value="${k}" ${k === caus ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select>
        <span class="conta">${conta(el.length, 'movimento', 'movimenti')}</span></div>
      <div class="tabella"><table><thead><tr><th>Data</th><th>Articolo</th><th>Causale</th><th class="n">Quantità</th><th>Documento</th><th>Utente</th></tr></thead><tbody>
      ${el.slice(0, 200).map(m => `<tr><td>${dataIt(m.data)}</td><td>${esc(m.articolo)} · ${esc(articolo(m.articolo)?.descrizione)}</td><td>${esc(CAUSALI[m.causale].nome)}</td>
        <td class="n">${CAUSALI[m.causale].segno > 0 ? '+' : '−'}${num.format(m.quantita)}</td><td>${esc(m.documento)}</td><td>${esc(m.utente)}</td></tr>`).join('')}
      </tbody></table></div>`;
  },

  clienti() {
    return `
      <div class="testata"><div><h1>Clienti</h1></div></div>
      <div class="griglia-2">
        <div class="tabella"><table><thead><tr><th>Ragione sociale</th><th>Città</th><th>P.IVA</th><th>SDI</th><th class="n">Ordini</th></tr></thead><tbody>
        ${D.clienti.map(c => `<tr><td>${esc(c.nome)}</td><td>${esc(c.citta)}</td><td>${esc(c.piva)}</td><td>${esc(c.sdi)}</td><td class="n">${D.ordini.filter(o => o.cliente === c.id).length}</td></tr>`).join('')}
        </tbody></table></div>
        <section class="pannello"><h2>Nuovo cliente</h2>
          <form class="modulo" id="modulo-cliente" novalidate>
            <label>Ragione sociale<input name="nome" required autocomplete="organization"></label>
            <label>Città<input name="citta" required autocomplete="address-level2"></label>
            <label>Partita IVA <span class="aiuto">11 cifre, si controlla il carattere finale</span><input name="piva" required inputmode="numeric" maxlength="13"><span class="errore" id="errore-piva" hidden></span></label>
            <label>Codice destinatario SDI <span class="aiuto">7 caratteri; 0000000 se il cliente usa la PEC</span><input name="sdi" maxlength="7" value="0000000"></label>
            <div><button class="btn primario" type="submit">Salva cliente</button></div></form></section></div>`;
  },

  ddt(numero) {
    const o = D.ordini.find(x => x.numero === numero); const c = o && cliente(o.cliente);
    if (!o) return '<h1>Ordine non trovato</h1>';
    const sped = o.storia.find(s => s.stato === 'Spedito')?.data || oggi();
    return `
      <div class="testata"><div><h1>Documento di trasporto</h1></div><div class="azioni"><a class="btn" href="#/ordini/${encodeURIComponent(numero)}">Torna all'ordine</a><button class="btn primario" type="button" onclick="print()">Stampa</button></div></div>
      <article class="ddt"><header><div><h1>${esc(D.azienda.nome)}</h1>${esc(D.azienda.sede)}<br>P.IVA ${esc(D.azienda.piva)}</div>
        <div class="riquadro"><b>DDT n. ${esc(numero.replace('OC', 'DDT'))}</b><br>del ${dataIt(sped)}<br>Rif. ordine ${esc(numero)}</div></header>
        <div class="griglia-2"><div class="riquadro"><b>Destinatario</b><br>${esc(c?.nome)}<br>${esc(c?.citta)}<br>P.IVA ${esc(c?.piva)}</div>
          <div class="riquadro"><b>Causale del trasporto</b>: vendita<br><b>Trasporto a cura</b>: mittente<br><b>Colli</b>: ${o.righe.length} · <b>Aspetto</b>: scatole</div></div>
        <table style="margin-top:16px"><thead><tr><th>Codice</th><th>Descrizione</th><th class="n">Quantità</th><th>U.M.</th></tr></thead><tbody>
        ${o.righe.map(r => `<tr><td>${esc(r.articolo)}</td><td>${esc(r.descrizione)}</td><td class="n">${num.format(r.quantita)}</td><td>${esc(articolo(r.articolo)?.um)}</td></tr>`).join('')}</tbody></table>
        <p style="margin-top:40px">Firma del vettore ______________________ &nbsp;&nbsp; Firma del destinatario ______________________</p>
        <p style="font-size:11px;color:#555">Documento di esempio generato da una demo con dati di fantasia.</p></article>`;
  },
};

// ---------- router ----------
function disegna() {
  const [percorso, query = ''] = location.hash.slice(1).split('?');
  const parti = (percorso || '/oggi').split('/').filter(Boolean).map(decodeURIComponent);
  const q = new URLSearchParams(query);
  let html;
  if (parti[0] === 'ordini' && parti[1] === 'nuovo') html = VISTE.nuovoOrdine();
  else if (parti[0] === 'ordini' && parti[2] === 'ddt') html = VISTE.ddt(parti[1]);
  else if (parti[0] === 'ordini' && parti[1]) html = VISTE.ordine(parti[1]);
  else if (parti[0] === 'articoli' && parti[1]) html = VISTE.articolo(parti[1]);
  else html = (VISTE[parti[0]] || VISTE.oggi)(q);
  const vista = $('#vista'); vista.innerHTML = html;
  document.querySelectorAll('#menu a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === `#/${parti[0] || 'oggi'}`));
  document.querySelectorAll('#menu a[aria-current]').forEach(a => a.setAttribute('aria-current', 'page'));
  const r = inRitardo(D.ordini, oggi()).length, s = daRiordinare(D.articoli, D.movimenti, D.ordini).length;
  Object.assign($('#conta-ritardo'), { hidden: !r, textContent: r }); Object.assign($('#conta-riordino'), { hidden: !s, textContent: s });
  $('#azienda').textContent = D.azienda.nome;
  if (parti[0] === 'ordini' && parti[1] === 'nuovo') prepara_nuovo();
  document.title = `${vista.querySelector('h1')?.textContent.trim() || 'banco'} · banco`;
}

function prepara_nuovo() {
  const corpo = $('#righe'), modello = $('#riga');
  const aggiungi = () => { corpo.appendChild(modello.content.cloneNode(true)); ricalcola(); };
  const righe = () => [...corpo.querySelectorAll('tr')].map(tr => {
    const a = articolo(tr.querySelector('[name=articolo]').value);
    return { articolo: a.codice, descrizione: a.descrizione, quantita: Math.max(1, Number(tr.querySelector('[name=quantita]').value) || 1), prezzo: a.prezzo, sconto: Math.min(50, Math.max(0, Number(tr.querySelector('[name=sconto]').value) || 0)), iva: a.iva };
  });
  const ricalcola = () => {
    const t = totali(righe());
    $('#totali-nuovo').innerHTML = `<div><span>Imponibile</span><span>${euro.format(t.imponibile)}</span></div><div><span>IVA</span><span>${euro.format(t.iva)}</span></div><div class="tot"><span>Totale</span><span>${euro.format(t.totale)}</span></div>`;
  };
  corpo.addEventListener('input', ricalcola);
  $('#modulo-ordine').addEventListener('click', e => {
    if (e.target.dataset.azione === 'aggiungi-riga') aggiungi();
    if (e.target.dataset.azione === 'togli-riga' && corpo.children.length > 1) { e.target.closest('tr').remove(); ricalcola(); }
  });
  $('#modulo-ordine').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target), come = e.submitter?.value || 'Bozza';
    const numero = prossimoNumero(D.ordini, oggi().slice(0, 4));
    const storia = [{ stato: 'Bozza', data: oggi(), utente: 'demo' }, ...(come === 'Confermato' ? [{ stato: 'Confermato', data: oggi(), utente: 'demo' }] : [])];
    D.ordini.push({ numero, data: oggi(), cliente: f.get('cliente'), stato: come, consegna: f.get('consegna'), righe: righe(), storia, note: '' });
    salva(); avvisa(`Ordine ${numero} salvato (${come.toLowerCase()})`); location.hash = `#/ordini/${encodeURIComponent(numero)}`;
  });
  aggiungi();
}

// ---------- azioni ----------
document.addEventListener('click', e => {
  const riga = e.target.closest('tr[data-vai]');
  if (riga && !e.target.closest('a,button')) { location.hash = riga.dataset.vai; return; }
  const b = e.target.closest('[data-azione]'); if (!b) return;
  const parti = location.hash.slice(1).split('?')[0].split('/').filter(Boolean).map(decodeURIComponent);
  switch (b.dataset.azione) {
    case 'avanza': {
      const i = D.ordini.findIndex(o => o.numero === parti[1]);
      const { ordine, movimenti } = avanza(D.ordini[i], b.dataset.stato, { oggi: oggi(), utente: 'demo' });
      D.ordini[i] = ordine; D.movimenti.push(...movimenti); salva(); disegna();
      avvisa(movimenti.length ? `Spedito: scaricati ${movimenti.length} articoli dal magazzino` : `Ordine segnato «${b.dataset.stato}»`);
      break;
    }
    case 'esporta-ordini': scarica('ordini', csv([{ campo: 'numero', etichetta: 'Numero' }, { campo: 'data', etichetta: 'Data' }, { campo: 'cliente', etichetta: 'Cliente' }, { campo: 'stato', etichetta: 'Stato' }, { campo: 'totale', etichetta: 'Totale' }],
      D.ordini.map(o => ({ ...o, cliente: cliente(o.cliente)?.nome, totale: totali(o.righe).totale })))); break;
    case 'esporta-articoli': scarica('articoli', csv([{ campo: 'codice', etichetta: 'Codice' }, { campo: 'descrizione', etichetta: 'Descrizione' }, { campo: 'giacenza', etichetta: 'Giacenza' }, { campo: 'disponibile', etichetta: 'Disponibile' }, { campo: 'prezzo', etichetta: 'Prezzo' }],
      D.articoli.map(a => ({ ...a, giacenza: giacenza(a.codice, D.movimenti), disponibile: disponibile(a.codice, D.movimenti, D.ordini) })))); break;
    case 'esporta-riordino': scarica('proposta-riordino', csv([{ campo: 'fornitore', etichetta: 'Fornitore' }, { campo: 'codice', etichetta: 'Codice' }, { campo: 'descrizione', etichetta: 'Descrizione' }, { campo: 'suggerita', etichetta: 'Quantità' }, { campo: 'costo', etichetta: 'Costo unitario' }],
      daRiordinare(D.articoli, D.movimenti, D.ordini))); break;
    case 'esporta-movimenti': scarica('movimenti', csv([{ campo: 'data', etichetta: 'Data' }, { campo: 'articolo', etichetta: 'Articolo' }, { campo: 'causale', etichetta: 'Causale' }, { campo: 'quantita', etichetta: 'Quantità' }, { campo: 'documento', etichetta: 'Documento' }], D.movimenti)); break;
  }
});

document.addEventListener('change', e => {
  const k = e.target.dataset.filtro; if (!k) return;
  const [p, query = ''] = location.hash.split('?'); const q = new URLSearchParams(query);
  e.target.value ? q.set(k, e.target.value) : q.delete(k);
  location.hash = `${p}?${q}`;
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('input[data-filtro]')) e.target.dispatchEvent(new Event('change', { bubbles: true }));
  if (e.key === '/' && !e.target.matches('input,select,textarea')) { e.preventDefault(); document.querySelector('input[type=search]')?.focus(); }
});

document.addEventListener('submit', e => {
  if (e.target.id === 'modulo-movimento') {
    e.preventDefault();
    const f = new FormData(e.target), q = Number(f.get('quantita')), codice = decodeURIComponent(location.hash.split('/')[2]);
    const err = $('#errore-q');
    const dopo = giacenza(codice, D.movimenti) + CAUSALI[f.get('causale')].segno * q;
    err.hidden = q > 0 && dopo >= 0;
    if (!(q > 0)) { err.textContent = 'Scrivi una quantità maggiore di zero.'; return; }
    if (dopo < 0) { err.textContent = `La giacenza andrebbe a ${num.format(dopo)}: controlla la quantità o registra prima il carico.`; return; }
    D.movimenti.push({ data: oggi(), articolo: codice, causale: f.get('causale'), quantita: q, documento: f.get('documento') || '—', utente: 'demo' });
    salva(); disegna(); avvisa('Movimento registrato');
  }
  if (e.target.id === 'modulo-cliente') {
    e.preventDefault();
    const f = new FormData(e.target), piva = String(f.get('piva')).replace(/\s/g, ''), err = $('#errore-piva');
    if (!f.get('nome') || !f.get('citta')) { avvisa('Ragione sociale e città sono obbligatorie'); return; }
    if (!partitaIvaValida(piva)) { err.hidden = false; err.textContent = 'Partita IVA non valida: servono 11 cifre e l\'ultima deve tornare con il controllo.'; return; }
    D.clienti.push({ id: `C${String(D.clienti.length + 1).padStart(3, '0')}`, nome: f.get('nome'), citta: f.get('citta'), piva: piva.replace(/^IT/i, ''), sdi: f.get('sdi') || '0000000', pagamento: 'Rimessa diretta' });
    salva(); disegna(); avvisa('Cliente salvato');
  }
});

$('#ripristina').addEventListener('click', () => { D = datiEsempio(oggi()); salva(); location.hash = '#/oggi'; disegna(); avvisa('Dati di esempio ripristinati'); });
window.addEventListener('hashchange', () => { disegna(); $('#vista').focus({ preventScroll: true }); });
disegna();
