import { icona, svgDa, spriteCuore } from "./pixel.js";
import { creaScatola, webglDisponibile } from "./scatola.js";

const $ = (s) => document.querySelector(s);

// ---------- angoli delle cornici (ornamento originale) ----------
const ANGOLO = `<svg class="angolo" viewBox="0 0 34 34" aria-hidden="true">
  <path d="M3 3h15v3H6v12H3z" fill="#c49a3c" stroke="#7d5a1c" stroke-width=".8"/>
  <path d="M9 9c6-1 11 1 14 6M9 9c-1 6 1 11 6 14" fill="none" stroke="#7d5a1c" stroke-width="1.2" stroke-linecap="round"/>
  <rect x="7" y="7" width="5" height="5" transform="rotate(45 9.5 9.5)" fill="#f0d68c" stroke="#7d5a1c" stroke-width=".8"/>
  <circle cx="23.5" cy="15.5" r="1.6" fill="#c49a3c"/><circle cx="15.5" cy="23.5" r="1.6" fill="#c49a3c"/>
</svg>`;
document.querySelectorAll(".cornice").forEach((c) => {
  ["ts", "td", "bs", "bd"].forEach((p) => c.insertAdjacentHTML("beforeend", ANGOLO.replace('class="angolo"', `class="angolo ${p}"`)));
});

// ---------- barra delle vite (prova: 6,5 su 10) ----------
let vite = 6.5;
function disegnaVite(nuovo = -1) {
  const box = $("#cuori");
  box.innerHTML = Array.from({ length: 10 }, (_, i) => {
    const stato = Math.max(0, Math.min(1, vite - i));
    return svgDa(spriteCuore(stato), { classe: i === nuovo ? "nuovo" : "" });
  }).join("");
  $("#conto").textContent = `${String(vite).replace(".", ",")}/10`;
}
disegnaVite();
$("#btn-start").addEventListener("click", () => {
  if (vite >= 10) vite = 0;
  vite = Math.min(10, vite + 0.5);
  disegnaVite(Math.ceil(vite) - 1);
});

// ---------- piccola animazione ASCII nella cornice ----------
const FOTOGRAMMI = [
  "    *        .     \n   ___________     \n  |_____|_____|    \n  |     |     |    \n  |_____|_____|  . ",
  "  .        *       \n   ___________     \n  |_____|_____|    \n  |     |     |  * \n  |_____|_____|    ",
  "         .      *  \n   ___________     \n  |_____|_____|  . \n  |     |     |    \n  |_____|_____|    ",
];
let f = 0;
const ascii = $("#ascii");
ascii.textContent = FOTOGRAMMI[0];
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  setInterval(() => { ascii.textContent = FOTOGRAMMI[++f % FOTOGRAMMI.length]; }, 450);
}

// ---------- card di esempio ----------
$("#carte").innerHTML = `
  <article class="card card--primo-piano">
    <div class="card__testa"><div class="card__icona">${icona("cuore")}</div>
      <div><div class="card__tipo">Lettera di Natale</div><h3 class="card__titolo">Lettera prima</h3></div></div>
    <div class="card__corpo"><p class="capolettera">Caro giocatore, questa è una lettera segnaposto. Qui andrà il primo messaggio vero, scritto da lei.</p></div>
    <div class="card__piede"><span>aperta</span><span>+½ ♥</span></div>
  </article>
  <article class="card">
    <div class="card__testa"><div class="card__icona">${icona("cabinato")}</div>
      <div><div class="card__tipo">Achievement</div><h3 class="card__titolo">Obiettivo sbloccato</h3></div></div>
    <div class="card__corpo">
      <div class="achievement">${icona("stella")}<div><small>Leggendario, 0,1% dei giocatori</small>Primo livello insieme</div></div>
      <div style="margin-top:14px">
        <div class="stat"><span>Abbracci</span><span class="stat__barra"><i style="width:100%"></i></span><span>100</span></div>
        <div class="stat"><span>Orientamento</span><span class="stat__barra"><i style="width:35%"></i></span><span>35</span></div>
      </div>
    </div>
    <div class="card__piede"><span>aperta</span><span>+½ ♥</span></div>
  </article>
  <article class="card card--chiusa" aria-label="Card bloccata: si apre il 28 dicembre">
    <div class="card__testa"><div class="card__icona">${icona("stella")}</div>
      <div><div class="card__tipo">Gioco del compleanno</div><h3 class="card__titolo">Parola segreta</h3></div></div>
    <div class="card__corpo" aria-hidden="true"><p>Testo nascosto fino al giorno giusto. Testo nascosto fino al giorno giusto.</p></div>
    <div class="sigillo">${icona("lucchetto")}<span class="sigillo__testo">SI APRE IL 28 DICEMBRE</span></div>
    <div class="card__piede"><span>bloccata</span><span>+1 ♥</span></div>
  </article>`;

// ---------- icone ----------
const NOMI = { cuore: "cuore", computer: "computer", cabinato: "cabinato", gatto: "gatto", biscotto: "biscotto", caffe: "caffè", mattoncino: "mattoncino", chiave: "chiave", stella: "stella", luna: "luna", lucchetto: "lucchetto" };
$("#icone").innerHTML = Object.entries(NOMI).map(([k, n]) => `<figure><div>${icona(k, { titolo: n })}</div>${n}</figure>`).join("");

// ---------- scatola 3D ----------
const tela = $("#tela3d");
if (!webglDisponibile()) {
  tela.hidden = true; $("#riserva3d").style.display = "block";
} else {
  const ridotto = matchMedia("(max-width: 640px)").matches;
  creaScatola(tela, { ridotto }).then((s) => {
    const slider = $("#apri");
    slider.addEventListener("input", () => s.setApertura(+slider.value));
    tela.addEventListener("dblclick", () => s.scuoti());
    window.__scatola = s; // per i test automatici
  }).catch((err) => {
    console.error("Errore caricamento scatola", err);
    tela.hidden = true; $("#riserva3d").style.display = "block";
  });
}
