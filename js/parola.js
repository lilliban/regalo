// La parola segreta: un gioco di parole di 5 lettere con 6 tentativi, in stile manifesto stampato.
// Il pagliaccio (senza naso) fa da presentatore. Dopo ogni tentativo le caselle si girano:
// giallo = lettera giusta al posto giusto, rosa = c'è ma altrove, nero = non c'è.
// Se i tentativi finiscono si ricomincia; il cuore si riempie solo quando la parola è indovinata.
// API: creaParola(contenitore, dati, { riduciMovimento, onRisolto }) -> { ferma() }

const RIGHE_TASTI = ["QWERTYUIOP", "ASDFGHJKL", "+ZXCVBNM-"];   // + = invio, - = cancella
const PRIORITA = { giusta: 3, presente: 2, assente: 1 };

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}

// confronto classico: prima le lettere al posto giusto, poi quelle presenti altrove (rispettando i doppioni)
function valuta(tentativo, segreta) {
  const esito = Array(segreta.length).fill("assente");
  const resto = {};
  for (let i = 0; i < segreta.length; i++) {
    if (tentativo[i] === segreta[i]) esito[i] = "giusta";
    else resto[segreta[i]] = (resto[segreta[i]] || 0) + 1;
  }
  for (let i = 0; i < segreta.length; i++) {
    if (esito[i] !== "giusta" && resto[tentativo[i]]) { esito[i] = "presente"; resto[tentativo[i]]--; }
  }
  return esito;
}


// Segni a pastello (originali): una freccia che indica dove dovrebbe esserci il naso, un punto di domanda e una scintilla.
const SEGNI = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">
  <path pathLength="1" d="M108 96 C 98 90, 82 86, 64 79" />
  <path pathLength="1" d="M71 74 L 62 78.5 L 70 84" />
  <path pathLength="1" d="M99 66 c 0 -5 8 -6 8 -1 c 0 4 -4 4 -4 8 M 103 78 l 0 .5" />
  <path pathLength="1" d="M88 38 l 7 -6 M 91 44 l 10 -2 M 86 33 l 2 -8" />
</svg>`;
const SCOPPIO = `<svg viewBox="-50 -50 100 100"><path d="M0-48 7-20 28-40 18-12 47-16 22 4 44 22 14 18 20 46 2 22-14 44-14 16-42 26-22 4-48-6-18-12-30-38-6-20Z"/></svg>`;

// Il titolo diventa una lettera anonima: ogni lettera è un ritaglio di giornale diverso.
function ritagliaTitolo(h) {
  if (!h || h.dataset.ritagliato) return;
  const testo = h.textContent;
  h.dataset.ritagliato = "1";
  h.setAttribute("aria-label", testo);
  h.textContent = "";
  let n = 0;
  testo.split(" ").forEach((parola, w) => {
    const p = el("span", "ritagli__parola"); p.setAttribute("aria-hidden", "true");
    for (const ch of parola) {
      const r = el("span", `ritaglio ritaglio--${(n * 5 + w * 3) % 6}`, ch);
      r.style.setProperty("--rot", `${((n * 37) % 9 - 4) * 1.1}deg`);
      r.style.setProperty("--su", `${((n * 23) % 5 - 2) * .02}em`);
      p.append(r); n++;
    }
    h.append(p);
  });
}

export function creaParola(contenitore, dati, { riduciMovimento = false, onRisolto } = {}) {
  const segreta = String(dati.parola || "BASCO").toUpperCase();
  const N = segreta.length;
  const MAX = dati.tentativi || 6;
  const GIRO = riduciMovimento ? 0 : 260;   // ms tra una casella e l'altra quando si girano
  const timer = new Set();
  const dopo = (ms, fn) => { const t = setTimeout(() => { timer.delete(t); fn(); }, ms); timer.add(t); };

  let riga = 0, scritto = "", bloccato = false, finito = false;

  // ---------- la consegna: un foglio strappato, fissato con due pezzi di nastro ----------
  const consegna = el("div", "consegna consegna--manifesto");
  const scoppio = el("span", "parola__scoppio"); scoppio.setAttribute("aria-hidden", "true");
  scoppio.innerHTML = SCOPPIO;
  consegna.append(el("span", "parola__nastro"), el("span", "parola__nastro parola__nastro--b"),
    el("p", "consegna__etichetta", "La tua missione"), el("p", "consegna__testo", dati.consegna || ""), scoppio);

  // ---------- il manifesto: pagliaccio + tabellone ----------
  const manifesto = el("div", "parola");
  const mirini = el("div", "parola__mirini");   // i segni di registro agli angoli, come su una stampa
  mirini.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 4; i++) mirini.append(el("i"));

  const lato = el("figure", "parola__ospite");
  const eco = el("div", "parola__eco"); eco.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 5; i++) eco.append(el("span", "", dati.eco || "SEGRETA"));
  const sorgente = dati.immagine || "assets/img/pagliaccio.webp";
  const alone = el("span", "parola__alone"); alone.setAttribute("aria-hidden", "true");
  alone.style.setProperty("--sagoma", `url("${new URL(sorgente, document.baseURI).href}")`);   // assoluto: nel CSS sarebbe relativo a css/
  const img = el("img", "parola__gatto");
  img.src = sorgente;
  img.alt = dati.descrizioneImmagine || "";
  img.decoding = "async";
  const segni = el("span", "parola__segni"); segni.setAttribute("aria-hidden", "true");
  segni.innerHTML = SEGNI;
  const fumetto = el("figcaption", "parola__fumetto");
  fumetto.append(el("span", "parola__fumetto-carta", dati.battuta || ""));
  lato.append(eco, alone, img, segni, fumetto);


  const gioco = el("div", "parola__gioco");
  const griglia = el("div", "parola__griglia");
  griglia.setAttribute("role", "group");
  griglia.setAttribute("aria-label", `Griglia: ${MAX} tentativi da ${N} lettere`);
  const righe = [];
  for (let r = 0; r < MAX; r++) {
    const rr = el("div", "parola__riga");
    const caselle = [];
    for (let i = 0; i < N; i++) {
      const c = el("span", "parola__casella");
      c.append(el("span", "parola__lettera"));
      rr.append(c); caselle.push(c);
    }
    griglia.append(rr); righe.push({ el: rr, caselle });
  }

  const legenda = el("ul", "parola__legenda");
  [["giusta", "al posto giusto"], ["presente", "c'è, ma altrove"], ["assente", "non c'è"]].forEach(([k, t]) => {
    const li = el("li"); li.append(el("i", `parola__campione parola__campione--${k}`), el("span", "", t)); legenda.append(li);
  });

  const tastiera = el("div", "parola__tasti");
  tastiera.setAttribute("aria-label", "Tastiera");
  const tasti = {};
  RIGHE_TASTI.forEach((fila) => {
    const f = el("div", "parola__fila");
    for (const k of fila) {
      const b = el("button", "parola__tasto");
      b.type = "button";
      if (k === "+") { b.textContent = "Invio"; b.classList.add("parola__tasto--largo"); b.dataset.k = "Enter"; }
      else if (k === "-") {
        b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9l-6-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m12 9 5 6m0-6-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
        b.setAttribute("aria-label", "Cancella"); b.classList.add("parola__tasto--largo"); b.dataset.k = "Backspace";
      } else { b.textContent = k; b.dataset.k = k; tasti[k] = b; }
      f.append(b);
    }
    tastiera.append(f);
  });

  const esito = el("p", "parola__esito");
  esito.setAttribute("aria-live", "polite");
  const ricomincia = el("button", "parola__ricomincia", "Ricomincia");
  ricomincia.type = "button";
  ricomincia.hidden = true;

  gioco.append(griglia, legenda, tastiera, esito, ricomincia);
  manifesto.append(mirini, lato, gioco);
  contenitore.append(consegna, manifesto);
  queueMicrotask(() => ritagliaTitolo(contenitore.closest(".velo__dentro")?.querySelector(".velo__titolo")));

  // ---------- logica ----------
  function aggiornaRiga() {
    righe[riga].caselle.forEach((c, i) => {
      const l = scritto[i] || "";
      c.firstChild.textContent = l;
      c.classList.toggle("piena", !!l);
    });
  }
  function scuoti(msg) {
    esito.textContent = msg;
    const r = righe[riga].el;
    r.classList.remove("scuoti"); void r.offsetWidth; r.classList.add("scuoti");
  }
  function premi(k) {
    if (bloccato || finito) return;
    if (k === "Enter") return invia();
    if (k === "Backspace") { scritto = scritto.slice(0, -1); aggiornaRiga(); return; }
    if (/^[A-Z]$/.test(k) && scritto.length < N) {
      scritto += k; aggiornaRiga();
      const c = righe[riga].caselle[scritto.length - 1];
      c.classList.remove("batti"); void c.offsetWidth; c.classList.add("batti");
      esito.textContent = "";
    }
  }
  function invia() {
    if (scritto.length < N) return scuoti(`Servono ${N} lettere.`);
    bloccato = true;
    const parola = scritto, r = righe[riga], valori = valuta(parola, segreta);
    lato.classList.remove("annuisce"); void lato.offsetWidth; lato.classList.add("annuisce");
    r.caselle.forEach((c, i) => dopo(i * GIRO, () => {
      c.classList.add("gira");
      dopo(GIRO ? 230 : 0, () => { c.style.setProperty("--rot", `${((riga * 7 + i * 13) % 5 - 2) * .9}deg`); c.classList.add(valori[i]); });   // il colore cambia a metà giro
    }));
    dopo((N - 1) * GIRO + (GIRO ? 520 : 0), () => {
      valori.forEach((v, i) => {
        const t = tasti[parola[i]];
        if (t && (PRIORITA[v] > (PRIORITA[t.dataset.stato] || 0))) { t.dataset.stato = v; t.classList.remove("giusta", "presente", "assente"); t.classList.add(v); }
      });
      const vinto = valori.every((v) => v === "giusta");
      riga++; scritto = ""; bloccato = false;
      if (vinto) return vittoria(r);
      if (riga >= MAX) return sconfitta();
      const quante = valori.filter((v) => v === "giusta").length;
      esito.textContent = `Tentativo ${riga} di ${MAX}: ${quante} ${quante === 1 ? "lettera giusta" : "lettere giuste"} al posto giusto.`;
    });
  }
  function vittoria(r) {
    finito = true;
    r.caselle.forEach((c, i) => dopo(i * (GIRO ? 90 : 0), () => c.classList.add("salta")));
    manifesto.classList.add("vinto");
    esito.textContent = dati.vinto || "Indovinata!";
    tastiera.querySelectorAll("button").forEach((b) => (b.disabled = true));
    dopo(GIRO ? 900 : 0, () => onRisolto?.());
  }
  function sconfitta() {
    finito = true;
    esito.textContent = dati.perso || "Tentativi finiti. Riprova da capo.";
    ricomincia.hidden = false;
    ricomincia.focus({ preventScroll: true });
  }
  ricomincia.addEventListener("click", () => {
    riga = 0; scritto = ""; finito = false;
    righe.forEach(({ caselle }) => caselle.forEach((c) => { c.className = "parola__casella"; c.style.removeProperty("--rot"); c.firstChild.textContent = ""; }));
    Object.values(tasti).forEach((t) => { t.className = "parola__tasto"; delete t.dataset.stato; });
    ricomincia.hidden = true; esito.textContent = "";
  });

  tastiera.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-k]");
    if (b) { premi(b.dataset.k); }
  });
  const suTasto = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !contenitore.isConnected) return;
    // Invio su un tasto del gioco o su "Ricomincia": lo gestisce il pulsante stesso.
    // Su qualunque altro elemento (es. "Chiudi", che ha il focus all'apertura) Invio invia la parola e non lo attiva.
    if (e.key === "Enter" && document.activeElement?.closest?.(".parola__tasti, .parola__ricomincia")) return;
    const k = e.key === "Enter" || e.key === "Backspace" ? e.key : e.key.length === 1 ? e.key.toUpperCase() : "";
    if (k === "Enter" || k === "Backspace" || /^[A-Z]$/.test(k)) { e.preventDefault(); premi(k); }
  };
  document.addEventListener("keydown", suTasto);

  return {
    ferma() {
      document.removeEventListener("keydown", suTasto);
      timer.forEach(clearTimeout); timer.clear();
    },
  };
}
