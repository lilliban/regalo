// Scena 3D della scatola: caricamento del .glb, catene di ciondoli, apertura 0..1.
// Riutilizzabile: la Fase 1 collegherà setApertura() a ScrollTrigger.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export function webglDisponibile() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch { return false; }
}

const LID_Y = 0.165;          // altezza del coperchio chiuso (dal modello)
const LID_SALITA = 0.34;      // quanto sale da aperto
const APERTURA_PARETI = THREE.MathUtils.degToRad(68); // pareti inclinate, non stese

export async function creaScatola(canvas, { url = "assets/models/gift_box.glb", ridotto = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 10);
  camera.position.set(0, 0.42, 1.05);
  const target = new THREE.Vector3(0, 0.2, 0);
  camera.lookAt(target);

  scene.add(new THREE.HemisphereLight(0xfffaf0, 0xe8dcc8, 2.0));
  const sole = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sole.position.set(0.6, 1.4, 0.9);
  sole.castShadow = true;
  sole.shadow.mapSize.set(1024, 1024);
  Object.assign(sole.shadow.camera, { left: -0.4, right: 0.4, top: 0.6, bottom: -0.3, near: 0.1, far: 3 });
  sole.shadow.bias = -0.0005;
  scene.add(sole);

  const pavimento = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.ShadowMaterial({ opacity: 0.16 }));
  pavimento.rotation.x = -Math.PI / 2;
  pavimento.receiveShadow = true;
  scene.add(pavimento);

  const gltf = await new GLTFLoader().loadAsync(url);
  const radice = gltf.scene;
  const tavolo = new THREE.Group();   // gruppo che giriamo col trascinamento
  tavolo.add(radice);
  scene.add(tavolo);

  const n = (nome) => radice.getObjectByName(nome);
  radice.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  const lid = n("lid");
  const pareti = {
    front: { obj: n("panel_front"), asse: "x", segno: +1 },
    back:  { obj: n("panel_back"),  asse: "x", segno: -1 },
    left:  { obj: n("panel_left"),  asse: "z", segno: +1 },
    right: { obj: n("panel_right"), asse: "z", segno: -1 },
  };
  const modelli = { cuore: n("heart_template"), luna: n("moon_template"), stella: n("star_template") };
  Object.values(modelli).forEach((m) => { m.visible = false; m.parent.remove(m); });

  // ---- catene: fili appesi sotto il coperchio, ciondoli distribuiti lungo il filo ----
  const fili = [];
  const matFilo = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
  const punti = ridotto
    ? [[-0.045, -0.03], [0.04, 0.035], [0.0, -0.055], [0.05, -0.035]]
    : [[-0.058, -0.045], [0.05, 0.045], [-0.015, 0.06], [0.06, -0.04], [-0.055, 0.035], [0.012, -0.012], [0.025, -0.062]];
  const perFilo = ridotto ? 4 : 6;
  punti.forEach(([x, z], i) => {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, -1, 0)]);
    const linea = new THREE.Line(geo, matFilo);
    linea.position.set(x, -0.002, z);
    lid.add(linea);
    const ciondoli = [];
    for (let k = 0; k < perFilo; k++) {
      // un filo su tre finisce con una stella, uno con la luna
      let tipo = "cuore";
      if (k === perFilo - 1 && i % 3 === 1) tipo = "stella";
      if (k === perFilo - 1 && i === 2) tipo = "luna";
      const c = modelli[tipo].clone();
      c.visible = true;
      c.rotation.y = (i * 1.7 + k * 0.9) % (Math.PI * 2);
      lid.add(c);
      ciondoli.push({ obj: c, fase: i * 0.8 + k * 1.3 });
    }
    fili.push({ linea, x, z, ciondoli, sfasa: ((i * 0.37) % 1) * 0.6 });
  });

  let apertura = 0;
  function setApertura(t) {
    apertura = THREE.MathUtils.clamp(t, 0, 1);
    // coperchio: sale per primo (0 → 0.75), pareti dopo (0.35 → 1)
    const tl = THREE.MathUtils.smootherstep(apertura, 0, 0.75);
    const tp = THREE.MathUtils.smootherstep(apertura, 0.35, 1);
    lid.position.y = LID_Y + tl * LID_SALITA;
    for (const p of Object.values(pareti)) p.obj.rotation[p.asse] = p.segno * tp * APERTURA_PARETI;
    // lunghezza dei fili: dal coperchio fino quasi al fondo della scatola
    const lunghezza = Math.max(0.02, lid.position.y - 0.03);
    for (const f of fili) {
      f.linea.scale.y = lunghezza * 0.92;
      f.ciondoli.forEach((c, k) => {
        const passo = (k + 1 + f.sfasa) / (f.ciondoli.length + 0.9);
        c.obj.position.set(f.x, -lunghezza * 0.92 * passo, f.z);
        c.obj.visible = apertura > 0.02;
      });
    }
  }
  setApertura(0);

  // ---- trascinamento per girare la scatola ----
  let trascina = null, velocita = 0;
  canvas.addEventListener("pointerdown", (e) => { trascina = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (trascina === null) return;
    const dx = e.clientX - trascina; trascina = e.clientX;
    velocita = dx * 0.01; tavolo.rotation.y += velocita;
  });
  const fine = () => { trascina = null; };
  canvas.addEventListener("pointerup", fine);
  canvas.addEventListener("pointercancel", fine);

  function adatta() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // più spazio verticale quando la scatola è aperta e sul telefono
    camera.fov = w / h < 1 ? 46 : 32;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(adatta).observe(canvas);
  adatta();

  const orologio = new THREE.Timer();
  const riduciMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let attivo = true;
  function ciclo() {
    if (!attivo) return;
    orologio.update(); const t = orologio.getElapsed();
    if (trascina === null && Math.abs(velocita) > 0.0005) { velocita *= 0.92; tavolo.rotation.y += velocita; }
    // inquadratura: si alza un po' quando il coperchio sale
    const alto = 0.12 + apertura * 0.19;
    target.set(0, alto, 0);
    const vicino = camera.aspect < 1 ? 1.25 : 1;
    camera.position.set(0, (0.34 + apertura * 0.16) * vicino, (0.72 + apertura * 0.42) * vicino);
    camera.lookAt(target);
    if (!riduciMovimento) {
      for (const f of fili) for (const c of f.ciondoli) {
        c.obj.rotation.y += 0.008;
        c.obj.rotation.z = Math.sin(t * 1.3 + c.fase) * 0.06 * apertura;
      }
    }
    renderer.render(scene, camera);
    requestAnimationFrame(ciclo);
  }
  ciclo();

  return {
    setApertura,
    scuoti() {
      const z0 = tavolo.rotation.z; let k = 0;
      const id = setInterval(() => { tavolo.rotation.z = z0 + Math.sin(k * 1.9) * 0.05 * (1 - k / 14); if (++k > 14) { clearInterval(id); tavolo.rotation.z = z0; } }, 30);
    },
    ferma() { attivo = false; renderer.dispose(); },
  };
}
