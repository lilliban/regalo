// I tabelloni dell'aeroporto: un'insegna delle partenze appesa al soffitto (Parigi è l'unica riga gialla e lampeggia),
// una vetrata col tramonto dove decolla un aereo, e il tabellone dei treni per l'aeroporto.
// La consegna sta in cima. Le scritte luminose si "decifrano" lettera per lettera quando la carta si apre.
// Il gioco: scegliere il treno che porta in aeroporto in tempo per il volo.
// API: creaTabelloni(contenitore, dati, { riduciMovimento, onRisolto }) -> { ferma() }

const CASUALI = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const minuti = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
const orario = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const ritardoDi = (stato) => Number((/ritardo\s+(\d+)/i.exec(stato || "") || [])[1] || 0);
const cancellato = (stato) => /cancellat|soppress/i.test(stato || "");

const AEREO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0v5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-4.5z" fill="currentColor"/></svg>';
const TRENO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3l1.5 2.5h-2L15 18H9l-1.5 2.5h-2L7 18a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zm0 3v5h12V6zm2 8a1.3 1.3 0 1 0 0 2.6A1.3 1.3 0 0 0 8 14zm8 0a1.3 1.3 0 1 0 0 2.6A1.3 1.3 0 0 0 16 14z" fill="currentColor"/></svg>';

function el(tag, classe, testo) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (testo !== undefined) e.textContent = testo;
  return e;
}
function icona(svg, classe) { const s = el("span", classe); s.innerHTML = svg; return s; }

export function creaTabelloni(contenitore, dati, { riduciMovimento = false, onRisolto } = {}) {
  const timer = new Set();
  const scritte = [];   // { el, testo, ritardo }: le scritte luminose da "decifrare"
  const led = (classe, testo, ritardo = 0) => {
    const s = el("span", `led ${classe}`, String(testo).toUpperCase());
    scritte.push({ el: s, testo: String(testo).toUpperCase(), ritardo });
    return s;
  };

  // ---------- la consegna, in cima a tutto ----------
  const consegna = el("div", "consegna");
  consegna.append(el("p", "consegna__etichetta", "La tua missione"), el("p", "consegna__testo", dati.domanda || ""));

  // ---------- l'insegna delle partenze ----------
  const scena = el("div", "aeroporto");
  scena.append(el("div", "aeroporto__soffitto"));
  const insegna = el("section", "insegna");
  insegna.setAttribute("aria-label", "Tabellone delle partenze");
  const testa = el("header", "insegna__testa");
  testa.append(icona(AEREO, "insegna__logo"), el("h3", "insegna__titolo", "Partenze"));
  const intest = el("div", "insegna__riga insegna__riga--intestazione");
  intest.setAttribute("aria-hidden", "true");
  ["", "Destinazione", "Stato", "Gate", "Ora"].forEach((t) => intest.append(el("span", "", t)));
  insegna.append(testa, intest);
  (dati.voli || []).forEach((v, i) => {
    const riga = el("div", `insegna__riga${v.evidenzia ? " insegna__riga--evidenzia" : ""}`);
    const r = 250 + i * 160;
    riga.append(
      icona(AEREO, "insegna__icona"),
      led("led--dest", v.destinazione, r),
      led("led--stato", v.stato, r + 80),
      led("led--gate", v.gate, r + 120),
      led("led--ora", v.ora, r + 140),
    );
    insegna.append(riga);
  });
  const nastro = el("div", "insegna__nastro");
  const frase = (dati.nastro || "Buon viaggio a chi parte, bentornato a chi arriva.").toUpperCase();
  const scorre = el("span", "insegna__scorre", `${frase}  ·  ${frase}  ·  `);
  scorre.setAttribute("aria-hidden", "true");
  nastro.append(scorre);
  insegna.append(nastro);
  scena.append(insegna);

  // la vetrata: tramonto, pista con le luci, un aereo che decolla
  const vetrata = el("div", "aeroporto__vetrata");
  vetrata.setAttribute("aria-hidden", "true");
  vetrata.append(el("div", "aeroporto__citta"), el("div", "aeroporto__luci"), icona(AEREO, "aeroporto__decollo"));
  scena.append(vetrata);

  // ---------- treni per l'aeroporto: ogni riga si sceglie ----------
  const limite = minuti(dati.arrivareEntro || "18:50");
  const esito = el("p", "tabelloni__esito");
  esito.setAttribute("role", "status");
  let risolto = false;
  const stazione = el("section", "insegna insegna--treni");
  stazione.setAttribute("aria-label", "Treni per l'aeroporto: scegli quello giusto");
  const testaT = el("header", "insegna__testa");
  testaT.append(icona(TRENO, "insegna__logo"), el("h3", "insegna__titolo", "Treni per l'aeroporto"));
  const intestT = el("div", "insegna__riga insegna__riga--intestazione");
  intestT.setAttribute("aria-hidden", "true");
  ["Treno", "Parte", "Arriva", "Bin.", "Stato"].forEach((t) => intestT.append(el("span", "", t)));
  stazione.append(testaT, intestT);
  (dati.treni || []).forEach((tr, i) => {
    const riga = el("button", "insegna__riga insegna__riga--scelta");
    riga.type = "button";
    riga.setAttribute("aria-label", `${tr.treno}: parte alle ${tr.partenza}, arriva in aeroporto alle ${tr.arrivo}, binario ${tr.binario}, ${tr.stato}`);
    const r = 1500 + i * 140;
    riga.append(led("led--treno", tr.treno, r), led("led--ora", tr.partenza, r + 60), led("led--ora", tr.arrivo, r + 100),
      led("led--gate", tr.binario, r + 130), led("led--stato", tr.stato, r + 160));
    riga.addEventListener("click", () => {
      if (risolto) return;
      let messaggio = "";
      if (cancellato(tr.stato)) messaggio = `Il ${tr.treno} è cancellato: resteresti in stazione.`;
      else {
        const arrivoVero = minuti(tr.arrivo) + ritardoDi(tr.stato);
        if (arrivoVero > limite) messaggio = `Con il ${tr.treno} arriveresti in aeroporto alle ${orario(arrivoVero)}: troppo tardi, il check-in chiude alle ${orario(limite)}.`;
      }
      stazione.querySelectorAll(".insegna__riga--scelta").forEach((b) => b.classList.remove("sbagliata", "giusta"));
      void riga.offsetWidth;
      if (messaggio) { riga.classList.add("sbagliata"); esito.textContent = messaggio; esito.dataset.esito = "no"; return; }
      risolto = true;
      riga.classList.add("giusta");
      esito.textContent = dati.vinto || "Giusto!";
      esito.dataset.esito = "si";
      stazione.querySelectorAll(".insegna__riga--scelta").forEach((b) => { if (b !== riga) b.disabled = true; });
      onRisolto?.();
    });
    stazione.append(riga);
  });

  contenitore.append(consegna, scena, stazione, esito);

  // ---------- le scritte si decifrano: da sinistra, i caratteri a caso diventano quelli veri ----------
  if (!riduciMovimento) {
    for (const s of scritte) {
      const finale = s.testo;
      s.el.textContent = finale.replace(/[^ ]/g, " ");
      const inizio = performance.now() + s.ritardo;
      const durata = 380 + finale.length * 28;
      const id = setInterval(() => {
        const k = (performance.now() - inizio) / durata;
        if (k < 0) return;
        if (k >= 1) { s.el.textContent = finale; clearInterval(id); timer.delete(id); return; }
        const fatti = Math.floor(k * finale.length);
        s.el.textContent = [...finale].map((ch, i) => (i < fatti || ch === " " || ch === ":" || ch === "'" ? ch : CASUALI[(Math.random() * CASUALI.length) | 0])).join("");
      }, 45);
      timer.add(id);
    }
    // l'insegna segue appena il mouse, come se fosse appesa
    const muovi = (e) => {
      const r = scena.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 2, y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      insegna.style.setProperty("--gx", `${(-4 + x * 2.5).toFixed(2)}deg`);
      insegna.style.setProperty("--gy", `${(5 - y * 2).toFixed(2)}deg`);
    };
    window.addEventListener("pointermove", muovi, { passive: true });
    timer.add({ annulla: () => window.removeEventListener("pointermove", muovi) });
  }

  return {
    ferma() {
      for (const t of timer) { if (t?.annulla) t.annulla(); else { clearInterval(t); clearTimeout(t); } }
      timer.clear();
    },
  };
}
