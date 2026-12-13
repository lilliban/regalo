// Sprite pixel originali, disegnati a mano come griglie di caratteri.
// Ogni carattere è un colore della tavolozza; "." è trasparente.

const TAVOLOZZA = {
  K: "#241b14", // contorno
  R: "#d4313f", // rosso cuore
  D: "#8f1824", // ombra rossa
  W: "#ffd9de", // riflesso
  E: "#f8f1e3", // cuore vuoto
  G: "#e2b84f", // oro
  g: "#9c7424", // oro scuro
  S: "#b9b2a4", // grigio case
  s: "#857e70", // grigio scuro
  B: "#3b6fd6", // schermo
  b: "#9cc0ff", // riflesso schermo
  N: "#5fd35a", // led
  O: "#e39a4b", // gatto arancio
  o: "#b86a2a", // strisce gatto
  P: "#f2a3b3", // rosa
  C: "#d99a55", // biscotto
  c: "#6b3c1d", // gocce cioccolato
  M: "#6e4026", // caffè
  L: "#4b7fd0", // mattoncino blu
  l: "#2e5597", // ombra mattoncino
  Y: "#fff1b8", // luce
};

export const SPRITE = {
  cuore: [
    ".KK...KK.",
    "KRRK.KRRK",
    "KWRRKRRRK",
    "KWRRRRRDK",
    "KRRRRRRDK",
    ".KRRRRDK.",
    "..KRRDK..",
    "...KDK...",
    "....K....",
  ],
  lucchetto: [
    "...KKK...",
    "..K...K..",
    ".K.....K.",
    ".K.....K.",
    "KKKKKKKKK",
    "KGGGGGGgK",
    "KGGGKGGgK",
    "KGGGKGGgK",
    "KGGGGGGgK",
    "KgggggggK",
    "KKKKKKKKK",
  ],
  computer: [
    ".KKKKKKKKKK.",
    ".KSSSSSSSSK.",
    ".KSBBBBBBSK.",
    ".KSBbBBBBSK.",
    ".KSBBbBBBSK.",
    ".KSBBBBBBSK.",
    ".KSSSSSSSsK.",
    ".KKKKKKKKKK.",
    "KSSSSSSSSSSK",
    "KSNSSSKKKSsK",
    "KssssssssssK",
    "KKKKKKKKKKKK",
  ],
  gatto: [
    ".K.......K...",
    "KOK.....KOK..",
    "KOOKKKKKOOK..",
    "KOoOOoOOOOK..",
    "KOKOOOOKOOK..",
    "KOOOOPOOOOKK.",
    "KOOOOOOOOOOoK",
    "KOoOOoOOoOOoK",
    ".KKKKKKKKKKK.",
  ],
  biscotto: [
    "..KKKKKK..",
    ".KCCCCCCK.",
    "KCCcCCCCCK",
    "KCCCCCcCCK",
    "KCcCCCCCCK",
    "KCCCCcCCCK",
    "KCCCCCCcCK",
    ".KCCcCCCK.",
    "..KKKKKK..",
  ],
  caffe: [
    "...P.P.....",
    "....P......",
    ".KKKKKKKK..",
    "KEEEEEEEEK.",
    "KMMMMMMMMK.",
    ".KEEEEEEKKK",
    ".KEEPEEEK.K",
    ".KEPPPEEKKK",
    ".KEEPEEEK..",
    "..KKKKKK...",
  ],
  mattoncino: [
    "..KKKK..KKKK..",
    "..KLLK..KLLK..",
    "KKKllKKKKllKKK",
    "KLLLLLLLLLLLLK",
    "KLLLLLLLLLLLLK",
    "KLLLLLLLLLLLLK",
    "KllllllllllllK",
    "KKKKKKKKKKKKKK",
  ],
  chiave: [
    ".KKK.........",
    "KGGGK........",
    "KG.GKKKKKKKKK",
    "KG.GGGGGGGGgK",
    "KGGGKKKKKgKgK",
    ".KKK.....K.K.",
  ],
  stella: [
    "....K....",
    "...KGK...",
    "...KGK...",
    "KKKGYGKKK",
    ".KGGGGgK.",
    "..KGGgK..",
    ".KGgKGgK.",
    ".KgK.KgK.",
    ".KK...KK.",
  ],
  luna: [
    "...KKK...",
    ".KKGGK...",
    ".KGGK....",
    "KGGK.....",
    "KGGK.....",
    "KGGgK....",
    ".KGggKKK.",
    ".KKggggK.",
    "...KKKK..",
  ],
  cabinato: [
    ".KKKKKKKK.",
    ".KPPPPPPK.",
    ".KKKKKKKK.",
    ".KBBBBBBK.",
    ".KBbBBBBK.",
    ".KBBBBBBK.",
    "KKKKKKKKKK",
    "KSSKSSSRSK",
    "KSSSSSSSSK",
    ".KSSSSSSK.",
    ".KSSKKSSK.",
    ".KSSSSSSK.",
    ".KKKKKKKK.",
  ],
};

// cuore pieno, mezzo o vuoto (stato: 1, 0.5, 0)
export function spriteCuore(stato) {
  return SPRITE.cuore.map((riga) =>
    [...riga].map((ch, x) => {
      if (ch === "." || ch === "K") return ch;
      if (stato >= 1) return ch;
      if (stato >= 0.5 && x <= 4) return ch;
      return "E";
    }).join("")
  );
}

// griglia -> SVG nitido (un <path> per colore: leggero anche con tante icone)
export function svgDa(griglia, { titolo = "", classe = "" } = {}) {
  const h = griglia.length, w = Math.max(...griglia.map((r) => r.length));
  const per = {};
  griglia.forEach((riga, y) => [...riga].forEach((ch, x) => {
    if (ch === "." || !TAVOLOZZA[ch]) return;
    (per[ch] ||= []).push(`M${x} ${y}h1v1h-1z`);
  }));
  const paths = Object.entries(per).map(([ch, d]) => `<path fill="${TAVOLOZZA[ch]}" d="${d.join("")}"/>`).join("");
  const a11y = titolo ? `role="img" aria-label="${titolo}"` : `aria-hidden="true"`;
  return `<svg class="${classe}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" ${a11y}>${paths}</svg>`;
}

export const icona = (nome, opz) => svgDa(SPRITE[nome], opz);
