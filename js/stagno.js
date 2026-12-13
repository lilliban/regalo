// Lo stagno: il cruciverba.
// Lo stagno è un'illustrazione dipinta (assets/img/stagno.webp) disegnata in WebGL: l'acqua ondeggia davvero,
// ci sono riflessi che luccicano e le carpe nuotano sotto la superficie (spariscono sotto le ninfee).
// Scorrendo, la rana nuota giù con te, alternando le due pose delle zampe. In fondo c'è un cruciverba vero:
// parole orizzontali e verticali che si incrociano; le caselle colorate, lette in ordine, danno dati.parola.
// API: creaStagno(contenitore, dati, { riduciMovimento, onRisolto }) -> { ferma() }

const IMG = "assets/img/stagno.webp", CARPE = "assets/img/stagno-carpe.webp";
const RANA_TESA = "assets/img/stagno-rana-tesa.webp", RANA_PIEGATA = "assets/img/stagno-rana-piegata.webp";
const IW = 1408, IH = 2816;                 // misure dello stagno (px dell'immagine)
const FOTOGRAMMI = [0, 1, 2, 1, 0, 3, 4, 3]; // colpo di coda: dritto, sinistra, dritto, destra

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}
const pulisci = (s) => String(s || "").toUpperCase().normalize("NFD").replace(/[^A-Z]/g, "");

// ---------- l'acqua: shader ----------
const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `
precision highp float;
uniform sampler2D uImg, uKoi;
uniform vec2 uRis, uA, uB;      // risoluzione (px), px -> uv: uv = px*uA + uB
uniform float uT, uMosso;
uniform vec4 uK[4];             // carpa: posizione (px immagine), direzione
uniform vec4 uF[4];             // fotogramma A, fotogramma B, miscela, riga
uniform vec2 uZ[4];             // larghezza (px immagine), opacità
const vec2 IMG = vec2(${IW}.0, ${IH}.0);

float acquaDi(vec3 c){           // 1 sull'acqua, 0 su ninfee e fiori
  float verde = smoothstep(.05, .16, c.g - c.b);
  float fiore = smoothstep(.45, .6, c.r);
  return 1. - clamp(verde + fiore, 0., 1.);
}
vec4 carpa(vec4 K, vec4 F, vec2 Z, vec2 q){
  vec2 d = q - K.xy, f = K.zw, s = vec2(-f.y, f.x);
  float w = Z.x, h = w * 235. / 170.;
  vec2 l = vec2(.5 + dot(d, s) / w, .42 - dot(d, f) / h);
  if (l.x < 0. || l.x > 1. || l.y < 0. || l.y > 1.) return vec4(0.);
  vec2 a = vec2((F.x + l.x) / 6., (F.w + l.y) / 2.);
  vec2 b = vec2((F.y + l.x) / 6., (F.w + l.y) / 2.);
  return mix(texture2D(uKoi, a), texture2D(uKoi, b), F.z) * Z.y;
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRis.y - gl_FragCoord.y);
  vec2 uv = px * uA + uB;
  vec3 c0 = texture2D(uImg, uv).rgb;
  float m = acquaDi(c0);
  vec2 q = uv * IMG;
  float t = uT;
  vec2 w = vec2(
    sin(q.y * .045 + t * 1.1) * .6 + sin((q.x * 1.7 + q.y) * .021 - t * .8) * .4,
    cos(q.x * .038 - t * .9) * .6 + sin((q.x - q.y * 1.3) * .019 + t * 1.3) * .4);
  vec2 dq = w * mix(1.1, 3.4, m) * uMosso;      // le ninfee si muovono appena, l'acqua di più
  vec2 q2 = q + dq;
  vec3 col = texture2D(uImg, q2 / IMG).rgb;
  // le carpe: sotto la superficie, con l'ombra sul fondo
  for (int i = 0; i < 4; i++) {
    float ombra = carpa(uK[i], uF[i], uZ[i], q2 - vec2(16., 26.)).a;
    col *= 1. - .32 * ombra * m;
    vec4 k = carpa(uK[i], uF[i], uZ[i], q2);
    vec3 kc = mix(k.rgb, col, .22) * vec3(.92, .97, 1.);
    col = mix(col, kc, k.a * m * .95);
  }
  gl_FragColor = vec4(col, 1.);
}`;

function creaAcqua(canvas, superficie, riduciMovimento) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return null;
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const ap = gl.getAttribLocation(pr, "p");
  gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  for (const n of ["uImg", "uKoi", "uRis", "uA", "uB", "uT", "uMosso", "uK", "uF", "uZ"]) U[n] = gl.getUniformLocation(pr, n);
  gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uKoi, 1);
  gl.uniform1f(U.uMosso, riduciMovimento ? 0 : 1);

  const texture = (unita, src) => new Promise((ok, ko) => {
    const im = new Image();
    im.onload = () => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unita); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      ok();
    };
    im.onerror = ko; im.src = src;
  });

  // le carpe: girano per lo stagno su anelli lenti, passando anche sotto le ninfee
  const carpe = [
    { riga: 0, w: 92, cx: 690, cy: 1000, ax: 240, ay: 360, v: .05, fase: 0 },
    { riga: 1, w: 104, cx: 650, cy: 1650, ax: 300, ay: 330, v: -.04, fase: 2.4 },
    { riga: 0, w: 80, cx: 760, cy: 2200, ax: 250, ay: 240, v: .06, fase: 4.2 },
    { riga: 1, w: 86, cx: 720, cy: 420, ax: 210, ay: 200, v: -.065, fase: 1.1 },
  ];
  const posa = (k, t) => {
    const a = k.fase + t * k.v;
    return [k.cx + Math.sin(a) * k.ax + Math.sin(a * 2.3) * 40, k.cy + Math.sin(a * 2 + k.fase) * k.ay];
  };
  const K = new Float32Array(16), F = new Float32Array(16), Z = new Float32Array(8);

  let Hc = 0, dpr = 1, pronto = false;
  function misura() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    Hc = canvas.clientHeight;
    canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(Hc * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uRis, canvas.width, canvas.height);
  }
  function disegna(ms) {
    if (!pronto) return;
    const t = riduciMovimento ? 0 : ms / 1000;
    // quale parte dello stagno si vede: "cover" sulla superficie, spostata di quanto si è scesi
    const Ws = superficie.clientWidth, Hs = superficie.clientHeight;
    const s = Math.max(Ws / IW, Hs / IH), ox = (Ws - IW * s) / 2, oy = (Hs - IH * s) / 2;
    const giu = Math.max(0, Math.min(Hs - Hc, -superficie.getBoundingClientRect().top));
    gl.uniform2f(U.uA, 1 / (IW * s * dpr), 1 / (IH * s * dpr));
    gl.uniform2f(U.uB, -ox / (IW * s), (giu - oy) / (IH * s));
    gl.uniform1f(U.uT, t);
    carpe.forEach((k, i) => {
      const [x, y] = posa(k, t), [x2, y2] = posa(k, t + .05);
      let dx = x2 - x, dy = y2 - y; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      K.set([x, y, dx, dy], i * 4);
      const ciclo = (t * 7 + i * 1.3) % FOTOGRAMMI.length, a = Math.floor(ciclo);
      F.set([FOTOGRAMMI[a], FOTOGRAMMI[(a + 1) % FOTOGRAMMI.length], ciclo - a, k.riga], i * 4);
      Z.set([k.w, 1], i * 2);
    });
    gl.uniform4fv(U.uK, K); gl.uniform4fv(U.uF, F); gl.uniform2fv(U.uZ, Z);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const caricate = Promise.all([texture(0, IMG), texture(1, CARPE)]).then(() => { pronto = true; misura(); disegna(performance.now()); });
  return { misura, disegna, caricate, perdi: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}

// ---------- il cruciverba ----------
function preparaGriglia(dati) {
  const parole = (dati.parole || []).map((p, i) => ({
    i, domanda: p.domanda, risposta: pulisci(p.risposta), r: p.riga, c: p.colonna,
    oriz: p.verso !== "V", lunghezze: p.lunghezze, celle: [], giusta: false,
  }));
  const celle = new Map();
  let righe = 0, colonne = 0;
  for (const p of parole) {
    for (let k = 0; k < p.risposta.length; k++) {
      const r = p.r + (p.oriz ? 0 : k), c = p.c + (p.oriz ? k : 0), id = `${r},${c}`;
      if (!celle.has(id)) celle.set(id, { r, c, lettera: p.risposta[k], scritto: "", parole: [], bloccata: false });
      const cella = celle.get(id);
      cella.parole.push(p);
      p.celle.push(cella);
      righe = Math.max(righe, r + 1); colonne = Math.max(colonne, c + 1);
    }
  }
  // numeri come nei cruciverba: in ordine di lettura, uno per ogni casella da cui parte una parola
  let n = 0;
  [...celle.values()].sort((a, b) => a.r - b.r || a.c - b.c).forEach((cella) => {
    const parte = parole.filter((p) => p.celle[0] === cella);
    if (parte.length) { n++; cella.numero = n; parte.forEach((p) => (p.numero = n)); }
  });
  const chiave = (dati.chiave || []).map(([r, c]) => celle.get(`${r},${c}`)).filter(Boolean);
  chiave.forEach((cella, k) => (cella.chiave = k));
  return { parole, celle, righe, colonne, chiave };
}

export function creaStagno(contenitore, dati, { riduciMovimento = false, onRisolto } = {}) {
  const parola = pulisci(dati.parola || "SCAMBIATO");
  const G = preparaGriglia(dati);
  const timer = new Set();
  const dopo = (ms, fn) => { const t = setTimeout(() => { timer.delete(t); fn(); }, ms); timer.add(t); };

  const radice = el("div", "stagno");

  // ---------- la superficie: acqua, titolo, rana ----------
  const superficie = el("div", "stagno__superficie");
  const canvas = el("canvas", "stagno__acqua");
  canvas.setAttribute("aria-hidden", "true");
  const cerchi = el("div", "stagno__cerchi");
  cerchi.setAttribute("aria-hidden", "true");
  const testa = el("header", "stagno__testa");
  testa.append(el("p", "stagno__consegna", dati.consegna || ""));
  const corsia = el("div", "stagno__corsia");
  const rana = el("div", "stagno__rana");
  rana.setAttribute("aria-hidden", "true");
  rana.innerHTML = `<div class="stagno__scia"><svg viewBox="-110 -260 220 300" preserveAspectRatio="xMidYMax meet">
    <g fill="none" stroke="#d9f3ea" stroke-width="4" stroke-linecap="round">
      <path class="stagno__onda" d="M-66 0 C-80 -40 -54 -80 -72 -120 S-60 -200 -78 -240"/>
      <path class="stagno__onda" d="M66 0 C80 -40 54 -80 72 -120 S60 -200 78 -240" style="animation-delay:-.6s"/>
      <path class="stagno__onda stagno__onda--corta" d="M-34 -10 C-42 -40 -24 -60 -36 -90" style="animation-delay:-.3s"/>
      <path class="stagno__onda stagno__onda--corta" d="M34 -10 C42 -40 24 -60 36 -90" style="animation-delay:-.9s"/></g></svg></div>
    <div class="stagno__corpo"><img class="stagno__posa stagno__posa--tesa" src="${RANA_TESA}" alt="" draggable="false">
    <img class="stagno__posa stagno__posa--piegata" src="${RANA_PIEGATA}" alt="" draggable="false"></div>`;
  corsia.append(rana);
  superficie.append(canvas, cerchi, testa, corsia);

  // ---------- il fondo: il cruciverba ----------
  const fondo = el("section", "stagno__fondo");
  const gioco = el("div", "stagno__gioco");
  const griglia = el("div", "stagno__griglia");
  griglia.style.setProperty("--colonne", G.colonne);
  griglia.style.setProperty("--righe", G.righe);
  griglia.setAttribute("role", "group");
  griglia.setAttribute("aria-label", `Cruciverba di ${G.parole.length} parole`);
  for (const cella of G.celle.values()) {
    const e = el("span", "stagno__cella" + (cella.chiave !== undefined ? " stagno__cella--chiave" : ""));
    e.style.gridArea = `${cella.r + 1} / ${cella.c + 1}`;
    if (cella.numero) e.append(el("small", "stagno__n", String(cella.numero)));
    cella.lettEl = el("b", "stagno__l");
    e.append(cella.lettEl);
    e.dataset.id = `${cella.r},${cella.c}`;
    cella.el = e;
    griglia.append(e);
  }

  const definizioni = el("div", "stagno__definizioni");
  for (const [titolo, oriz] of [["Orizzontali", true], ["Verticali", false]]) {
    const blocco = el("section", "stagno__blocco");
    blocco.append(el("h3", "stagno__verso", titolo));
    const ol = el("ol", "stagno__domande");
    G.parole.filter((p) => p.oriz === oriz).sort((a, b) => a.numero - b.numero).forEach((p) => {
      const li = el("li", "stagno__domanda");
      const b = el("button", "", p.domanda);
      b.type = "button";
      b.prepend(el("b", "", `${p.numero}. `));
      b.append(el("span", "stagno__quante", ` (${p.lunghezze || p.risposta.length})`));
      b.addEventListener("click", () => scegli(p, primaLibera(p)));
      li.append(b);
      p.li = li;
      ol.append(li);
    });
    blocco.append(ol);
    definizioni.append(blocco);
  }

  // la parola nascosta: una casella per ogni lettera colorata, si riempie quando la sua parola è giusta
  const nascosta = el("div", "stagno__nascosta");
  nascosta.append(el("p", "stagno__etichetta", "Le caselle colorate, in ordine"));
  const slot = el("div", "stagno__slot");
  G.chiave.forEach((cella) => { cella.slotEl = el("span", "stagno__buco"); slot.append(cella.slotEl); });
  nascosta.append(slot);

  const campo = el("input", "stagno__campo");
  campo.type = "text";
  campo.autocomplete = "off"; campo.autocapitalize = "characters"; campo.spellcheck = false;
  campo.setAttribute("aria-label", "Scrivi nel cruciverba");
  const esito = el("p", "stagno__esito");
  esito.setAttribute("aria-live", "polite");
  gioco.append(griglia, definizioni);
  fondo.append(gioco, nascosta, esito, campo);

  radice.append(superficie, fondo);
  contenitore.append(radice);

  queueMicrotask(() => {
    const dentro = radice.closest(".velo__dentro");
    const nota = dentro?.querySelector(".velo__nota"), h = dentro?.querySelector(".velo__titolo");
    if (h) testa.prepend(h);
    if (nota) testa.prepend(nota);
  });

  // ---------- giocare ----------
  let attiva = G.parole.find((p) => p.oriz) || G.parole[0], cursore = 0, finito = false;
  const primaLibera = (p) => { const k = p.celle.findIndex((c) => !c.bloccata && !c.scritto); return k < 0 ? Math.max(0, p.celle.findIndex((c) => !c.bloccata)) : k; };
  function disegnaStato() {
    for (const cella of G.celle.values()) {
      cella.lettEl.textContent = cella.bloccata ? cella.lettera : cella.scritto;
      cella.el.classList.toggle("in-parola", !finito && attiva.celle.includes(cella));
      cella.el.classList.toggle("cursore", !finito && attiva.celle[cursore] === cella);
    }
    for (const p of G.parole) p.li.classList.toggle("attiva", !finito && p === attiva);
  }
  function scegli(p, k = 0) {
    if (finito) return;
    attiva = p; cursore = Math.max(0, Math.min(k, p.celle.length - 1));
    disegnaStato();
    campo.focus({ preventScroll: true });
  }
  griglia.addEventListener("click", (e) => {
    const e2 = e.target.closest(".stagno__cella"); if (!e2) return;
    const cella = G.celle.get(e2.dataset.id);
    let p = cella.parole.find((x) => x === attiva);
    if (p && attiva.celle[cursore] === cella && cella.parole.length > 1) p = cella.parole.find((x) => x !== attiva);   // secondo clic: cambia verso
    if (!p) p = cella.parole.find((x) => x.oriz === attiva.oriz) || cella.parole[0];
    scegli(p, p.celle.indexOf(cella));
  });
  function avanza(passo) {
    const n = attiva.celle.length;
    for (let k = cursore + passo; k >= 0 && k < n; k += passo) if (!attiva.celle[k].bloccata) { cursore = k; return true; }
    return false;
  }
  function prossima() {
    const ordine = [...G.parole].sort((a, b) => (a.oriz === b.oriz ? a.numero - b.numero : a.oriz ? -1 : 1));
    const da = ordine.indexOf(attiva);
    for (let k = 1; k <= ordine.length; k++) { const p = ordine[(da + k) % ordine.length]; if (!p.giusta) return scegli(p, primaLibera(p)); }
  }
  function scrivi(ch) {
    if (finito || attiva.giusta) return;
    const ultima = attiva.celle.length - 1;
    let cella = attiva.celle[cursore];
    if (cella.bloccata) {                 // lettera già sicura: se la riscrivi uguale, si passa oltre
      if (cella.lettera === ch) { cursore = Math.min(ultima, cursore + 1); return disegnaStato(); }
      if (!avanza(1)) return;
      cella = attiva.celle[cursore];
    }
    cella.scritto = ch;
    cella.el.classList.remove("batti"); void cella.el.offsetWidth; cella.el.classList.add("batti");
    cursore = Math.min(ultima, cursore + 1);
    disegnaStato();
    if (attiva.celle.every((c) => c.bloccata || c.scritto)) controlla(attiva);
  }
  function cancella() {
    if (finito) return;
    const cella = attiva.celle[cursore];
    if (!cella.bloccata && cella.scritto) cella.scritto = "";
    else if (avanza(-1)) attiva.celle[cursore].scritto = "";
    disegnaStato();
  }
  const piena = (q) => q.celle.every((c) => c.bloccata || c.scritto);
  const esatta = (q) => q.celle.every((c) => c.bloccata || c.scritto === c.lettera);
  function giusta(p) {
    p.giusta = true;
    p.li.classList.add("giusta");
    p.celle.forEach((c, k) => {
      c.bloccata = true; c.scritto = c.lettera;
      dopo(riduciMovimento ? 0 : k * 40, () => c.el.classList.add("giusta", "gira"));
      if (c.slotEl && !c.slotEl.textContent) { c.slotEl.textContent = c.lettera; c.slotEl.classList.add("pieno"); }
    });
  }
  function controlla(p) {
    if (esatta(p)) {
      giusta(p);
      // una parola giusta può completarne un'altra che la incrocia
      for (const q of G.parole) if (!q.giusta && piena(q) && esatta(q)) giusta(q);
      const quante = G.parole.filter((x) => x.giusta).length;
      esito.textContent = quante < G.parole.length ? `Giusta! ${quante} di ${G.parole.length}.` : "";
      disegnaStato();
      if (quante === G.parole.length) return dopo(riduciMovimento ? 0 : 700, vittoria);
      const fatta = attiva;
      dopo(riduciMovimento ? 0 : 300, () => { if (attiva === fatta) prossima(); });   // se nel frattempo ne hai scelta un'altra, resta lì
    } else {
      esito.textContent = `${p.numero} ${p.oriz ? "orizzontale" : "verticale"}: non è questa. Correggi le lettere e riprova.`;
      for (const c of p.celle) if (!c.bloccata) { c.el.classList.remove("scuoti"); void c.el.offsetWidth; c.el.classList.add("scuoti"); }
    }
  }
  campo.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || finito) return;
    const frecce = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
    if (e.key === "Backspace") { e.preventDefault(); return cancella(); }
    if (frecce[e.key]) {
      e.preventDefault();
      const [dr, dc] = frecce[e.key], da = attiva.celle[cursore], oriz = dc !== 0;
      const c = G.celle.get(`${da.r + dr},${da.c + dc}`);
      const p = c ? (c.parole.find((x) => x.oriz === oriz) || c.parole[0]) : da.parole.find((x) => x.oriz === oriz);
      if (p) scegli(p, p.celle.indexOf(c || da));
      return;
    }
    if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); return prossima(); }
    if (e.key.length === 1 && /[a-zà-ü]/i.test(e.key)) { e.preventDefault(); const ch = pulisci(e.key); if (ch) scrivi(ch); }
  });
  campo.addEventListener("input", () => {   // tastiere del telefono
    const ch = pulisci(campo.value).slice(-1);
    campo.value = "";
    if (ch) scrivi(ch);
  });

  function vittoria() {
    finito = true;
    disegnaStato();
    radice.classList.add("vinto");
    G.chiave.forEach((c, k) => dopo(riduciMovimento ? 0 : k * 160, () => { c.el.classList.add("accesa"); c.slotEl.classList.add("accesa"); }));
    dopo(riduciMovimento ? 0 : G.chiave.length * 160 + 300, () => {
      nascosta.classList.add("svelata");
      esito.textContent = dati.vinto || parola;
      campo.blur();
    });
    dopo(riduciMovimento ? 0 : G.chiave.length * 160 + 1500, () => onRisolto?.());
  }
  disegnaStato();

  // ---------- l'acqua che si muove ----------
  let acqua = null, raf = 0, visibile = true;
  try { acqua = creaAcqua(canvas, superficie, riduciMovimento); } catch (err) { console.warn("stagno: niente WebGL", err); }
  if (!acqua) superficie.classList.add("senza-webgl");
  const giro = (ms) => { raf = 0; if (!visibile) return; acqua.disegna(ms); if (!riduciMovimento) raf = requestAnimationFrame(giro); };
  const io = new IntersectionObserver(([v]) => {
    visibile = v.isIntersecting;
    if (visibile && acqua && !raf) raf = requestAnimationFrame(giro);
  });
  const ro = new ResizeObserver(() => { if (acqua) { acqua.misura(); acqua.disegna(performance.now()); } });
  if (acqua) { io.observe(superficie); ro.observe(canvas); acqua.caricate.catch(() => superficie.classList.add("senza-webgl")); }

  // ---------- la rana nuota mentre scorri ----------
  const velo = () => radice.closest(".velo") || document.getElementById("velo");
  let ultimo = 0, fermo = 0, bracciata = 0;
  function suScorri() {
    const v = velo(); if (!v) return;
    const y = v.scrollTop, dv = y - ultimo; ultimo = y;
    if (riduciMovimento && acqua) acqua.disegna(0);
    rana.style.setProperty("--dx", `${(Math.sin(y / 300) * 6).toFixed(2)}vw`);
    rana.style.setProperty("--giro", `${(Math.cos(y / 300) * -10 + Math.max(-6, Math.min(6, dv * .3))).toFixed(1)}deg`);
    if (Math.abs(dv) > 1 && !riduciMovimento) {
      if (!bracciata) { rana.classList.add("spinta"); bracciata = setInterval(() => rana.classList.toggle("spinta"), 330); }
      rana.classList.add("nuota");
      clearTimeout(fermo);
      fermo = setTimeout(() => { clearInterval(bracciata); bracciata = 0; rana.classList.remove("nuota", "spinta"); }, 380);
    }
  }
  queueMicrotask(() => velo()?.addEventListener("scroll", suScorri, { passive: true }));

  let cerchiAttivi = !riduciMovimento;
  function cerchio() {
    if (!cerchiAttivi) return;
    const c = el("span", "stagno__cerchio");
    c.style.left = `${15 + Math.random() * 70}%`; c.style.top = `${4 + Math.random() * 80}%`;
    c.style.setProperty("--s", `${40 + Math.random() * 80}px`);
    cerchi.append(c);
    dopo(3200, () => c.remove());
    dopo(1200 + Math.random() * 1600, cerchio);
  }
  cerchio();

  radice._stagno = { parole: G.parole.map((p) => ({ r: p.risposta, n: p.numero, o: p.oriz })), scegli: (i) => scegli(G.parole[i], 0), scrivi, giusta: (i) => G.parole[i].giusta };

  return {
    ferma() {
      cerchiAttivi = false;
      cancelAnimationFrame(raf); raf = 0; visibile = false;
      io.disconnect(); ro.disconnect();
      acqua?.perdi();
      velo()?.removeEventListener("scroll", suScorri);
      clearTimeout(fermo); clearInterval(bracciata);
      timer.forEach(clearTimeout); timer.clear();
    },
  };
}
