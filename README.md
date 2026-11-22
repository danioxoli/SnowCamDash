# SnowCamDash

Una dashboard minimale per guardare le montagne: layout a **3 o 6 webcam**, catalogo filtrabile, preferenze locali e link condivisibili. Prima release demo, in italiano, senza backend, account, analytics o dipendenze applicative.

## Avvio

Richiede Node.js 22 o successivo. Non serve `npm install` per avvio, test unitari o build.

```sh
npm run dev
# http://127.0.0.1:4173/SnowCamDash/
npm test
npm run build
# output: dist/
```

Aprire il sito tramite HTTP: il catalogo usa `fetch`, quindi il doppio clic su `index.html` (`file://`) non è supportato.

## Funzionalità

- Tre colonne desktop; due su tablet; una su telefono. Sei webcam aggiungono una seconda riga desktop.
- Ricerca per località, nome, regione o paese; filtro paese e scelta indipendente per ogni riquadro.
- Layout e sei selezioni in `localStorage`, con recupero da dati corrotti o ID rimossi. Le webcam nascoste vengono ricordate.
- Condivisione tramite URL: il frammento contiene layout e selezioni, mai credenziali.
- I player esterni si caricano **solo al clic**. L’autorizzazione al caricamento non viene persistita. Nessuna richiesta a terzi all’apertura della dashboard.
- Interruzione singola/totale, ricarica e schermo intero. Passare a tre riquadri rimuove i player nascosti senza ricaricare quelli rimasti.
- Navigazione da tastiera, dialog nativi, gestione Escape e focus, reduced motion, CSP restrittiva.
- Anteprime SVG originali, esplicitamente indicate come illustrazioni, senza immagini copiate dalle webcam.

## Catalogo e significato degli stati

`data/cameras.json` contiene sei fonti pilota: Sassolungo, Saalbach, La Plagne, Renon, Weißsee e Zell am See. Ogni voce registra fonte, proprietario/canale, credito, condizioni, data e tipo della verifica.

Tre sorgenti usano il player ufficiale YouTube in modalità privacy avanzata; tre il player ufficiale Foto-Webcam.eu (immagini periodiche e archivio, non video continuo). I diritti restano ai titolari. Il player originale non viene ricoperto, ritagliato o sostituito da un flusso estratto.

**Grigio** significa che non esiste un controllo affidabile dello stato della webcam. Un evento `iframe.load`, la disponibilità oEmbed o una risposta HTTP non dimostrano che il video sia in diretta. La funzione `cameraStatus` accetta verde/rosso solo con evidenza API recente (massimo due minuti); nessuna API è attiva in questa demo. “Player richiesto” non significa “webcam online”.

Verifiche e limiti sono documentati in [docs/SOURCES.md](docs/SOURCES.md). La demo è non commerciale. Prima di introdurre annunci serve un’ulteriore verifica di diritti, informative e requisiti dell’hosting.

## Pubblicazione

### GitHub Pages

Il workflow `.github/workflows/deploy.yml` esegue test e build, poi distribuisce **solo `dist/`** sui push a `main`. Le pull request eseguono solo test e build. In **Settings → Pages → Build and deployment**, selezionare **GitHub Actions**.

URL previsto: `https://danioxoli.github.io/SnowCamDash/`. Tutti i percorsi sono relativi: il sito funziona sia in una sottocartella sia alla radice di un dominio.

La repository può restare privata se il piano GitHub supporta Pages da repository private. Se non è disponibile, non è necessario rendere pubblico il codice: usare un hosting statico alternativo collegato alla repository privata. Il workflow rileva Pages non configurato e salta solo il deploy, mantenendo test, build e artifact scaricabile.

**Stato del primo rilascio:** il 22 novembre 2026 l’API GitHub ha rifiutato l’attivazione Pages (HTTP 422: piano corrente non compatibile con questa repository privata). Il codice è pronto per Netlify o Cloudflare Pages; la pubblicazione richiede il collegamento di un hosting compatibile oppure un piano GitHub adeguato. La visibilità privata non viene modificata.

### Netlify / Cloudflare Pages / altro hosting statico

- Comando build: `npm run build`
- Cartella pubblicata: `dist`
- Node: 22 o successivo
- Nessuna variabile segreta o API key
- Netlify: configurazione già inclusa in `netlify.toml`.
- È possibile caricare direttamente `dist/` su un hosting statico.

## Test

`npm test` verifica normalizzazione delle preferenze, recupero da dati corrotti, round-trip degli URL condivisi, validazione degli ID, ricerca e filtri, scadenza delle evidenze e completezza del catalogo. `npm run build` valida nuovamente le sorgenti.

La prova browser riproducibile usa Playwright e Chrome:

```sh
npm install --no-save --package-lock=false playwright
# Terminale 1
node scripts/serve.mjs --dist
# Terminale 2
node tests/browser.mjs
```

In alternativa impostare `PLAYWRIGHT_MODULE_PATH` al pacchetto Playwright già installato. Il test verifica la dashboard con player simulati, così i risultati non dipendono dalla disponibilità dei fornitori. Le prove reali delle fonti sono separate. Screenshot locali in `test-results/`, esclusi dal repository.

`node scripts/check-sources.mjs` verifica in sola lettura i sei endpoint remoti. HTTP 200 non è una certificazione di diretta. La verifica manuale nel browser ha mostrato immagini reali per Sassolungo e Renon; il video YouTube di Sassolungo mostrava una data precedente, mentre Renon mostrava il timestamp del giorno. Per questo tutti gli stati restano grigi e non sono etichettati come “live”.

## Struttura

```text
index.html                 pagina, metadati e dialog
src/app.js                 interazioni e ciclo di vita dei player
src/state.js               stato, filtri, condivisione e semaforo
src/styles.css             layout responsive
src/theme.css              colori
data/cameras.json          catalogo e verifica delle fonti
assets/                    favicon e illustrazioni SVG originali
scripts/                   build, server locale e generatore illustrazioni
tests/                     test unitari e prova browser
docs/SOURCES.md             fonti, verifiche e limiti del catalogo
```

## Aggiungere una webcam

Inserire una voce con ID stabile, località e regione corrette, URL HTTPS del player ufficiale, fonte, credito cliccabile e diritti documentati. Aggiornare la allowlist nella build, nei test e nella CSP se cambia il fornitore. Non aggiungere URL arbitrari forniti dai visitatori. Mantenere almeno sei voci per i valori iniziali. Eseguire test, build e una verifica nel browser prima del push.

## Contatti e passaggio a produzione

La repository è privata: il link alle issue è accessibile solo ai collaboratori. Prima di un lancio pubblico oltre la demo, aggiungere un recapito pubblico del gestore per assistenza, privacy e rimozioni. Il codice non inventa un indirizzo email. Completare inoltre l’informativa del titolare, la verifica periodica delle fonti e le verifiche necessarie prima di monetizzare.
