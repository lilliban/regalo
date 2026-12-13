// Il labirinto del guinzaglio.
// In apertura un grande Jack Russell disegnato a inchiostro tiene in bocca un guinzaglio rosso; il pelo ondeggia mentre si scorre.
// Scendendo, il guinzaglio penzola lungo la pagina e, arrivato in fondo, disegna le pareti di un labirinto fitto.
// Il cane entra dall'angolo in basso a sinistra e va portato fino alla ciotola, all'uscita sul lato destro.
// API: creaLabirinto(contenitore, dati, { riduciMovimento, onRisolto }) -> { ferma() }

const NS = "http://www.w3.org/2000/svg";
const ROSSO = "#e2382c";

// ---------- il cane grande (disegno originale, viewBox 600 x 1000) ----------
// ciuffi di pelo: [x, y, direzione in gradi (0 = destra, 90 = giù), lunghezza]
const CIUFFI_SX = [
  [142, 118, 150, 34], [127, 176, 140, 38], [124, 236, 125, 40], [131, 296, 115, 42], [141, 344, 110, 36],
  [108, 472, 122, 44], [84, 542, 112, 48], [70, 622, 102, 46], [63, 702, 96, 50], [66, 790, 95, 44], [74, 872, 92, 40],
  [176, 300, 112, 26], [160, 905, 94, 34],
];
const CIUFFI_IN = [
  [252, 470, 100, 40], [350, 470, 80, 40], [218, 560, 106, 46], [300, 545, 90, 44], [382, 565, 74, 46],
  [258, 642, 96, 50], [342, 652, 84, 50], [196, 712, 102, 44], [404, 712, 78, 44], [300, 728, 90, 40],
  [240, 812, 95, 40], [362, 812, 85, 40], [300, 112, 90, 22],
];
function ciuffo([x, y, a, l], i) {
  const r = (a * Math.PI) / 180, ex = x + Math.cos(r) * l, ey = y + Math.sin(r) * l;
  const piega = (i % 2 ? 1 : -1) * l * 0.18;
  const mx = (x + ex) / 2 - Math.sin(r) * piega, my = (y + ey) / 2 + Math.cos(r) * piega;
  return `<path class="lab__ciuffo" style="--k:${((i * 37) % 7) - 3}" d="M${x} ${y} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}"/>`;
}
const specchio = ([x, y, a, l]) => [600 - x, y, 180 - a, l];
const CIUFFI = [...CIUFFI_SX, ...CIUFFI_SX.map(specchio), ...CIUFFI_IN].map(ciuffo).join("");

const CANE = `<svg class="lab__cane" viewBox="0 0 600 1000" aria-hidden="true">
  <path class="lab__pelo" d="M300 30 C380 30 450 60 470 130 C490 190 485 260 465 320 C455 370 470 420 500 470 C540 540 545 700 535 820 C530 880 524 930 506 968 C498 984 490 992 476 994 L124 994 C110 992 102 984 94 968 C76 930 70 880 65 820 C55 700 60 540 100 470 C130 420 145 370 135 320 C115 260 110 190 130 130 C150 60 220 30 300 30 Z"/>
  <path class="lab__macchia" d="M150 105 C200 78 262 92 272 132 C280 178 272 232 252 262 C226 288 176 282 150 256 C128 230 124 168 150 105 Z"/>
  <path class="lab__macchia" d="M450 105 C400 78 338 92 328 132 C320 178 328 232 348 262 C374 288 424 282 450 256 C472 230 476 168 450 105 Z"/>
  <path class="lab__macchia lab__macchia--scura" d="M478 560 C514 586 526 652 518 726 C492 704 468 642 478 560 Z"/>
  <g class="lab__orecchio lab__orecchio--sx"><path d="M178 94 C142 50 92 44 70 70 C80 112 100 152 128 190 C130 150 146 114 178 94 Z"/><path class="lab__tratto lab__tratto--fine" d="M88 74 C100 104 112 142 126 180"/></g>
  <g class="lab__orecchio lab__orecchio--dx"><path d="M422 94 C458 50 508 44 530 70 C520 112 500 152 472 190 C470 150 454 114 422 94 Z"/><path class="lab__tratto lab__tratto--fine" d="M512 74 C500 104 488 142 474 180"/></g>
  <g class="lab__tratto">
    <path d="M190 60 C250 34 350 34 410 60"/>
    <path d="M138 140 C120 196 122 262 138 330"/><path d="M462 140 C480 196 478 262 462 330"/>
    <path d="M140 340 C150 392 128 440 104 478"/><path d="M460 340 C450 392 472 440 496 478"/>
    <path d="M122 800 C116 870 116 930 118 986"/><path d="M478 800 C484 870 484 930 482 986"/>
    <path d="M246 770 C240 850 238 920 240 986"/><path d="M354 770 C360 850 362 920 360 986"/>
    <path d="M114 990 C130 958 230 958 246 990"/><path d="M354 990 C370 958 470 958 486 990"/>
    <path d="M300 318 L300 338"/><path d="M300 338 C285 356 262 356 248 346"/><path d="M300 338 C315 356 338 356 352 346"/>
  </g>
  <g class="lab__tratto lab__tratto--fine">
    <path d="M206 182 C220 172 238 172 252 180"/><path d="M394 182 C380 172 362 172 348 180"/>
    <path d="M160 960 l0 26"/><path d="M200 960 l0 26"/><path d="M400 960 l0 26"/><path d="M440 960 l0 26"/>
    <path d="M300 380 C292 420 296 450 300 470"/>
  </g>
  <g class="lab__ciuffi">${CIUFFI}</g>
  <g class="lab__occhi">
    <g class="lab__pupille">
      <ellipse cx="228" cy="214" rx="15" ry="17"/><ellipse cx="372" cy="214" rx="15" ry="17"/>
      <circle class="lab__luce" cx="233" cy="207" r="4.4"/><circle class="lab__luce" cx="377" cy="207" r="4.4"/>
    </g>
  </g>
  <path class="lab__naso" d="M262 282 C262 262 338 262 338 282 C338 302 314 318 300 318 C286 318 262 302 262 282 Z"/>
  <ellipse class="lab__luce" cx="284" cy="274" rx="8" ry="3.6" opacity=".75"/>
  <g class="lab__punti"><circle cx="262" cy="318" r="2.6"/><circle cx="252" cy="306" r="2.6"/><circle cx="338" cy="318" r="2.6"/><circle cx="348" cy="306" r="2.6"/></g>
  <path class="lab__ansa" d="M278 358 C264 430 258 500 272 548 C282 584 314 584 322 548 C332 500 328 430 316 360"/>
  <path class="lab__morso" d="M244 350 C270 366 330 366 356 350"/>
</svg>`;
const BOCCA = { x: 332, y: 360 };   // dove parte il guinzaglio lungo, in coordinate del disegno

// il cane piccolo del labirinto: la stessa testa, in miniatura
const CANINO = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <path class="lab__pelo" d="M22 52 C18 30 30 16 50 16 C70 16 82 30 78 52 C76 70 64 84 50 86 C36 84 24 70 22 52 Z"/>
  <path class="lab__macchia" d="M26 34 C32 24 46 24 48 34 C50 46 44 56 36 56 C28 56 24 46 26 34 Z"/>
  <path class="lab__macchia" d="M74 34 C68 24 54 24 52 34 C50 46 56 56 64 56 C72 56 76 46 74 34 Z"/>
  <path class="lab__macchia" d="M24 22 C16 16 6 18 2 26 C8 32 12 40 16 50 C18 38 20 28 24 22 Z" stroke="#1b1b1b" stroke-width="3"/>
  <path class="lab__macchia" d="M76 22 C84 16 94 18 98 26 C92 32 88 40 84 50 C82 38 80 28 76 22 Z" stroke="#1b1b1b" stroke-width="3"/>
  <path d="M22 52 C18 30 30 16 50 16 C70 16 82 30 78 52 C76 70 64 84 50 86 C36 84 24 70 22 52 Z" fill="none" stroke="#1b1b1b" stroke-width="3.5" stroke-linecap="round"/>
  <ellipse cx="38" cy="44" rx="4" ry="4.6" fill="#1b1b1b"/><ellipse cx="62" cy="44" rx="4" ry="4.6" fill="#1b1b1b"/>
  <path d="M43 62 C43 56 57 56 57 62 C57 67 52 70 50 70 C48 70 43 67 43 62 Z" fill="#1b1b1b"/>
  <path d="M50 70 L50 75 M50 75 C46 79 41 79 38 77 M50 75 C54 79 59 79 62 77" fill="none" stroke="#1b1b1b" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;
const CIOTOLA = `<svg viewBox="0 0 100 80" aria-hidden="true">
  <g class="lab__crocchette"><circle cx="34" cy="30" r="7"/><circle cx="48" cy="25" r="8"/><circle cx="62" cy="30" r="7"/><circle cx="42" cy="34" r="6"/><circle cx="56" cy="35" r="6"/></g>
  <path d="M8 38 L92 38 L80 70 L20 70 Z" fill="${ROSSO}" stroke="#1b1b1b" stroke-width="3.5" stroke-linejoin="round"/>
  <ellipse cx="50" cy="38" rx="42" ry="7" fill="${ROSSO}" stroke="#1b1b1b" stroke-width="3.5"/>
  <path d="M24 54 L76 54" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>
</svg>`;

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}
function svgEl(tag, attr = {}) {
  const e = document.createElementNS(NS, tag);
  for (const k in attr) e.setAttribute(k, attr[k]);
  return e;
}

// labirinto perfetto (DFS con seme fisso): restituisce i passaggi aperti tra celle
function generaLabirinto(N, seme = 20261228) {
  let s = seme;
  const caso = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const aperto = new Set();
  const chiave = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const visto = new Set([0]);
  const pila = [0];
  while (pila.length) {
    const c = pila[pila.length - 1], x = c % N, y = (c / N) | 0;
    const vicini = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]
      .filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N).map(([a, b]) => b * N + a).filter((v) => !visto.has(v));
    if (!vicini.length) { pila.pop(); continue; }
    const v = vicini[Math.floor(caso() * vicini.length)];
    aperto.add(chiave(c, v)); visto.add(v); pila.push(v);
  }
  return { passa: (a, b) => aperto.has(chiave(a, b)) };
}

// le pareti come grafo di punti della griglia; giri in profondità le percorrono tutte (un filo per ogni pezzo staccato)
function filoDellePareti(N, lab, ingresso, uscita) {
  const P = (x, y) => y * (N + 1) + x;
  const adiac = new Map();
  const aggiungi = (a, b) => { (adiac.get(a) || adiac.set(a, []).get(a)).push(b); (adiac.get(b) || adiac.set(b, []).get(b)).push(a); };
  for (let i = 0; i < N; i++) {   // bordo, tranne l'ingresso (a sinistra) e l'uscita (a destra)
    aggiungi(P(i, 0), P(i + 1, 0)); aggiungi(P(i, N), P(i + 1, N));
    if (i !== ingresso) aggiungi(P(0, i), P(0, i + 1));
    if (i !== uscita) aggiungi(P(N, i), P(N, i + 1));
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = y * N + x;
    if (x < N - 1 && !lab.passa(c, c + 1)) aggiungi(P(x + 1, y), P(x + 1, y + 1));
    if (y < N - 1 && !lab.passa(c, c + N)) aggiungi(P(x, y + 1), P(x + 1, y + 1));
  }
  const usati = new Set();
  const pezzi = [];
  const visita = (p, giro) => {
    for (const q of adiac.get(p) || []) {
      const k = p < q ? `${p}|${q}` : `${q}|${p}`;
      if (usati.has(k)) continue;
      usati.add(k); giro.push(q); visita(q, giro); giro.push(p);
    }
  };
  const partenze = [P(0, 0), ...adiac.keys()];
  for (const p of partenze) {
    if ((adiac.get(p) || []).every((q) => usati.has(p < q ? `${p}|${q}` : `${q}|${p}`))) continue;
    const giro = [p]; visita(p, giro); pezzi.push(giro.map((v) => [v % (N + 1), Math.floor(v / (N + 1))]));
  }
  return pezzi;
}

export function creaLabirinto(contenitore, dati, { riduciMovimento = false, onRisolto } = {}) {
  const N = dati.lato || 25;
  const lab = generaLabirinto(N, dati.seme || 20261228);
  const RIGA_IN = N - 1, RIGA_OUT = Math.floor(N / 2);   // ingresso in basso a sinistra, uscita a metà del lato destro
  const pezzi = filoDellePareti(N, lab, RIGA_IN, RIGA_OUT);
  const partenza = { x: -1, y: RIGA_IN }, arrivo = { x: N, y: RIGA_OUT };
  let pos = { ...partenza }, completo = riduciMovimento, vinto = false, raf = 0, t0 = performance.now(), fermo = false;

  // si può passare da (x,y) a (nx,ny)?
  function passa(x, y, nx, ny) {
    const dentro = (a, b) => a >= 0 && b >= 0 && a < N && b < N;
    if (dentro(x, y) && dentro(nx, ny)) return lab.passa(y * N + x, ny * N + nx);
    const tra = (a, b, c, d) => (x === a && y === b && nx === c && ny === d) || (x === c && y === d && nx === a && ny === b);
    return tra(-1, RIGA_IN, 0, RIGA_IN) || tra(N - 1, RIGA_OUT, N, RIGA_OUT);
  }

  // ---------- struttura ----------
  const radice = el("div", "lab");

  const eroe = el("section", "lab__eroe");
  const titolo = el("div", "lab__eroe-sx");
  const destra = el("div", "lab__eroe-dx");
  destra.append(el("p", "lab__sotto", dati.sottotitolo || ""), el("p", "lab__frase", dati.frase || "Fino alla ciotola!"));
  const figura = el("div", "lab__figura");
  figura.innerHTML = CANE;
  eroe.append(figura, titolo, destra);

  const discesa = el("section", "lab__discesa");
  const bolle = el("div", "lab__bolle"); bolle.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 5; i++) bolle.append(el("i"));
  const consegna = el("div", "consegna consegna--lab");
  consegna.append(el("p", "consegna__etichetta", "La tua missione"), el("p", "consegna__testo", dati.consegna || ""));
  discesa.append(bolle, consegna);

  const zona = el("section", "lab__zona");
  const campo = el("div", "lab__campo");
  campo.setAttribute("role", "application");
  campo.setAttribute("aria-label", "Labirinto: porta il cane fino alla ciotola con le frecce della tastiera");
  campo.tabIndex = 0;
  campo._labirinto = { N, partenza, arrivo, passa };   // per le prove automatiche
  const ciotola = el("div", "lab__ciotola"); ciotola.innerHTML = CIOTOLA;
  const pedina = el("div", "lab__pedina"); pedina.innerHTML = CANINO;
  const ingresso = el("p", "lab__ingresso", "Entra");
  ingresso.setAttribute("aria-hidden", "true");
  const impronte = svgEl("svg", { class: "lab__impronte", viewBox: `0 0 ${N} ${N}`, "aria-hidden": "true" });
  campo.append(impronte, ingresso, ciotola, pedina);
  const comandi = el("div", "lab__comandi");
  [["↑", 0, -1, "Su"], ["←", -1, 0, "Sinistra"], ["↓", 0, 1, "Giù"], ["→", 1, 0, "Destra"]].forEach(([s, dx, dy, nome]) => {
    const b = el("button", "lab__tasto", s); b.type = "button"; b.setAttribute("aria-label", nome);
    let ripeti = 0;
    const smetti = () => clearInterval(ripeti);
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); muovi(dx, dy); smetti(); ripeti = setInterval(() => muovi(dx, dy), 130); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((t) => b.addEventListener(t, smetti));
    b.addEventListener("click", (e) => { if (e.detail === 0) muovi(dx, dy); });   // tastiera
    comandi.append(b);
  });
  const esito = el("p", "lab__esito");
  esito.setAttribute("aria-live", "polite");
  esito.textContent = completo ? (dati.via || "") : "";
  zona.append(campo, comandi, esito);

  // il guinzaglio: un unico SVG sopra tutto, coordinate in pixel della radice
  const tela = svgEl("svg", { class: "lab__guinzaglio", "aria-hidden": "true" });
  const ombraA = svgEl("path", { class: "lab__filo lab__filo--ombra" }), filoA = svgEl("path", { class: "lab__filo" });
  const ombraB = svgEl("path", { class: "lab__filo lab__filo--ombra lab__filo--muro" }), filoB = svgEl("path", { class: "lab__filo lab__filo--muro" });
  const pavimento = svgEl("rect", { class: "lab__pavimento" });
  tela.append(pavimento, ombraA, ombraB, filoA, filoB);

  radice.append(tela, eroe, discesa, zona);
  contenitore.append(radice);

  // il titolo della carta va sopra il cane, a sinistra, come nel manifesto
  queueMicrotask(() => {
    const h = radice.closest(".velo__dentro")?.querySelector(".velo__titolo");
    if (h) titolo.append(h);
  });

  // ---------- geometria ----------
  const velo = () => radice.closest(".velo") || document.getElementById("velo");
  let g = null;
  function misura() {
    const r = radice.getBoundingClientRect();
    const cr = figura.querySelector("svg").getBoundingClientRect();
    const k = cr.width / 600;
    const bocca = { x: cr.left - r.left + BOCCA.x * k, y: cr.top - r.top + BOCCA.y * k };
    const cr2 = campo.getBoundingClientRect();
    const m = { x: cr2.left - r.left, y: cr2.top - r.top, lato: cr2.width };
    tela.setAttribute("width", r.width); tela.setAttribute("height", r.height);
    tela.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
    const cella = m.lato / N;
    const dB = pezzi.map((pz) => pz.map(([x, y], i) => `${i ? "L" : "M"}${(m.x + x * cella).toFixed(1)} ${(m.y + y * cella).toFixed(1)}`).join("")).join("");
    filoB.setAttribute("d", dB); ombraB.setAttribute("d", dB);
    Object.entries({ x: m.x, y: m.y, width: m.lato, height: m.lato }).forEach(([a, v]) => pavimento.setAttribute(a, v));
    radice.style.setProperty("--spessore", `${Math.max(2.5, cella * .2).toFixed(1)}px`);
    radice.style.setProperty("--cella", `${cella}px`);
    g = { r, bocca, m, cella, k, lenB: filoB.getTotalLength(), lenA: 0 };
    disegnaFiloA(0);
    g.lenA = filoA.getTotalLength();
    posiziona(false);
    aggiornaScorrimento();
  }
  // il guinzaglio che penzola: scende sul petto del cane, fa un ricciolo vicino alle zampe e corre al labirinto
  function disegnaFiloA(o) {
    if (!g) return;
    const { bocca: b, m, k } = g;
    const zampe = b.y + 640 * k;   // altezza delle zampe
    const q = (x, y, peso = 0) => `${(x + o * peso).toFixed(1)} ${y.toFixed(1)}`;
    const sx = b.x - 250 * k;      // il ricciolo cade a sinistra delle zampe
    const d = `M${q(b.x, b.y)}`
      + ` C${q(b.x + 30 * k, b.y + 160 * k, 10)} ${q(b.x - 40 * k, zampe - 220 * k, 22)} ${q(sx + 40 * k, zampe - 40 * k, 30)}`
      + ` C${q(sx + 10 * k, zampe + 10 * k, 30)} ${q(sx - 70 * k, zampe + 30 * k, 32)} ${q(sx - 60 * k, zampe - 20 * k, 30)}`
      + ` C${q(sx - 50 * k, zampe - 60 * k, 28)} ${q(sx + 10 * k, zampe - 40 * k, 26)} ${q(sx + 20 * k, zampe + 40 * k, 22)}`
      + ` C${q(sx + 30 * k, zampe + 260 * k, 10)} ${q(m.x - 30, m.y - 320, 2)} ${q(m.x, m.y)}`;
    filoA.setAttribute("d", d); ombraA.setAttribute("d", d);
  }

  // ---------- lo scorrimento disegna il guinzaglio e muove il pelo ----------
  let fA = 0, fB = 0, ultimoScroll = 0, vento = 0;
  function aggiornaScorrimento() {
    if (!g) return;
    const v = velo();
    const alto = v ? v.clientHeight : innerHeight;
    const rv = v ? v.getBoundingClientRect().top : 0;
    const rr = radice.getBoundingClientRect().top - rv;
    const punta = alto * .78 - rr;
    fA = Math.min(1, Math.max(0, (punta - g.bocca.y) / (g.m.y - g.bocca.y)));
    fB = Math.min(1, Math.max(0, (punta - g.m.y) / (g.m.lato * .8)));
    if (completo) { fA = 1; fB = 1; }
    if (fB >= 1 && !completo) {
      completo = true;
      radice.classList.add("pronto");
      esito.textContent = dati.via || "";
    }
    for (const [p, len, f] of [[filoA, g.lenA, fA], [ombraA, g.lenA, fA], [filoB, g.lenB, fB], [ombraB, g.lenB, fB]]) {
      p.style.strokeDasharray = `${len} ${len}`;
      p.style.strokeDashoffset = String(len * (1 - f));
    }
    radice.style.setProperty("--scorri", (punta / g.r.height).toFixed(3));
    const st = v ? v.scrollTop : 0;
    vento = Math.max(-1, Math.min(1, vento + (st - ultimoScroll) * .012));
    ultimoScroll = st;
  }

  // ---------- il gioco ----------
  function posiziona(anima = true) {
    if (!g) return;
    pedina.style.setProperty("--x", pos.x); pedina.style.setProperty("--y", pos.y);
    ciotola.style.setProperty("--x", arrivo.x); ciotola.style.setProperty("--y", arrivo.y);
    ingresso.style.setProperty("--y", partenza.y);
    pedina.classList.toggle("senza-transizione", !anima);
  }
  function muovi(dx, dy) {
    if (!completo || vinto) return;
    const nx = pos.x + dx, ny = pos.y + dy;
    if (dx) pedina.style.setProperty("--verso", dx < 0 ? -1 : 1);
    if (!passa(pos.x, pos.y, nx, ny)) {
      pedina.classList.remove("sbatte"); void pedina.offsetWidth; pedina.classList.add("sbatte");
      return;
    }
    // un'impronta di zampa dove è passato
    if (pos.x >= 0 && pos.x < N) {
      const ang = Math.atan2(dy, dx) * 180 / Math.PI + 90;
      const impronta = svgEl("g", { transform: `translate(${pos.x + .5} ${pos.y + .5}) rotate(${ang}) scale(.07)` });
      impronta.innerHTML = '<ellipse cx="0" cy="1.2" rx="2.2" ry="1.8"/><circle cx="-2.2" cy="-1.6" r=".9"/><circle cx="-.8" cy="-2.8" r=".9"/><circle cx=".8" cy="-2.8" r=".9"/><circle cx="2.2" cy="-1.6" r=".9"/>';
      impronte.append(impronta);
    }
    pos = { x: nx, y: ny };
    pedina.classList.remove("passo"); void pedina.offsetWidth; pedina.classList.add("passo");
    posiziona();
    if (pos.x === arrivo.x && pos.y === arrivo.y) vittoria();
  }
  function vittoria() {
    vinto = true;
    radice.classList.add("vinto");
    esito.textContent = dati.vinto || "";
    comandi.querySelectorAll("button").forEach((b) => (b.disabled = true));
    setTimeout(() => !fermo && onRisolto?.(), riduciMovimento ? 0 : 1100);
  }

  const DIREZIONI = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0] };
  const suTasto = (e) => {
    if (!completo || vinto || e.ctrlKey || e.metaKey || e.altKey || !radice.isConnected) return;
    const dir = DIREZIONI[e.key];
    if (!dir) return;
    // le frecce muovono il cane solo quando il labirinto è sullo schermo; altrimenti scorrono la pagina
    const rc = campo.getBoundingClientRect();
    if (rc.bottom < innerHeight * .25 || rc.top > innerHeight * .75) return;
    e.preventDefault();
    muovi(...dir);
  };
  document.addEventListener("keydown", suTasto);

  // swipe sul labirinto, oppure clic: il cane fa un passo verso il punto toccato
  let inizio = null;
  campo.addEventListener("pointerdown", (e) => { inizio = { x: e.clientX, y: e.clientY }; });
  campo.addEventListener("pointerup", (e) => {
    if (!inizio) return;
    let dx = e.clientX - inizio.x, dy = e.clientY - inizio.y;
    inizio = null;
    if (Math.hypot(dx, dy) < 12) {
      const pr = pedina.getBoundingClientRect();
      dx = e.clientX - (pr.left + pr.width / 2); dy = e.clientY - (pr.top + pr.height / 2);
    }
    if (Math.abs(dx) > Math.abs(dy)) muovi(Math.sign(dx), 0); else muovi(0, Math.sign(dy));
  });

  // ---------- animazione continua: il guinzaglio penzola, il pelo ondeggia, gli occhi seguono il mouse ----------
  let mouseX = 0, mouseY = 0;
  const suMouse = (e) => { mouseX = e.clientX / innerWidth - .5; mouseY = e.clientY / innerHeight - .5; };
  addEventListener("pointermove", suMouse, { passive: true });
  const disegno = figura.querySelector("svg");
  function ciclo(ora) {
    if (fermo) return;
    const t = (ora - t0) / 1000;
    if (g) {
      const rr = radice.getBoundingClientRect().top;
      if (fA < 1.01 && rr + g.m.y > 0) disegnaFiloA(Math.sin(t * 1.5) * 1 + Math.sin(t * .7) * .4);
      if (rr + g.bocca.y + 700 * g.k > 0) {
        vento *= .93;
        // il pelo: un respiro lento più la spinta dello scorrimento
        disegno.style.setProperty("--vento", (Math.sin(t * 2.1) * .35 + vento * 3).toFixed(3));
        disegno.style.setProperty("--mx", mouseX.toFixed(3)); disegno.style.setProperty("--my", mouseY.toFixed(3));
      }
    }
    raf = requestAnimationFrame(ciclo);
  }

  const suScorri = () => aggiornaScorrimento();
  const v = velo();
  v?.addEventListener("scroll", suScorri, { passive: true });
  const osservatore = new ResizeObserver(() => misura());
  osservatore.observe(radice);
  document.fonts?.ready.then(() => !fermo && misura());
  requestAnimationFrame(() => { misura(); if (!riduciMovimento) raf = requestAnimationFrame(ciclo); });
  if (completo) radice.classList.add("pronto");

  return {
    ferma() {
      fermo = true;
      cancelAnimationFrame(raf);
      osservatore.disconnect();
      v?.removeEventListener("scroll", suScorri);
      document.removeEventListener("keydown", suTasto);
      removeEventListener("pointermove", suMouse);
    },
  };
}
