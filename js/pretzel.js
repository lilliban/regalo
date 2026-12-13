// Il pretzel: un cordone di pasta che si annoda da solo, si cuoce (da chiaro a dorato),
// riceve una pioggia di sale grosso e fuma piano. Mostrato con il motore a caratteri (vedi ascii.js).
// API: creaPretzel(canvas, { riduciMovimento, ritardo }) -> { ferma() }
import { creaAscii, easeOutBack, easeInOut, clamp01 } from "./ascii.js";

// il nodo, in unità (origine in basso al centro, y verso l'alto): un'unica curva fatta di sei tratti
const NODO = [
  [-120, 230],
  [-60, 330], [60, 430], [130, 540],
  [190, 640], [300, 690], [330, 560],
  [360, 430], [280, 200], [40, 185],
  [-200, 170], [-350, 300], [-330, 480],
  [-310, 650], [-180, 690], [-120, 600],
  [-60, 520], [60, 330], [130, 230],
];
const SPESSORE = 78;
const TEMPI = { annoda: 2.0, cuoce: [1.6, 3.2], sale: 3.0 };

function campiona() {
  const punti = [];
  for (let i = 0; i + 3 < NODO.length; i += 3) {
    const [a, b, c, d] = [NODO[i], NODO[i + 1], NODO[i + 2], NODO[i + 3]];
    for (let k = i ? 1 : 0; k <= 40; k++) {
      const t = k / 40, u = 1 - t;
      punti.push([
        u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
        u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
      ]);
    }
  }
  return punti;
}

// da pasta cruda a dorato scuro
const CRUDO = [[246, 222, 178], [226, 190, 135], [176, 132, 80]];
const COTTO = [[236, 150, 70], [170, 84, 30], [96, 42, 14]];
const mescola = (a, b, k) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k)).join(",")})`;

export function creaPretzel(canvas, { riduciMovimento = false, ritardo = 0 } = {}) {
  return creaAscii(canvas, {
    riduciMovimento, ritardo, seme: 28, altezza: 1000, larghezza: 900,
    componi: ({ g, r, X, Y, scala: misura }) => {
      const punti = campiona();
      const sale = Array.from({ length: 26 }, (_, i) => {
        const indice = 12 + Math.floor(r() * (punti.length - 24));
        const [x, y] = punti[indice];
        return { x: x + (r() - 0.5) * 40, y: y + 10 + r() * 22, t: TEMPI.sale + i * 0.045 + r() * 0.1, giro: r() * 3, lato: 7 + r() * 5 };
      });
      const vapori = [-140, 20, 170].map((x, i) => ({ x, y: 690, fase: i * 2.1 }));
      let ora = 0, scala = 1;

      function piatto(t) {
        const k = easeInOut(clamp01(t / 0.8));
        if (k <= 0) return;
        g.globalAlpha = k;
        g.fillStyle = "#7d8799";
        g.beginPath(); g.ellipse(X(0), Y(175), 380 * scala, 78 * scala, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#a9b2c2";
        g.beginPath(); g.ellipse(X(0), Y(182), 318 * scala, 58 * scala, 0, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1;
      }

      function cordone(t) {
        const quanto = riduciMovimento ? 1 : easeInOut(clamp01(t / TEMPI.annoda));
        const n = Math.max(2, Math.round(quanto * punti.length));
        const cottura = clamp01((t - TEMPI.cuoce[0]) / (TEMPI.cuoce[1] - TEMPI.cuoce[0]));
        const respiro = riduciMovimento ? 0 : Math.sin(ora * 1.3) * 4;   // il pretzel "galleggia" appena
        g.lineCap = "round"; g.lineJoin = "round";
        // tre passate: bordo scuro, corpo, riflesso in alto a sinistra
        const passate = [[1, 2, 0], [0.8, 1, 0], [0.28, 0, -0.17]].map(([larg, colore, sposta]) =>
          ({ larg, sposta, colore: mescola(CRUDO[colore], COTTO[colore], cottura) }));
        // a pezzi corti, con le tre passate per ogni pezzo: così dove il nodo si incrocia
        // il tratto che passa sopra copre davvero quello sotto
        for (let i = 0; i < n - 1; i += 6) {
          for (const { larg, sposta, colore } of passate) {
            g.lineWidth = SPESSORE * larg * scala;
            g.strokeStyle = colore;
            g.beginPath();
            for (let j = i; j <= Math.min(i + 7, n - 1); j++) {
              const [x, y] = punti[j];
              const px = X(x + sposta * SPESSORE), py = Y(y + respiro - sposta * SPESSORE);
              j === i ? g.moveTo(px, py) : g.lineTo(px, py);
            }
            g.stroke();
          }
        }
      }

      function salePioggia(t) {
        for (const s of sale) {
          const k = clamp01((t - s.t) / 0.55);
          if (k <= 0) continue;
          const cade = riduciMovimento ? 0 : (1 - easeOutBack(k)) * 260;
          g.save();
          g.translate(X(s.x), Y(s.y + cade));
          g.rotate(s.giro + (1 - k) * 4);
          g.fillStyle = "#ffffff";
          const l = s.lato * scala;
          g.fillRect(-l / 2, -l / 2, l, l);
          g.restore();
        }
      }

      function vapore(t) {
        if (riduciMovimento) return;
        const k = clamp01((t - TEMPI.cuoce[1]) / 1.2);
        if (k <= 0) return;
        g.lineCap = "round";
        for (const v of vapori) {
          for (let i = 0; i < 14; i++) {
            const u = i / 13;
            // ogni filo sale e ondeggia; più in alto è più trasparente
            const x = v.x + Math.sin(ora * 1.6 + v.fase + u * 4) * (14 + u * 30);
            const y = v.y + u * 240 + ((ora * 30) % 20);
            g.globalAlpha = k * 0.55 * (1 - u);
            g.fillStyle = "#f4ece2";
            g.beginPath(); g.arc(X(x), Y(y), (14 - u * 6) * scala, 0, Math.PI * 2); g.fill();
          }
        }
        g.globalAlpha = 1;
      }

      return {
        durata: TEMPI.sale + 2.5,
        disegna(t, tempo) {
          ora = tempo; scala = misura();
          piatto(t);
          cordone(t);
          salePioggia(t);
          vapore(t);
        },
      };
    },
  });
}
