// Un Jack Russell disegnato a codice (bianco, macchie marroni, pelo liscio) su un prato al sole.
// Respira, sbatte le palpebre, scodinzola; corre a prendere la pallina e la riporta; inclina la testa se è perplesso; fa festa.
// Sul prato, in fondo a destra, c'è una fila di impronte di gatto: nessuno le nomina.
// API: creaCane(canvas, { riduciMovimento }) -> { riporta(): Promise, confuso(), festa(), ferma() }

const INK = "#2b1d14", BIANCO = "#fffaf2", OMBRA_PELO = "#e8dfd0", MARRONE = "#a8642f", MARRONE_SCURO = "#86491f";
const COLLARE = "#2a6fd8", PALLINA = "#d6ea4a", LINGUA = "#f08a9b";

export function creaCane(canvas, { riduciMovimento = false } = {}) {
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, terra = 0, s = 1, dpr = 1, raf = 0, ultimo = 0, t = 0, fermo = false;

  const cane = { x: 0, dir: 1, modo: "fermo", fase: 0, piega: 0, piegaVerso: 0, giu: 0, giuVerso: 0, salto: 0, lingua: 0, scodinzola: 1, bocca: false, punto: 0 };
  const palla = { x: 0, y: 0, vx: 0, vy: 0, visibile: false, inBocca: false };
  let missione = null;   // la sequenza "riporta" in corso
  let festa = 0;
  const nuvole = [{ x: .18, y: .16, r: 1 }, { x: .62, y: .1, r: .75 }, { x: .9, y: .22, r: .9 }];
  let fili = [], fiori = [];

  function misura() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    terra = H * .8; s = Math.min(1.25, Math.max(.62, H / 290));
    if (!missione) cane.x = casa();
    // erba e fiori: posizioni fisse per questa misura
    let seme = 7; const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
    fili = Array.from({ length: Math.ceil(W / 7) }, (_, i) => ({ x: i * 7 + caso() * 5, h: 6 + caso() * 10, f: caso() * 6 }));
    fiori = Array.from({ length: Math.ceil(W / 140) }, () => ({ x: caso() * W, y: terra + 10 + caso() * (H - terra - 18), c: caso() < .5 ? "#fff" : "#ffd23a" }));
    disegna();
  }
  const casa = () => Math.max(110 * s, W * .26);

  // ---------- disegno ----------
  function sfondo() {
    const cielo = ctx.createLinearGradient(0, 0, 0, terra);
    cielo.addColorStop(0, "#fbf3d9"); cielo.addColorStop(1, "#f6e3b4");
    ctx.fillStyle = cielo; ctx.fillRect(0, 0, W, terra);
    ctx.fillStyle = "#ffd23a"; ctx.beginPath(); ctx.arc(W * .84, H * .2, H * .09, 0, 7); ctx.fill();
    ctx.fillStyle = "#fffaf0";
    for (const n of nuvole) {
      const x = ((n.x * W + t * 8 * n.r) % (W + 160)) - 80, y = n.y * H, k = n.r * s;
      ctx.beginPath(); ctx.ellipse(x, y, 34 * k, 11 * k, 0, 0, 7); ctx.ellipse(x - 14 * k, y - 7 * k, 15 * k, 11 * k, 0, 0, 7); ctx.ellipse(x + 12 * k, y - 9 * k, 18 * k, 13 * k, 0, 0, 7); ctx.fill();
    }
    // prato con le strisce del tosaerba
    ctx.fillStyle = "#7cb35b"; ctx.fillRect(0, terra, W, H - terra);
    ctx.fillStyle = "#6fa64f";
    for (let x = -H; x < W + H; x += 70) { ctx.beginPath(); ctx.moveTo(x, terra); ctx.lineTo(x + 35, terra); ctx.lineTo(x + 35 + (H - terra) * .9, H); ctx.lineTo(x + (H - terra) * .9, H); ctx.fill(); }
    // impronte di gatto che attraversano il prato e se ne vanno
    ctx.fillStyle = "rgba(43, 29, 20, .28)";
    for (let i = 0; i < 6; i++) {
      const x = W * .6 + i * W * .07, y = terra + (H - terra) * (.35 + (i % 2) * .3), k = s * .8;
      ctx.beginPath(); ctx.ellipse(x, y, 3.4 * k, 2.8 * k, 0, 0, 7); ctx.fill();
      for (const [dx, dy] of [[-3.6, -3.6], [-1.2, -5.2], [1.4, -5.2], [3.8, -3.6]]) { ctx.beginPath(); ctx.arc(x + dx * k, y + dy * k, 1.2 * k, 0, 7); ctx.fill(); }
    }
    for (const f of fiori) {
      ctx.fillStyle = f.c; for (let p = 0; p < 5; p++) { const a = p * 1.2566; ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * 3 * s, f.y + Math.sin(a) * 3 * s, 2.2 * s, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#f2a13a"; ctx.beginPath(); ctx.arc(f.x, f.y, 1.8 * s, 0, 7); ctx.fill();
    }
    // ciuffi d'erba sul bordo, mossi dal vento
    ctx.strokeStyle = "#5e9440"; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.beginPath();
    for (const g of fili) {
      const v = riduciMovimento ? 0 : Math.sin(t * 1.6 + g.x * .02 + g.f) * 3;
      ctx.moveTo(g.x, terra + 3); ctx.quadraticCurveTo(g.x + v * .4, terra - g.h * .5, g.x + v, terra - g.h);
    }
    ctx.stroke();
  }

  function zampa(xa, ya, ang, gin, lungo, colore) {
    const x1 = xa + Math.sin(ang) * lungo, y1 = ya + Math.cos(ang) * lungo;
    const a2 = ang - gin;
    const x2 = x1 + Math.sin(a2) * lungo, y2 = y1 + Math.cos(a2) * lungo;
    for (const [lw, c] of [[15, INK], [9, colore]]) {
      ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x2 + 3, y2 + 2, 7.5, 4.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = colore; ctx.beginPath(); ctx.ellipse(x2 + 3, y2 + 1.5, 5, 2.6, 0, 0, 7); ctx.fill();
  }

  function disegnaCane() {
    const c = cane, corsa = c.modo === "corre";
    const bob = corsa ? Math.abs(Math.sin(c.fase)) * 4 : 0;
    const respiro = riduciMovimento ? 0 : Math.sin(t * 2.2) * .8;
    // ombra
    ctx.fillStyle = "rgba(43, 29, 20, .18)";
    ctx.beginPath(); ctx.ellipse(c.x, terra + 4, 58 * s * (1 - c.salto / 160), 7 * s, 0, 0, 7); ctx.fill();

    ctx.save();
    ctx.translate(c.x, terra + 2 * s - bob * s - c.salto * s);
    ctx.scale(c.dir * s, s);

    const ampiezza = corsa ? .75 : 0;
    const gamba = (off) => Math.sin(c.fase + off) * ampiezza;
    const ginocchio = (off) => corsa ? Math.max(0, Math.sin(c.fase + off + 1.2)) * .9 : (c.salto > 0 ? .5 : 0);
    // zampe lontane
    zampa(-21, -52, gamba(0), -ginocchio(0), 20, OMBRA_PELO);
    zampa(40, -52, gamba(Math.PI), ginocchio(Math.PI) * .6, 20, OMBRA_PELO);

    // coda
    const sc = riduciMovimento ? 0 : Math.sin(t * (9 + c.scodinzola * 9)) * (.22 + c.scodinzola * .18);
    const ac = -Math.PI * .7 + sc, xc = -44, yc = -80;
    const xe = xc + Math.cos(ac) * 28, ye = yc + Math.sin(ac) * 28;
    for (const [lw, col] of [[14, INK], [8, BIANCO]]) {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(xc + 6, yc + 4); ctx.quadraticCurveTo(xc - 4, yc - 6, xe, ye); ctx.stroke();
    }

    // corpo
    const corpo = new Path2D(); corpo.roundRect(-50, -92 - respiro, 100, 48 + respiro, 24);
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(corpo);
    ctx.fillStyle = BIANCO; ctx.fill(corpo);
    ctx.save(); ctx.clip(corpo);
    ctx.fillStyle = MARRONE; ctx.beginPath(); ctx.ellipse(-16, -92, 25, 15, -.1, 0, 7); ctx.fill();   // la macchia sulla schiena
    ctx.fillStyle = MARRONE_SCURO; ctx.beginPath(); ctx.ellipse(-40, -84, 8, 10, 0, 0, 7); ctx.fill();   // e quella vicino alla coda
    ctx.fillStyle = OMBRA_PELO; ctx.fillRect(-50, -54, 100, 12);
    ctx.restore();

    // zampe vicine
    zampa(-28, -52, gamba(Math.PI), ginocchio(Math.PI), 20, BIANCO);
    zampa(32, -52, gamba(0), -ginocchio(0) * .6, 20, BIANCO);

    // testa
    ctx.save();
    ctx.translate(42, -84);
    ctx.rotate(c.piega + c.giu);
    const testa = new Path2D(); testa.arc(12, -20, 22, 0, 7);
    const muso = new Path2D(); muso.roundRect(18, -27, 33, 20, 10);
    const collo = new Path2D(); collo.roundRect(-8, -14, 24, 26, 10);
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(collo); ctx.stroke(testa); ctx.stroke(muso);
    ctx.fillStyle = BIANCO; ctx.fill(collo); ctx.fill(testa); ctx.fill(muso);
    // collare
    ctx.strokeStyle = COLLARE; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(14, -1); ctx.stroke();
    ctx.fillStyle = "#ffd23a"; ctx.beginPath(); ctx.arc(10, 5, 3.6, 0, 7); ctx.fill();
    // macchia marrone su occhio e orecchio
    ctx.save(); ctx.clip(testa);
    ctx.fillStyle = MARRONE; ctx.beginPath(); ctx.ellipse(6, -30, 19, 15, .2, 0, 7); ctx.fill();
    ctx.restore();
    // occhio
    const chiuso = (t % 4.3) < .12 || festa > 0 && Math.sin(t * 8) > .6;
    ctx.fillStyle = INK;
    if (chiuso) { ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(18, -24); ctx.quadraticCurveTo(22, -21, 26, -24); ctx.stroke(); }
    else { ctx.beginPath(); ctx.ellipse(22, -25, 3.4, 4, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(23.2, -26.6, 1.2, 0, 7); ctx.fill(); }
    // naso e bocca
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(50, -24, 5.5, 4.4, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(47, -12); ctx.quadraticCurveTo(40, -9, 34, -12); ctx.stroke();
    if (c.lingua > .05 && !c.bocca) {
      ctx.fillStyle = LINGUA; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(40, -7 + 4 * c.lingua, 4.5, 7 * c.lingua, .15, 0, 7); ctx.fill(); ctx.stroke();
    }
    // orecchio piegato: ballonzola quando corre
    const orecchio = (corsa ? Math.sin(c.fase * 2) * .35 : 0) + (c.piega ? -.3 : 0);
    ctx.save(); ctx.translate(2, -38); ctx.rotate(.3 + orecchio);
    ctx.fillStyle = MARRONE_SCURO; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.quadraticCurveTo(10, -6, 18, 2); ctx.lineTo(10, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    // la pallina in bocca
    if (palla.inBocca) disegnaPalla(44, -6, 1 / s * s);
    ctx.restore();

    // punto di domanda quando è perplesso
    if (c.punto > .02) {
      ctx.save(); ctx.globalAlpha = Math.min(1, c.punto * 2); ctx.scale(c.dir, 1);
      ctx.fillStyle = INK; ctx.font = `900 34px Montserrat, sans-serif`; ctx.textAlign = "center";
      ctx.fillText("?", c.dir * 70, -150 - Math.sin(t * 5) * 3);
      ctx.restore();
    }
    ctx.restore();
  }

  function disegnaPalla(x, y) {
    ctx.fillStyle = PALLINA; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(x - 9, y, 7, -.9, .9); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 9, y, 7, Math.PI - .9, Math.PI + .9); ctx.stroke();
  }

  function disegna() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    sfondo();
    if (palla.visibile && !palla.inBocca) {
      ctx.fillStyle = "rgba(43, 29, 20, .16)";
      ctx.beginPath(); ctx.ellipse(palla.x, terra + 4, 9 * s, 3 * s, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(palla.x, palla.y); ctx.scale(s, s); disegnaPalla(0, 0); ctx.restore();
    }
    disegnaCane();
  }

  // ---------- movimento ----------
  const avvicina = (a, b, k, dt) => a + (b - a) * Math.min(1, k * dt);
  function aggiorna(dt) {
    const c = cane;
    c.piega = avvicina(c.piega, c.piegaVerso, 8, dt);
    c.giu = avvicina(c.giu, c.giuVerso, 10, dt);
    c.punto = avvicina(c.punto, c.piegaVerso ? 1 : 0, 6, dt);
    c.lingua = avvicina(c.lingua, c.modo === "corre" || festa > 0 ? 1 : 0, 5, dt);
    c.scodinzola = avvicina(c.scodinzola, festa > 0 || missione ? 1.4 : c.piegaVerso ? .2 : .7, 3, dt);
    if (festa > 0) {
      festa -= dt;
      const p = (2.4 - festa) % .8;
      c.salto = Math.max(0, Math.sin(p / .8 * Math.PI)) * 34;
      if (festa <= 0) c.salto = 0;
    }
    // la pallina
    if (palla.visibile && !palla.inBocca) {
      palla.vy += H * 3.4 * dt;
      palla.x += palla.vx * dt; palla.y += palla.vy * dt;
      const fondo = terra - 8 * s;
      if (palla.y > fondo) { palla.y = fondo; palla.vy *= -.45; palla.vx *= .7; if (Math.abs(palla.vy) < 40) palla.vy = 0; }
      palla.vx *= Math.pow(.55, dt);
    }
    if (!missione) return;
    const m = missione; m.tempo += dt;
    const velocita = Math.max(260, W * .62) * s / 1.1;
    if (m.fase === "lancio" && m.tempo > .3) { m.fase = "va"; c.modo = "corre"; }
    else if (m.fase === "va") {
      c.dir = 1; c.x += velocita * dt; c.fase += dt * 15;
      if (c.x + 86 * s >= palla.x) { c.x = palla.x - 86 * s; c.modo = "fermo"; c.giuVerso = .55; m.fase = "prende"; m.tempo = 0; }
    } else if (m.fase === "prende" && m.tempo > .35) {
      palla.inBocca = true; c.giuVerso = 0; c.bocca = true; m.fase = "gira"; m.tempo = 0;
    } else if (m.fase === "gira" && m.tempo > .2) {
      c.dir = -1; c.modo = "corre"; m.fase = "torna";
    } else if (m.fase === "torna") {
      c.x -= velocita * dt; c.fase += dt * 15;
      if (c.x <= casa()) { c.x = casa(); c.modo = "fermo"; c.dir = 1; m.fase = "lascia"; m.tempo = 0; }
    } else if (m.fase === "lascia" && m.tempo > .25) {
      palla.inBocca = false; c.bocca = false; palla.visibile = false;
      missione = null; m.fatto();
    }
  }

  function ciclo(ora) {
    if (fermo) return;
    const dt = Math.min(.05, (ora - (ultimo || ora)) / 1000); ultimo = ora;
    t += dt;
    aggiorna(dt);
    disegna();
    raf = requestAnimationFrame(ciclo);
  }

  const osservatore = new ResizeObserver(misura);
  osservatore.observe(canvas);
  misura();
  if (riduciMovimento) disegna(); else raf = requestAnimationFrame(ciclo);

  return {
    riporta() {
      return new Promise((fatto) => {
        if (riduciMovimento) { disegna(); return fatto(); }
        cane.piegaVerso = 0;
        // la pallina parte da sopra la testa e atterra in fondo al prato
        palla.visibile = true; palla.inBocca = false;
        palla.x = cane.x + 60 * s; palla.y = terra - 140 * s;
        const arrivo = Math.min(W - 40 * s, Math.max(cane.x + 220 * s, W * .78));
        palla.vy = -H * .9; palla.vx = (arrivo - palla.x) * 1.15;
        missione = { fase: "lancio", tempo: 0, fatto };
      });
    },
    confuso() {
      cane.piegaVerso = .32;
      clearTimeout(cane._t); cane._t = setTimeout(() => (cane.piegaVerso = 0), 1400);
      if (riduciMovimento) { cane.piega = .32; disegna(); }
    },
    festa() { festa = 2.4; if (riduciMovimento) disegna(); },
    ferma() { fermo = true; cancelAnimationFrame(raf); clearTimeout(cane._t); osservatore.disconnect(); },
  };
}
