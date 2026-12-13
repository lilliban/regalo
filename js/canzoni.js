// Le canzoni: al centro il disegno (il cuore che esplode di luce), intorno due anelli di card musicali di vetro
// che girano piano. Quelle davanti passano sopra il disegno, quelle dietro sotto, più piccole e sfocate.
// Si possono trascinare (o girare con la rotellina); ogni card apre la canzone su Spotify in una nuova scheda.
// Non è un gioco e non ha indizi: è una carta d'affetto.
// API: creaCanzoni(contenitore, dati, { riduciMovimento }) -> { ferma() }

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}
function hash(t) { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

const SPOTIFY = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="12" fill="#1ed760"/><path d="M17.5 16.6a.75.75 0 0 1-1 .25c-2.8-1.7-6.3-2.1-10.5-1.2a.75.75 0 1 1-.33-1.46c4.6-1 8.5-.6 11.6 1.4.36.2.47.66.24 1.02zm1.47-3.27a.94.94 0 0 1-1.29.31c-3.2-1.97-8.08-2.54-11.87-1.39a.94.94 0 1 1-.55-1.8c4.33-1.31 9.7-.68 13.4 1.6.44.27.58.84.31 1.28zm.13-3.4C15.26 7.65 8.9 7.44 5.2 8.56a1.13 1.13 0 1 1-.65-2.16c4.24-1.29 11.29-1.04 15.74 1.6a1.13 1.13 0 0 1-1.16 1.94z" fill="#000"/></svg>`;
const COMANDI = `<svg viewBox="0 0 120 28" aria-hidden="true" focusable="false">
  <path d="M10 8v12M28 8l-12 6 12 6z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="60" cy="14" r="13" fill="#fff"/><path d="M56 8.5v11l9-5.5z" fill="#000"/>
  <path d="M110 8v12M92 8l12 6-12 6z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
</svg>`;

export function creaCanzoni(contenitore, dati, { riduciMovimento = false } = {}) {
  const canzoni = dati.canzoni || [];
  const radice = el("div", "canz");

  const palco = el("section", "canz__palco");
  palco.setAttribute("aria-label", "Le canzoni che mi ricordano te");
  const centro = el("figure", "canz__centro");
  const img = el("img"); img.src = dati.immagine; img.alt = dati.descrizioneImmagine || ""; img.decoding = "async";
  centro.append(img);
  if (dati.crediti) { const c = el("figcaption", "canz__crediti", dati.crediti); centro.append(c); }
  palco.append(centro);

  const card = canzoni.map((s, k) => {
    const a = el("a", "canz__card");
    a.href = s.link; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.setAttribute("aria-label", `${s.titolo} di ${s.artista}: ascoltala su Spotify (si apre in una nuova scheda)`);
    a.draggable = false;
    const h = hash(s.titolo + s.artista);
    a.style.setProperty("--h1", h % 360);
    a.style.setProperty("--h2", (h >> 9) % 360);
    a.style.setProperty("--p", `${18 + (h >> 4) % 64}%`);
    const testa = el("div", "canz__testa");
    testa.insertAdjacentHTML("afterbegin", SPOTIFY);
    testa.append(el("span", "", "Spotify"));
    const corpo = el("div", "canz__corpo");
    const cover = el("span", "canz__cover", s.titolo.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 1).toUpperCase());
    const nomi = el("span", "canz__nomi");
    nomi.append(el("strong", "", s.titolo), el("span", "", s.artista));
    corpo.append(cover, nomi);
    const barra = el("span", "canz__barra"); barra.append(el("i"));
    const comandi = el("span", "canz__comandi"); comandi.innerHTML = COMANDI;
    a.append(testa, corpo, barra, comandi);
    if (s.nota) a.append(el("span", "canz__nota", s.nota));
    palco.append(a);
    return a;
  });
  radice.append(palco);

  if (dati.testo || dati.frase) {
    const parole = el("div", "canz__parole");
    for (const p of [].concat(dati.testo || [])) parole.append(el("p", "", p));
    if (dati.frase) parole.append(el("p", "canz__frase", dati.frase));
    radice.append(parole);
  }
  if (dati.suggerimento) radice.append(el("p", "canz__aiuto", dati.suggerimento));
  contenitore.append(radice);

  // ---------- i due anelli ----------
  const meta = Math.ceil(card.length / 2);
  const anelli = [
    { card: card.slice(0, meta), base: 0, verso: 1, y: -0.26 },
    { card: card.slice(meta), base: Math.PI / Math.max(1, card.length - meta), verso: -1, y: 0.27 },
  ];
  let velocita = 0, sopra = false, trascina = null, mosso = 0, ultimo = performance.now(), frame = 0, vivo = true;
  const AUTO = riduciMovimento ? 0 : 0.11;   // radianti al secondo

  function disponi() {
    const W = palco.clientWidth, H = palco.clientHeight;
    const rx = Math.min(W * 0.44, 560), ampY = H;
    for (const an of anelli) {
      const n = an.card.length;
      an.card.forEach((c, k) => {
        const phi = an.base + (k / n) * Math.PI * 2;
        const z = Math.cos(phi), d = (z + 1) / 2;   // d: 0 dietro, 1 davanti
        const x = Math.sin(phi) * rx;
        const y = an.y * ampY + Math.sin(phi * 2 + k) * 10 - z * 14 * an.verso;
        const s = 0.58 + 0.42 * d;
        c.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotateY(${(-Math.sin(phi) * 28).toFixed(1)}deg) scale(${s.toFixed(3)})`;
        c.style.opacity = (0.28 + 0.72 * d).toFixed(3);
        c.style.filter = d < 0.5 ? `blur(${((0.5 - d) * 6).toFixed(2)}px)` : "none";
        c.style.zIndex = String(50 + Math.round(z * 40));
        c.tabIndex = d > 0.15 ? 0 : -1;   // da tastiera si raggiungono solo quelle visibili
      });
    }
  }

  function giro(ora) {
    if (!vivo) return;
    const dt = Math.min(0.05, (ora - ultimo) / 1000); ultimo = ora;
    if (!trascina) {
      const auto = sopra ? 0 : AUTO;
      velocita *= Math.pow(0.04, dt);   // l'inerzia si spegne in fretta
      for (const an of anelli) an.base += (auto * an.verso + velocita * an.verso) * dt;
    }
    disponi();
    frame = requestAnimationFrame(giro);
  }

  // trascinare per girare
  palco.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    trascina = { x: e.clientX, t: performance.now() }; mosso = 0; velocita = 0;
    palco.setPointerCapture?.(e.pointerId);
    palco.classList.add("trascina");
  });
  palco.addEventListener("pointermove", (e) => {
    if (!trascina) return;
    const dx = e.clientX - trascina.x, ora = performance.now();
    mosso += Math.abs(dx);
    const dphi = dx * 0.006;
    for (const an of anelli) an.base += dphi * an.verso;
    velocita = dphi / Math.max(0.016, (ora - trascina.t) / 1000);
    trascina = { x: e.clientX, t: ora };
  });
  const lascia = () => { trascina = null; palco.classList.remove("trascina"); };
  palco.addEventListener("pointerup", lascia);
  palco.addEventListener("pointercancel", lascia);
  // un trascinamento non deve aprire la canzone
  palco.addEventListener("click", (e) => { if (mosso > 6 && e.target.closest(".canz__card")) { e.preventDefault(); } mosso = 0; }, true);
  palco.addEventListener("wheel", (e) => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
    if (!d) return;
    e.preventDefault();
    for (const an of anelli) an.base -= d * 0.002 * an.verso;
  }, { passive: false });
  palco.addEventListener("pointerover", (e) => { sopra = !!e.target.closest(".canz__card"); });
  palco.addEventListener("pointerleave", () => { sopra = false; });

  // da tastiera: la card col fuoco gira davanti
  palco.addEventListener("focusin", (e) => {
    const c = e.target.closest(".canz__card"); if (!c) return;
    sopra = true;
    for (const an of anelli) {
      const k = an.card.indexOf(c); if (k < 0) continue;
      const voluto = -(k / an.card.length) * Math.PI * 2;
      let diff = ((voluto - an.base) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      if (window.gsap && !riduciMovimento) window.gsap.to(an, { base: an.base + diff, duration: .6, ease: "power3.out" });
      else an.base += diff;
    }
  });
  palco.addEventListener("focusout", () => { sopra = false; });

  disponi();
  frame = requestAnimationFrame(giro);
  if (window.gsap && !riduciMovimento) {
    window.gsap.from(img, { scale: .9, opacity: 0, duration: 1.2, ease: "expo.out" });
  }

  return {
    ferma() {
      vivo = false;
      cancelAnimationFrame(frame);
      if (window.gsap) window.gsap.killTweensOf([img, ...anelli]);
    },
  };
}
