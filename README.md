# Un regalo

Sito statico: una scatola regalo in 3D con dentro le sorprese. Non ha backend, tracker o servizi esterni.

## Pubblicarlo su GitHub Pages dal terminale

Ti serve il programma `gh` (GitHub CLI) collegato al tuo account. Apri PowerShell in questa cartella (`regalo`) e scrivi un comando alla volta.

1. Prepara git nella cartella:

   ```powershell
   git init -b main
   git add .
   git commit -m "Primo caricamento del regalo"
   ```

2. Crea il repository su GitHub e carica i file (al posto di `regalo` puoi mettere un altro nome):

   ```powershell
   gh repo create regalo --public --source . --push
   ```

3. Accendi GitHub Pages:

   ```powershell
   gh api -X POST repos/{owner}/regalo/pages -f "source[branch]=main" -f "source[path]=/"
   ```

   Se preferisci il sito web: apri il repository → **Settings** → **Pages** → in *Branch* scegli `main` e `/ (root)` → **Save**.

4. Dopo uno o due minuti il sito è online a questo indirizzo:
   `https://<il-tuo-nome-utente>.github.io/regalo/`

### Caricare le modifiche successive

```powershell
git add .
git commit -m "Aggiornamento"
git push
```

Dopo un minuto il sito si aggiorna. Se vedi ancora la versione vecchia, premi Ctrl+F5.

## Da sapere

- Il repository è pubblico: chi lo trova può leggere tutti i file, comprese le risposte dei giochi in `content.json`.
- Le date di sblocco (`sbloccaIl`) le controlla il browser: sono una sorpresa, non una protezione.
- Per ripartire da zero aggiungi `?ricomincia` all'indirizzo. Per aprire subito una carta usa `?carta=<id>`, per esempio `?carta=canzoni`.
- Il sito non funziona aprendo `index.html` con un doppio clic: serve un indirizzo web (GitHub Pages, o un server locale come `python -m http.server`).
- I testi si cambiano in `content.json`.

## Crediti

- **three.js**, licenza MIT (`vendor/three/LICENSE`).
- **GSAP** e **ScrollTrigger**, © GreenSock (licenza standard gratuita di GSAP).
- Font con licenza SIL Open Font License (i testi delle licenze sono in `assets/fonts/`):
  - Bayon
  - Bodoni Moda
  - IM Fell English
  - Montserrat
  - Pixelify Sans
  - Rubik Spray Paint
- Il logo Spotify è un marchio di Spotify AB. È usato solo per i link alle canzoni.
- Il disegno della ragazza con il cuore (`assets/img/cuore.webp`) è di un'altra persona. Autore: _da completare_.
- I personaggi della carta "Gonfia la risposta" e le altre immagini sono state fornite dall'autrice del regalo.
