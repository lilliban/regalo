import { creaScena, webglDisponibile } from "./scena.js";
import { creaCoriandoli } from "./coriandoli.js";
import { creaFiori } from "./fiori.js";
import { creaPretzel } from "./pretzel.js";
import { creaTabelloni } from "./tabelloni.js";
import { creaCrucipuzzle } from "./crucipuzzle.js";
import { creaParola } from "./parola.js";
import { creaQuizCane } from "./quiz.js";
import { creaLabirinto } from "./labirinto.js";
import { creaBuio } from "./buio.js";
import { creaStagno } from "./stagno.js";
import { creaCartella } from "./cartella.js";
import { creaDate } from "./date.js";
import { creaBolle } from "./bolle.js";
import { creaSola } from "./sola.js";
import { creaCanzoni } from "./canzoni.js";
// i colori del pacco: in content.json, "meta": { "pacco": "nero" } oppure "viola"
const PACCHI = {
  nero: {
    scatola: { colore: "#1d1c1b", ruvido: 0.34, metallo: 0.08 },
    fiocco: { colore: "#ffc824", ruvido: 0.28, metallo: 0.2 },
    interno: { colore: "#e9dcc4" },
  },
  viola: {
    scatola: { colore: "#4a1a8c", ruvido: 0.5 },
    fiocco: { colore: "#2e8a56", ruvido: 0.38 },
    interno: { colore: "#d9c9f0" },
  },
};
const DISEGNI = { fiori: creaFiori, pretzel: creaPretzel };

const $ = (s) => document.querySelector(s);
const riduciMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ridotto = matchMedia("(max-width: 760px), (pointer: coarse)").matches || (navigator.hardwareConcurrency || 8) <= 4;

// ---------- contenuti ----------
async function caricaContenuti() {
  try {
    const r = await fetch("content.json", { cache: "no-cache" });
    if (!r.ok) throw new Error(r.status);
    return await r.json();
  } catch (e) {
    console.warn("content.json non caricato, uso i testi di riserva", e);
    return { meta: { lui: "giocatore 2" }, intro: {}, attivita: [] };
  }
}

// ---------- date (fuso di Roma). ?preview apre tutto, ?oggi=AAAA-MM-GG simula un giorno ----------
const parametri = new URLSearchParams(location.search);
const anteprima = parametri.has("preview");
const oggi = /^\d{4}-\d{2}-\d{2}$/.test(parametri.get("oggi") || "")
  ? parametri.get("oggi")
  : new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const chiusa = (c) => !anteprima && !!c.sbloccaIl && oggi < c.sbloccaIl;
const giorno = (iso, mese = "long") => new Intl.DateTimeFormat("it-IT", { day: "numeric", month: mese, timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

// ---------- progressi (salvati sul dispositivo) ----------
const CHIAVE = "regalo.progressi.v2";
if (parametri.has("ricomincia")) { try { localStorage.removeItem(CHIAVE); } catch { /* niente da cancellare */ } }
function leggiProgressi() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(CHIAVE)); } catch { /* si riparte da zero */ }
  return { aperte: {}, assegnati: {}, ...(p || {}) };
}
function salvaProgressi(p) {
  try { localStorage.setItem(CHIAVE, JSON.stringify(p)); } catch { /* navigazione privata: si ricomincia la prossima volta */ }
}

function cuoreSvg(stato) {
  const id = "m" + Math.random().toString(36).slice(2, 7);
  const riempi = stato >= 1 ? "var(--cuore)" : stato > 0 ? `url(#${id})` : "none";
  return `<svg viewBox="0 0 20 18" aria-hidden="true">
    <defs><linearGradient id="${id}"><stop offset=".5" stop-color="#c8202f"/><stop offset=".5" stop-color="transparent"/></linearGradient></defs>
    <path d="M10 17S1 11.3 1 5.6A4.6 4.6 0 0 1 10 3.4a4.6 4.6 0 0 1 9 2.2C19 11.3 10 17 10 17z" fill="${riempi}" stroke="currentColor" stroke-width="1.4"/></svg>`;
}

// ---------- avvio ----------
const contenuti = await caricaContenuti();
const meta = contenuti.meta || {};
const intro = contenuti.intro || {};
(intro.frasi || []).forEach((f, i) => { const el = $(`#frase-${i + 1}`); if (el) el.textContent = f; });
if (intro.scorri) $("#t-scorri").textContent = intro.scorri;
if (intro.caricamento) $("#testo-caricamento").textContent = intro.caricamento;
if (intro.aiutoCuori) $("#aiuto-cuori").textContent = intro.aiutoCuori;
if (intro.aiutoLati) $("#aiuto-lati").textContent = intro.aiutoLati;

const attivita = (contenuti.attivita || []).slice(0, 20);   // le ghirlande si allungano: una ne regge 4 al massimo
const forme = (contenuti.forme || []).slice(0, attivita.length);
while (forme.length < attivita.length) forme.push(["cuore", "stella", "luna"][forme.length % 3]);
const facce = (contenuti.facce || []).slice(0, 4);
while (facce.length < 4) facce.push({ titolo: `Lato ${facce.length + 1}`, testo: "" });

const progressi = leggiProgressi();
const totaleCuori = contenuti.vite?.totale || attivita.length || 12;
function disegnaCuori() {
  const fatti = Math.min(totaleCuori, attivita.filter((c) => progressi.aperte[c.id]).reduce((s, c) => s + (c.cuori ?? 1), 0));
  $("#cuori").innerHTML = Array.from({ length: totaleCuori }, (_, i) => cuoreSvg(Math.max(0, Math.min(1, fatti - i)))).join("");
  const testo = `${String(fatti).replace(".", ",")}/${totaleCuori}`;
  $("#conto").textContent = testo;
  $("#cuori").setAttribute("aria-label", `${testo} cuori`);
}
disegnaCuori();

// ---------- l'ordine lo decide content.json: il primo ciondolo aperto, qualunque sia, è la prima attività ----------
// progressi.assegnati = { indice del ciondolo: indice dell'attività }
// ?carta=<id> apre subito quella carta (per provarla senza cercarla nella scatola)
const provaCarta = parametri.has("carta") ? attivita.findIndex((c) => c.id === parametri.get("carta")) : -1;
function attivitaDel(ciondolo) {
  if (provaCarta >= 0) return { indice: provaCarta, nuova: false };
  const gia = progressi.assegnati[ciondolo];
  if (gia !== undefined) return { indice: gia, nuova: false };
  const prossima = Object.keys(progressi.assegnati).length;
  return prossima < attivita.length ? { indice: prossima, nuova: true } : null;
}
function assegna(ciondolo, indice) {
  progressi.assegnati[ciondolo] = indice;
  salvaProgressi(progressi);
  aggiornaCiondoli();
}
function aggiornaCiondoli() {
  const aperti = Object.keys(progressi.assegnati).map(Number);
  scena?.segnaAperti(aperti);
  document.querySelectorAll("#scelte-cuori .scelta").forEach((b, i) => {
    b.textContent = `Ciondolo ${i + 1} (${forme[i]})${aperti.includes(i) ? ", già aperto" : ""}`;
  });
}

// pulsanti per tastiera e lettori di schermo (e per chi non ha il 3D): le stesse scelte della scena
function creaScelte() {
  const lista = $("#scelte-cuori");
  forme.forEach((f, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "scelta";
    b.addEventListener("click", () => apri({ tipo: "ciondolo", indice: i }, b));
    lista.append(b);
  });
  const lati = $("#scelte-lati");
  facce.forEach((f, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "scelta"; b.textContent = f.titolo;
    b.addEventListener("click", () => apri({ tipo: "lato", indice: i }, b));
    lati.append(b);
  });
}
creaScelte();

const finito = () => { $("#caricamento").classList.add("fatto"); document.body.classList.add("pronta"); };
let scena = null;
aggiornaCiondoli();

function mostraRiserva() {
  $("#scena").hidden = true;
  const img = $("#riserva");
  img.src = img.dataset.src;
  img.hidden = false;
  if (intro.senza3d) $("#frase-1").textContent = intro.senza3d;
  document.body.classList.add("statico");
  finito();
}

if (!webglDisponibile()) {
  mostraRiserva();
} else {
  try {
    scena = await creaScena($("#scena"), {
      ridotto, riduciMovimento,
      onProgresso: (p) => { $("#barra-caricamento").style.width = `${Math.round(p * 100)}%`; },
      ciondoli: forme.map((forma) => ({ forma })),
      colori: PACCHI[new URLSearchParams(location.search).get("pacco") || meta.pacco] || PACCHI.nero,   // ?pacco=viola per provarlo
    });
    $("#barra-caricamento").style.width = "100%";
    setTimeout(finito, 60);
    aggiornaCiondoli();
    scena.onScegli((s) => { mostraEtichetta(null); apri(s); });
    scena.onSopra((s, x, y) => mostraEtichetta(aperto ? null : s, x, y));
    $("#scena").addEventListener("dblclick", () => scena.scuoti());
    window.__regalo = { scena };

    if (riduciMovimento) {
      document.body.classList.add("statico");
      scena.imposta({ coperchio: 1, srotola: 1, pareti: 1, stelle: 1, bagliore: 1, camera: 1 });
    } else {
      avviaScroll(scena);
    }
  } catch (e) {
    console.error("Scena 3D non avviata", e);
    scena = null;
    mostraRiserva();
  }
}

// ---------- etichetta che segue il mouse sopra un ciondolo o un lato ----------
const etichetta = $("#etichetta-sopra");
function mostraEtichetta(s, x, y) {
  if (!s || s.tipo === "ciondolo") { etichetta.hidden = true; return; }   // i ciondoli non dicono niente prima di aprirli
  etichetta.textContent = facce[s.indice].titolo;
  etichetta.style.transform = `translate(${Math.round(x + 16)}px, ${Math.round(y + 18)}px)`;
  etichetta.hidden = false;
}

// ---------- il velo: si apre dal cuore (o dal lato) e riempie lo schermo ----------
const velo = $("#velo");
const dentro = $("#velo-dentro");
let aperto = null;
let animazione = null;   // l'attività animata dentro il velo (es. i fiori): si ferma alla chiusura

function paragrafi(testo) {
  const f = document.createDocumentFragment();
  for (const blocco of String(testo || "").split(/\n{2,}/)) {
    const p = document.createElement("p");
    blocco.split("\n").forEach((riga, i) => { if (i) p.append(document.createElement("br")); p.append(riga); });
    f.append(p);
  }
  return f;
}
function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}

function riempiVelo(scelta) {
  riempiContenuto(scelta);
  dentro.querySelector("h2")?.setAttribute("id", "velo-titolo");
}
function riempiContenuto({ tipo, indice }) {
  animazione?.ferma(); animazione = null;
  delete velo.dataset.attivita;
  dentro.replaceChildren();
  if (tipo === "lato") {
    const f = facce[indice];
    dentro.append(el("p", "velo__nota", `Lato ${indice + 1} di 4`), el("h2", "velo__titolo", f.titolo));
    const foto = el("div", "velo__foto");   // segnaposto: qui andrà la foto vera
    foto.setAttribute("aria-hidden", "true");
    dentro.append(foto);
    if (f.testo) { const corpo = el("div", "velo__testo"); corpo.append(paragrafi(f.testo)); dentro.append(corpo); }
    return;
  }
  const quale = attivitaDel(indice);
  if (!quale) {   // non dovrebbe succedere: ci sono tanti ciondoli quante attività
    dentro.append(el("h2", "velo__titolo", "Vuoto"), el("p", "velo__chiuso", "Questo ciondolo non nasconde niente."));
    return;
  }
  const c = attivita[quale.indice];
  if (quale.nuova && chiusa(c)) {
    dentro.append(el("p", "velo__nota", "Non ancora"), el("h2", "velo__titolo", "Pazienza"),
      el("p", "velo__chiuso", `La prossima sorpresa si apre il ${giorno(c.sbloccaIl)}.`));
    return;
  }
  dentro.append(el("h2", "velo__titolo", c.titolo));
  if (quale.nuova) assegna(indice, quale.indice);
  else if (c.gioco && progressi.risolte?.[c.id]) {
    dentro.append(el("p", "velo__chiuso", "Questa l'hai già risolta. Ogni carta si mostra una volta sola."));
    return;
  } else if (!c.rileggibile && !c.gioco) {   // i giochi si possono riprovare finché non sono risolti
    dentro.append(el("p", "velo__chiuso", "Hai già aperto questa sorpresa. Ogni carta si mostra una volta sola."));
    return;
  }
  const corpo = el("div", "velo__testo");
  switch (c.tipo) {
    case "achievement":
      corpo.append(el("h3", "", c.nomeObiettivo || ""), paragrafi(c.descrizione));
      if (c.rarita) corpo.append(el("p", "velo__nota", `Rarità: ${c.rarita}`));
      break;
    case "statistiche": {
      corpo.append(el("p", "", `${c.classe || ""}${c.livello ? `, livello ${c.livello}` : ""}`));
      const ul = el("ul", "velo__statistiche");
      for (const s of c.statistiche || []) {
        const li = el("li"); li.append(el("span", "", s.nome));
        const barra = el("i"); barra.style.setProperty("--v", `${Math.max(0, Math.min(100, s.valore))}%`);
        li.append(barra, el("b", "", String(s.valore))); ul.append(li);
      }
      corpo.append(ul);
      break;
    }
    case "dialogo-rpg":
      for (const b of c.battute || []) {
        const p = el("p", "velo__battuta");
        p.append(el("strong", "", `${b.chi === "lui" ? meta.lui || "Lui" : meta.lei || "Lei"}: `), b.testo);
        corpo.append(p);
      }
      break;
    case "disegno": {   // carta d'affetto: un disegno animato fatto di caratteri, più una frase
      velo.dataset.attivita = "disegno";
      const tela = el("canvas", "velo__disegno");
      tela.setAttribute("role", "img");
      tela.setAttribute("aria-label", c.descrizione || "");
      dentro.prepend(tela);
      animazione = (DISEGNI[c.disegno] || creaFiori)(tela, { riduciMovimento, ritardo: riduciMovimento ? 0 : 1.1 });
      if (c.testo) corpo.append(paragrafi(c.testo));
      break;
    }
    case "crucipuzzle":
      velo.dataset.attivita = "crucipuzzle";
      animazione = creaCrucipuzzle(corpo, c, { riduciMovimento, onRisolto: () => segnaFatta(c, true) });
      break;
    case "labirinto":
      velo.dataset.attivita = "labirinto";
      animazione = creaLabirinto(corpo, c, { riduciMovimento, onRisolto: () => segnaFatta(c, true) });
      break;
    case "cruciverba":
      velo.dataset.attivita = "cruciverba";
      animazione = creaStagno(corpo, c, { riduciMovimento, onRisolto: () => segnaFatta(c, true) });
      break;
    case "cartella":
      velo.dataset.attivita = "cartella";
      animazione = creaCartella(corpo, c, { riduciMovimento, onRisolto: () => segnaFatta(c, true) });
      break;
    case "date":
      velo.dataset.attivita = "date";
      animazione = creaDate(corpo, c, { riduciMovimento, onRisolto: () => segnaFatta(c, true) });
      break;
    case "bolle":
      velo.dataset.attivita = "bolle";
      animazione = creaBolle(corpo, c, { riduciMovimento, onRisolto: () => segnaFatta(c, true) });
      break;
    case "sola":
      velo.dataset.attivita = "sola";
      animazione = creaSola(corpo, c, { riduciMovimento, onRisolto: () => segnaFatta(c, true) });
      break;
    case "canzoni":
      velo.dataset.attivita = "canzoni";
      animazione = creaCanzoni(corpo, c, { riduciMovimento });
      break;
    case "buio":
      velo.dataset.attivita = "buio";
      animazione = creaBuio(corpo, c, { riduciMovimento, onRisolto: () => segnaFatta(c, true) });
      break;
    case "quiz-cane":
      velo.dataset.attivita = "quiz-cane";
      animazione = creaQuizCane(corpo, c, { riduciMovimento, onRisolto: () => segnaFatta(c, true) });
      break;
    case "parola":
      velo.dataset.attivita = "parola";
      animazione = creaParola(corpo, c, { riduciMovimento, onRisolto: () => segnaFatta(c, true) });
      break;
    case "tabelloni":
      velo.dataset.attivita = "tabelloni";
      animazione = creaTabelloni(corpo, c, { riduciMovimento, onRisolto: () => segnaFatta(c, true) });
      break;
    case "indizio":
      corpo.append(paragrafi(c.testo));
      if (c.suggerimento) corpo.append(el("p", "velo__nota", c.suggerimento));
      break;
    default:
      corpo.append(paragrafi(c.testo));
  }
  dentro.append(corpo);
  if (!c.gioco) segnaFatta(c);   // i giochi riempiono il cuore solo quando sono risolti
}
function segnaFatta(c, risolta = false) {
  if (risolta) progressi.risolte = { ...(progressi.risolte || {}), [c.id]: true };
  progressi.aperte[c.id] = true;
  salvaProgressi(progressi);
  disegnaCuori();
}

// lo scroll resta fermo mentre il velo è aperto
const fermaScroll = (e) => {
  if (!aperto) return;
  if (velo.contains(e.target) && velo.scrollHeight > velo.clientHeight) return;
  e.preventDefault();
};
window.addEventListener("wheel", fermaScroll, { passive: false });
window.addEventListener("touchmove", fermaScroll, { passive: false });
window.addEventListener("keydown", (e) => {
  if (!aperto) return;
  if (e.key === "Escape") { chiudi(); return; }
  if (e.key === "Tab") {   // il fuoco resta dentro al velo
    const f = [...velo.querySelectorAll("button, [href], [tabindex]")];
    if (!f.length) return;
    const primo = f[0], ultimo = f[f.length - 1];
    if (e.shiftKey && document.activeElement === primo) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primo.focus(); }
    return;
  }
  if ([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) && !velo.contains(document.activeElement)) e.preventDefault();
});
$("#velo-chiudi").addEventListener("click", () => chiudi());

function raggioDa(x, y) { return Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 2; }

function apri(scelta, daBottone = null) {
  if (aperto) return;
  aperto = { ...scelta, daBottone, attiva: daBottone || document.activeElement };
  riempiVelo(scelta);
  velo.dataset.tipo = scelta.tipo;
  velo.scrollTop = 0;
  const conVolo = scena && !riduciMovimento && !document.body.classList.contains("statico");
  const centro = { x: innerWidth / 2, y: innerHeight / 2 };
  const tl = gsap.timeline();
  let inizio = 0;
  if (conVolo && scelta.tipo === "ciondolo") {
    scena.volo.indice = scelta.indice; scena.volo.k = 0;
    tl.to(scena.volo, { k: 1, duration: 0.95, ease: "power2.inOut" });
    inizio = 0.62;
  } else if (conVolo) {
    scena.spinta.indice = scelta.indice; scena.spinta.k = 0;
    tl.to(scena.spinta, { k: 1, duration: 0.85, ease: "power2.inOut" });
    inizio = 0.45;
  }
  tl.add(() => {
    const p = conVolo ? (scelta.tipo === "ciondolo" ? scena.schermoCiondolo(scelta.indice) : scena.schermoLato(scelta.indice)) : centro;
    velo.style.setProperty("--x", `${p.x}px`); velo.style.setProperty("--y", `${p.y}px`);
    velo.hidden = false;
    gsap.fromTo(velo, { "--r": "0px" }, { "--r": `${raggioDa(p.x, p.y)}px`, duration: riduciMovimento ? 0.01 : 0.7, ease: "power2.in",
      onComplete: () => scena?.pausa(true) });
  }, inizio)
    .fromTo([...dentro.children, $("#velo-chiudi")], { opacity: 0, y: riduciMovimento ? 0 : 22 },
      { opacity: 1, y: 0, duration: 0.5, stagger: 0.06, ease: "power2.out" }, inizio + (riduciMovimento ? 0.05 : 0.55))
    .add(() => $("#velo-chiudi").focus({ preventScroll: true }));
}

function chiudi() {
  if (!aperto || aperto.chiudendo) return;
  aperto.chiudendo = true;
  scena?.pausa(false);
  const { tipo, attiva } = aperto;
  const conVolo = scena && !riduciMovimento && !document.body.classList.contains("statico");
  const tl = gsap.timeline({
    onComplete() {
      velo.hidden = true;
      animazione?.ferma(); animazione = null;
      if (scena) { scena.volo.indice = -1; scena.spinta.indice = -1; }
      aperto = null;
      attiva?.focus?.({ preventScroll: true });
    },
  });
  tl.to([...dentro.children, $("#velo-chiudi")], { opacity: 0, duration: 0.25 })
    .to(velo, { "--r": "0px", duration: riduciMovimento ? 0.01 : 0.6, ease: "power2.out" }, 0.15);
  if (conVolo) tl.to(tipo === "ciondolo" ? scena.volo : scena.spinta, { k: 0, duration: 0.9, ease: "power2.inOut" }, 0.45);
}

// ---------- la coreografia dello scroll ----------
function avviaScroll(scena) {
  gsap.registerPlugin(ScrollTrigger);
  const coriandoli = creaCoriandoli($("#coriandoli"), { quanti: ridotto ? 140 : 300 });
  const stato = { coperchio: 0, srotola: 0, pareti: 0, stelle: 0, bagliore: 0, camera: 0, vicino: 0, catena: 0, alto: 0, via: 0 };
  const SCOPPIO = 1.75;   // appena il coperchio si stacca
  let scoppiato = false;

  const tl = gsap.timeline({
    defaults: { ease: "power1.inOut" },
    scrollTrigger: { trigger: "#apertura", start: "top top", end: "+=1150%", pin: true, scrub: 1 },
    onUpdate() {
      scena.imposta(stato);
      const t = tl.time();
      if (!scoppiato && t >= SCOPPIO) {
        scoppiato = true;
        const p = scena.puntoSchermo();
        coriandoli.scoppia(p.x, p.y);
        scena.scuoti();
      } else if (scoppiato && t < SCOPPIO - 0.6) {
        scoppiato = false;
      }
    },
  });

  tl.to(stato, { camera: 1, duration: 8, ease: "none" }, 0)
    .to("#scorri", { opacity: 0, duration: 0.4 }, 0.1)
    // 2 · il coperchio si alza: subito coriandoli (vedi onUpdate), stelle sospese e ghirlande
    .to(stato, { coperchio: 1, duration: 2.6, ease: "power2.inOut" }, 1.4)
    .to(stato, { bagliore: 1, duration: 1.4, ease: "power1.in" }, 1.6)
    .to(stato, { stelle: 1, duration: 2.2, ease: "power2.out" }, SCOPPIO)
    .to(stato, { srotola: 1, duration: 2.6, ease: "power1.inOut" }, 2.4)
    .fromTo("#frase-1", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8 }, 2.6)
    .to("#frase-1", { opacity: 0, y: -40, duration: 0.8 }, 4.0)
    // 3 · le pareti si aprono
    .to(stato, { pareti: 1, duration: 3, ease: "power2.inOut" }, 4.2)
    .fromTo("#frase-2", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8 }, 4.8)
    .to("#frase-2", { opacity: 0, y: -40, duration: 0.8 }, 6.6)
    // 4 · la camera va davanti alle ghirlande e ci resta
    .to(stato, { vicino: 1, duration: 1.8, ease: "power2.inOut" }, 7.4)
    .fromTo("#frase-3", { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 1, ease: "power2.out" }, 8.2)
    .fromTo("#aiuto-cuori", { opacity: 0 }, { opacity: 1, duration: 0.6 }, 8.8)
    .to(".hud", { opacity: 1, duration: 0.8 }, 8.8)
    .to(stato, { catena: 1, duration: 7, ease: "none" }, 9.2)
    .to("#frase-3", { opacity: 0, duration: 0.8 }, 9.8)     // la frase lascia spazio alle ghirlande
    .to("#aiuto-cuori", { opacity: 0, duration: 0.6 }, 15.8)
    // 5 · il coperchio vola via, vista dall'alto sui quattro lati
    .to(stato, { vicino: 0, alto: 1, duration: 2.2, ease: "power2.inOut" }, 16.2)
    .to(stato, { via: 1, duration: 1.8, ease: "power2.in" }, 16.2)
    .fromTo("#frase-4", { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 1, ease: "power2.out" }, 17.6)
    .fromTo("#aiuto-lati", { opacity: 0 }, { opacity: 1, duration: 0.6 }, 18.0)
    .to({}, { duration: 1.2 }, 18.4);

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  window.__regalo = { ...(window.__regalo || {}), tl };
  if (provaCarta >= 0) setTimeout(() => apri({ tipo: "ciondolo", indice: 0 }), 800);
}
