// Lo sfondo della schermata finale, quella dell'accusa: carta blu, lettere color crema dipinte a pennello
// e un pesce arancione che sbuca dall'angolo. Il centro resta libero per le scelte dell'accusa.
// creaSfondoAccusa(contenitore, { righe, riduciMovimento }) → { ferma() }

const NS = "http://www.w3.org/2000/svg";

// generatore pseudo-casuale con seme: le lettere storte sono sempre storte allo stesso modo
function seme(n) {
  return () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };
}

const RIGHE = [
  { testo: "C'È QUALCOSA", corpo: 112, largo: 660 },
  { testo: "CHE NON", corpo: 100, largo: 470 },
  { testo: "TORNA", corpo: 250, largo: 660 },
];

function lettere(righe) {
  const r = seme(7);
  let y = 0, testi = "";
  for (const riga of righe) {
    y += riga.corpo * 0.86 + 22;
    const n = [...riga.testo].length;
    const giri = Array.from({ length: n }, () => ((r() - 0.5) * 7).toFixed(1)).join(" ");
    const salti = Array.from({ length: n }, (_, i) => (i === 0 ? 0 : ((r() - 0.5) * riga.corpo * 0.05).toFixed(1))).join(" ");
    testi += `<text x="6" y="${y.toFixed(0)}" font-size="${riga.corpo}" textLength="${riga.largo}" lengthAdjust="spacingAndGlyphs" rotate="${giri}" dy="${salti}">${riga.testo}</text>`;
  }
  return { testi, alto: y + 30 };
}

// pennellata: bordi tremolanti e colore che "manca" qua e là, come tempera su carta
const FILTRI = `
  <filter id="acc-pennello" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3" result="onde"/>
    <feDisplacementMap in="SourceGraphic" in2="onde" scale="9" result="storto"/>
    <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="9" result="grana"/>
    <feColorMatrix in="grana" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -6 4.6" result="buchi"/>
    <feComposite in="storto" in2="buchi" operator="in"/>
  </filter>
  <filter id="acc-tempera" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="5" result="onde"/>
    <feDisplacementMap in="SourceGraphic" in2="onde" scale="9" result="storto"/>
    <feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="2" result="grana"/>
    <feColorMatrix in="grana" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.25" result="velo"/>
    <feComposite in="storto" in2="velo" operator="in" result="tinta"/>
    <feMerge><feMergeNode in="storto" result="sotto"/><feMergeNode in="tinta"/></feMerge>
  </filter>`;

function pesce() {
  // un pesce rosso che sale in diagonale dall'angolo in basso a destra, bocca aperta verso le scritte
  const squame = [];
  for (let fila = 0; fila < 4; fila++) {
    for (let k = 0; k < 4 - (fila === 0 ? 1 : 0); k++) {
      const x = 395 + k * 56 + (fila % 2) * 28, y = 250 + fila * 62 + k * 18;
      squame.push(`<path d="M${x - 20} ${y} q20 26 40 0" />`);
    }
  }
  const righe = (x1, y1, x2, y2, n, dx, dy) =>
    Array.from({ length: n }, (_, i) => `<path d="M${x1 + i * dx} ${y1 + i * dy} L${x2 + i * dx} ${y2 + i * dy}"/>`).join("");
  return `
  <svg class="acc__pesce" viewBox="0 0 640 640" aria-hidden="true">
    <defs>
      <radialGradient id="acc-corpo" cx="32%" cy="30%" r="80%">
        <stop offset="0" stop-color="#f7a446"/><stop offset=".45" stop-color="#ec7a33"/><stop offset="1" stop-color="#d04a25"/>
      </radialGradient>
      <clipPath id="acc-pinna-a"><path d="M455 150 C510 92 590 96 660 150 L660 268 C600 206 525 180 470 186 Z"/></clipPath>
      <clipPath id="acc-pinna-b"><path d="M318 452 C380 456 450 530 446 660 C372 618 318 540 318 452 Z"/></clipPath>
    </defs>
    <g filter="url(#acc-tempera)">
      <!-- pinna sul dorso -->
      <path d="M455 150 C510 92 590 96 660 150 L660 268 C600 206 525 180 470 186 Z" fill="#f4d27a"/>
      <g clip-path="url(#acc-pinna-a)" stroke="#2f8a83" stroke-width="7" stroke-linecap="round">${righe(470, 190, 520, 110, 6, 30, 8)}</g>
      <!-- corpo -->
      <path d="M96 250 C138 150 260 96 392 118 C492 136 584 214 660 318 L660 660 L322 660 C220 590 120 440 108 330 L110 318 L186 284 L97 262 C96 258 96 254 96 250 Z" fill="url(#acc-corpo)"/>
      <!-- bocca aperta -->
      <path d="M112 324 C136 334 162 334 186 326" fill="none" stroke="#b9401f" stroke-width="7" stroke-linecap="round"/>
      <!-- branchia e squame -->
      <path d="M338 150 C300 240 300 330 356 420" fill="none" stroke="#f8c95f" stroke-width="15" stroke-linecap="round"/>
      <path d="M314 172 C292 236 292 300 318 362" fill="none" stroke="#f8c95f" stroke-width="7" stroke-linecap="round" opacity=".8"/>
      <g fill="none" stroke="#f6bf56" stroke-width="8" stroke-linecap="round">${squame.join("")}</g>
      <!-- occhio -->
      <ellipse cx="246" cy="214" rx="62" ry="58" fill="#f3ead6"/>
      <circle class="acc__pupilla" cx="236" cy="208" r="33" fill="#15130f"/>
      <path d="M250 286 C276 288 300 278 316 262" fill="none" stroke="#f8c95f" stroke-width="7" stroke-linecap="round"/>
      <!-- pinna sul fianco -->
      <path d="M318 452 C380 456 450 530 446 660 C372 618 318 540 318 452 Z" fill="#f4d27a"/>
      <g clip-path="url(#acc-pinna-b)" stroke="#2f8a83" stroke-width="7" stroke-linecap="round">${righe(330, 470, 420, 660, 5, 18, -6)}</g>
    </g>
    <!-- tremolii: il pesce sa qualcosa -->
    <g class="acc__tremolii" fill="none" stroke="#f08a3c" stroke-width="6" stroke-linecap="round" filter="url(#acc-pennello)">
      <path d="M70 150 q10 -12 20 0 t20 0 t20 0"/>
      <path d="M40 330 q10 -12 20 0 t20 0 t20 0 t20 0"/>
      <path d="M520 60 q10 -12 20 0 t20 0"/>
      <path d="M30 420 q8 -10 16 0 t16 0"/>
    </g>
  </svg>`;
}

export function creaSfondoAccusa(contenitore, { righe = RIGHE, riduciMovimento = false } = {}) {
  const radice = document.createElement("div");
  radice.className = "acc";
  radice.setAttribute("aria-hidden", "true");
  const { testi, alto } = lettere(righe);
  radice.innerHTML = `
    <svg class="acc__filtri" width="0" height="0"><defs>${FILTRI}</defs></svg>
    <svg class="acc__scritta" viewBox="0 0 680 ${alto.toFixed(0)}">
      <g filter="url(#acc-pennello)">${testi}</g>
    </svg>
    ${pesce()}
    <div class="acc__grana"></div>`;
  contenitore.prepend(radice);

  const tween = [];
  const gsap = window.gsap;
  if (gsap && !riduciMovimento) {
    const p = radice.querySelector(".acc__pesce");
    tween.push(gsap.from(radice.querySelectorAll(".acc__scritta text"), { y: 40, opacity: 0, duration: .7, ease: "back.out(1.7)", stagger: .12 }));
    tween.push(gsap.from(p, { xPercent: 40, yPercent: 40, duration: 1.1, ease: "power3.out", delay: .35 }));
    // il pesce respira e ogni tanto lancia un'occhiata
    tween.push(gsap.to(p, { yPercent: -2.5, rotation: -1.5, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 1.5 }));
    tween.push(gsap.to(radice.querySelector(".acc__pupilla"), { attr: { cx: 222, cy: 204 }, duration: .35, ease: "power2.inOut", yoyo: true, repeat: -1, repeatDelay: 2.6 }));
    tween.push(gsap.to(radice.querySelectorAll(".acc__tremolii path"), { opacity: .25, duration: .5, stagger: { each: .18, yoyo: true, repeat: -1 } }));
  }
  return {
    radice,
    ferma() { tween.forEach((t) => t.kill()); radice.remove(); },
  };
}
