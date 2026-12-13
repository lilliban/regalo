// Il motore "a caratteri" delle carte d'affetto (fiori, pretzel, …).
// Un disegno si fa normalmente su un canvas nascosto; ogni fotogramma viene ridisegnato con caratteri colorati
// (stile ASCII), con le lettere che si "decifrano" quando compaiono, un bagliore sotto e stelline intorno.
//
// creaAscii(canvas, { riduciMovimento, ritardo, seme, altezza, larghezza, componi })
//   componi(aiuto) -> { durata, disegna(t, ora, dt) }
//   aiuto = { g, X, Y, scala(), sfera(), r, riduciMovimento }
//   Le unità del disegno: origine in basso al centro, y verso l'alto; la composizione (altezza × larghezza)
//   viene fatta stare tutta nel canvas, appoggiata in basso.
// Restituisce { ferma(), ricomincia() }.

export function casuale(seme) {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const easeOutBack = (x) => { const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export const easeOut = (x) => 1 - (1 - x) ** 3;
export const easeInOut = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
export const clamp01 = (x) => Math.max(0, Math.min(1, x));

const SCALA_LUCE = " .:-=+*xX#%@";
const DECIFRA = "!<>-_\\/[]{}=+*^?#%&$";
const FINE = 3;   // il canvas nascosto ha 3×3 pixel per carattere: la media rende i bordi morbidi

export function creaAscii(canvas, { riduciMovimento = false, ritardo = 0, seme = 25, altezza = 1060, larghezza = 860, componi }) {
  const v = canvas.getContext("2d");                     // quello che si vede: i caratteri
  const grande = document.createElement("canvas");       // il disegno fatto normalmente
  const g = grande.getContext("2d");
  const piccolo = document.createElement("canvas");      // un pixel per carattere
  const p = piccolo.getContext("2d", { willReadFrequently: true });
  const r = casuale(seme);
  let w = 0, h = 0, dpr = 1, scala = 1, ox = 0, oy = 0;
  let cw = 8, ch = 13, colonne = 0, righe = 0, nato = new Float32Array(0), stelle = [];
  let attivo = true, id = 0, inizio = performance.now() + ritardo * 1000;

  function adatta() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    cw = Math.max(4.5, Math.min(6.5, w / 140)); ch = cw * 1.5;
    colonne = Math.floor(w / cw); righe = Math.floor(h / ch);
    if (!colonne || !righe) return;
    grande.width = colonne * FINE; grande.height = righe * FINE;
    piccolo.width = colonne; piccolo.height = righe;
    nato = new Float32Array(colonne * righe).fill(-1);
    stelle = Array.from({ length: Math.round(colonne * righe / 90) }, () => ({
      c: (r() * colonne) | 0, l: (r() * righe) | 0, fase: r() * 6.28, segno: ".·+*"[(r() * 4) | 0] }));
    scala = Math.min(h / altezza, w / larghezza);
    ox = w / 2; oy = h - 24 * scala;
    if (!attivo && riduciMovimento) { attivo = true; id = requestAnimationFrame(fotogramma); }   // ridisegna il fermo-immagine
  }
  const osserva = new ResizeObserver(adatta);
  osserva.observe(canvas);
  adatta();

  function sfera(x, y, raggio, colori, luce = 0.35) {
    const gr = g.createRadialGradient(x - raggio * luce, y - raggio * luce, raggio * 0.1, x, y, raggio);
    gr.addColorStop(0, colori[0]); gr.addColorStop(0.55, colori[1]); gr.addColorStop(1, colori[2]);
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, raggio, 0, Math.PI * 2); g.fill();
  }
  const aiuto = { g, r, riduciMovimento, sfera, X: (x) => ox + x * scala, Y: (y) => oy - y * scala, scala: () => scala };
  const disegno = componi(aiuto);

  function inCaratteri(tempo) {
    p.clearRect(0, 0, colonne, righe);
    p.imageSmoothingEnabled = true; p.imageSmoothingQuality = "high";
    p.drawImage(grande, 0, 0, colonne, righe);
    const px = p.getImageData(0, 0, colonne, righe).data;

    v.setTransform(dpr, 0, 0, dpr, 0, 0);
    v.clearRect(0, 0, w, h);
    // bagliore: lo stesso disegno ingrandito e morbido, sotto le lettere (niente filtri costosi)
    v.imageSmoothingEnabled = true; v.globalAlpha = 0.32;
    v.drawImage(piccolo, -cw, -ch, (colonne + 2) * cw, (righe + 2) * ch);
    v.globalAlpha = 1;

    v.font = `700 ${(ch * 1.02).toFixed(1)}px "Courier New", ui-monospace, monospace`;
    v.textBaseline = "top"; v.textAlign = "left";
    for (const s of stelle) {   // stelline che brillano sul fondo
      const a = riduciMovimento ? 0.35 : 0.15 + 0.35 * (0.5 + 0.5 * Math.sin(tempo * 1.7 + s.fase));
      v.fillStyle = `rgba(255,236,214,${a.toFixed(2)})`;
      v.fillText(s.segno, s.c * cw, s.l * ch);
    }
    for (let l = 0; l < righe; l++) {
      for (let c = 0; c < colonne; c++) {
        const i = l * colonne + c, k = i * 4;
        const alfa = px[k + 3];
        if (alfa < 70) { nato[i] = -1; continue; }
        // i colori della media sono "premoltiplicati": li riporto pieni e un po' più vivi
        const f = 255 / alfa;
        let rr = px[k] * f, gg = px[k + 1] * f, bb = px[k + 2] * f;
        const luce = (0.3 * rr + 0.59 * gg + 0.11 * bb) / 255;
        rr = Math.min(255, rr * 1.15 + 10); gg = Math.min(255, gg * 1.15 + 10); bb = Math.min(255, bb * 1.15 + 10);
        if (nato[i] < 0) nato[i] = tempo;
        let segno;
        if (!riduciMovimento && tempo - nato[i] < 0.45) {
          // appena compare: caratteri a caso, più chiari, che si "decifrano"
          segno = DECIFRA[(Math.random() * DECIFRA.length) | 0];
          v.fillStyle = "rgb(255,240,225)";
        } else {
          const tremito = !riduciMovimento && Math.random() < 0.04 ? (Math.random() < 0.5 ? -1 : 1) : 0;
          const indice = Math.max(1, Math.min(SCALA_LUCE.length - 1, Math.round(3 + luce * (SCALA_LUCE.length - 4) * 1.2) + tremito));
          segno = SCALA_LUCE[indice];
          v.fillStyle = `rgb(${rr | 0},${gg | 0},${bb | 0})`;
        }
        v.globalAlpha = Math.min(1, alfa / 200);
        v.fillText(segno, c * cw, l * ch);
      }
    }
    v.globalAlpha = 1;
  }

  let prima = performance.now(), dispari = false, ora = 0;
  function fotogramma(adesso) {
    if (!attivo) return;
    id = requestAnimationFrame(fotogramma);
    dispari = !dispari;
    if (dispari && !riduciMovimento) return;   // 30 fotogrammi al secondo bastano, e lasciano respirare il computer
    const dt = Math.min(0.08, (adesso - prima) / 1000); prima = adesso;
    ora += dt;
    if (!colonne || !righe) return;            // il canvas non ha ancora una misura
    const t = riduciMovimento ? disegno.durata : Math.max(0, (adesso - inizio) / 1000);
    // il disegno si fa nelle coordinate dello schermo, ristrette nel canvas nascosto
    g.setTransform(FINE / cw, 0, 0, FINE / ch, 0, 0);
    g.clearRect(0, 0, w, h);
    disegno.disegna(t, ora, dt);
    inCaratteri(ora);
    if (riduciMovimento) attivo = false;       // un solo disegno, fermo
  }
  id = requestAnimationFrame(fotogramma);

  return {
    ferma() { attivo = false; cancelAnimationFrame(id); osserva.disconnect(); },
    ricomincia() { inizio = performance.now(); disegno.ricomincia?.(); },
  };
}
