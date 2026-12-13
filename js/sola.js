// Una scelta sola: un manifesto arancione a retino, la domanda su un pezzo di carta strappato,
// le risposte sono strisce di carta incollate storte. Un solo tentativo: la giusta esplode in una stella,
// la sbagliata si brucia e poi si vede qual era quella giusta. Da tastiera: 1, 2, 3…
// API: creaSola(contenitore, dati, { riduciMovimento, onRisolto }) -> { ferma() }

const NS = "http://www.w3.org/2000/svg";

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}
function semina(n) {
  let s = (n * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const due = (n) => String(n).padStart(2, "0");

// bordo strappato: un poligono attorno al rettangolo, con denti irregolari
function strappo(rnd, denti = 18, quanto = 2.2) {
  const p = [];
  const lato = (x0, y0, x1, y1, n) => {
    for (let i = 0; i < n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, j = (rnd() - .5) * 2 * quanto;
      p.push(`${(x + (y0 === y1 ? 0 : j)).toFixed(2)}% ${(y + (x0 === x1 ? 0 : j)).toFixed(2)}%`);
    }
  };
  lato(0, 0, 100, 0, denti); lato(100, 0, 100, 100, 4); lato(100, 100, 0, 100, denti); lato(0, 100, 0, 0, 4);
  return `polygon(${p.join(", ")})`;
}
// una stella esplosa, a punte irregolari
function stella(rnd, punte = 13) {
  const p = [];
  for (let i = 0; i < punte * 2; i++) {
    const a = (i / (punte * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 30 + rnd() * 6 : 44 + rnd() * 6;
    p.push(`${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`);
  }
  return p.join(" ");
}

export function creaSola(contenitore, dati, { riduciMovimento = false, onRisolto } = {}) {
  const gsap = riduciMovimento ? null : window.gsap;
  const domande = (dati.domande || []).map((d, i) => {
    const rnd = semina(i + 11);
    const opzioni = [d.giusta, ...(d.altre || [])].map((testo, k) => ({ testo, giusta: k === 0, r: rnd() }));
    opzioni.sort((a, b) => a.r - b.r);
    return { ...d, opzioni };
  });
  const timer = new Set();
  const dopo = (ms, fn) => { const t = setTimeout(() => { timer.delete(t); fn(); }, ms); timer.add(t); };
  let indice = 0, occupato = false, finito = false, giuste = 0, bottoni = [];

  const radice = el("div", "sola");
  if (dati.consegna) radice.append(el("p", "sola__consegna", dati.consegna));

  const palco = el("section", "sola__palco");
  const numero = el("p", "sola__numero"); numero.setAttribute("aria-hidden", "true");
  const carta = el("div", "sola__carta");
  carta.style.setProperty("--strappo", strappo(semina(3), 22, 2.6));
  const domanda = el("h3", "sola__domanda"); domanda.tabIndex = -1;
  carta.append(domanda);
  const lista = el("div", "sola__lista");
  lista.setAttribute("role", "group"); lista.setAttribute("aria-label", "Risposte");
  const esito = el("p", "sola__esito"); esito.setAttribute("aria-live", "polite");
  const tacche = el("ol", "sola__tacche"); tacche.setAttribute("aria-hidden", "true");
  const segni = domande.map(() => { const li = el("li"); tacche.append(li); return li; });
  palco.append(numero, carta, lista, esito, tacche);
  radice.append(palco);
  contenitore.append(radice);

  function striscia(testo, seme, classe = "sola__opzione", tag = "button") {
    const rnd = semina(seme);
    const b = el(tag, classe);
    b.style.setProperty("--strappo", strappo(rnd, 16, 3));
    b.style.setProperty("--r", `${((rnd() - .5) * 4).toFixed(1)}deg`);
    b.style.setProperty("--tinta", rnd() > .5 ? "var(--so-crema)" : "var(--so-crema-2)");
    return b;
  }

  function botto(b) {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("class", "sola__botto"); s.setAttribute("viewBox", "0 0 100 100"); s.setAttribute("aria-hidden", "true");
    const r = semina(indice + 40);
    s.innerHTML = `<polygon class="fuori" points="${stella(r, 13)}"/><polygon class="dentro" points="${stella(r, 11).replace(/[\d.]+,[\d.]+/g, (xy) => {
      const [x, y] = xy.split(",").map(Number); return `${(50 + (x - 50) * .62).toFixed(1)},${(50 + (y - 50) * .62).toFixed(1)}`;
    })}"/>`;
    b.append(s);
    const scritta = el("span", "sola__si", dati.giusto || "Sì!"); scritta.setAttribute("aria-hidden", "true");
    b.append(scritta);
    if (gsap) {
      gsap.fromTo(s, { scale: .2, rotation: -40, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: .55, ease: "back.out(2.4)" });
      gsap.fromTo(scritta, { scale: 2.4, rotation: 18, opacity: 0 }, { scale: 1, rotation: -8, opacity: 1, duration: .45, ease: "back.out(3)", delay: .12 });
    }
  }

  function mostra(prima) {
    const d = domande[indice];
    occupato = false;
    numero.textContent = due(indice + 1);
    domanda.textContent = d.domanda;
    esito.className = "sola__esito"; esito.textContent = "";
    bottoni = d.opzioni.map((o, k) => {
      const b = striscia(o.testo, indice * 13 + k + 1);
      b.type = "button";
      const num = el("kbd", "", String(k + 1)); num.setAttribute("aria-hidden", "true");
      b.append(num, el("span", "sola__testo", o.testo));
      b.addEventListener("click", () => scegli(b, o));
      return b;
    });
    lista.classList.remove("decisa");
    lista.classList.toggle("lunghe", d.opzioni.some((o) => o.testo.length > 22));
    lista.classList.toggle("due", d.opzioni.length === 2);
    lista.replaceChildren(...bottoni);
    if (gsap) {
      gsap.fromTo(carta, { y: -30, rotation: -5, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: .55, ease: "back.out(1.8)" });
      gsap.fromTo(bottoni, { x: (k) => (k % 2 ? 60 : -60), rotation: (k) => (k % 2 ? 8 : -8), opacity: 0 }, { x: 0, rotation: 0, opacity: 1, duration: .5, ease: "back.out(1.6)", stagger: .07, delay: .15, clearProps: "transform,opacity" });
      gsap.fromTo(numero, { scale: 1.5, opacity: 0 }, { scale: 1, opacity: 1, duration: .5, ease: "expo.out" });
    }
    if (!prima) domanda.focus({ preventScroll: true });
  }

  function scegli(b, o) {
    if (occupato || finito) return;
    occupato = true;
    const d = domande[indice];
    bottoni.forEach((x) => { x.disabled = true; });
    lista.classList.add("decisa");
    if (o.giusta) {
      giuste++;
      b.classList.add("giusta");
      segni[indice].className = "piena";
      esito.className = "sola__esito si";
      esito.textContent = dati.giusto || "Sì!";
      botto(b);
      dopo(riduciMovimento ? 900 : 1600, avanti);
    } else {
      b.classList.add("bruciata");
      segni[indice].className = "mancata";
      esito.className = "sola__esito no";
      esito.textContent = dati.sbagliato || "No! Era questa.";
      if (gsap) gsap.fromTo(b, { x: 0 }, { duration: .45, ease: "none", keyframes: { x: [0, -10, 9, -6, 3, 0] } });
      const giusta = bottoni[d.opzioni.findIndex((x) => x.giusta)];
      dopo(riduciMovimento ? 200 : 700, () => { giusta.classList.add("svelata"); botto(giusta); });
      dopo(riduciMovimento ? 1600 : 2800, avanti);
    }
  }

  function avanti() {
    indice++;
    if (indice >= domande.length) return chiudi();
    if (!gsap) return mostra(false);
    gsap.to([...bottoni, carta], { y: 40, rotation: (k) => (k % 2 ? 10 : -10), opacity: 0, duration: .3, ease: "power2.in", stagger: .03,
      onComplete: () => { gsap.set(carta, { clearProps: "transform,opacity" }); mostra(false); } });
  }

  function chiudi() {
    finito = true;
    numero.textContent = "";
    const tutte = giuste === domande.length;
    domanda.textContent = tutte ? (dati.vintoTitolo || "Tutte giuste!") : `${giuste} su ${domande.length}`;
    const elenco = domande.map((d, k) => {
      const r = striscia(d.giusta, 90 + k, "sola__voce", "p");
      r.append(el("span", "sola__voce-domanda", d.domanda), el("span", "sola__testo", d.giusta));
      return r;
    });
    lista.classList.remove("decisa", "lunghe", "due");
    lista.classList.add("finale");
    lista.replaceChildren(...elenco);
    esito.className = "sola__esito si";
    esito.textContent = dati.vinto || "";
    if (gsap) {
      gsap.fromTo(carta, { scale: 1.3, rotation: -6, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: .6, ease: "back.out(2)" });
      gsap.fromTo(elenco, { x: -50, opacity: 0 }, { x: 0, opacity: 1, duration: .45, ease: "power3.out", stagger: .1, delay: .25, clearProps: "transform,opacity" });
    }
    domanda.focus({ preventScroll: true });
    dopo(1600, () => onRisolto?.());
  }

  const tasti = (e) => {
    if (occupato || finito || e.ctrlKey || e.metaKey || e.altKey || !radice.isConnected) return;
    const n = Number(e.key);
    if (n >= 1 && n <= bottoni.length) { e.preventDefault(); bottoni[n - 1].click(); }
  };
  window.addEventListener("keydown", tasti);

  mostra(true);
  radice._sola = { giuste: () => domande.map((d) => d.opzioni.findIndex((o) => o.giusta)) };

  return {
    ferma() {
      window.removeEventListener("keydown", tasti);
      for (const t of timer) clearTimeout(t);
      timer.clear();
      if (window.gsap) window.gsap.killTweensOf(radice.querySelectorAll("*"));
    },
  };
}
