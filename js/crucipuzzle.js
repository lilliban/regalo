// Il crucipuzzle: si trascina (o si tocca la prima e l'ultima lettera) per segnare una parola.
// Quando sono tutte trovate, le lettere avanzate si accendono una dopo l'altra e compongono la frase nascosta.
// API: creaCrucipuzzle(contenitore, dati, { riduciMovimento, onRisolto }) -> { ferma() }

import { creaLaghetto } from "./laghetto.js";

const NS = "http://www.w3.org/2000/svg";
const DIREZIONI = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
const COLORI = ["#c9a24b", "#7a3fd1", "#b8566b", "#4f8a7c", "#d08a3c", "#5b6fb8", "#9a6fd0", "#7f9a4c"];

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}

export function creaCrucipuzzle(contenitore, dati, { riduciMovimento = false, onRisolto } = {}) {
  const righe = (dati.griglia || []).map((r) => r.toUpperCase());
  const R = righe.length, C = righe[0]?.length || 0;
  const lettera = (r, c) => righe[r]?.[c];
  const timer = new Set();

  // dove sta ogni parola nella griglia (la cerca da sola, in tutte le direzioni)
  const parole = (dati.parole || []).map((p) => p.toUpperCase()).map((p) => {
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of DIREZIONI) {
      let ok = true;
      for (let i = 0; i < p.length && ok; i++) ok = lettera(r + dr * i, c + dc * i) === p[i];
      if (ok) return { parola: p, r, c, dr, dc, celle: [...p].map((_, i) => `${r + dr * i},${c + dc * i}`), trovata: false };
    }
    console.warn("Parola non trovata nella griglia:", p);
    return null;
  }).filter(Boolean);

  // ---------- struttura ----------
  const consegna = el("p", "cruci__consegna", dati.consegna || "");
  // lo sfondo: un laghetto con i pesci, dietro a tutto
  const acqua = el("canvas", "cruci__laghetto");
  acqua.setAttribute("aria-hidden", "true");
  (contenitore.closest(".velo") || document.getElementById("velo"))?.prepend(acqua);
  const laghetto = creaLaghetto(acqua, { riduciMovimento });

  const tavolo = el("div", "cruci");
  const foglio = el("div", "cruci__foglio");
  const griglia = el("div", "cruci__griglia");
  griglia.style.setProperty("--colonne", C);
  griglia.setAttribute("role", "grid");
  griglia.setAttribute("aria-label", "Griglia del crucipuzzle");
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${C} ${R}`);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("class", "cruci__segni");
  svg.setAttribute("aria-hidden", "true");
  const celle = new Map();
  for (let r = 0; r < R; r++) {
    const riga = el("div", "cruci__riga");
    riga.setAttribute("role", "row");
    for (let c = 0; c < C; c++) {
      const b = el("button", "cruci__cella", lettera(r, c));
      b.type = "button";
      b.dataset.r = r; b.dataset.c = c;
      b.setAttribute("role", "gridcell");
      b.setAttribute("aria-label", `${lettera(r, c)}, riga ${r + 1}, colonna ${c + 1}`);
      celle.set(`${r},${c}`, b);
      riga.append(b);
    }
    griglia.append(riga);
  }
  foglio.append(svg, griglia);

  const lato = el("div", "cruci__lato");
  const conto = el("p", "cruci__conto");
  const elenco = el("ul", "cruci__parole");
  const voci = new Map();
  [...parole].sort((a, b) => a.parola.localeCompare(b.parola)).forEach((p) => {
    const li = el("li", "cruci__parola", p.parola);
    voci.set(p.parola, li);
    elenco.append(li);
  });
  lato.append(conto, elenco);
  tavolo.append(foglio, lato);

  const rivelazione = el("div", "cruci__rivelazione");
  rivelazione.setAttribute("role", "status");
  contenitore.append(consegna, tavolo, rivelazione);

  const trovate = () => parole.filter((p) => p.trovata).length;
  const aggiornaConto = () => { conto.textContent = `${trovate()} di ${parole.length} parole trovate`; };
  aggiornaConto();

  // ---------- disegno delle selezioni ----------
  function linea(r1, c1, r2, c2, classe, colore) {
    const l = document.createElementNS(NS, "line");
    l.setAttribute("x1", c1 + 0.5); l.setAttribute("y1", r1 + 0.5);
    l.setAttribute("x2", c2 + 0.5); l.setAttribute("y2", r2 + 0.5);
    l.setAttribute("class", classe);
    if (colore) l.style.stroke = colore;
    svg.append(l);
    return l;
  }
  let traccia = null;   // la selezione in corso

  // ---------- interazione: trascinare, oppure toccare inizio e fine ----------
  let inizio = null, fine = null, trascina = false, primoTocco = null;
  const cellaDa = (e) => {
    const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".cruci__cella");
    return t && griglia.contains(t) ? { r: +t.dataset.r, c: +t.dataset.c } : null;
  };
  // allinea la fine a una delle 8 direzioni
  function allinea(a, b) {
    const dr = b.r - a.r, dc = b.c - a.c;
    if (!dr && !dc) return { ...a };
    const ang = Math.atan2(dr, dc), passo = Math.round(ang / (Math.PI / 4));
    const vr = Math.round(Math.sin(passo * Math.PI / 4)), vc = Math.round(Math.cos(passo * Math.PI / 4));
    let n = Math.max(Math.abs(dr), Math.abs(dc));
    while (n > 0 && !lettera(a.r + vr * n, a.c + vc * n)) n--;
    return { r: a.r + vr * n, c: a.c + vc * n };
  }
  function mostraTraccia() {
    traccia?.remove();
    if (inizio && fine) traccia = linea(inizio.r, inizio.c, fine.r, fine.c, "cruci__traccia");
  }
  function verifica(a, b) {
    const k1 = `${a.r},${a.c}`, k2 = `${b.r},${b.c}`;
    const p = parole.find((p) => !p.trovata && ((p.celle[0] === k1 && p.celle.at(-1) === k2) || (p.celle[0] === k2 && p.celle.at(-1) === k1)));
    traccia?.remove(); traccia = null;
    celle.forEach((x) => x.classList.remove("scelta"));
    if (!p) {
      if (k1 !== k2) { griglia.classList.remove("no"); void griglia.offsetWidth; griglia.classList.add("no"); }
      return;
    }
    p.trovata = true;
    const colore = COLORI[(trovate() - 1) % COLORI.length];
    const [r2, c2] = p.celle.at(-1).split(",").map(Number);
    linea(p.r, p.c, r2, c2, "cruci__segno", colore);
    p.celle.forEach((k) => celle.get(k).classList.add("presa"));
    const voce = voci.get(p.parola);
    voce.classList.add("trovata");
    voce.style.setProperty("--colore", colore);
    aggiornaConto();
    if (trovate() === parole.length) fine_partita();
  }

  griglia.addEventListener("pointerdown", (e) => {
    const c = cellaDa(e);
    if (!c || finito) return;
    e.preventDefault();
    griglia.setPointerCapture?.(e.pointerId);
    trascina = true;
    if (primoTocco) { inizio = primoTocco; fine = allinea(primoTocco, c); }
    else { inizio = c; fine = c; }
    mostraTraccia();
  });
  griglia.addEventListener("pointermove", (e) => {
    if (!trascina || !inizio) return;
    const c = cellaDa(e);
    if (!c) return;
    const nuovo = allinea(inizio, c);
    if (nuovo.r !== fine.r || nuovo.c !== fine.c) { fine = nuovo; mostraTraccia(); }
  });
  const rilascia = () => {
    if (!trascina) return;
    trascina = false;
    if (inizio.r === fine.r && inizio.c === fine.c && !primoTocco) {
      // un tocco solo: è l'inizio, la fine arriverà col prossimo tocco
      primoTocco = inizio;
      celle.get(`${inizio.r},${inizio.c}`).classList.add("scelta");
      return;
    }
    const a = inizio, b = fine;
    primoTocco = null; inizio = fine = null;
    verifica(a, b);
  };
  griglia.addEventListener("pointerup", rilascia);
  griglia.addEventListener("pointercancel", () => { trascina = false; traccia?.remove(); traccia = null; });
  // da tastiera: Invio sulla prima lettera, poi Invio sull'ultima
  griglia.addEventListener("keydown", (e) => {
    const t = e.target.closest?.(".cruci__cella");
    if (!t || finito) return;
    const r = +t.dataset.r, c = +t.dataset.c;
    const sposta = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (sposta) { e.preventDefault(); celle.get(`${r + sposta[0]},${c + sposta[1]}`)?.focus(); return; }
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!primoTocco) { primoTocco = { r, c }; t.classList.add("scelta"); return; }
    const a = primoTocco; primoTocco = null;
    verifica(a, allinea(a, { r, c }));
  });

  // ---------- fine: le lettere avanzate si accendono e compongono la frase ----------
  let finito = false;
  function fine_partita() {
    finito = true;
    tavolo.classList.add("finito");
    const avanzi = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (!celle.get(`${r},${c}`).classList.contains("presa")) avanzi.push(celle.get(`${r},${c}`));
    const frase = (dati.frase || avanzi.map((x) => x.textContent).join("")).toUpperCase();
    const passo = riduciMovimento ? 0 : 110;
    avanzi.forEach((x, i) => {
      const id = setTimeout(() => x.classList.add("avanzo"), 500 + i * passo);
      timer.add(id);
    });
    rivelazione.append(el("p", "cruci__rivelazione-nota", "Le lettere rimaste dicono:"));
    const scritta = el("p", "cruci__frase");
    scritta.setAttribute("aria-label", frase);
    let n = 0;
    frase.split(" ").forEach((parola, k) => {
      if (k) scritta.append(" ");
      const gruppo = el("span", "cruci__parolona");   // una parola intera non va mai a capo
      gruppo.setAttribute("aria-hidden", "true");
      [...parola].forEach((ch) => { const s = el("span", "", ch); s.style.setProperty("--i", n++); gruppo.append(s); });
      scritta.append(gruppo);
    });
    rivelazione.append(scritta);
    if (dati.dopo) rivelazione.append(el("p", "cruci__dopo", dati.dopo));
    const tempo = riduciMovimento ? 0 : 500 + avanzi.length * passo + 300;
    const id = setTimeout(() => {
      rivelazione.classList.add("visibile");
      if (!riduciMovimento) rivelazione.scrollIntoView({ behavior: "smooth", block: "center" });
      onRisolto?.();
    }, tempo);
    timer.add(id);
  }

  return { ferma() { timer.forEach(clearTimeout); timer.clear(); laghetto.ferma(); acqua.remove(); } };
}
