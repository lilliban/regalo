// Coriandoli di carta: rettangoli, nastrini e stelline che girano su sé stessi, cadono e svaniscono.
// API: creaCoriandoli(canvas, { quanti }) -> { scoppia(x, y) } con coordinate dello schermo.

const COLORI = ["#6f3ce0", "#9b74f0", "#ff9228", "#ffb866", "#d9a94a", "#c8202f", "#f3a3b8"];

export function creaCoriandoli(canvas, { quanti = 220 } = {}) {
  const g = canvas.getContext("2d");
  let w = 0, h = 0, dpr = 1, particelle = [], attivo = false;

  function adatta() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.ceil(w * dpr); canvas.height = Math.ceil(h * dpr);
  }
  new ResizeObserver(adatta).observe(canvas);
  adatta();

  function scoppia(xSchermo, ySchermo) {
    const r = canvas.getBoundingClientRect();
    const ox = xSchermo - r.left, oy = ySchermo - r.top;
    const forza = Math.max(w, h) / 90;
    for (let i = 0; i < quanti; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
      const v = (0.5 + Math.random()) * forza;
      const nastro = Math.random() < 0.18, stella = !nastro && Math.random() < 0.16;
      particelle.push({
        x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - forza * 0.4,
        vita: 1, durata: 110 + Math.random() * 90,
        lw: nastro ? 3 : 6 + Math.random() * 6, lh: nastro ? 16 + Math.random() * 10 : 4 + Math.random() * 4,
        stella, colore: stella ? (Math.random() < 0.6 ? "#e0b04e" : "#ffb866") : COLORI[(Math.random() * COLORI.length) | 0],
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
        flip: Math.random() * 6.28, vf: 0.08 + Math.random() * 0.18,
        oscilla: Math.random() * 6.28,
      });
    }
    if (!attivo) { attivo = true; requestAnimationFrame(passo); }
  }

  function passo() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    for (const p of particelle) {
      p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.16;
      p.oscilla += 0.05;
      p.x += p.vx + Math.sin(p.oscilla) * 0.6; p.y += p.vy;
      p.rot += p.vr; p.flip += p.vf;
      p.vita -= 1 / p.durata;
      g.save();
      g.globalAlpha = Math.min(1, p.vita * 3);
      g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.flip));
      g.fillStyle = p.colore;
      if (p.stella) {
        g.beginPath();
        for (let k = 0; k < 10; k++) { const r = k % 2 ? 3.2 : 8, a = k * Math.PI / 5; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); }
        g.fill();
      } else g.fillRect(-p.lw / 2, -p.lh / 2, p.lw, p.lh);
      g.restore();
    }
    particelle = particelle.filter((p) => p.vita > 0 && p.y < h + 40);
    if (particelle.length) requestAnimationFrame(passo);
    else { attivo = false; g.clearRect(0, 0, w, h); }
  }

  return { scoppia };
}
