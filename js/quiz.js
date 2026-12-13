// Il quiz a quattro zampe: un Jack Russell sul prato fa da presentatore.
// Ogni risposta giusta = il cane corre a prendere una pallina da tennis e la riporta: sulla pallina c'è una lettera.
// Le palline, in fila, compongono la parola indizio. Risposta sbagliata = il cane inclina la testa; si riprova.
// Da tastiera si risponde con 1, 2, 3.
// API: creaQuizCane(contenitore, dati, { riduciMovimento, onRisolto }) -> { ferma() }

import { creaCane } from "./cane.js";

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}

export function creaQuizCane(contenitore, dati, { riduciMovimento = false, onRisolto } = {}) {
  const parola = String(dati.parola || "ROSSO").toUpperCase();
  const domande = (dati.domande || []).slice(0, parola.length);
  const timer = new Set();
  const dopo = (ms, fn) => { const t = setTimeout(() => { timer.delete(t); fn(); }, ms); timer.add(t); };
  let indice = 0, occupato = false, finito = false;

  const consegna = el("div", "consegna consegna--prato");
  consegna.append(el("p", "consegna__etichetta", "La tua missione"), el("p", "consegna__testo", dati.consegna || ""));

  const prato = el("div", "quiz__prato");
  const tela = el("canvas", "quiz__tela");
  tela.setAttribute("role", "img");
  tela.setAttribute("aria-label", dati.descrizione || "Un Jack Russell bianco con le macchie marroni, su un prato al sole.");
  prato.append(tela);

  const fila = el("ol", "quiz__palline");
  fila.setAttribute("aria-label", "Palline raccolte");
  const posti = [...parola].map(() => { const li = el("li", "quiz__pallina"); li.append(el("span")); fila.append(li); return li; });

  const scheda = el("section", "quiz__scheda");
  const contatore = el("p", "quiz__contatore");
  const domanda = el("h3", "quiz__domanda");
  domanda.tabIndex = -1;
  const risposte = el("div", "quiz__risposte");
  const esito = el("p", "quiz__esito");
  esito.setAttribute("aria-live", "polite");
  scheda.append(contatore, domanda, risposte, esito);

  contenitore.append(consegna, prato, fila, scheda);
  const cane = creaCane(tela, { riduciMovimento });

  function mostra() {
    const d = domande[indice];
    contatore.textContent = `Domanda ${indice + 1} di ${domande.length}`;
    domanda.textContent = d.domanda;
    risposte.textContent = "";
    d.risposte.forEach((r, i) => {
      const b = el("button", "quiz__risposta");
      b.type = "button";
      b.append(el("kbd", "", String(i + 1)), el("span", "", r));
      b.addEventListener("click", () => rispondi(i, b));
      risposte.append(b);
    });
    scheda.classList.remove("entra"); void scheda.offsetWidth; scheda.classList.add("entra");
  }

  function rispondi(i, b) {
    if (occupato || finito || b.disabled) return;
    const d = domande[indice];
    if (i !== d.giusta) {
      b.disabled = true; b.classList.add("sbagliata");
      esito.textContent = "Mmh… non è questa. Riprova.";
      cane.confuso();
      return;
    }
    occupato = true;
    b.classList.add("giusta");
    risposte.querySelectorAll("button").forEach((x) => (x.disabled = true));
    esito.textContent = "Giusto! Va a prenderla…";
    cane.riporta().then(() => {
      const posto = posti[indice];
      posto.firstChild.textContent = parola[indice];
      posto.classList.add("presa");
      posto.setAttribute("aria-label", `Pallina ${indice + 1}: ${parola[indice]}`);
      indice++;
      occupato = false;
      if (indice >= domande.length) return vittoria();
      esito.textContent = "";
      mostra();
    });
  }

  function vittoria() {
    finito = true;
    cane.festa();
    fila.classList.add("completa");
    scheda.classList.add("finita");
    contatore.textContent = "";
    domanda.textContent = dati.vintoTitolo || "Bravo!";
    risposte.textContent = "";
    esito.textContent = dati.vinto || "";
    dopo(riduciMovimento ? 0 : 900, () => onRisolto?.());
  }

  const suTasto = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !contenitore.isConnected) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 9) {
      const b = risposte.querySelectorAll("button")[n - 1];
      if (b) { e.preventDefault(); b.click(); }
    }
  };
  document.addEventListener("keydown", suTasto);

  if (domande.length) mostra();

  return {
    ferma() {
      document.removeEventListener("keydown", suTasto);
      timer.forEach(clearTimeout); timer.clear();
      cane.ferma();
    },
  };
}
