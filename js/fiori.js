// Il mazzo di girasoli: un vaso, steli che crescono, girasoli che si aprono petalo per petalo,
// felci e rametti gialli intorno, e ogni tanto un petalo che cade.
// Disegnato a codice e mostrato con il motore a caratteri (vedi ascii.js).
// API: creaFiori(canvas, { riduciMovimento, ritardo, seme }) -> { ferma() }
import { creaAscii, easeOutBack, easeOut, clamp01 } from "./ascii.js";

const COLORI = {
  stelo: "#3f7a2a", steloLuce: "#7fb04a",
  foglia: ["#8cc455", "#4f8f2e", "#25501a"],
  felce: "#2f6b2a",
  petalo: "#ffd21a", petaloDietro: "#f0a800", petaloOmbra: "#c47a00",
  centro: ["#7a4a1a", "#43230a", "#1c0c03"], semi: "#a8742c",
  mimosa: ["#f4ee7a", "#cfc63c", "#7d7a1c"],
  vaso: ["#b9c6d6", "#8494aa", "#4f5c71"],
  oro: ["#fff1b0", "#dcb24c", "#8a6418"],
  base: ["#a8693d", "#74431f", "#3f2312"],
};

// ---------- il mazzo, in unità: 1000 di altezza, origine in basso al centro, y verso l'alto ----------
const BOCCA = { x: 0, y: 322 };

// i girasoli: dove arriva la testa, quanto è grande, quando sboccia
const TESTE = [
  { x: 0, y: 935, R: 80, t: 1.3 },
  { x: -225, y: 860, R: 72, t: 1.5 },
  { x: 230, y: 845, R: 68, t: 1.7 },
  { x: -305, y: 665, R: 70, t: 1.9 },
  { x: -55, y: 715, R: 84, t: 2.1 },
  { x: 270, y: 660, R: 72, t: 2.3 },
  { x: 120, y: 1020, R: 52, t: 2.5 },
];

function generaMazzo(r) {
  const steli = TESTE.map((h, i) => {
    const x0 = BOCCA.x + (h.x / 300) * 34 + (r() - 0.5) * 8;
    return { x0, y0: BOCCA.y - 20, cx: x0 + (h.x - x0) * 0.2, cy: BOCCA.y + (h.y - BOCCA.y) * 0.55, x1: h.x, y1: h.y - h.R * 0.15,
      t0: 0.1 + i * 0.08, durata: 1.1, spessore: 11 + h.R * 0.05,
      foglie: [{ k: 0.35 + r() * 0.15, lato: i % 2 ? 1 : -1, l: 70 + r() * 30 }, ...(r() < 0.6 ? [{ k: 0.6 + r() * 0.1, lato: i % 2 ? -1 : 1, l: 55 + r() * 25 }] : [])] };
  });
  const teste = TESTE.map((h) => ({ ...h, giro: r() * 6.28, n: 21 + ((r() * 4) | 0) }));
  // felci: fronde lunghe che escono di lato
  const felci = [-1.05, -0.75, -0.45, 0.45, 0.8, 1.1, -0.15, 0.2].map((a, i) => ({
    a: Math.PI / 2 + a, l: 380 + r() * 180, curva: (a > 0 ? 1 : -1) * (0.25 + r() * 0.2), t0: 0.6 + i * 0.07 }));
  // rametti gialli (verga d'oro): grappoli di palline fra le teste
  const mimose = [];
  for (let i = 0; i < 16; i++) {
    const a = Math.PI / 2 + (r() - 0.5) * 2.3, l = 280 + r() * 330;
    const x = BOCCA.x + Math.cos(a) * l, y = BOCCA.y + Math.sin(a) * l;
    const palle = Array.from({ length: 14 }, () => ({ dx: (r() - 0.5) * 70, dy: (r() - 0.3) * 60, rr: 5 + r() * 4 }));
    mimose.push({ x, y, palle, t0: 0.9 + r() * 1.2 });
  }
  return { steli, teste, felci, mimose, durata: Math.max(...teste.map((h) => h.t)) + 1.6 };
}

export function creaFiori(canvas, { riduciMovimento = false, ritardo = 0, seme = 25 } = {}) {
  return creaAscii(canvas, { riduciMovimento, ritardo, seme, altezza: 1100, larghezza: 900, componi: (aiuto) => componiFiori(aiuto) });
}

function componiFiori({ g, r, X, Y, sfera, scala: misura, riduciMovimento }) {
  const { steli, teste, felci, mimose, durata } = generaMazzo(r);
  const cadono = [];
  let prossimoPetalo = 0, ora = 0, scala = 1;

  // il mazzo ondeggia appena: di più verso l'alto
  const vento = (x, y) => (riduciMovimento ? 0 : Math.sin(ora * 0.8 + y * 0.004) * Math.max(0, y - BOCCA.y) / 700 * 7);

  function disegnaVaso() {
    const s = scala;
    // ombra a terra
    g.fillStyle = "rgba(0,0,0,.2)";
    g.beginPath(); g.ellipse(X(0), Y(-4), 200 * s, 22 * s, 0, 0, Math.PI * 2); g.fill();

    // base di legno con quattro piedini
    for (const px of [-120, -45, 45, 120]) {
      sfera(X(px), Y(16), 20 * s, COLORI.base, 0.3);
    }
    const lg = g.createLinearGradient(0, Y(60), 0, Y(24));
    lg.addColorStop(0, COLORI.base[0]); lg.addColorStop(1, COLORI.base[2]);
    g.fillStyle = lg;
    g.beginPath(); g.ellipse(X(0), Y(40), 165 * s, 26 * s, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = COLORI.base[0];
    g.beginPath(); g.ellipse(X(0), Y(46), 150 * s, 18 * s, 0, 0, Math.PI * 2); g.fill();

    // il corpo: un tamburo basso e largo
    const corpo = g.createLinearGradient(X(-150), 0, X(150), 0);
    corpo.addColorStop(0, COLORI.vaso[2]); corpo.addColorStop(0.28, COLORI.vaso[0]); corpo.addColorStop(0.62, COLORI.vaso[1]); corpo.addColorStop(1, COLORI.vaso[2]);
    g.fillStyle = corpo;
    g.beginPath();
    g.moveTo(X(-120), Y(56));
    g.bezierCurveTo(X(-160), Y(62), X(-158), Y(150), X(-112), Y(160));
    g.lineTo(X(112), Y(160));
    g.bezierCurveTo(X(158), Y(150), X(160), Y(62), X(120), Y(56));
    g.closePath(); g.fill();

    // fascia d'oro
    const oro = g.createLinearGradient(X(-155), 0, X(155), 0);
    oro.addColorStop(0, COLORI.oro[2]); oro.addColorStop(0.3, COLORI.oro[0]); oro.addColorStop(0.55, COLORI.oro[1]); oro.addColorStop(1, COLORI.oro[2]);
    g.fillStyle = oro;
    g.beginPath();
    g.moveTo(X(-152), Y(92)); g.lineTo(X(152), Y(92)); g.lineTo(X(153), Y(118)); g.lineTo(X(-153), Y(118));
    g.closePath(); g.fill();

    // spalla e collo
    g.fillStyle = corpo;
    g.beginPath(); g.ellipse(X(0), Y(160), 112 * s, 16 * s, 0, 0, Math.PI * 2); g.fill();
    const collo = g.createLinearGradient(X(-62), 0, X(62), 0);
    collo.addColorStop(0, COLORI.vaso[2]); collo.addColorStop(0.3, COLORI.vaso[0]); collo.addColorStop(0.7, COLORI.vaso[1]); collo.addColorStop(1, COLORI.vaso[2]);
    g.fillStyle = collo;
    g.beginPath();
    g.moveTo(X(-56), Y(162)); g.lineTo(X(-56), Y(312)); g.lineTo(X(56), Y(312)); g.lineTo(X(56), Y(162));
    g.closePath(); g.fill();
    // bordo della bocca
    g.fillStyle = COLORI.vaso[1];
    g.beginPath(); g.ellipse(X(0), Y(314), 64 * s, 13 * s, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#2c3443";
    g.beginPath(); g.ellipse(X(0), Y(316), 50 * s, 8 * s, 0, 0, Math.PI * 2); g.fill();
  }


  const punto = (s, k) => {   // un punto sulla curva dello stelo
    const u = 1 - k;
    const x = u * u * s.x0 + 2 * u * k * s.cx + k * k * s.x1, y = u * u * s.y0 + 2 * u * k * s.cy + k * k * s.y1;
    return { x: x + vento(x, y), y };
  };

  function disegnaFelci(t) {
    g.lineCap = "round"; g.strokeStyle = COLORI.felce; g.fillStyle = COLORI.felce;
    for (const f of felci) {
      const k = easeOut(clamp01((t - f.t0) / 1.2));
      if (k <= 0) continue;
      const passi = 18;
      let x = BOCCA.x, y = BOCCA.y, a = f.a;
      for (let i = 0; i < passi * k; i++) {
        const l = f.l / passi;
        a += f.curva / passi * -1;
        const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l;
        g.lineWidth = 4 * scala;
        g.beginPath(); g.moveTo(X(x + vento(x, y)), Y(y)); g.lineTo(X(nx + vento(nx, ny)), Y(ny)); g.stroke();
        // foglioline a pettine, più corte verso la punta
        const fl = 34 * (1 - i / passi) + 8;
        for (const lato of [-1, 1]) {
          const b = a + lato * 1.0;
          g.lineWidth = 6 * scala * (1 - i / passi * 0.6);
          g.beginPath(); g.moveTo(X(nx + vento(nx, ny)), Y(ny));
          g.lineTo(X(nx + Math.cos(b) * fl + vento(nx, ny)), Y(ny + Math.sin(b) * fl)); g.stroke();
        }
        x = nx; y = ny;
      }
    }
  }

  function disegnaMimose(t) {
    for (const m of mimose) {
      const k = clamp01((t - m.t0) / 0.8);
      if (k <= 0) continue;
      g.strokeStyle = COLORI.stelo; g.lineWidth = 3 * scala;
      g.beginPath(); g.moveTo(X(BOCCA.x + (m.x - BOCCA.x) * 0.5 + vento(m.x, m.y)), Y(BOCCA.y + (m.y - BOCCA.y) * 0.5));
      g.lineTo(X(m.x + vento(m.x, m.y)), Y(m.y)); g.stroke();
      for (const p of m.palle) {
        sfera(X(m.x + p.dx + vento(m.x, m.y)), Y(m.y + p.dy), p.rr * scala * easeOutBack(k), COLORI.mimosa, 0.3);
      }
    }
  }

  function foglia(x, y, ang, l) {
    const lg = g.createLinearGradient(X(x), Y(y), X(x + Math.cos(ang) * l), Y(y + Math.sin(ang) * l));
    lg.addColorStop(0, COLORI.foglia[1]); lg.addColorStop(0.6, COLORI.foglia[0]); lg.addColorStop(1, COLORI.foglia[2]);
    g.save(); g.translate(X(x), Y(y)); g.rotate(-ang);
    g.fillStyle = lg;
    g.beginPath(); g.moveTo(0, 0);
    g.bezierCurveTo(l * 0.3 * scala, -l * 0.42 * scala, l * 0.8 * scala, -l * 0.3 * scala, l * scala, 0);
    g.bezierCurveTo(l * 0.8 * scala, l * 0.3 * scala, l * 0.3 * scala, l * 0.42 * scala, 0, 0);
    g.fill();
    g.strokeStyle = COLORI.foglia[2]; g.lineWidth = 2 * scala;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.9 * scala, 0); g.stroke();
    g.restore();
  }

  function disegnaSteli(t) {
    g.lineCap = "round";
    for (const s of steli) {
      const k = easeOut(clamp01((t - s.t0) / s.durata));
      if (k <= 0) continue;
      const passi = 16;
      for (const passata of [0, 1]) {
        g.strokeStyle = passata ? COLORI.steloLuce : COLORI.stelo;
        g.lineWidth = s.spessore * scala * (passata ? 0.3 : 1);
        g.beginPath();
        for (let i = 0; i <= passi * k; i++) {
          const p = punto(s, i / passi);
          const dx = passata ? -s.spessore * 0.2 : 0;
          if (i === 0) g.moveTo(X(p.x + dx), Y(p.y)); else g.lineTo(X(p.x + dx), Y(p.y));
        }
        g.stroke();
      }
      for (const f of s.foglie) {
        const kf = easeOutBack(clamp01((t - s.t0 - s.durata * f.k) / 0.6));
        if (kf <= 0) continue;
        const p = punto(s, f.k), q = punto(s, f.k + 0.02);
        const dir = Math.atan2(q.y - p.y, q.x - p.x);
        foglia(p.x, p.y, dir + f.lato * 0.9, f.l * kf);
      }
    }
  }

  function petalo(x, y, a, lungo, largo, colore) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = colore;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(lungo * 0.5, -largo, lungo, 0);
    g.quadraticCurveTo(lungo * 0.5, largo, 0, 0);
    g.fill();
    g.restore();
  }

  function disegnaTesta(h, t) {
    const k = clamp01((t - h.t) / 1.1);
    if (k <= 0) return;
    const x = X(h.x + vento(h.x, h.y)), y = Y(h.y);
    const R = h.R * scala;
    const respiro = riduciMovimento ? 1 : 1 + Math.sin(ora * 1.3 + h.giro * 3) * 0.015;
    // due giri di petali: quelli dietro più scuri, sfalsati
    for (const [strato, colore, sfasa] of [[0, COLORI.petaloDietro, 0.5], [1, COLORI.petalo, 0]]) {
      for (let i = 0; i < h.n; i++) {
        const ki = clamp01((t - h.t - (i / h.n) * 0.5 - strato * 0.12) / 0.55);
        if (ki <= 0) continue;
        const e = easeOutBack(ki) * respiro;
        const a = h.giro + ((i + sfasa) / h.n) * Math.PI * 2 + Math.sin(i * 2.3) * 0.06;
        const lungo = R * (strato ? 0.98 : 1.06) * (0.9 + Math.sin(i * 1.7) * 0.08) * e;
        petalo(x + Math.cos(a) * R * 0.34, y + Math.sin(a) * R * 0.34, a, lungo, R * 0.12 * Math.min(1, e), colore);
      }
    }
    // il cuore scuro, con i semi a spirale
    const kc = easeOutBack(clamp01((t - h.t - 0.1) / 0.6));
    if (kc <= 0) return;
    sfera(x, y, R * 0.44 * kc, COLORI.centro, 0.25);
    g.fillStyle = COLORI.semi;
    for (let i = 0; i < 34; i++) {
      const rr = Math.sqrt(i / 34) * R * 0.38 * kc, a = i * 2.39996;
      g.beginPath(); g.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, R * 0.025, 0, Math.PI * 2); g.fill();
    }
  }

  function petaliCadenti(t, dt) {
    if (riduciMovimento) return;
    const aperte = teste.filter((h) => t > h.t + 1.2);
    if (aperte.length && ora > prossimoPetalo) {
      const h = aperte[(r() * aperte.length) | 0];
      const a = r() * 6.28;
      cadono.push({ x: h.x + Math.cos(a) * h.R, y: h.y + Math.sin(a) * h.R, vx: (r() - 0.4) * 20, giro: r() * 6, vg: (r() - 0.5) * 3, vita: 0, l: h.R * 0.9 });
      prossimoPetalo = ora + 1.4 + r() * 1.8;
    }
    for (const p of cadono) {
      p.vita += dt;
      p.y -= 55 * dt; p.x += (p.vx + Math.sin(p.vita * 2 + p.giro) * 30) * dt; p.giro += p.vg * dt;
      const fuori = clamp01((p.y - 20) / 120);
      g.save();
      g.globalAlpha = Math.min(1, p.vita * 3) * fuori;
      g.translate(X(p.x), Y(p.y)); g.rotate(p.giro); g.scale(1, 0.55 + Math.abs(Math.sin(p.vita * 2.5)) * 0.45);
      petalo(-p.l * scala / 2, 0, 0, p.l * scala, p.l * scala * 0.2, COLORI.petalo);
      g.restore();
    }
    for (let i = cadono.length - 1; i >= 0; i--) if (cadono[i].y < 20) cadono.splice(i, 1);
  }

  return {
    durata,
    disegna(t, tempo, dt) {
      ora = tempo; scala = misura();
      disegnaFelci(t);
      disegnaMimose(t);
      disegnaSteli(t);
      for (const h of teste) disegnaTesta(h, t);
      disegnaVaso();   // il vaso davanti alla base degli steli
      petaliCadenti(t, dt);
    },
    ricomincia() { cadono.length = 0; },
  };
}
