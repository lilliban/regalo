// Scena "Studio": la scatola su fondo crema, luce morbida, ombra a terra.
// Lo stato si controlla con scena.imposta({ coperchio, srotola, pareti, stelle, bagliore, camera, vicino, catena, alto, via }).
//   camera  0..1  percorso dell'apertura
//   vicino  0..1  la camera si avvicina alle ghirlande, catena 0..1 le scorre piano
//   alto    0..1  vista dall'alto sui quattro lati aperti, via 0..1 il coperchio vola via
// I dodici ciondoli (tutti uguali, senza scritte) e i quattro lati si cliccano: scena.onScegli(fn) riceve { tipo: "ciondolo"|"lato", indice }.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const { clamp, lerp, smootherstep, degToRad } = THREE.MathUtils;
const LID_Y = 0.136;          // base del coperchio da chiuso (vedi gift_box_work.blend)
const LID_SALITA = 0.44;
const APERTURA_PARETI = degToRad(72);
// cinque ghirlande corte appese sotto il coperchio (coordinate del coperchio, metri).
// Quanti ciondoli porta ognuna dipende da quante attività ci sono: con 12 sono 2+3+2+3+2, con 13 sono 2+3+3+3+2.
const GHIRLANDE = [
  { x: -0.086, z: 0.030, inizio: 0.050 },
  { x: -0.043, z: 0.058, inizio: 0.026 },
  { x:  0.000, z: 0.036, inizio: 0.062 },
  { x:  0.043, z: 0.058, inizio: 0.034 },
  { x:  0.086, z: 0.030, inizio: 0.056 },
];
const PASSO = 0.058;
const SCALA = { cuore: 1.35, stella: 1.35, luna: 1.05 };
const GIRO = Math.PI * 2;

export function webglDisponibile() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch { return false; }
}

function texturaOmbra() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(60,40,25,.55)"); r.addColorStop(0.45, "rgba(60,40,25,.22)"); r.addColorStop(1, "rgba(60,40,25,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// percorso dell'apertura: [direzione dalla scatola alla camera, punto guardato, misura da inquadrare in metri]
const TAPPE = [
  [[0.00, 0.10, 1], [0, 0.098, 0], 0.37],
  [[0.00, 0.30, 1], [0, 0.29, 0], 0.62],
  [[0.36, 0.52, 1], [0, 0.31, 0], 0.68],
  [[0.55, 0.45, 1], [0, 0.32, 0], 0.70],
];

export async function creaScena(canvas, { url = "assets/models/gift_box.glb", ridotto = false, riduciMovimento = false, onProgresso, ciondoli: datiCiondoli = [], colori = null } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, ridotto ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 20);

  // ---------- luci da studio ----------
  scene.add(new THREE.HemisphereLight(0xfff7ec, 0xcbb79c, 1.5));
  const chiave = new THREE.DirectionalLight(0xfff0dc, 2.4);
  chiave.position.set(0.7, 1.3, 0.9);
  chiave.castShadow = true;
  const ombraCam = chiave.shadow.camera;
  ombraCam.left = -0.7; ombraCam.right = 0.7; ombraCam.top = 0.7; ombraCam.bottom = -0.7; ombraCam.near = 0.2; ombraCam.far = 3.4;
  chiave.shadow.mapSize.set(ridotto ? 1024 : 2048, ridotto ? 1024 : 2048);
  chiave.shadow.radius = 4;
  chiave.shadow.bias = -0.0006;
  chiave.shadow.normalBias = 0.003;
  scene.add(chiave);
  const riempi = new THREE.DirectionalLight(0xe6ddff, 0.7);
  riempi.position.set(-1, 0.5, -0.4);
  scene.add(riempi);

  const pavimento = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShadowMaterial({ color: 0x4a3322, opacity: 0.16 }));
  pavimento.rotation.x = -Math.PI / 2;
  pavimento.receiveShadow = true;
  scene.add(pavimento);
  const contatto = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42),
    new THREE.MeshBasicMaterial({ map: texturaOmbra(), transparent: true, depthWrite: false }));
  contatto.rotation.x = -Math.PI / 2; contatto.position.y = 0.0008;
  scene.add(contatto);

  // ---------- modello ----------
  const gltf = await new GLTFLoader().loadAsync(url, (e) => e.total && onProgresso?.(e.loaded / e.total));
  const radice = gltf.scene;
  const tavolo = new THREE.Group();
  tavolo.add(radice);
  scene.add(tavolo);
  const n = (nome) => radice.getObjectByName(nome);
  radice.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // i colori del pacco: si cambiano dai nomi dei materiali del modello
  if (colori) {
    const fatti = new Set();
    radice.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of [].concat(o.material)) {
        if (fatti.has(m)) continue;
        fatti.add(m);
        const c = { box_purple: colori.scatola, box_inside: colori.interno, ribbon_orange: colori.fiocco }[m.name];
        if (!c) continue;
        m.color = new THREE.Color(c.colore);
        if (c.ruvido !== undefined) m.roughness = c.ruvido;
        if (c.metallo !== undefined) m.metalness = c.metallo;
      }
    });
  }

  const lid = n("lid");
  const pareti = [
    { obj: n("panel_front"), asse: "x", segno: +1 },
    { obj: n("panel_back"), asse: "x", segno: -1 },
    { obj: n("panel_left"), asse: "z", segno: +1 },
    { obj: n("panel_right"), asse: "z", segno: -1 },
  ];
  pareti.forEach((p, i) => {
    p.obj.userData.scelta = { tipo: "lato", indice: i };
    p.foto = null; p.obj.traverse((o) => { if (!p.foto && o.name.startsWith("photo_")) p.foto = o; });
  });
  const modelli = { cuore: n("heart_template"), luna: n("moon_template"), stella: n("star_template") };
  Object.values(modelli).forEach((m) => m.parent.remove(m));
  const oro = modelli.stella.material.clone();
  oro.color = new THREE.Color(0xe0b04e); oro.metalness = 0.55; oro.roughness = 0.32;
  oro.emissive = new THREE.Color(0x5a3a08); oro.emissiveIntensity = 0.35;
  [modelli.stella, modelli.luna].forEach((m) => { m.material = oro; });

  const matFilo = new THREE.LineBasicMaterial({ color: 0x8c7a68, transparent: true, opacity: 0.7 });
  const nuovoFilo = (x, z) => {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, -1, 0)]), matFilo);
    l.position.set(x, -0.002, z); l.raycast = () => {};
    lid.add(l); return l;
  };

  // ---------- le ghirlande: ciondoli cliccabili (uno per sorpresa) con stelline piccole in mezzo ----------
  // ogni filo ha i suoi "pezzi": { obj, prof (quanto pende sotto il coperchio), scala, fase, ciondolo (indice o -1) }
  const fili = [];
  const ciondoli = [];
  let prossimo = 0;
  const quanti = GHIRLANDE.map(() => Math.floor(datiCiondoli.length / GHIRLANDE.length));
  [1, 3, 2, 0, 4].slice(0, datiCiondoli.length % GHIRLANDE.length).forEach((i) => quanti[i]++);
  GHIRLANDE.forEach((gh, i) => {
    const pezzi = [];
    // una stellina in cima al filo, prima del primo ciondolo
    const cima = modelli[i % 2 ? "luna" : "stella"].clone();
    lid.add(cima);
    pezzi.push({ obj: cima, prof: 0.012, scala: 0.55, fase: i * 0.9, ciondolo: -1 });
    for (let k = 0; k < quanti[i] && prossimo < datiCiondoli.length; k++) {
      const dati = datiCiondoli[prossimo];
      const forma = modelli[dati.forma] ? dati.forma : "cuore";
      const obj = modelli[forma].clone();
      obj.userData.scelta = { tipo: "ciondolo", indice: prossimo };
      lid.add(obj);
      const prof = gh.inizio + PASSO * k;
      const pezzo = { obj, prof, scala: SCALA[forma], fase: prossimo * 1.3, ciondolo: prossimo, base: new THREE.Vector3(), comparsa: 0 };
      pezzi.push(pezzo);
      ciondoli.push(pezzo);
      // una stellina piccola sotto ogni ciondolo, tranne l'ultimo
      if (k < quanti[i] - 1 && !ridotto) {
        const s = modelli[(i + k) % 2 ? "stella" : "luna"].clone();
        lid.add(s);
        pezzi.push({ obj: s, prof: prof + PASSO * 0.62, scala: 0.5, fase: i + k * 2.1, ciondolo: -1 });
      }
      prossimo++;
    }
    const ultimo = pezzi[pezzi.length - 1];
    fili.push({ linea: nuovoFilo(gh.x, gh.z), pezzi, lunghezza: ultimo.prof + 0.008 });
  });

  // ---------- catenelle d'oro di contorno, dietro (non si cliccano) ----------
  const dietroPunti = ridotto
    ? [[-0.055, -0.045], [0.05, -0.05], [0.0, -0.065]]
    : [[-0.06, -0.045], [0.055, -0.04], [-0.015, -0.065], [0.025, -0.02], [-0.035, -0.015], [0.075, -0.012], [-0.078, -0.01]];
  dietroPunti.forEach(([x, z], i) => {
    const quanti = 2 + (i % 3);
    const pezzi = [];
    for (let k = 0; k < quanti; k++) {
      const c = modelli[(i + k) % 3 === 0 ? "luna" : "stella"].clone();
      c.rotation.y = (i * 1.7 + k * 0.9) % GIRO;
      lid.add(c);
      pezzi.push({ obj: c, fase: i * 0.8 + k * 1.3, prof: 0.045 * (k + 1) + ((i * 0.37) % 1) * 0.03, scala: 0.85, ciondolo: -1 });
    }
    fili.push({ linea: nuovoFilo(x, z), pezzi, lunghezza: pezzi[quanti - 1].prof + 0.01 });
  });
  const ALTEZZA_GHIRLANDE = Math.max(...fili.map((f) => f.lunghezza));

  const luceInterna = new THREE.PointLight(0xffb060, 0, 0.6, 1.6);
  luceInterna.position.set(0, 0.08, 0);
  tavolo.add(luceInterna);

  // ---------- stelle e lune d'oro sospese intorno ----------
  const sospesi = [];
  const nSospesi = ridotto ? 7 : 12;
  for (let i = 0; i < nSospesi; i++) {
    const o = modelli[i % 4 === 3 ? "luna" : "stella"].clone();
    const a = (i / nSospesi) * GIRO + 0.4, r = 0.32 + (i % 3) * 0.08;
    o.position.set(Math.cos(a) * r, 0.14 + ((i * 0.37) % 1) * 0.5, Math.sin(a) * r);
    o.userData.base = o.position.y; o.userData.fase = i * 1.1;
    o.rotation.z = (i % 2 ? 1 : -1) * 0.3;
    o.scale.setScalar(0);
    scene.add(o);
    sospesi.push(o);
  }

  // ---------- stato ----------
  const stato = { coperchio: 0, srotola: 0, pareti: 0, stelle: 0, bagliore: 0, camera: 0, vicino: 0, catena: 0, alto: 0, via: 0 };
  function appendi(f) {
    const fin = Math.min(f.lunghezza * stato.srotola, Math.max(0.01, lid.position.y - 0.03));
    f.linea.scale.y = Math.max(0.0001, fin);
    f.linea.visible = stato.srotola > 0.01;
    for (const c of f.pezzi) {
      c.comparsa = clamp((fin - c.prof) / 0.03 + 1, 0, 1);
      c.obj.visible = c.comparsa > 0.01;
      const x = f.linea.position.x, z = f.linea.position.z;
      if (c.base) c.base.set(x, -0.002 - c.prof, z);
      else { c.obj.position.set(x, -0.002 - c.prof, z); c.obj.scale.setScalar(c.scala * c.comparsa); }
    }
  }
  function applica() {
    lid.position.y = LID_Y + stato.coperchio * LID_SALITA + smootherstep(stato.via, 0, 1) * 0.9;
    lid.rotation.z = Math.sin(clamp(stato.coperchio, 0, 1) * Math.PI) * 0.12;
    for (const p of pareti) p.obj.rotation[p.asse] = p.segno * stato.pareti * APERTURA_PARETI;
    for (const f of fili) appendi(f);
    luceInterna.intensity = stato.bagliore * 0.25;
    contatto.scale.setScalar(1 + stato.pareti * 0.6);
    sospesi.forEach((o, i) => o.scale.setScalar(1.8 * (1 - stato.via) * smootherstep(stato.stelle, i / nSospesi * 0.6, i / nSospesi * 0.6 + 0.4)));
  }
  function imposta(nuovo) { Object.assign(stato, nuovo); applica(); }

  // un ciondolo che vola verso la camera (volo) e la camera che si avvicina a un lato (spinta): li anima main.js
  const volo = { indice: -1, k: 0 };
  const spinta = { indice: -1, k: 0 };

  // prepara subito tutti gli shader, anche di ciò che è ancora nascosto
  scene.traverse((o) => { o.userData.eraVisibile = o.visible; o.visible = true; });
  camera.position.set(0, 0.25, 1); camera.lookAt(0, 0.12, 0);
  try {
    if (renderer.extensions.has("KHR_parallel_shader_compile")) await renderer.compileAsync(scene, camera);
    else renderer.compile(scene, camera);
  } catch { /* il browser compilerà al primo disegno */ }
  scene.traverse((o) => { o.visible = o.userData.eraVisibile; delete o.userData.eraVisibile; });
  applica();

  // ---------- camera ----------
  const percorso = {
    dir: new THREE.CatmullRomCurve3(TAPPE.map((t) => new THREE.Vector3(...t[0]).normalize())),
    tgt: new THREE.CatmullRomCurve3(TAPPE.map((t) => new THREE.Vector3(...t[1]))),
    misura: (u) => { const x = clamp(u, 0, 1) * (TAPPE.length - 1), i = Math.min(Math.floor(x), TAPPE.length - 2); return lerp(TAPPE[i][2], TAPPE[i + 1][2], x - i); },
  };
  // distanza per far stare "misura" metri sia in altezza sia in larghezza
  const distanzaPer = (misura) => (misura / 2) / Math.tan(degToRad(camera.fov / 2)) / Math.min(1, camera.aspect);
  const verticale = () => camera.aspect < 0.8;

  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  if (!riduciMovimento) {
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
  }

  // ---------- trascina per girare, tocca per scegliere ----------
  let rotLibera = 0, trascina = null, velocita = 0, giu = null;
  let suScelta = null, suSopra = null;
  canvas.addEventListener("pointerdown", (e) => { trascina = e.clientX; giu = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  window.addEventListener("pointermove", (e) => {
    if (trascina === null) return;
    const dx = e.clientX - trascina; trascina = e.clientX;
    velocita = dx * 0.008; rotLibera += velocita;
  });
  const fine = () => { trascina = null; };
  window.addEventListener("pointerup", fine);
  window.addEventListener("pointercancel", () => { fine(); giu = null; });
  canvas.addEventListener("pointerup", (e) => {
    if (!giu) return;
    const fermo = Math.hypot(e.clientX - giu.x, e.clientY - giu.y) < 8 && performance.now() - giu.t < 700;
    giu = null;
    if (!fermo) return;
    const s = cerca(e.clientX, e.clientY);
    if (s && suScelta) { velocita = 0; suScelta(s); }
  });
  let ultimoPuntatore = null;
  canvas.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") ultimoPuntatore = e; });
  canvas.addEventListener("pointerleave", () => { ultimoPuntatore = null; canvas.style.cursor = ""; suSopra?.(null); });

  const raggio = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function visibileDavvero(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
  function cerca(cx, cy) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    raggio.setFromCamera(ndc, camera);
    for (const h of raggio.intersectObject(tavolo, true)) {
      if (!h.object.isMesh || !visibileDavvero(h.object)) continue;
      let o = h.object;
      while (o && !o.userData.scelta) o = o.parent;
      if (!o) return null;                                 // colpito qualcosa che non si apre: copre ciò che c'è dietro
      const s = o.userData.scelta;
      if (s.tipo === "ciondolo" && (ciondoli[s.indice].comparsa < 0.9 || stato.via > 0.2)) return null;
      if (s.tipo === "lato" && stato.pareti < 0.8) return null;
      return s;
    }
    return null;
  }

  function adatta() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 46 : w / h < 1.2 ? 40 : 34;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(adatta).observe(canvas);
  adatta();

  const timer = new THREE.Timer();
  const p = new THREE.Vector3(), t = new THREE.Vector3(), q = new THREE.Vector3(), u = new THREE.Vector3(), dir = new THREE.Vector3();
  let attivo = true, inVista = true, inPausa = false;
  const dopoOgniFotogramma = new Set();
  new IntersectionObserver(([e]) => { inVista = e.isIntersecting; }).observe(canvas);

  function posaCamera() {
    // 1 · percorso dell'apertura
    const a = clamp(stato.camera, 0, 1);
    percorso.dir.getPoint(a, dir); percorso.tgt.getPoint(a, t);
    p.copy(dir).multiplyScalar(distanzaPer(percorso.misura(a) * (verticale() ? 0.84 : 1))).add(t);
    // 2 · davanti alle ghirlande, tutte insieme; scorrendo la camera scivola piano da sinistra a destra
    if (stato.vicino > 0) {
      const c = clamp(stato.catena, 0, 1);
      const y = LID_Y + LID_SALITA - 0.004 - ALTEZZA_GHIRLANDE / 2 + lerp(0.012, -0.012, c);
      const d = distanzaPer(verticale() ? 0.25 : 0.25);
      q.set(lerp(-0.03, 0.03, c), y + 0.018, 0.045 + d); u.set(lerp(-0.008, 0.008, c), y, 0.045);
      const k = smootherstep(stato.vicino, 0, 1);
      p.lerp(q, k); t.lerp(u, k);
    }
    // 3 · dall'alto sui quattro lati aperti
    if (stato.alto > 0) {
      u.set(0, 0.005, 0.012);
      q.set(0, 1.55, 0.62).normalize().multiplyScalar(distanzaPer(0.6)).add(u);
      const k = smootherstep(stato.alto, 0, 1);
      p.lerp(q, k); t.lerp(u, k);
    }
    // 4 · avvicinamento a un lato scelto
    if (spinta.indice >= 0 && spinta.k > 0) {
      pareti[spinta.indice].foto.getWorldPosition(u);
      const k = smootherstep(spinta.k, 0, 1);
      q.copy(p).lerp(u, 0.55); p.lerp(q, k); t.lerp(u, k);
    }
    p.y = Math.max(0.06, p.y);
    const calma = 1 - Math.max(stato.vicino, stato.alto) * 0.6;
    camera.position.set(p.x + mouse.sx * 0.05 * calma, p.y - mouse.sy * 0.035 * calma, p.z);
    camera.lookAt(t);
  }

  function ciclo() {
    if (!attivo) return;
    requestAnimationFrame(ciclo);
    if (!inVista || inPausa) return;
    timer.update();
    const tempo = timer.getElapsed();
    mouse.sx = lerp(mouse.sx, mouse.x, 0.05); mouse.sy = lerp(mouse.sy, mouse.y, 0.05);

    // quando si guardano i cuori o i lati, la scatola torna dritta: le scritte restano leggibili
    if (trascina === null && Math.abs(velocita) > 0.0004) { velocita *= 0.93; rotLibera += velocita; }
    if (!riduciMovimento) {
      rotLibera += 0.0015 * (1 - stato.pareti);
      tavolo.position.y = Math.sin(tempo * 1.1) * 0.004 * (1 - clamp(stato.coperchio, 0, 1));
    }
    const dritta = smootherstep(clamp(stato.vicino + stato.alto, 0, 1), 0, 1);
    tavolo.rotation.y = lerp(rotLibera, Math.round(rotLibera / GIRO) * GIRO, dritta);
    tavolo.updateMatrixWorld();
    posaCamera();
    camera.updateMatrixWorld();

    const dondola = riduciMovimento ? 0 : 1;
    for (const c of ciondoli) {
      c.obj.position.copy(c.base);
      c.obj.rotation.set(0, Math.sin(tempo * 0.7 + c.fase) * 0.22 * dondola, Math.sin(tempo * 1.3 + c.fase) * 0.05 * dondola);
      let s = c.scala * c.comparsa;
      if (c.ciondolo === volo.indice && volo.k > 0) {
        const e = smootherstep(volo.k, 0, 1);
        camera.getWorldDirection(dir);
        q.copy(camera.position).addScaledVector(dir, 0.11);
        lid.worldToLocal(q);
        c.obj.position.lerp(q, e);
        c.obj.rotation.y = c.obj.rotation.y * (1 - e) + e * GIRO;
        c.obj.rotation.z *= 1 - e;
        s *= 1 + e * 0.4;
      }
      c.obj.scale.setScalar(s);
    }
    if (!riduciMovimento) {
      for (const f of fili) for (const c of f.pezzi) {
        if (c.ciondolo >= 0) continue;
        c.obj.rotation.y += 0.01;
        c.obj.rotation.z = Math.sin(tempo * 1.3 + c.fase) * 0.07;
      }
      for (const o of sospesi) { o.rotation.y += 0.012; o.position.y = o.userData.base + Math.sin(tempo * 0.9 + o.userData.fase) * 0.012; }
    }
    renderer.render(scene, camera);

    if (ultimoPuntatore) {   // manina sopra ciò che si può aprire
      const s = trascina === null ? cerca(ultimoPuntatore.clientX, ultimoPuntatore.clientY) : null;
      canvas.style.cursor = s ? "pointer" : "";
      suSopra?.(s, ultimoPuntatore.clientX, ultimoPuntatore.clientY);
      ultimoPuntatore = null;
    }
    for (const fn of dopoOgniFotogramma) fn();
  }
  ciclo();

  // ---------- punti della scena sullo schermo ----------
  const tmp = new THREE.Vector3();
  function schermo(v) {
    v.project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }

  return {
    scene,
    imposta,
    volo,
    spinta,
    quantiCiondoli: ciondoli.length,
    // i ciondoli già aperti diventano più chiari e opachi, così si riconoscono
    segnaAperti(indici) {
      const crema = new THREE.Color(0xf3e6d2);
      ciondoli.forEach((c, i) => {
        const si = indici.includes(i);
        if (!c.obj.material || si === !!c.spento) return;
        c.spento = si;
        if (!c.materiale) c.materiale = c.obj.material;
        if (si) {
          const m = c.materiale.clone();
          m.color.lerp(crema, 0.55); m.metalness = 0; m.roughness = 0.8;
          if (m.emissive) m.emissiveIntensity = 0;
          c.obj.material = m;
        } else c.obj.material = c.materiale;
      });
    },
    onScegli(fn) { suScelta = fn; },
    onSopra(fn) { suSopra = fn; },
    puntoSchermo: () => schermo(tmp.set(0, 0.2, 0).applyMatrix4(tavolo.matrixWorld)),
    schermoCiondolo: (i) => schermo(ciondoli[i].obj.getWorldPosition(tmp)),
    schermoLato: (i) => schermo(pareti[i].foto.getWorldPosition(tmp)),
    ogniFotogramma(fn) { dopoOgniFotogramma.add(fn); },
    scuoti() {
      const z0 = tavolo.rotation.z; let k = 0;
      const id = setInterval(() => { tavolo.rotation.z = z0 + Math.sin(k * 1.9) * 0.05 * (1 - k / 14); if (++k > 14) { clearInterval(id); tavolo.rotation.z = z0; } }, 30);
    },
    pausa(si) { inPausa = !!si; },   // mentre una carta copre tutto lo schermo, la scena non si ridisegna
    ferma() { attivo = false; renderer.dispose(); },
  };
}
