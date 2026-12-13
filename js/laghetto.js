// Un laghetto di koi disegnato a codice, come sfondo: acqua scura con riflessi, foglie di ninfea che galleggiano,
// pesci che nuotano piano. Il mouse (o il dito) fa i cerchi nell'acqua e i pesci si spaventano e scappano.
// API: creaLaghetto(canvas, { riduciMovimento }) -> { ferma() }

const TAU = Math.PI * 2;
function casuale(seme) { let s = seme >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// mantelli dei koi: colore di base e macchie
const MANTELLI = [
  { base: "#f4efe6", macchie: ["#e2531f", "#e2531f", "#e86a2a"] },             // bianco con macchie rosse
  { base: "#ef7a1f", macchie: ["#f7f0e4", "#1b1714"] },                         // arancio, bianco e nero
  { base: "#f3c34a", macchie: ["#f7efdc"] },                                    // oro
  { base: "#f6f1e8", macchie: ["#1d1a18", "#1d1a18", "#d9461c"] },              // bianco, nero e rosso
  { base: "#e4561d", macchie: ["#f8efe2"] },                                    // rosso con bianco
  { base: "#2a2725", macchie: ["#f1eee8", "#e46a22"] },                         // nero
];

export function creaLaghetto(canvas, { riduciMovimento = false, seme = 7 } = {}) {
  const g = canvas.getContext("2d");
  const r = casuale(seme);
  let w = 0, h = 0, dpr = 1;
  let id = 0, ultimo = performance.now(), t = 0, fermo = false;

  // ---------- i pesci ----------
  const SEGMENTI = 14;
  const pesci = Array.from({ length: 7 }, (_, i) => {
    const lungo = 90 + r() * 70;
    const mantello = MANTELLI[i % MANTELLI.length];
    return {
      x: r(), y: r(), a: r() * TAU, v: 0, crociera: 26 + r() * 18,
      lungo, largo: lungo * (0.2 + r() * 0.03), mantello,
      giro: 0, fase: r() * TAU, paura: 0,
      macchie: Array.from({ length: 3 + Math.floor(r() * 4) }, () => ({
        s: 0.08 + r() * 0.75, d: (r() - 0.5) * 1.2, rag: 0.35 + r() * 0.5, colore: mantello.macchie[Math.floor(r() * mantello.macchie.length)],
      })),
      spina: [],
    };
  });

  // ---------- foglie di ninfea e fiori ----------
  const foglie = Array.from({ length: 9 }, () => ({
    x: r(), y: r(), rag: 34 + r() * 46, rot: r() * TAU, taglio: 0.25 + r() * 0.2, deriva: (r() - 0.5) * 0.004,
    fiore: r() < 0.35, tono: r(),
  }));
  // riflessi di luce
  const luci = Array.from({ length: 3 }, () => ({ x: r(), y: r(), rag: 0.25 + r() * 0.3, vx: (r() - 0.5) * 0.01, vy: (r() - 0.5) * 0.01 }));
  // cerchi nell'acqua
  const cerchi = [];

  function misura() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);   // è uno sfondo: non serve la piena risoluzione
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
    preparaFondale();
    for (const p of pesci) {
      if (p.spina.length) continue;
      p.x *= w; p.y *= h;
      for (let i = 0; i < SEGMENTI; i++) p.spina.push({ x: p.x - Math.cos(p.a) * i * p.lungo / SEGMENTI, y: p.y - Math.sin(p.a) * i * p.lungo / SEGMENTI });
    }
  }

  // ---------- movimento ----------
  function muovi(dt) {
    for (const p of pesci) {
      // vaga: la direzione cambia piano, e al bordo torna verso il centro
      p.giro += (r() - 0.5) * 1.6 * dt;
      p.giro *= 0.97;
      const margine = 120;
      let verso = null;
      if (p.x < -margine * 0.3 || p.x > w + margine * 0.3 || p.y < -margine * 0.3 || p.y > h + margine * 0.3) verso = Math.atan2(h / 2 - p.y, w / 2 - p.x);
      if (verso !== null) {
        let d = verso - p.a; d = Math.atan2(Math.sin(d), Math.cos(d));
        p.giro += d * 1.2 * dt;
      }
      // i cerchi vicini lo spaventano
      for (const c of cerchi) {
        const dx = p.x - c.x, dy = p.y - c.y, dist = Math.hypot(dx, dy);
        if (dist < 160 && c.eta < 0.25) {
          let d = Math.atan2(dy, dx) - p.a; d = Math.atan2(Math.sin(d), Math.cos(d));
          p.giro += d * 3 * dt;
          p.paura = Math.min(1, p.paura + c.forza * dt * 6);
        }
      }
      p.paura = Math.max(0, p.paura - dt * 0.6);
      p.a += p.giro * dt;
      const obiettivo = p.crociera * (1 + p.paura * 3.2);
      p.v += (obiettivo - p.v) * Math.min(1, dt * 2.5);
      p.x += Math.cos(p.a) * p.v * dt;
      p.y += Math.sin(p.a) * p.v * dt;
      p.fase += dt * (2.2 + p.v * 0.05);
      // la spina segue la testa, come una corda
      p.spina[0].x = p.x; p.spina[0].y = p.y;
      const passo = p.lungo / SEGMENTI;
      for (let i = 1; i < SEGMENTI; i++) {
        const a = p.spina[i - 1], b = p.spina[i];
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        b.x = a.x + Math.cos(ang) * passo; b.y = a.y + Math.sin(ang) * passo;
      }
    }
    for (const f of foglie) { f.rot += f.deriva * dt * 10; }
    for (const l of luci) {
      l.x += l.vx * dt; l.y += l.vy * dt;
      if (l.x < -0.2 || l.x > 1.2) l.vx *= -1;
      if (l.y < -0.2 || l.y > 1.2) l.vy *= -1;
    }
    for (let i = cerchi.length - 1; i >= 0; i--) { cerchi[i].eta += dt / cerchi[i].durata; if (cerchi[i].eta >= 1) cerchi.splice(i, 1); }
  }

  // ---------- disegno ----------
  // la sagoma del pesce: lati sinistro e destro della spina, con la larghezza che si stringe verso la coda
  function sagoma(p, ox = 0, oy = 0, scala = 1) {
    const sx = [], dx = [];
    for (let i = 0; i < SEGMENTI; i++) {
      const a = p.spina[Math.max(0, i - 1)], b = p.spina[Math.min(SEGMENTI - 1, i + 1)];
      const ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
      const k = i / (SEGMENTI - 1);
      const larg = p.largo * scala * (k < 0.18 ? 0.62 + k * 2.1 : Math.pow(1 - (k - 0.18) / 0.82, 1.25) * 1.0 + 0.04) * 0.5;
      const s = p.spina[i];
      sx.push([s.x + Math.cos(ang) * larg + ox, s.y + Math.sin(ang) * larg + oy]);
      dx.push([s.x - Math.cos(ang) * larg + ox, s.y - Math.sin(ang) * larg + oy]);
    }
    g.beginPath();
    const testa = p.spina[0];
    const avanti = Math.atan2(testa.y - p.spina[1].y, testa.x - p.spina[1].x);
    g.moveTo(sx[0][0], sx[0][1]);
    for (let i = 1; i < SEGMENTI; i++) g.lineTo(sx[i][0], sx[i][1]);
    for (let i = SEGMENTI - 1; i >= 0; i--) g.lineTo(dx[i][0], dx[i][1]);
    // muso arrotondato
    g.quadraticCurveTo(testa.x + Math.cos(avanti) * p.largo * 0.55 * scala + ox, testa.y + Math.sin(avanti) * p.largo * 0.55 * scala + oy, sx[0][0], sx[0][1]);
    g.closePath();
  }
  function pinne(p, colore) {
    // pinne pettorali e coda: veli chiari che ondeggiano
    const a1 = p.spina[3], a0 = p.spina[2];
    const ang = Math.atan2(a1.y - a0.y, a1.x - a0.x);
    const batti = Math.sin(p.fase * 1.3) * 0.35;
    g.fillStyle = colore;
    for (const lato of [1, -1]) {
      g.save();
      g.translate(a1.x, a1.y);
      g.rotate(ang + lato * (1.9 + batti));
      g.beginPath();
      g.ellipse(p.largo * 0.45, 0, p.largo * 0.55, p.largo * 0.22, 0, 0, TAU);
      g.fill();
      g.restore();
    }
    const c1 = p.spina[SEGMENTI - 1], c0 = p.spina[SEGMENTI - 3];
    const angC = Math.atan2(c1.y - c0.y, c1.x - c0.x) + Math.sin(p.fase) * 0.45;
    g.save();
    g.translate(c1.x, c1.y);
    g.rotate(angC);
    g.beginPath();
    g.moveTo(-2, 0);
    g.quadraticCurveTo(p.largo * 0.7, -p.largo * 0.9, p.largo * 1.05, -p.largo * 0.75);
    g.quadraticCurveTo(p.largo * 0.55, 0, p.largo * 1.05, p.largo * 0.75);
    g.quadraticCurveTo(p.largo * 0.7, p.largo * 0.9, -2, 0);
    g.fill();
    g.restore();
  }

  function disegnaPesce(p) {
    // ombra sul fondo
    g.fillStyle = "rgba(0, 12, 14, .32)";
    sagoma(p, 10, 14, 1.05); g.fill();
    pinne(p, "rgba(255, 245, 230, .28)");
    // corpo
    sagoma(p);
    g.fillStyle = p.mantello.base; g.fill();
    g.save();
    sagoma(p); g.clip();
    for (const m of p.macchie) {
      const i = Math.min(SEGMENTI - 1, Math.floor(m.s * SEGMENTI));
      const a = p.spina[Math.max(0, i - 1)], b = p.spina[Math.min(SEGMENTI - 1, i + 1)];
      const ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
      const s = p.spina[i];
      g.fillStyle = m.colore;
      g.beginPath();
      g.ellipse(s.x + Math.cos(ang) * m.d * p.largo * 0.5, s.y + Math.sin(ang) * m.d * p.largo * 0.5, p.largo * m.rag, p.largo * m.rag * 0.75, ang, 0, TAU);
      g.fill();
    }
    // luce sul dorso
    const s0 = p.spina[1], s1 = p.spina[8];
    const lg = g.createLinearGradient(s0.x, s0.y, s1.x, s1.y);
    lg.addColorStop(0, "rgba(255,255,255,.22)"); lg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = lg; g.fill();
    g.restore();
    // occhi
    const t0 = p.spina[0], t1 = p.spina[1];
    const ang = Math.atan2(t0.y - t1.y, t0.x - t1.x);
    g.fillStyle = "#151210";
    for (const lato of [1, -1]) {
      g.beginPath();
      g.arc(t0.x + Math.cos(ang + lato * 1.25) * p.largo * 0.26, t0.y + Math.sin(ang + lato * 1.25) * p.largo * 0.26, Math.max(1.3, p.largo * 0.045), 0, TAU);
      g.fill();
    }
  }

  function disegnaFoglia(f) {
    const x = f.x * w, y = f.y * h, rag = f.rag;
    g.save();
    g.translate(x, y);
    // ombra
    g.fillStyle = "rgba(0, 10, 12, .35)";
    g.beginPath(); g.arc(8, 12, rag, 0, TAU); g.fill();
    g.rotate(f.rot);
    const verde = `hsl(${118 + f.tono * 26}, ${38 + f.tono * 14}%, ${30 + f.tono * 8}%)`;
    g.fillStyle = verde;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, rag, f.taglio, TAU - 0.02);
    g.closePath();
    g.fill();
    // nervature
    g.strokeStyle = "rgba(220, 255, 200, .14)";
    g.lineWidth = 1.2;
    for (let k = 0; k < 9; k++) {
      const ang = f.taglio + (TAU - f.taglio) * (k + 0.5) / 9;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(ang) * rag * 0.93, Math.sin(ang) * rag * 0.93); g.stroke();
    }
    // bordo più chiaro
    g.strokeStyle = "rgba(200, 240, 170, .25)";
    g.lineWidth = 2;
    g.beginPath(); g.arc(0, 0, rag - 1, f.taglio, TAU - 0.02); g.stroke();
    if (f.fiore) {
      // un fiore di loto: petali rosa a due giri
      g.rotate(-f.rot * 2);
      for (const [n, lun, col] of [[8, rag * 0.5, "#f2b6c6"], [6, rag * 0.34, "#fbe1e8"]]) {
        for (let k = 0; k < n; k++) {
          g.save();
          g.rotate(k * TAU / n + (n === 6 ? 0.3 : 0));
          g.fillStyle = col;
          g.beginPath(); g.ellipse(lun * 0.55, 0, lun * 0.55, lun * 0.2, 0, 0, TAU); g.fill();
          g.restore();
        }
      }
      g.fillStyle = "#f3cf55";
      g.beginPath(); g.arc(0, 0, rag * 0.1, 0, TAU); g.fill();
    }
    g.restore();
  }

  // il fondo non si muove: acqua e ciottoli si disegnano una volta sola, a ogni cambio di misura
  const fondale = document.createElement("canvas");
  function preparaFondale() {
    fondale.width = canvas.width; fondale.height = canvas.height;
    const f = fondale.getContext("2d");
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    const fondo = f.createLinearGradient(0, 0, 0, h);
    fondo.addColorStop(0, "#14494c"); fondo.addColorStop(0.55, "#0d3437"); fondo.addColorStop(1, "#071f22");
    f.fillStyle = fondo; f.fillRect(0, 0, w, h);
    f.globalAlpha = 0.07;
    const rc = casuale(99);
    for (let k = 0; k < Math.round(w * h / 18000); k++) {
      f.fillStyle = rc() < 0.5 ? "#9fc6b8" : "#2b5d58";
      f.beginPath(); f.ellipse(rc() * w, rc() * h, 10 + rc() * 30, 6 + rc() * 18, rc() * TAU, 0, TAU); f.fill();
    }
    f.globalAlpha = 1;
  }
  // un riflesso di luce già sfumato, da stampare ingrandito
  const bagliore = document.createElement("canvas");
  bagliore.width = bagliore.height = 64;
  { const b = bagliore.getContext("2d"); const rg = b.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, "rgba(120, 200, 190, .10)"); rg.addColorStop(1, "rgba(120, 200, 190, 0)"); b.fillStyle = rg; b.fillRect(0, 0, 64, 64); }

  function disegna() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(fondale, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const p of pesci) disegnaPesce(p);
    // riflessi di luce sopra i pesci
    g.globalCompositeOperation = "lighter";
    for (const l of luci) {
      const rag = l.rag * Math.max(w, h);
      g.drawImage(bagliore, l.x * w - rag, l.y * h - rag, rag * 2, rag * 2);
    }
    g.globalCompositeOperation = "source-over";
    for (const f of foglie) disegnaFoglia(f);
    // cerchi nell'acqua
    for (const c of cerchi) {
      for (let k = 0; k < 3; k++) {
        const e = c.eta - k * 0.12;
        if (e <= 0) continue;
        g.strokeStyle = `rgba(220, 250, 245, ${(1 - e) * 0.35 * c.forza})`;
        g.lineWidth = 1.5;
        g.beginPath(); g.arc(c.x, c.y, e * c.raggio, 0, TAU); g.stroke();
      }
    }
  }

  let dispari = false;
  function ciclo(ora) {
    if (fermo) return;
    id = requestAnimationFrame(ciclo);
    dispari = !dispari;
    if (dispari) return;   // 30 fotogrammi al secondo bastano per dei pesci che nuotano piano
    const dt = Math.min(0.07, (ora - ultimo) / 1000);
    ultimo = ora; t += dt;
    muovi(dt);
    disegna();
  }

  // ---------- i cerchi: passaggio leggero, tocco più forte ----------
  let ultimoCerchio = 0;
  const posizione = (e) => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const sopra = (e) => {
    const ora = performance.now();
    if (ora - ultimoCerchio < 140) return;
    ultimoCerchio = ora;
    const { x, y } = posizione(e);
    cerchi.push({ x, y, eta: 0, durata: 1.6, raggio: 50, forza: 0.6 });
  };
  const tocco = (e) => {
    const { x, y } = posizione(e);
    cerchi.push({ x, y, eta: 0, durata: 2.2, raggio: 120, forza: 1 });
  };

  const osserva = new ResizeObserver(() => { misura(); if (riduciMovimento) disegna(); });
  osserva.observe(canvas);
  misura();
  if (riduciMovimento) disegna();
  else {
    window.addEventListener("pointermove", sopra, { passive: true });
    window.addEventListener("pointerdown", tocco, { passive: true });
    id = requestAnimationFrame((o) => { ultimo = o; ciclo(o); });
  }

  return {
    ferma() {
      fermo = true;
      cancelAnimationFrame(id);
      osserva.disconnect();
      window.removeEventListener("pointermove", sopra);
      window.removeEventListener("pointerdown", tocco);
    },
  };
}
