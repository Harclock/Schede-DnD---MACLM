# Schede DnD — schede personaggio D&D 5.5e (2024)

Applicazione per Windows per gestire più personaggi, con lo stesso stile grafico della tua scheda cartacea
(4 pagine: Scheda, Incantesimi/Inventario, Background/Condizioni, Regole di movimento e azione).
Tutto resta **sul tuo computer**: nessun account, nessun cloud.

## 1. Creare l'installer (una volta sola)

1. Installa **Node.js** (versione LTS) da <https://nodejs.org> se non lo hai già.
2. Fai doppio clic su **`build.bat`**. Scarica quello che serve (serve internet) e crea l'installer.
3. Al termine si apre la cartella `dist`: lì dentro c'è **`Schede-DnD-Setup-1.5.0.exe`**. Eseguilo per installare
   l'app (crea il collegamento sul desktop e nel menu Start). Puoi poi cancellare questa cartella di progetto.

> Per provare l'app **senza installarla** usa `avvia.bat`.

## 2. Dove sono i tuoi dati

Cartella **`Documenti\Schede DnD`** (dall'app: pulsante **Cartella dati**, oppure ⚙ Impostazioni):

| Cartella / file | Contenuto |
| --- | --- |
| `personaggi\` | un file `.json` per ogni personaggio (salvataggio automatico), **con lo stesso nome della scheda** (la linguetta); se rinomini la scheda il file si rinomina |
| `immagini\` | le immagini dei personaggi |
| `font\` | i font importati |
| `risorse\` | **qui puoi mettere `logo.png` e `dadi.png`** (vedi sotto) |
| `libreria.json` | armi, armature, oggetti e incantesimi personalizzati (condivisi da tutti i personaggi) |

Per fare un backup basta copiare la cartella `Schede DnD`.

## 3. Come si usa

- **Nome della scheda ≠ nome del personaggio**: la linguetta (e quindi il file) ha un nome suo, che si cambia con doppio clic
  sulla linguetta; la casella *Nome del personaggio* della scheda è libera e non lo modifica.
- **Schede in alto** come Google Docs: `＋` nuovo personaggio, **doppio clic** sul nome per rinominare,
  **clic destro** per rinominare / duplicare / chiudere / esportare / eliminare (con conferma), **trascina** per riordinare.
  `☰` mostra tutti i personaggi (anche quelli chiusi) e permette di importarne uno da file.
- **Salvataggio automatico**: scrivi e basta ("Salvato" in alto a destra).
- **Campi in blu** = calcolati in automatico (modificatori, bonus competenza, abilità, tiri salvezza, iniziativa,
  percezione passiva, CA, slot, CD…).
- **Formule**: **clic** su un campo calcolato (tiro per colpire, danni, tiri salvezza, abilità, CA, CD incantesimi,
  iniziativa, percezione passiva, bonus competenza…) → si apre la finestrella con la **formula** (es. `for + comp`,
  `8 + int + comp`, `1d8 + for + 1 tagliente`) e il risultato in tempo reale. Variabili: `for des cos int sag car`
  (modificatori), `comp` (bonus competenza), `liv` (livello), `pen` (penalità di Indebolito); operazioni `+ − * /`,
  parentesi e `min() max() floor() ceil() round() abs()`. **Invio** o *Applica* salva, **Esc** annulla,
  *↺ Automatico* (o formula vuota) torna al calcolo automatico. Un numero semplice (`+7`) è anch'esso una formula.
  La formula resta valida: se poi cambi i punteggi il risultato si aggiorna da solo. Passando il mouse su un campo
  si vede la sua formula. Gli altri campi blu (PF, slot…) si scrivono direttamente.
- **Formule dentro i testi**: in qualunque testo (privilegi, talenti, note, descrizioni della libreria, nomi…) scrivi tra graffe
  una formula, ad esempio `{8 + comp + for}`, `{des + comp}`, `{1d8 + for}` o `{+des + comp}` (con il segno). Quando il campo non è
  in modifica compare il risultato (`13`, `+5`, `1d8+3`) e si aggiorna da solo se cambiano i punteggi; nei testi lunghi basta un
  clic sul risultato per tornare alla formula, negli altri campi la formula riappare appena ci entri. Se la formula non è valida il testo resta com'è.
- **Annulla / Ripeti**: **Ctrl+Z** e **Ctrl+Y** (o Ctrl+Maiusc+Z), oppure i pulsanti ↶ ↷ in alto, valgono per tutta
  la scheda (testo, spunte, righe aggiunte o tolte, PF, condizioni, formule…) e ogni personaggio ha la sua cronologia.
  La cronologia vive finché l'app è aperta; la libreria condivisa non viene annullata.
- **Abilità**: clic sul cerchietto → vuoto / competenza (pieno) / maestria (pieno con ✕) / di nuovo vuoto.
  I tiri salvezza si spuntano a 2 stati.
- **Classi** (barra in alto): più classi per il multiclasse; livello, bonus competenza, dadi vita e slot
  (regole 2024 del multiclasse, Patto del Warlock a parte) si aggiornano da soli.
- **PF**: barra sopra la scheda, pulsante **PF ±** → danni/cure rapidi (−1 −5 −10 / +1 +5 +10), PF temporanei,
  resistenze / vulnerabilità / immunità per tipo di danno.
- **Riposo breve / lungo**: recupero PF temporanei, dadi vita, slot (anche del Patto), tiri contro la morte, livelli di indebolimento.
- **Condizioni**: sempre visibili nella barra sopra la scheda (qualsiasi pagina), si attivano da `＋ Condizioni`
  o dal cerchietto a pagina 3. Includono gli effetti automatici (−2 ai d20 e alla CD incantesimi e −1,5 m per livello di
  Indebolito, velocità 0…). Il **pannello a destra** (◨ per chiuderlo/aprirlo) elenca quelle attive con la loro
  descrizione; da lì puoi toglierle o cambiare il livello di Indebolito.
- **Armi / armature / oggetti / incantesimi**: scrivi il nome nella riga e scegli dalla **Libreria**
  (catalogo di base + i tuoi oggetti). Se non c'è, `＋ … → Libreria` lo crea, con descrizione, e da quel momento
  è disponibile in **tutti** i personaggi. Doppio clic su un oggetto o su `i` per vedere la descrizione.
  Le armature/scudi si **equipaggiano** dalla stellina nell'inventario → la CA si calcola da sola.
- **Righe a piacere**: `＋` sulle tabelle degli attacchi, dell'inventario e degli incantesimi (il `＋` degli incantesimi
  aggiunge un blocco di 40). Le liste **scorrono** dentro il loro riquadro, come il testo, senza allungare la pagina;
  la barra di scorrimento compare solo quando serve. Ogni riga ha la sua **×** rossa per rimuoverla (se sbagli,
  Ctrl+Z). Nel **PDF** le righe che non stanno nel riquadro vanno su fogli di continuazione, solo se contengono qualcosa.
- **Inventario**: intestazioni di colonna **Eq.** (stellina = equipaggiato), **Oggetto**, **Q.tà** (quantità),
  **Peso kg** (peso di una unità; in alto a sinistra il totale trasportato).
- **Rimuovere** si può quasi ovunque: righe, classi, condizioni, immagine del personaggio, logo e dadi (× sulla pagina
  o in ⚙), font importati, oggetti della libreria, schede.
- **Immagine** (pagina 3): clic sul riquadro → scegli o trascina un file; poi **Modifica** per spostarla col mouse
  e cambiare lo zoom (rotella o cursore), in qualsiasi momento.
- **Formattazione del testo**: clicca un campo → compare la barra con font, dimensione, **G**rassetto, *C*orsivo, <u>S</u>ottolineato,
  ~~B~~arrato e colore. Nei **testi lunghi** (privilegi, talenti, specie e linguaggi, competenze, background, carattere, obiettivi,
  legami) vale **per la parte di testo selezionata**: una parola in grassetto, un'altra sottolineata, un'altra colorata… Senza selezione
  font, dimensione e colore valgono per tutto il campo. Nei campi a una riga la formattazione vale per tutto il campo.
  Vale solo per quel personaggio. `Importa font…` accetta `.ttf .otf .woff .woff2`.
  Scorciatoie: **Ctrl+B** grassetto, **Ctrl+I** corsivo, **Ctrl+U** sottolineato, **Ctrl+Maiusc+X** barrato,
  **Ctrl+.** apice, **Ctrl+,** pedice (solo testi lunghi), **Ctrl+Maiusc+.** / **Ctrl+Maiusc+,** ingrandisce / riduce il carattere,
  **Ctrl+\** toglie la formattazione. Incollando si inserisce solo il testo (senza formattazione).
- **Pagina 4** è in sola lettura (testo identico al PDF); i valori calcolati per il personaggio attivo
  compaiono in blu sotto i paragrafi.
- **Zoom** `− / + / Adatta`, **tema chiaro/scuro** (`Tema`), lingua **italiano/inglese** (⚙ Impostazioni).
- **Esporta PDF**: genera le pagine A4 pulite (sempre a colori chiari, valori in nero) del personaggio attivo.

- **Incantesimi**: ogni riga ha livello, gittata, durata, componenti **V S M** (con spunta), **materiali**, **tiro salvezza** del
  bersaglio (menù FOR/DES/COS/INT/SAG/CAR, con la CD calcolata) e note; tutto si compila da solo scegliendo l'incantesimo dalla libreria.
- **Libreria**: ogni elemento si può **Modificare** (anche quelli di base: la tua versione sostituisce l'originale in tutte le schede,
  e con ↺ *Ripristina originale* torni al catalogo), **Duplicare** o eliminare (i personali). Le righe già usate nelle schede
  seguono le modifiche, tranne i valori che hai scritto a mano.

### Logo e dadi
Sono già inclusi (logo e dadi del tuo design, con sfondo trasparente). Per usare i tuoi file mettili in `Documenti\Schede DnD\risorse\`
chiamandoli **`logo.png`** e **`dadi.png`**, oppure usa ⚙ → *Logo e dadi*: lo sfondo bianco viene tolto in automatico.
Nel **tema scuro** i due disegni vengono invertiti (casella in ⚙ per disattivarlo); nel PDF restano in nero su bianco.

## 4. Limiti noti

- L'inglese traduce l'interfaccia e le etichette della scheda; il testo della pagina 4 e le descrizioni delle
  condizioni restano in italiano.
- Il catalogo di base contiene solo **armi e armature** (nomi italiani tradotti da me, pesi indicativi in kg).
  Gli incantesimi li aggiungi tu una volta sola e restano disponibili per tutti i personaggi
  (`Libreria` → Incantesimi → Importa/Esporta per passarli ad altri).
- "Cambio incantesimi" è un campo libero. Il *Recupero Arcano* del Mago è solo un promemoria nel riposo breve
  (gli slot recuperati si spuntano a mano).
- Il peso dell'inventario è solo indicativo: non limita nulla.

## 5. Problemi

- **`build.bat` dice che manca Node.js** → installalo da nodejs.org e riavvia il file.
- **Errore "Cannot create symbolic link" mentre crea l'installer** → è un problema noto di electron-builder su Windows:
  `build.bat` riprova da solo come amministratore; in alternativa attiva *Impostazioni → Per sviluppatori →
  Modalità sviluppatore* e rilancia. Se sei dietro un proxy/antivirus che blocca i download, rilancia dopo averlo disattivato.
- **Windows SmartScreen avvisa sull'installer** → l'app non è firmata digitalmente (serve un certificato a pagamento):
  *Ulteriori informazioni → Esegui comunque*.
- **I dati non si vedono dopo la reinstallazione** → sono in `Documenti\Schede DnD` e non vengono mai cancellati dall'installer.

## 6. Per chi vuole modificare il codice

Electron + HTML/JS puro (nessun bundler): `main.js` (finestra, cartelle, PDF), `preload.js`, `index.html`,
`src/data.js` (dati e testi), `src/formula.js` (motore delle formule), `src/rich.js` (testo formattato e formule nei testi), `src/sync.js` e `src/cloudui.js` (backup, GitHub, cloud), `src/rules.js` (regole e calcoli), `src/store.js` (salvataggio),
`src/pages.js` (le 4 pagine, coordinate in px su foglio A4 794×1123), `src/app.js` (interfaccia), `src/style.css`.
Aprendo `index.html` direttamente in un browser l'app funziona con i dati nel browser (utile per provare).

### Ispezione e modifiche a mano
- **Ispezione** (strumenti sviluppatore, come in Chrome): **F12** oppure **Ctrl+Maiusc+I** dentro l'app. Con la lente (Ctrl+Maiusc+C) clicchi un elemento e vedi stile e classe.
- **Stile (CSS)**: `src/style.css`. **Posizioni e misure dei campi** della scheda (coordinate in px su foglio 794×1123): `src/pages.js`.
- Per provare le modifiche senza creare l'installer usa **`avvia.bat`** (apre l'app dai file della cartella). L'app già installata non cambia: per averla aggiornata rilancia `build.bat`.

### Esporta, importa e cloud (pulsante ☁)
- **Esporta**: un personaggio (con la sua immagine) oppure **tutto** (tutte le schede + libreria) in un unico file `.json`.
  **Importa**: scegli il file oppure **trascinalo nella finestra**; se la scheda esiste già puoi sostituirla o importarla come copia.
- **GitHub** (sincronizzazione a due vie): crea un repository **privato** e un token fine-grained con permesso *Contents: Read and write*
  solo su quel repository; inserisci repository e token in ☁ e premi *Sincronizza ora* (oppure spunta *Sincronizza all'avvio*).
  Vince la modifica più recente; se due dispositivi cambiano la stessa scheda l'altra versione resta come «(copia …)».
  Le schede eliminate vengono tolte anche dal cloud. Il token resta solo nel tuo computer (file `app.json`).
- **Google Drive / MEGA / Dropbox / OneDrive** (solo nel programma per computer): installa l'app desktop del servizio, poi ☁ › *Scegli la cartella…* e
  scegli una sua cartella sincronizzata (il programma crea al suo interno «Schede DnD (sincronizzazione)»). Con *Sincronizza ora* (o all'avvio, se lo attivi)
  il programma carica lì **tutti i personaggi e la libreria** e li unisce con quelli di questo computer: funziona come GitHub, e le due destinazioni
  possono essere usate insieme. I tuoi dati restano anche in locale. Su un altro computer scegli la stessa cartella.
  (In alternativa, avanzato: *Sposta la cartella dati…* sposta l'intera cartella dei dati dentro quella sincronizzata; non usarla su due computer aperti insieme.)
- **Come si uniscono i dati** (GitHub e cartella): tutte le schede insieme, ognuna per conto suo (se una scheda è cambiata in due posti vince la più recente e l'altra
  versione resta come copia «copia locale/cloud»; le schede eliminate vengono tolte anche dalle altre destinazioni). La **libreria è solo additiva**: quello che manca si
  aggiunge da entrambe le parti, quello che c'è in più non si toglie mai. Un elemento della libreria eliminato su un dispositivo, quindi, torna alla sincronizzazione successiva
  (le modifiche a un elemento già presente invece si propagano).
- Per Android/iPhone: la parte di sincronizzazione (`src/sync.js`) è scritta senza dipendere da Windows/Electron (usa solo `fetch`),
  così potrà essere riutilizzata; per Google Drive/MEGA via API servirà registrare una chiave OAuth, cosa da fare quando decidiamo l'app mobile.

### Versione per telefono (Android e iPhone) — app web installabile (PWA)
È la stessa scheda, nello stesso codice, che si installa dal browser e **funziona anche senza connessione**. Non serve nessuno store.

**Pubblicarla (una volta sola, gratis con GitHub Pages)**
1. Su github.com crea un repository **pubblico** (contiene solo il programma, nessun tuo dato) e carica tutto il contenuto di questa cartella
   (esclusi `node_modules` e `dist`).
2. Nel repository: *Settings › Pages › Build and deployment › Source: GitHub Actions*. Il file `.github/workflows/pages.yml` pubblica
   da solo il sito a ogni aggiornamento; l'indirizzo sarà `https://TUONOME.github.io/NOME-REPOSITORY/`.
3. Apri quell'indirizzo dal telefono:
   - **Android (Chrome)**: menu ⋮ › *Installa app* (oppure ☁ › *Installa l'app*).
   - **iPhone (Safari)**: Condividi › *Aggiungi alla schermata Home*. (Su iPhone va usato Safari.)
   Qualsiasi altro hosting statico va bene lo stesso (Netlify, Cloudflare Pages…): basta pubblicare `index.html`, `manifest.webmanifest`, `sw.js`, `src/`, `assets/`, `icons/`.
   Prima di pubblicare un aggiornamento cambia `VERSION` in `sw.js`, così i telefoni scaricano la nuova versione.

**Come si usa sul telefono**
- La scheda si adatta alla larghezza; **pizzica con due dita** per ingrandire, **doppio tocco** su una zona libera per ingrandire/tornare a tutta larghezza.
  Toccando un campo la scheda si ingrandisce intorno a lui; la barra di formattazione sta sopra la tastiera.
- Le condizioni attive stanno in un **cassetto** (pulsante ◧). Il menu della scheda (rinomina, duplica, esporta, elimina) si apre toccando di nuovo la linguetta attiva.
- **I dati stanno nella memoria del telefono** (le foto vengono ridotte a 1600 px). Su iPhone, se non usi l'app da molto, Safari può cancellare i dati dei siti non installati:
  installa l'app e attiva la **sincronizzazione GitHub** (☁) con un repository **privato** per i tuoi personaggi, così telefono e computer restano allineati.
  *Esporta* produce un file `.json` che si salva/condivide col foglio di condivisione del telefono; *Importa* lo rilegge.
- *Esporta PDF* usa la stampa del telefono (poi «Salva come PDF»).
- Se in futuro vuoi anche un file `.apk` / app da store, questo stesso codice si può impacchettare (Capacitor); serve però Android Studio, e per iPhone un Mac con account sviluppatore Apple.
