// Le nostre date: un quiz a pezzi di carta. Un grande foglio blu, la domanda su un ritaglio bianco,
// quattro risposte ritagliate e incollate storte. Quella giusta viene cerchiata a pastello (e partono le stelline),
// quella sbagliata viene barrata in rosso e resta lì. Alla fine le date, in ordine, diventano un piccolo diario.
// Le risposte sono mescolate sempre allo stesso modo. Da tastiera si risponde con 1, 2, 3, 4.
// API: creaDate(contenitore, dati, { riduciMovimento, onRisolto }) -> { ferma() }

const NS = "http://www.w3.org/2000/svg";
const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}
// numeri casuali ripetibili: la stessa domanda ha sempre lo stesso ordine e gli stessi ritagli
function semina(n) {
  let s = (n * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
// un bordo strappato: un poligono che gira attorno al rettangolo con piccoli denti irregolari
function strappo(rnd, denti = 22, quanto = 1.6) {
  const p = [];
  const lato = (x0, y0, x1, y1, n) => {
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      const j = (rnd() - .5) * 2 * quanto;
      p.push(`${(x + (y0 === y1 ? 0 : j)).toFixed(2)}% ${(y + (x0 === x1 ? 0 : j)).toFixed(2)}%`);
    }
  };
  const m = quanto;
  lato(m, m, 100 - m, m, denti); lato(100 - m, m, 100 - m, 100 - m, Math.round(denti / 3));
  lato(100 - m, 100 - m, m, 100 - m, denti); lato(m, 100 - m, m, m, Math.round(denti / 3));
  return `polygon(${p.join(",")})`;
}
const dataDi = (s) => {
  const m = String(s).toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
  if (!m || !MESI.includes(m[2])) return null;
  return new Date(+m[3], MESI.indexOf(m[2]), +m[1]);
};

// ---------- scarabocchi a pastello (disegnati qui, nello stile dei riferimenti) ----------
const DEFS = `<svg class="date__defs" width="0" height="0" aria-hidden="true"><defs>
  <filter id="date-pastello" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" result="onde"/>
    <feDisplacementMap in="SourceGraphic" in2="onde" scale="5" result="mosso"/>
    <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="9" result="grana"/>
    <feColorMatrix in="grana" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 2.55" result="buchi"/>
    <feComposite in="mosso" in2="buchi" operator="in"/>
  </filter>
  <filter id="date-segno" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="2" result="onde"/>
    <feDisplacementMap in="SourceGraphic" in2="onde" scale="3"/>
  </filter>
</defs></svg>`;
const STELLINA = "M0-50C5-12 12-5 50 0 12 5 5 12 0 50-5 12-12 5-50 0-12-5-5-12 0-50Z";
const SCARABOCCHI = {
  stelline: `<svg viewBox="-60 -60 260 280"><g filter="url(#date-pastello)">
    <path d="${STELLINA}" transform="translate(30 40) scale(.9)"/><path d="${STELLINA}" transform="translate(110 20) scale(.35)"/>
    <path d="${STELLINA}" transform="translate(140 120) scale(.85) rotate(8)"/><path d="${STELLINA}" transform="translate(20 160) scale(.6) rotate(-12)"/></g></svg>`,
  spirale: (() => {
    let d = "";
    for (let a = 0; a < Math.PI * 7.2; a += .12) {
      const r = 6 + a * 6.2;
      d += `${d ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
    }
    return `<svg viewBox="-160 -160 320 320"><path d="${d}" fill="none" stroke="currentColor" stroke-width="22" stroke-linecap="round" filter="url(#date-segno)"/></svg>`;
  })(),
  scoppio: `<svg viewBox="-110 -110 220 220"><path filter="url(#date-pastello)" d="M0-100 18-38 70-72 44-16 104 0 44 16 70 72 18 38 0 100-18 38-70 72-44 16-104 0-44-16-70-72-18-38Z"/></svg>`,
  cuore: `<svg viewBox="-60 -55 120 110"><path filter="url(#date-pastello)" d="M0 44C-30 20-52 4-52-18-52-36-38-46-24-46-12-46-4-38 0-30 4-38 12-46 24-46 38-46 52-36 52-18 52 4 30 20 0 44Z"/></svg>`,
};
// il cerchio a pastello e la X rossa: disegnati sulla misura vera del ritaglio, così il tratto resta pieno e uguale
function segno(b, tipo) {
  const w = b.offsetWidth, h = b.offsetHeight;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", tipo === "cerchio" ? "date__cerchio" : "date__barra");
  svg.setAttribute("aria-hidden", "true");
  const m = tipo === "cerchio" ? 14 : 0;
  svg.setAttribute("viewBox", `${-m} ${-m} ${w + 2 * m} ${h + 2 * m}`);
  const tratti = tipo === "cerchio"
    ? [`M${w * .76} ${h * .02}C${w * .5} ${-h * .12} ${w * .08} ${-h * .02} ${-w * .015} ${h * .4}C${-w * .04} ${h * .86} ${w * .3} ${h * 1.1} ${w * .55} ${h * 1.06}C${w * .9} ${h * 1.02} ${w * 1.04} ${h * .72} ${w * 1.01} ${h * .4}C${w * .98} ${h * .1} ${w * .7} ${-h * .04} ${w * .42} ${h * .03}`]
    : [`M${w * .04} ${h * .14}L${w * .96} ${h * .86}`, `M${w * .95} ${h * .12}L${w * .05} ${h * .88}`];
  for (const d of tratti) {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d); p.setAttribute("pathLength", "1");
    svg.append(p);
  }
  b.append(svg);
}

export function creaDate(contenitore, dati, { riduciMovimento = false, onRisolto } = {}) {
  const gsap = riduciMovimento ? null : window.gsap;
  const domande = (dati.domande || []).map((d, i) => {
    const rnd = semina(i + 7);
    const opzioni = [d.giusta, ...(d.altre || [])].map((testo, k) => ({ testo, giusta: k === 0, r: rnd() }));
    opzioni.sort((a, b) => a.r - b.r);
    return { ...d, opzioni };
  });
  const timer = new Set();
  const dopo = (ms, fn) => { const t = setTimeout(() => { timer.delete(t); fn(); }, ms); timer.add(t); };
  let indice = 0, occupato = false, finito = false, errori = 0;

  const radice = el("div", "date");
  radice.insertAdjacentHTML("afterbegin", DEFS);
  if (dati.consegna) radice.append(el("p", "date__consegna", dati.consegna));

  // il foglio blu, con gli scarabocchi intorno
  const foglio = el("section", "date__foglio");
  for (const [nome, classe] of [["stelline", "a"], ["spirale", "b"], ["scoppio", "c"], ["cuore", "d"]]) {
    const s = el("span", `date__doodle date__doodle--${classe}`); s.setAttribute("aria-hidden", "true");
    s.innerHTML = SCARABOCCHI[nome];
    foglio.append(s);
  }
  const numero = el("p", "date__numero"); numero.setAttribute("aria-hidden", "true");
  const domanda = el("h3", "date__domanda"); domanda.tabIndex = -1;
  const contatore = el("p", "date__contatore");
  const risposte = el("div", "date__risposte");
  const esito = el("p", "date__esito"); esito.setAttribute("aria-live", "polite");
  // il "codice a barre" in basso: una tacca per domanda, si riempie man mano
  const tacche = el("ol", "date__tacche"); tacche.setAttribute("aria-hidden", "true");
  const segni = domande.map(() => { const li = el("li"); tacche.append(li); return li; });
  const codice = el("p", "date__codice", "2023 · 2026"); codice.setAttribute("aria-hidden", "true");
  const piede = el("div", "date__piede"); piede.append(tacche, codice);
  foglio.append(numero, contatore, domanda, risposte, esito, piede);
  radice.append(foglio);
  contenitore.append(radice);

  function ritaglio(testo, seme, classe) {
    const r = semina(seme);
    const b = el(classe === "date__risposta" ? "button" : "span", classe);
    b.style.setProperty("--giro", `${((r() - .5) * 5).toFixed(2)}deg`);
    b.style.setProperty("--strappo", strappo(r, 24, 1.5));
    b.append(el("span", "date__testo", testo));
    return b;
  }

  function mostra(primaVolta = false) {
    const d = domande[indice];
    numero.textContent = String(indice + 1).padStart(2, "0");
    contatore.textContent = `Domanda ${indice + 1} di ${domande.length}`;
    domanda.textContent = "";
    domanda.append(ritaglio(d.domanda, 100 + indice, "date__domanda-carta"));
    risposte.textContent = "";
    esito.textContent = ""; esito.className = "date__esito";
    d.opzioni.forEach((o, k) => {
      const b = ritaglio(o.testo, 200 + indice * 10 + k, "date__risposta");
      b.type = "button";
      b.prepend(el("kbd", "", String(k + 1)));
      b.addEventListener("click", () => rispondi(o, b));
      risposte.append(b);
    });
    if (gsap) {
      gsap.fromTo(domanda.firstChild, { y: -30, opacity: 0, scale: 1.08 }, { y: 0, opacity: 1, scale: 1, duration: .55, ease: "back.out(1.7)" });
      gsap.fromTo(risposte.children, { y: 34, opacity: 0, scale: 1.14, rotation: () => (Math.random() - .5) * 16 },
        { y: 0, opacity: 1, scale: 1, rotation: 0, duration: .5, ease: "back.out(2)", stagger: .07, delay: .18 });
      gsap.fromTo(numero, { yPercent: 30, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .6, ease: "power3.out" });
    }
    if (!primaVolta) domanda.focus({ preventScroll: true });
  }

  function scintille(b) {
    if (!gsap) return;
    const box = b.getBoundingClientRect(), fb = foglio.getBoundingClientRect();
    for (let i = 0; i < 7; i++) {
      const s = el("span", "date__scintilla"); s.setAttribute("aria-hidden", "true");
      s.innerHTML = `<svg viewBox="-50 -50 100 100"><path d="${STELLINA}"/></svg>`;
      foglio.append(s);
      const x = box.left - fb.left + box.width * (.1 + Math.random() * .8), y = box.top - fb.top + box.height / 2;
      const ang = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 60;
      gsap.set(s, { x, y, scale: 0 });
      gsap.to(s, { x: x + Math.cos(ang) * dist, y: y + Math.sin(ang) * dist * .7, scale: .5 + Math.random() * .7, rotation: (Math.random() - .5) * 120,
        duration: .7, ease: "power3.out" });
      gsap.to(s, { opacity: 0, duration: .35, delay: .55, onComplete: () => s.remove() });
    }
  }

  function rispondi(o, b) {
    if (occupato || finito || b.disabled) return;
    if (!o.giusta) {
      errori++;
      // un solo tentativo: la sbagliata viene barrata e si mostra quella giusta
      occupato = true;
      for (const x of risposte.children) x.disabled = true;
      b.classList.add("sbagliata");
      segno(b, "barra");
      esito.textContent = dati.sbagliato || "No! Era questa.";
      esito.className = "date__esito no";
      segni[indice].classList.add("mancata");
      if (gsap) gsap.fromTo(b, { x: -10 }, { x: 0, duration: .55, ease: "elastic.out(1.2, .3)" });
      const giusta = [...risposte.children][domande[indice].opzioni.findIndex((x) => x.giusta)];
      dopo(riduciMovimento ? 200 : 650, () => { giusta.classList.add("svelata"); segno(giusta, "cerchio"); });
      dopo(riduciMovimento ? 1600 : 2600, avanti);
      return;
    }
    occupato = true;
    b.classList.add("giusta");
    segno(b, "cerchio");
    for (const x of risposte.children) x.disabled = true;
    esito.textContent = dati.giusto || "Sì!";
    esito.className = "date__esito si";
    segni[indice].classList.add("piena");
    scintille(b);
    dopo(riduciMovimento ? 700 : 1250, avanti);
  }

  function avanti() {
    indice++;
    const fine = indice >= domande.length;
    const prosegui = () => { occupato = false; fine ? chiudi() : mostra(); };
    if (!gsap) return prosegui();
    gsap.to([domanda.firstChild, ...risposte.children], {
      y: -40, opacity: 0, rotation: () => (Math.random() - .5) * 24, duration: .35, ease: "power2.in", stagger: .03, onComplete: prosegui,
    });
  }

  // ---------- la fine: le date in ordine, come un diario ----------
  function chiudi() {
    finito = true;
    foglio.classList.add("finito");
    numero.textContent = "";
    contatore.textContent = "";
    domanda.textContent = "";
    const giuste = domande.length - errori;
    domanda.append(ritaglio(errori ? `${giuste} su ${domande.length}` : (dati.vintoTitolo || "Tutte giuste!"), 999, "date__domanda-carta"));
    risposte.textContent = "";
    risposte.classList.add("diario");
    const voci = domande.filter((d) => d.diario && dataDi(d.giusta)).sort((a, b) => dataDi(a.giusta) - dataDi(b.giusta));
    const ol = el("ol", "date__diario");
    voci.forEach((d, k) => {
      const li = ritaglio("", 500 + k, "date__voce");
      li.textContent = "";
      li.append(el("b", "", d.giusta), el("span", "", d.diario));
      const item = el("li"); item.append(li); ol.append(item);
    });
    risposte.append(ol);
    esito.className = "date__esito si";
    esito.textContent = dati.vinto || "";
    if (gsap) {
      gsap.fromTo(domanda.firstChild, { scale: 1.2, opacity: 0, rotation: -6 }, { scale: 1, opacity: 1, rotation: 0, duration: .6, ease: "back.out(2)" });
      gsap.fromTo(ol.querySelectorAll(".date__voce"), { x: -30, opacity: 0 }, { x: 0, opacity: 1, duration: .45, ease: "power3.out", stagger: .12, delay: .3 });
    }
    domanda.focus({ preventScroll: true });
    dopo(1600, () => onRisolto?.());
  }

  const tasti = (e) => {
    if (occupato || finito || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!radice.isConnected) return;
    const n = Number(e.key);
    if (n >= 1 && n <= risposte.children.length) { e.preventDefault(); risposte.children[n - 1].click(); }
  };
  window.addEventListener("keydown", tasti);

  mostra(true);
  radice._date = { domande: () => domande.map((d) => d.opzioni.findIndex((o) => o.giusta)) };

  return {
    ferma() {
      window.removeEventListener("keydown", tasti);
      for (const t of timer) clearTimeout(t);
      timer.clear();
      if (window.gsap) window.gsap.killTweensOf(radice.querySelectorAll("*"));
    },
  };
}
