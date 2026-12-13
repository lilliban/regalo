// La cartella: un'icona da scrivania (le immagini arrivano dal contenuto). Un clic la seleziona e la apre:
// il davanti si piega in avanti, la foto sale fuori e vola al centro come un'anteprima del Mac,
// con lo sfondo sfocato dietro. Accanto compare la domanda: dove è stata scattata?
// Risposta sbagliata: il riquadro scuote la testa (come la password sbagliata sul Mac).
// modo "colori": la foto arriva con le lucine spente; si sceglie un colore, le lucine si accendono di quel colore
// come anteprima, e con «Rispondi» si conferma. Se è giusto, la foto torna com'era davvero.
// API: creaCartella(contenitore, dati, { riduciMovimento, onRisolto }) -> { ferma() }

const PREDEFINITE = {
  dietro: "assets/img/cartella-dietro.webp", davanti: "assets/img/cartella-davanti.webp",
  foto: "assets/img/cartella-foto.webp", proporzione: "678 / 563",
};
const SPILLO = `<svg viewBox="0 0 16 20" aria-hidden="true"><path d="M8 0a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 8 4.4a2.6 2.6 0 0 1 0 5.2Z"/></svg>`;
const SPUNTA = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5 8.3 14.2 15.5 6.5"/></svg>`;

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}
const pulisci = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");

export function creaCartella(contenitore, dati, { riduciMovimento = false, onRisolto } = {}) {
  const gsap = window.gsap;
  const img = { ...PREDEFINITE, ...(dati.immagini || {}) };
  const colori = dati.modo === "colori" ? (dati.colori || []) : null;
  const giuste = (dati.risposte || [dati.risposta || "Fabriano"]).map(pulisci);
  let scelto = null;
  const timer = new Set();
  const dopo = (ms, fn) => { const t = setTimeout(() => { timer.delete(t); fn(); }, ms); timer.add(t); };
  let aperta = false, risolta = false, errori = 0, tl = null;

  // ---------- la scrivania con l'icona ----------
  const radice = el("div", "cartella");
  if (dati.consegna) radice.append(el("p", "cartella__consegna", dati.consegna));
  const scrivania = el("div", "cartella__scrivania");
  const icona = el("button", "cartella__icona");
  icona.type = "button";
  icona.setAttribute("aria-label", `Apri la cartella «${dati.nomeCartella || "Foto"}»`);
  const disegno = el("span", "cartella__disegno"); disegno.setAttribute("aria-hidden", "true");
  disegno.style.aspectRatio = img.proporzione;
  const dietro = el("img", "cartella__dietro"); dietro.src = img.dietro; dietro.alt = "";
  const carta = el("span", "cartella__carta");
  const cartaImg = el("img"); cartaImg.src = img.foto; cartaImg.alt = ""; carta.append(cartaImg);
  const davanti = el("img", "cartella__davanti"); davanti.src = img.davanti; davanti.alt = "";
  disegno.append(dietro, carta, davanti);
  const nome = el("span", "cartella__nome", dati.nomeCartella || "Foto");
  icona.append(disegno, nome);
  scrivania.append(icona, el("p", "cartella__aiuto", "Clicca la cartella per aprirla"));
  radice.append(scrivania);

  // ---------- l'anteprima: la foto grande e la domanda ----------
  const vista = el("div", "cartella__vista");
  vista.hidden = true;
  const velatura = el("div", "cartella__velatura");
  const figura = el("figure", "cartella__foto");
  const grande = el("img"); grande.src = img.foto; grande.alt = dati.descrizione || "";
  const luogo = el("figcaption", "cartella__luogo"); luogo.innerHTML = colori ? `<i class="cartella__pallino"></i>` : SPILLO; luogo.append(el("span", "", ""));
  figura.append(grande);
  // le lucine: un alone colorato e i nuclei accesi, ritagliati con due maschere sopra la foto spenta
  let vera = null;
  if (colori) {
    figura.classList.add("cartella__foto--luci");
    for (const [classe, maschera] of [["cartella__tinta", img.alone], ["cartella__alone", img.alone], ["cartella__nuclei", img.nuclei]]) {
      const strato = el("span", `cartella__luce ${classe}`); strato.setAttribute("aria-hidden", "true");
      strato.style.setProperty("-webkit-mask-image", `url("${maschera}")`);
      strato.style.setProperty("mask-image", `url("${maschera}")`);
      figura.append(strato);
    }
    vera = el("img", "cartella__vera"); vera.src = img.accesa; vera.alt = ""; vera.setAttribute("aria-hidden", "true");
    figura.append(vera);
  }
  figura.append(luogo);

  const pannello = el("form", "cartella__pannello");
  pannello.noValidate = true;
  const domanda = el("h3", "cartella__domanda", dati.domanda || "Dove ho scattato questa foto?");
  domanda.id = "cartella-domanda";
  const riga = el("div", "cartella__riga");
  const campo = el("input", "cartella__campo");
  Object.assign(campo, { type: "text", placeholder: "Scrivi la città", autocomplete: "off", spellcheck: false, enterKeyHint: "send" });
  campo.setAttribute("aria-labelledby", domanda.id);
  campo.setAttribute("autocapitalize", "words");
  const invia = el("button", "cartella__invia", "Rispondi"); invia.type = "submit";
  const esito = el("p", "cartella__esito"); esito.setAttribute("aria-live", "polite");
  let campioni = null;
  if (colori) {
    campioni = el("div", "cartella__campioni");
    campioni.setAttribute("role", "radiogroup");
    campioni.setAttribute("aria-labelledby", domanda.id);
    for (const c of colori) {
      const b = el("button", "cartella__campione"); b.type = "button";
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false");
      b.style.setProperty("--c", c.colore);
      b.append(el("i"), el("span", "", c.nome));
      b.addEventListener("click", () => scegli(c, b));
      campioni.append(b);
    }
    riga.append(campioni, invia);
    invia.disabled = true;
    esito.textContent = dati.suggerimento || "";
  } else riga.append(campo, invia);
  pannello.append(domanda, riga, esito);
  vista.append(velatura, figura, pannello);
  contenitore.append(radice);
  // l'anteprima va sul velo stesso (appena la carta è nella pagina): il contenuto ha una trasformazione e la chiuderebbe in un riquadro
  radice.append(vista);
  queueMicrotask(() => { const velo = radice.closest(".velo"); if (velo) velo.append(vista); });

  // ---------- apertura ----------
  function apri() {
    if (aperta) return;
    aperta = true;
    icona.classList.add("selezionata");
    icona.setAttribute("aria-expanded", "true");

    if (riduciMovimento || !gsap) {
      vista.hidden = false;
      vista.classList.add("visibile");
      scrivania.classList.add("lontana");
      primoFuoco();
      return;
    }

    // dove deve atterrare la foto: misuro la figura già al suo posto, poi la faccio partire dalla carta
    tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.to(disegno, { scale: .94, duration: .1, ease: "power2.out" })
      .to(disegno, { scale: 1, duration: .5, ease: "elastic.out(1, .55)" })
      .to(davanti, { rotationX: -38, duration: .55, ease: "power2.out" }, .12)
      .to(carta, { yPercent: -58, rotation: -5, duration: .6, ease: "back.out(1.6)" }, .2)
      .add(vola, .62);
  }

  function vola() {
    vista.hidden = false;
    const da = carta.getBoundingClientRect();
    gsap.set(figura, { clearProps: "transform" });
    const a = figura.getBoundingClientRect();
    const sx = da.width / a.width, sy = da.height / a.height;
    const dx = da.left + da.width / 2 - (a.left + a.width / 2);
    const dy = da.top + da.height / 2 - (a.top + a.height / 2);
    vista.classList.add("visibile");
    gsap.set(carta, { opacity: 0 });
    gsap.fromTo(figura, { x: dx, y: dy, scaleX: sx, scaleY: sy, rotation: -5, borderRadius: 4 / sx },
      { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, borderRadius: 16, duration: .85, ease: "expo.out" });
    gsap.fromTo(velatura, { opacity: 0 }, { opacity: 1, duration: .5, ease: "power1.out" });
    gsap.to(scrivania, { scale: .88, opacity: 0, filter: "blur(8px)", duration: .55, ease: "power2.in" });
    gsap.fromTo(pannello, { opacity: 0, y: 26, scale: .97 },
      { opacity: 1, y: 0, scale: 1, duration: .6, delay: .38, ease: "power3.out",
        onComplete: primoFuoco });
  }

  icona.addEventListener("click", apri);
  const primoFuoco = () => (colori ? campioni.firstChild : campo).focus({ preventScroll: true });

  // ---------- modo colori: scegliere accende le lucine come anteprima ----------
  function scegli(c, bottone) {
    if (risolta) return;
    scelto = c;
    for (const b of campioni.children) b.setAttribute("aria-checked", String(b === bottone));
    figura.style.setProperty("--luce", c.colore);
    figura.classList.add("accesa");
    invia.disabled = false;
    esito.className = "cartella__esito";
    esito.textContent = `Lucine: ${c.nome.toLowerCase()}. Se ti sembra giusto, premi Rispondi.`;
  }
  campioni?.addEventListener("keydown", (e) => {   // frecce come in un gruppo di opzioni
    const tutti = [...campioni.children];
    const i = tutti.indexOf(document.activeElement);
    if (i < 0) return;
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const b = tutti[(i + d + tutti.length) % tutti.length];
    b.focus(); b.click();
  });

  // ---------- risposta ----------
  function scuoti() {
    pannello.classList.remove("scuoti");
    void pannello.offsetWidth;
    pannello.classList.add("scuoti");
  }
  pannello.addEventListener("submit", (e) => {
    e.preventDefault();
    if (risolta) return;
    const scritto = pulisci(colori ? scelto?.nome : campo.value);
    if (!scritto) { campo.focus(); return; }
    if (giuste.some((g) => scritto === g || scritto.includes(g))) return vinci();
    errori++;
    esito.textContent = errori >= 2 && dati.aiuto ? dati.aiuto : (dati.sbagliato || "No, non è lì. Riprova.");
    esito.className = "cartella__esito no";
    if (!riduciMovimento) scuoti();
    if (!colori) campo.select();
  });

  function vinci() {
    risolta = true;
    const citta = dati.risposta || "Fabriano";
    campo.value = citta;
    campo.readOnly = true;
    if (colori) {
      for (const b of campioni.children) b.disabled = true;
      figura.classList.add("vera");
      luogo.querySelector(".cartella__pallino").style.background = scelto.colore;
    }
    invia.disabled = true;
    riga.classList.add("giusta");
    invia.innerHTML = SPUNTA;
    invia.setAttribute("aria-label", "Giusto");
    luogo.lastChild.textContent = citta;
    figura.classList.add("con-luogo");
    esito.className = "cartella__esito si";
    esito.textContent = dati.vinto || "Esatto!";
    dopo(1300, () => onRisolto?.());
  }

  // modalità di prova per i test automatici
  radice._cartella = { apri, rispondi: (s) => {
    if (colori) [...campioni.children].find((b) => pulisci(b.textContent) === pulisci(s))?.click();
    else campo.value = s;
    pannello.requestSubmit();
  } };

  return {
    ferma() {
      tl?.kill();
      if (gsap) gsap.killTweensOf([figura, velatura, scrivania, pannello, carta, davanti, disegno]);
      for (const t of timer) clearTimeout(t);
      timer.clear();
      vista.remove();
    },
  };
}
