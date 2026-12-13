// Al buio: un'illustrazione della città di notte (tetti, la luna, una fermata con una coppia e una valigia).
// È tutto buio. Il mouse è una torcia: dove passa il fascio caldo, il disegno si vede.
// Sotto il buio la città vive: le finestre si accendono e si spengono a ondate, come case vere.
// Nel disegno sono nascoste le lettere della parola: cliccandole si accende la loro finestra e volano nella riga.
// Con l'ultima il buio si scioglie e la città si accende tutta, da sinistra a destra.
// Immagini: assets/img/buio-citta.webp (finestre spente) e assets/img/buio-luci.webp (solo le finestre accese).
// API: creaBuio(contenitore, dati, { riduciMovimento, onRisolto }) -> { ferma() }

const L = 2000, H = 1125;   // misure dell'illustrazione
const NS = "http://www.w3.org/2000/svg";
const CITTA = "assets/img/buio-citta.webp", LUCI = "assets/img/buio-luci.webp";

// Le finestre accese nell'illustrazione [x, y, larghezza, altezza], ricavate dall'immagine.
const FINESTRE = [[51, 637, 72, 121], [221, 814, 78, 155], [435, 1002, 43, 52], [470, 982, 33, 69], [611, 905, 35, 100],
  [613, 788, 35, 58], [615, 746, 36, 52], [877, 784, 42, 85], [1155, 668, 33, 45], [1291, 714, 32, 62], [1324, 633, 26, 59],
  [1377, 660, 36, 82], [1413, 575, 30, 55], [1499, 662, 59, 91], [1608, 568, 42, 39], [1623, 663, 50, 90], [1631, 782, 53, 96],
  [1634, 907, 52, 82], [1700, 568, 41, 65], [1737, 777, 50, 94], [1745, 900, 42, 81], [1841, 897, 42, 76], [1889, 571, 40, 64]];

// Dove sono nascoste le lettere: finestre spente, il manifesto della pensilina, il display, la valigia.
// tipo "finestra": quando la trovi si accende.
const POSTI = [
  { x: 228, y: 648, w: 45, h: 86, size: 40, tipo: "finestra" },                       // abbaino a sinistra
  { x: 1736, y: 671, w: 34, h: 69, size: 34, tipo: "finestra" },                      // palazzo a destra, sotto il tetto
  { x: 56, y: 846, w: 70, h: 112, size: 50, tipo: "finestra" },                       // finestra con le persiane
  { x: 1118, y: 846, w: 52, h: 68, size: 38, tipo: "manifesto", colore: "#8a3a2a" },  // orari nella pensilina
  { x: 1501, y: 786, w: 48, h: 58, size: 38, tipo: "finestra" },                      // palazzo a destra, piano basso
  { x: 1372, y: 980, w: 44, h: 60, size: 28, tipo: "valigia", colore: "#2a2738" },    // valigia
  { x: 1404, y: 808, w: 44, h: 30, size: 24, tipo: "display", colore: "#2a3b78" },    // display della fermata
];
const LETTERA = "#8b93e6";

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}
function svg(classe) {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("viewBox", `0 0 ${L} ${H}`);
  s.setAttribute("class", classe);
  return s;
}
const assoluto = (p) => new URL(p, document.baseURI).href;
// una finestra accesa: un ritaglio dell'immagine delle luci, grande quanto la finestra
const ritaglio = ([x, y, w, h], classe, extra = "") =>
  `<svg class="${classe}" ${extra} x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" overflow="hidden"><image href="${assoluto(LUCI)}" width="${L}" height="${H}"/></svg>`;

export function creaBuio(contenitore, dati, { riduciMovimento = false, onRisolto } = {}) {
  const parola = String(dati.parola || "VIAGGIO").toUpperCase();
  const timer = new Set();
  const dopo = (ms, fn) => { const t = setTimeout(() => { timer.delete(t); fn(); }, ms); timer.add(t); };
  const posti = POSTI.slice(0, parola.length).map((p, i) => ({ ...p, lettera: parola[i], i, cx: p.x + p.w / 2, cy: p.y + p.h / 2 }));

  // ---------- struttura ----------
  const consegna = el("div", "consegna consegna--buio");
  consegna.append(el("p", "consegna__etichetta", "La tua missione"), el("p", "consegna__testo", dati.consegna || ""));

  const palco = el("div", "buio");

  const scena = svg("buio__scena");
  scena.setAttribute("role", "img");
  scena.setAttribute("aria-label", dati.descrizione || "Una città di notte: tetti, la luna e una fermata del bus dove una coppia aspetta con una valigia.");
  let lettere = "";
  for (const p of posti) {
    lettere += `<text x="${p.cx}" y="${p.cy + p.size * .36}" text-anchor="middle" font-family="Bodoni Moda, Didot, Georgia, serif" font-weight="600" font-size="${p.size}" fill="${p.colore || LETTERA}" opacity=".9">${p.lettera}</text>`;
  }
  scena.innerHTML = `<defs>
      <radialGradient id="buio-bagliore"><stop offset=".3" stop-color="#ffb45a" stop-opacity=".55"/><stop offset="1" stop-color="#ffb45a" stop-opacity="0"/></radialGradient>
      <linearGradient id="buio-vetro-acceso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd690"/><stop offset="1" stop-color="#f0a04a"/></linearGradient>
    </defs>
    <image href="${assoluto(CITTA)}" width="${L}" height="${H}"/>
    <g class="buio__finestre">${FINESTRE.map((f, i) => ritaglio(f, "buio__fin", `data-i="${i}"`)).join("")}</g>
    ${lettere}
    <g class="buio__trovate"></g>`;
  const finEl = [...scena.querySelectorAll(".buio__fin")];
  const trovate = scena.querySelector(".buio__trovate");

  const notte = el("canvas", "buio__notte");
  notte.setAttribute("aria-hidden", "true");

  const tocchi = svg("buio__tocchi");
  const bersagli = posti.map((p) => {
    const t = document.createElementNS(NS, "rect");
    const m = 12;
    t.setAttribute("x", p.x - m); t.setAttribute("y", p.y - m);
    t.setAttribute("width", p.w + 2 * m); t.setAttribute("height", p.h + 2 * m);
    t.setAttribute("class", "buio__tocco");
    t.setAttribute("tabindex", "0");
    t.setAttribute("role", "button");
    t.setAttribute("aria-label", `Lettera nascosta ${p.i + 1} di ${posti.length}`);
    tocchi.append(t);
    return t;
  });

  const invito = el("p", "buio__invito", "Muovi il mouse: la torcia sei tu.");
  invito.setAttribute("aria-hidden", "true");
  palco.append(scena, notte, tocchi, invito);

  const riga = el("div", "buio__riga");
  riga.setAttribute("role", "group");
  riga.setAttribute("aria-label", "Lettere trovate");
  const caselle = posti.map(() => { const c = el("span", "buio__casella"); riga.append(c); return c; });
  const conta = el("p", "buio__conta", `0 di ${posti.length} lettere`);
  const esito = el("p", "buio__esito");
  esito.setAttribute("aria-live", "polite");

  contenitore.append(consegna, palco, riga, conta, esito);

  // ---------- la città che vive ----------
  // Un'onda va da una parte all'altra della città e torna (16 s): dove passa la gente rientra e accende,
  // lontano va a dormire e spegne. In mezzo, qualche luce si accende o si spegne a caso.
  finEl.forEach((e) => { if (Math.random() < .35) e.classList.add("on"); });
  const vitaInizio = performance.now();
  function respira() {
    const t = (performance.now() - vitaInizio) / 1000;
    const fronte = (1 - Math.cos(t * Math.PI * 2 / 16)) / 2 * (L + 300) - 150;
    for (let k = 0; k < 2; k++) {
      const e = finEl[Math.floor(Math.random() * finEl.length)];
      const [x, , w] = FINESTRE[e.dataset.i], d = Math.abs(x + w / 2 - fronte);
      const on = e.classList.contains("on");
      if (d < 300) { if (!on && Math.random() < .7) e.classList.add("on"); }
      else if (d > 650) { if (on && Math.random() < .35) e.classList.remove("on"); }
      else if (Math.random() < .1) e.classList.toggle("on");
    }
  }
  const vita = setInterval(respira, riduciMovimento ? 1200 : 260);

  // ---------- la torcia ----------
  const ctx = notte.getContext("2d");
  let W = 0, Hc = 0, dpr = 1, scala = 1;
  const fascio = { x: L * .3, y: 260, tx: L * .3, ty: 260 };   // in coordinate dell'illustrazione
  let mosso = false, buio = .995, finito = false, visibile = true, rafId = 0;
  const t0 = performance.now();
  const polvere = Array.from({ length: riduciMovimento ? 0 : 26 }, (_, i) => ({ a: i * 2.4, d: Math.random(), v: .2 + Math.random() * .6, s: .6 + Math.random() * 1.4 }));

  function misura() {
    const r = palco.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = Math.max(1, Math.round(r.width * dpr)); Hc = Math.max(1, Math.round(r.height * dpr));
    notte.width = W; notte.height = Hc;
    scala = W / L;
    disegna(performance.now());
  }
  function disegna(ora) {
    const R = 190 * scala;
    const x = fascio.x * scala, y = fascio.y * scala;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, Hc);
    if (buio <= 0.001) return;
    ctx.fillStyle = `rgba(3, 4, 24, ${buio})`;
    ctx.fillRect(0, 0, W, Hc);
    ctx.globalCompositeOperation = "destination-out";
    // il cono, dalla torcia in basso al cerchio
    const sx = W * .5, sy = Hc * 1.12;
    const ang = Math.atan2(y - sy, x - sx), nx = -Math.sin(ang), ny = Math.cos(ang);
    const cono = ctx.createLinearGradient(sx, sy, x, y);
    cono.addColorStop(0, "rgba(0,0,0,0)"); cono.addColorStop(1, "rgba(0,0,0,.3)");
    ctx.fillStyle = cono;
    ctx.beginPath();
    ctx.moveTo(sx - nx * R * .12, sy - ny * R * .12); ctx.lineTo(x - nx * R * .8, y - ny * R * .8);
    ctx.lineTo(x + nx * R * .8, y + ny * R * .8); ctx.lineTo(sx + nx * R * .12, sy + ny * R * .12);
    ctx.closePath(); ctx.fill();
    // il cerchio di luce
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(.55, "rgba(0,0,0,.97)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    // luce calda e un po' di polvere nel fascio
    ctx.globalCompositeOperation = "source-over";
    const caldo = ctx.createRadialGradient(x, y, 0, x, y, R);
    caldo.addColorStop(0, `rgba(255, 196, 120, ${.16 * buio})`); caldo.addColorStop(1, "rgba(255, 170, 90, 0)");
    ctx.fillStyle = caldo;
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    const tt = (ora - t0) / 1000;
    for (const p of polvere) {
      const rr = R * (.15 + .75 * ((p.d + tt * p.v * .08) % 1));
      const px = x + Math.cos(p.a + tt * p.v * .3) * rr, py = y + Math.sin(p.a * 1.3 + tt * p.v * .25) * rr * .8;
      ctx.fillStyle = `rgba(255, 236, 200, ${.5 * buio * (1 - rr / R)})`;
      ctx.beginPath(); ctx.arc(px, py, p.s * dpr, 0, Math.PI * 2); ctx.fill();
    }
  }
  function ciclo(ora) {
    rafId = 0;
    if (!mosso && !riduciMovimento && !finito) {   // prima di muovere il mouse la luce vaga nel cielo
      const tt = (ora - t0) / 1000;
      fascio.tx = L * .5 + Math.sin(tt * .35) * L * .32;
      fascio.ty = 250 + Math.sin(tt * .6) * 90;
    }
    const k = riduciMovimento ? 1 : .2;
    fascio.x += (fascio.tx - fascio.x) * k; fascio.y += (fascio.ty - fascio.y) * k;
    disegna(ora);
    if (visibile && buio > 0.001) rafId = requestAnimationFrame(ciclo);
  }
  const avvia = () => { if (!rafId && visibile) rafId = requestAnimationFrame(ciclo); };

  function puntaA(clientX, clientY) {
    const r = palco.getBoundingClientRect();
    fascio.tx = (clientX - r.left) / r.width * L;
    fascio.ty = (clientY - r.top) / r.height * H;
    if (!mosso) { mosso = true; invito.classList.add("via"); }
    avvia();
  }
  const suMuovi = (e) => puntaA(e.clientX, e.clientY);
  palco.addEventListener("pointermove", suMuovi);
  palco.addEventListener("pointerdown", suMuovi);

  // ---------- le lettere ----------
  let quante = 0;
  function prendi(p) {
    if (p.presa || finito) return;
    p.presa = true; quante++;
    const t = bersagli[p.i];
    t.setAttribute("tabindex", "-1"); t.classList.add("presa"); t.removeAttribute("role"); t.setAttribute("aria-hidden", "true");
    // la sua finestra si accende, con la lettera in controluce; gli oggetti si scaldano appena
    const g = p.tipo === "finestra"
      ? `<rect x="${p.x - 14}" y="${p.y - 14}" width="${p.w + 28}" height="${p.h + 28}" fill="url(#buio-bagliore)"/>
         <rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="url(#buio-vetro-acceso)" opacity=".92"/>
         <text x="${p.cx}" y="${p.cy + p.size * .36}" text-anchor="middle" font-family="Bodoni Moda, Didot, Georgia, serif" font-weight="600" font-size="${p.size}" fill="#6e3410">${p.lettera}</text>`
      : `<ellipse cx="${p.cx}" cy="${p.cy}" rx="${p.w}" ry="${p.h * .8}" fill="url(#buio-bagliore)"/>`;
    trovate.insertAdjacentHTML("beforeend", `<g class="buio__nuova">${g}</g>`);
    // la lettera vola nella riga
    const casella = caselle[p.i];
    const da = t.getBoundingClientRect(), a = casella.getBoundingClientRect();
    const volo = el("span", "buio__volo", p.lettera);
    volo.style.left = `${da.left + da.width / 2}px`; volo.style.top = `${da.top + da.height / 2}px`;
    document.body.append(volo);
    const metti = () => { volo.remove(); casella.textContent = p.lettera; casella.classList.add("piena"); };
    if (riduciMovimento) metti();
    else {
      const dx = a.left + a.width / 2 - (da.left + da.width / 2), dy = a.top + a.height / 2 - (da.top + da.height / 2);
      volo.animate([
        { transform: "translate(-50%, -50%) scale(.6)", opacity: 0 },
        { transform: "translate(-50%, -50%) scale(1.5)", opacity: 1, offset: .18 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1)`, opacity: 1 },
      ], { duration: 900, easing: "cubic-bezier(.5,0,.2,1)" }).onfinish = metti;
    }
    conta.textContent = `${quante} di ${posti.length} lettere`;
    esito.textContent = quante < posti.length ? `Trovata una ${p.lettera}.` : "";
    if (quante === posti.length) dopo(riduciMovimento ? 0 : 950, vittoria);
  }
  bersagli.forEach((t, i) => {
    t.addEventListener("click", () => prendi(posti[i]));
    t.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); prendi(posti[i]); } });
    t.addEventListener("focus", () => { fascio.tx = posti[i].cx; fascio.ty = posti[i].cy; if (!mosso) { mosso = true; invito.classList.add("via"); } avvia(); });
  });

  function vittoria() {
    finito = true;
    clearInterval(vita);
    palco.classList.add("vinto");
    riga.classList.add("vinta");
    // il buio si scioglie e la città si accende tutta, da sinistra a destra
    const durata = riduciMovimento ? 1 : 1800, inizio = performance.now(), da = buio;
    const sfuma = (ora) => {
      const k = Math.min(1, (ora - inizio) / durata);
      buio = da * (1 - k * k * (3 - 2 * k));
      disegna(ora);
      if (k < 1) requestAnimationFrame(sfuma);
    };
    requestAnimationFrame(sfuma);
    finEl.forEach((e) => e.classList.remove("on"));
    [...finEl].sort((a, b) => FINESTRE[a.dataset.i][0] - FINESTRE[b.dataset.i][0])
      .forEach((e, i) => dopo(riduciMovimento ? 0 : 500 + i * 90, () => e.classList.add("on")));
    dopo(riduciMovimento ? 0 : 1600, () => { esito.textContent = dati.vinto || `${parola}.`; });
    dopo(riduciMovimento ? 0 : 3000, () => onRisolto?.());
  }

  // ---------- avvio e pulizia ----------
  const ro = new ResizeObserver(misura);
  ro.observe(palco);
  const io = new IntersectionObserver(([v]) => { visibile = v.isIntersecting; if (visibile) avvia(); });
  io.observe(palco);
  misura();
  avvia();
  palco._buio = { L, H, posti: posti.map((p) => ({ lettera: p.lettera, cx: p.cx, cy: p.cy })), prendi: (i) => prendi(posti[i]) };

  return {
    ferma() {
      cancelAnimationFrame(rafId); rafId = 0;
      ro.disconnect(); io.disconnect();
      timer.forEach(clearTimeout); timer.clear(); clearInterval(vita);
      document.querySelectorAll(".buio__volo").forEach((v) => v.remove());
    },
  };
}
