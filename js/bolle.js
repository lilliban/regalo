// Le bolle: una figurina fa le domande dal suo fumetto, la risposta si scrive a memoria.
// Le caselle dicono quante lettere servono; mentre scrivi, ogni lettera si gonfia come un palloncino lucido.
// Sbagli? Le lettere tremano e riprovi. Dopo due errori si accende la prima lettera, dopo quattro anche l'ultima.
// API: creaBolle(contenitore, dati, { riduciMovimento, onRisolto }) -> { ferma() }

const NS = "http://www.w3.org/2000/svg";

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}
const pulisci = (t) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const due = (n) => String(n).padStart(2, "0");

// gradienti e il filtro che "gonfia" le lettere: la sagoma sfocata diventa un rilievo, una luce in alto a sinistra
// lo fa brillare, un'ombra interna in basso a destra gli dà volume
const DEFS = `<svg class="bolle__defs" width="0" height="0" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="bolle-colore" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color: var(--b-chiaro)"/><stop offset="1" style="stop-color: var(--b-pieno)"/>
    </linearGradient>
    <linearGradient id="bolle-perla" x1="0" y1="0" x2=".3" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e9e9f6"/><stop offset="1" style="stop-color: var(--b-perla-ombra)"/>
    </linearGradient>
    <filter id="bolle-gonfia" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="morbido"/>
      <feSpecularLighting in="morbido" surfaceScale="7" specularConstant=".9" specularExponent="30" lighting-color="#ffffff" result="luce">
        <fePointLight x="10" y="-30" z="120"/>
      </feSpecularLighting>
      <feComposite in="luce" in2="SourceAlpha" operator="in" result="riflesso"/>
      <feOffset in="morbido" dx="-6" dy="-8" result="spostato"/>
      <feComposite in="SourceAlpha" in2="spostato" operator="arithmetic" k2="1" k3="-1" result="bordo"/>
      <feFlood style="flood-color: var(--b-ombra); flood-opacity: .6"/>
      <feComposite in2="bordo" operator="in" result="ombra"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="ombra"/><feMergeNode in="riflesso"/></feMerge>
    </filter>
  </defs>
</svg>`;

function lettera(ch, classe = "") {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", "0 0 120 128");
  s.setAttribute("class", `bolle__l ${classe}`.trim());
  s.setAttribute("aria-hidden", "true");
  const t = document.createElementNS(NS, "text");
  t.setAttribute("x", "60"); t.setAttribute("y", "100"); t.setAttribute("text-anchor", "middle");
  t.textContent = ch;
  s.append(t);
  return s;
}

export function creaBolle(contenitore, dati, { riduciMovimento = false, onRisolto } = {}) {
  const gsap = riduciMovimento ? null : window.gsap;
  const domande = (dati.domande || []).map((d) => ({
    ...d,
    lettere: [...pulisci(d.risposta)],
    valide: [d.risposta, ...(d.accetta || [])].map(pulisci),
  }));
  const pose = { ferma: "", salta: "", saluta: "", ...(dati.personaggio || {}) };
  const timer = new Set();
  const dopo = (ms, fn) => { const t = setTimeout(() => { timer.delete(t); fn(); }, ms); timer.add(t); };
  const galleggianti = [];
  let indice = 0, occupato = false, finito = false, errori = 0, caselle = [], scritto = "";
  const esiti = [];   // true = giusta al primo colpo

  for (const src of [pose.ferma, pose.salta, pose.saluta]) if (src) { const i = new Image(); i.src = src; }

  const radice = el("div", "bolle");
  radice.insertAdjacentHTML("afterbegin", DEFS);
  if (dati.consegna) radice.append(el("p", "bolle__consegna", dati.consegna));

  const palco = el("section", "bolle__palco");
  // la targhetta accanto alla figurina, come un cartellino con il pallino colorato
  const targhetta = el("p", "bolle__targhetta"); targhetta.setAttribute("aria-hidden", "true");
  const numero = el("span", "bolle__numero");
  targhetta.append(el("i"), numero, el("span", "bolle__marchio", dati.marchio || ""));
  // le tappe in basso: una per domanda, si spuntano man mano
  const tappe = el("ol", "bolle__tappe");
  const segni = domande.map((d, k) => {
    const li = el("li");
    li.append(el("span", "bolle__tappa-num", due(k + 1)), el("span", "bolle__tappa-nome", d.tappa || `Domanda ${k + 1}`));
    tappe.append(li); return li;
  });

  const tipa = el("figure", "bolle__tipa");
  const foto = el("img"); foto.src = pose.ferma; foto.alt = dati.personaggio?.descrizione || ""; foto.decoding = "async";
  tipa.append(foto, targhetta);

  const fumetto = el("div", "bolle__fumetto");
  const domanda = el("h3", "bolle__domanda"); domanda.id = "bolle-domanda";
  fumetto.append(domanda);

  const gioco = el("div", "bolle__gioco");
  const fila = el("ol", "bolle__caselle"); fila.setAttribute("aria-hidden", "true");
  const modulo = el("form", "bolle__modulo");
  const campo = el("input", "bolle__campo");
  Object.assign(campo, { type: "text", autocomplete: "off", spellcheck: false, enterKeyHint: "send", placeholder: "Scrivi qui" });
  campo.setAttribute("autocapitalize", "characters");
  campo.setAttribute("aria-labelledby", "bolle-domanda");
  const invia = el("button", "bolle__invia", dati.bottone || "Gonfia"); invia.type = "submit";
  modulo.append(campo, invia);
  gioco.append(fila, modulo);
  const esito = el("p", "bolle__esito"); esito.setAttribute("aria-live", "polite");
  palco.append(tipa, fumetto, gioco, esito, tappe);
  radice.append(palco);
  contenitore.append(radice);

  fila.addEventListener("click", () => campo.focus());

  function posa(nome, salto) {
    if (!pose[nome]) return;
    foto.src = pose[nome];
    if (gsap && salto) gsap.fromTo(foto, { y: 0 }, { y: -34, duration: .28, ease: "power2.out", yoyo: true, repeat: 1 });
  }

  // le caselle seguono quello che scrivi: ogni lettera nuova si gonfia con un piccolo rimbalzo
  function disegna() {
    const d = domande[indice];
    const testo = pulisci(campo.value).slice(0, d.lettere.length);
    caselle.forEach((li, k) => {
      const ch = testo[k];
      const aiuto = !ch && ((errori >= 2 && k === 0) || (errori >= 4 && k === d.lettere.length - 1));
      const voluta = ch || (aiuto ? d.lettere[k] : "");
      const attuale = li.dataset.ch || "";
      li.classList.toggle("bolle__acceso", !!aiuto);
      if (voluta === attuale && li.classList.contains("piena") === !!voluta) return;
      li.replaceChildren();
      li.dataset.ch = voluta;
      li.classList.toggle("piena", !!voluta);
      if (!voluta) return;
      const l = lettera(voluta, aiuto ? "fantasma" : "");
      li.append(l);
      if (gsap && ch && k >= scritto.length) gsap.fromTo(l, { scale: .3, y: 14 }, { scale: 1, y: 0, duration: .45, ease: "back.out(2.6)" });
    });
    scritto = testo;
  }
  campo.addEventListener("input", () => {
    if (occupato || finito) return;
    esito.className = "bolle__esito"; esito.textContent = errori >= 2 ? esito.dataset.aiuto || "" : "";
    disegna();
  });

  modulo.addEventListener("submit", (e) => {
    e.preventDefault();
    if (occupato || finito) return;
    const d = domande[indice];
    const v = pulisci(campo.value);
    if (!v) { campo.focus(); return; }
    if (d.valide.includes(v)) return completa(d);
    errori++;
    esito.className = "bolle__esito no";
    let testo = dati.sbagliato || "No, non è quella. Riprova.";
    if (errori >= 4) testo += ` Ti accendo la prima e l'ultima lettera.`;
    else if (errori >= 2) testo += ` Ti accendo la prima lettera.`;
    esito.textContent = testo;
    esito.dataset.aiuto = errori >= 2 ? "Le lettere accese sono un aiutino." : "";
    fila.classList.remove("no"); void fila.offsetWidth; fila.classList.add("no");
    if (gsap) gsap.fromTo(fila, { x: 0 }, { duration: .5, ease: "none", keyframes: { x: [0, -12, 10, -7, 4, 0] } });
    dopo(500, () => { fila.classList.remove("no"); campo.value = ""; scritto = ""; disegna(); campo.focus(); });
  });

  function completa(d) {
    occupato = true;
    campo.value = d.risposta; scritto = "";
    caselle.forEach((li) => { li.dataset.ch = ""; li.classList.remove("piena", "bolle__acceso"); });
    disegna();
    campo.readOnly = true; invia.disabled = true;
    posa("salta", true);
    fila.classList.add("fatta");
    esiti[indice] = errori === 0;
    segni[indice].classList.add(errori ? "sbagliata" : "fatta");
    esito.className = errori ? "bolle__esito no" : "bolle__esito si";
    esito.textContent = errori
      ? `${d.risposta}, sì. Ma hai sbagliato ${errori === 1 ? "una volta" : `${errori} volte`}: questa la segno in rosso.`
      : `${dati.giusto || "Sì!"} ${d.risposta}.`;
    if (gsap) gsap.fromTo(caselle.map((c) => c.firstChild).filter(Boolean), { scale: 1 }, { scale: 1.16, duration: .18, yoyo: true, repeat: 1, ease: "power2.out", stagger: .04 });
    dopo(riduciMovimento ? 1000 : (errori ? 2600 : 1900), avanti);
  }

  function mostra(prima) {
    const d = domande[indice];
    occupato = false; errori = 0; scritto = "";
    numero.textContent = `Domanda ${due(indice + 1)}`;
    segni.forEach((li, k) => { li.classList.toggle("attuale", k === indice); });
    domanda.textContent = d.domanda;
    esito.className = "bolle__esito"; esito.textContent = ""; esito.dataset.aiuto = "";
    if (!prima) posa("ferma");
    fila.className = "bolle__caselle";
    fila.style.setProperty("--n", d.lettere.length);
    caselle = d.lettere.map(() => el("li", "bolle__casella"));
    fila.replaceChildren(...caselle);
    campo.value = ""; campo.readOnly = false; invia.disabled = false;
    campo.maxLength = d.lettere.length + 14;
    campo.setAttribute("aria-description", `${d.lettere.length} lettere`);
    if (gsap) {
      gsap.from(fumetto, { scale: .6, opacity: 0, duration: .5, ease: "back.out(2)", transformOrigin: "0% 100%" });
      gsap.from(caselle, { scale: .3, opacity: 0, duration: .45, ease: "back.out(2.2)", stagger: .04, delay: .15 });
    }
    if (prima) dopo(900, () => { if (!occupato && !finito) campo.focus({ preventScroll: true }); });
    else campo.focus({ preventScroll: true });
  }

  function avanti() {
    indice++;
    if (indice >= domande.length) return chiudi();
    if (!gsap) return mostra(false);
    gsap.to(caselle, { scale: 0, opacity: 0, duration: .25, ease: "power2.in", stagger: .02, onComplete: () => mostra(false) });
  }

  function chiudi() {
    finito = true;
    posa("saluta", true);
    numero.textContent = "Fatto";
    segni.forEach((li) => li.classList.remove("attuale"));
    const giuste = esiti.filter(Boolean).length, tutte = giuste === domande.length;
    domanda.textContent = tutte ? (dati.vintoTitolo || "Tutte giuste!") : `${giuste} su ${domande.length} al primo colpo`;
    const pila = el("div", "bolle__pila");
    domande.forEach((d, k) => {
      const riga = el("p", `bolle__parola${esiti[k] ? "" : " sbagliata"}`);
      riga.setAttribute("aria-label", d.risposta);
      d.lettere.forEach((ch) => riga.append(lettera(ch)));
      pila.append(riga);
    });
    gioco.replaceChildren(pila);
    esito.className = tutte ? "bolle__esito si" : "bolle__esito no";
    esito.textContent = tutte ? (dati.vinto || "") : (dati.vintoConErrori || "Quelle in rosso le hai sbagliate almeno una volta.");
    if (gsap) {
      gsap.from(pila.querySelectorAll(".bolle__parola"), { y: 30, scale: .6, opacity: 0, duration: .6, ease: "back.out(2)", stagger: .12 });
      gsap.from(fumetto, { scale: .6, opacity: 0, duration: .5, ease: "back.out(2)", transformOrigin: "0% 100%" });
      galleggianti.push(gsap.to(pila.querySelectorAll(".bolle__parola"), { y: "+=6", duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: .3, delay: 1 }));
    }
    domanda.tabIndex = -1;
    domanda.focus({ preventScroll: true });
    dopo(1600, () => onRisolto?.());
  }

  mostra(true);
  radice._bolle = { risposte: () => domande.map((d) => d.risposta) };

  return {
    ferma() {
      for (const t of timer) clearTimeout(t);
      timer.clear();
      galleggianti.splice(0).forEach((t) => t.kill());
      if (window.gsap) window.gsap.killTweensOf(radice.querySelectorAll("*"));
    },
  };
}
