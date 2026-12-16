# Funksjonell Spesifikasjon: BilDex 3D – CarSpotter (Desktop Edition)

**Versjon:** 1.0 (Desktop-spesifikasjon)  
**Dato:** 15. desember 2026  
**Målplattform:** Desktop (Windows, macOS, Linux)  

---

## 1. Produktvisjon og Konsept

**BilDex 3D – CarSpotter** er et stemningsfullt og ferdighetsbasert bilspotter-spill inspirert av *Pokémon Snap* og moderne bilentusiastkultur (*Car Dex*). Spilleren står langs ikoniske norske og nordiske veistrekninger, speider etter alt fra hverdagsklassikere og norske bilikoner til modifiserte JDM-biler og legendariske hyperbiler, og fanger dem gjennom søkeren på et proft speilløst kamera.

Overgangen fra web-prototype til en dedikert **desktop-applikasjon** åpner for:
* Høyoppløselige 3D-bilmodeller (`.glb`/`.gltf`) med PBR-materialer, ekte refleksjoner og dynamisk dybdeskarphet (*Depth of Field*).
* Presis mus- og tastaturstyring (panorering, optisk zoom med musehjul, hurtigtaster).
* Lokal lagring av høyoppløselige skjermbilder og AI-genererte studiobilder uten nettleserens minnebegrensninger (`localStorage`).
* Rike motor- og miljølyder med flerkanals Web Audio / native lydmotor.

---

## 2. Kjernemekanikk (Core Gameplay Loop)

### 2.1 Kamera- og Panoreringsmekanikk
* **Fri 3D-søker:** Spilleren styrer kameravinkelen (yaw/pitch) jevnt med musen langs veien.
* **Optisk telezoom:** Musehjul eller hurtigtast (`Z` / høyreklikk) veksler trinnløst mellom vidvinkel (`24mm` / `1.0x`) og telelinse (`70–200mm` / opptil `2.5x`), avhengig av oppgradert optikk.
* **Ferdighetsbasert panorering (*Panning Shot*):**
  * Ved å holde inne venstre museknapp (`PointerDown`) låses fokus på bilen nærmest siktet.
  * Spilleren må følge bilens bevegelse gjennom søkeren for å lade opp **Panoreringsfokus ($0\% \rightarrow 100\%$)**.
  * Høy panoreringsfokus genererer realistisk bevegelsesuskarphet (*motion blur* / fartsstriper) i bakgrunnen mens selve bilen forblir knivskarp, noe som gir opptil $1.9\times$ poengmultiplikator.
* **Siktlinje og hindringer (Møtende trafikk):**
  * I motgående kjørefelt passerer varebiler, rutebusser og vogntog.
  * En 3D-raycast sjekker om siktlinjen mellom kameraet og målbilen er blokkert i eksponeringsøyeblikket. Blokkert bilde gir kraftig redusert poengsum og nullstiller combo-rekken.

### 2.2 Eksponeringsdata (EXIF) og Poengberegning
Hvert bilde beregnes ut fra følgende faktorer:
$$\text{Total SP} = \text{Grunnverdi}_{\text{sjeldenhet}} \times M_{\text{vær}} \times M_{\text{fokus}} \times M_{\text{ny}} \times M_{\text{utstyr}} \times M_{\text{combo}}$$

* **Ny oppdagelse ($M_{\text{ny}} = 2.0$):** Første gang en bilmodell fanges med fri sikt.
* **Combo-rekke ($M_{\text{combo}}$):** Øker med $+4\%$ per vellykkede bilde på rad (maks $10\times$).

---

## 3. Miljøer, Vær og Tid på Døgnet

### 3.1 Velgbare Spotter-steder
Hvert sted har unikt 3D-landskap, fartsgrense, trafikktetthet og sannsynlighetstabell for biltyper:

| Sted | Fartsgrense | Opplåsing | Særpreg og bilprofil |
| :--- | :---: | :---: | :--- |
| **Bygdevei** | $60\text{ km/t}$ | Åpen fra start | Furuskog, rød låve, autovern. Høy andel klassikere og norske ikoner. |
| **Oslo Sentrum** | $50\text{ km/t}$ | Åpen fra start | Bygårder, gatelys, tett trafikk. God miks av moderne elbiler og sportsbiler. |
| **E6 Motorvei** | $110\text{ km/t}$ | $400\text{ SP}$ | Firefelts motorvei, støyskjermer, skiltportaler. Høy fart og mye møtende tungtrafikk. |
| **Trollstigen** | $80\text{ km/t}$ | $1000\text{ SP}$ | Dramatiske fjelltopper og fossefall. Høyest sjanse for eksotiske superbiler og hyperbiler. |
| *(Utvidelse)* **Rudskogen / Gatebil** | Fri fart | $2500\text{ SP}$ | Banedag-miljø med curb-kanter, dekkstabler, høy konsentrasjon av JDM og banebiler. |

### 3.2 Valgbart Vær og Lysforhold
Spilleren kan når som helst bytte mellom fire atmosfæriske moduser:
1. **Dagslys ($1.0\times\text{ SP}$):** Klart sollys, skarpe skygger og god oversikt.
2. **Golden Hour ($1.25\times\text{ SP}$):** Lav kveldssol, varme oransje toner og lange skygger.
3. **Regnvær ($1.35\times\text{ SP}$):** Tett regn, våt og speilblank asfalt, økt sannsynlighet for rally-legender (*Subaru Impreza WRC, Escort Cosworth, Lancia Delta*).
4. **Natt ($1.5\times\text{ SP}$):** Stjernehimmel, tente gatelys, volumetriske frontlyktkjegler og underglow-neonlys på JDM- og hyperbiler.

---

## 4. Bilpark og Sjeldenhetssystem (BilDex)

Spillet lanseres med **36+ unike biler** fordelt på 5 sjeldenhetsgrader og 7 kategorier (*Norsk ikon, JDM, Gatebil, Klassiker, Moderne, Muskelbil, Superbil, Hyperbil*):

* **Vanlig (Grå):** Volvo 240 GL, Think City, Kewet Buddy, VW Golf GTI Mk7, Volvo V70 R, Toyota AE86, Tesla Model Y Performance, BMW M3 Touring.
* **Uvanlig (Grønn):** Audi RS6 Avant C8, Ford Escort RS Cosworth, Nissan Silvia S15, Mitsubishi Lancer Evo VI TME, Alfa Romeo Giulia QV, Dodge Challenger Hellcat, Porsche Taycan Cross Turismo, BMW M3 E30.
* **Sjelden (Blå – Holografisk kort):** Petter Solbergs Subaru Impreza WRC (2003), Nissan Skyline GT-R R34, Toyota Supra MK4, Mazda RX-7 Spirit R, Shelby GT500 (1967), Corvette C8 Z06, Lancia Delta HF Integrale, Mercedes 190E Evo II.
* **Episk (Lilla – Holografisk kort):** Troll Sportcoupé (1956), Honda NSX Type R, Porsche 911 Carrera RS 2.7, Ferrari F40, Lamborghini Countach, Ferrari 488 Pista, McLaren P1.
* **Legendarisk (Gull – Holografisk kort):** Koenigsegg Jesko Attack, Porsche 918 Spyder, Pagani Zonda Cinque, Bugatti Chiron Pur Sport, Aston Martin Valkyrie.

### 4.1 Nano Banana AI-fotostudio
* På hvert oppdaget bilkort kan spilleren klikke **«Nano Banana AI-foto»** for å generere et fotorealistisk bilmagasin-bilde av den aktuelle bilmodellen i norske omgivelser via bildegenererings-API, og lagre det permanent på kortet i samlingen.

---

## 5. Progresjon, Oppdrag og Utstyr

### 5.1 Kamerautstyr (Oppgraderinger)
* **3D Gimbal-stabilisator (Nivå 1–5):** Øker søkerradiusen og akselererer opplading av panoreringsfokus.
* **Hurtiglukker & Telezoom (Nivå 1–5):** Reduserer lukkerforsinkelsen mellom bilder og øker maks zoomfaktor.
* **Trafikkradar Pro (Nivå 1–3):** Gir lyd- og visuelt varsel før Sjeldne, Episk eller Legendariske biler kjører inn i scenen, pluss $+15\%$ SP-bonus på maks nivå.
* **Bilmagasin-kontrakt (Nivå 1–5):** Øker grunnhonoraret i SP med $+20\%$ per nivå.
* **Biltreff-rykte (Consumable – 150 SP):** Aktiverer 30 sekunder med kraftig økt sannsynlighet for eksotiske superbiler og hyperbiler.

### 5.2 Spotter-oppdrag (Bounties)
Tre aktive oppdrag vises samtidig (f.eks. *«Silkemyk panorering: Ta 2 bilder med minst 80% fokus»*, *«Norsk bilstolthet: Fang 2 Norske ikoner»*, *«Krevende lysforhold: Ta 3 bilder i regn eller natt»*). Fullførte oppdrag belønnes med SP og XP og erstattes automatisk av nye.

---

## 6. Teknisk Arkitektur for Desktop-applikasjon

For å bygge dette som en robust desktop-app i Antigravity anbefales følgende tekniske struktur:

### 6.1 Rammeverk og Runtime
* **App-skall:** Tauri (Rust) eller Electron for lettvektig desktop-vindu, fullskjermstøtte (`F11`), native filsystemtilgang og lav minnebruk.
* **Frontend & UI:** TypeScript, React / Vanilla Modular TS + Tailwind CSS for skarpe HUD-overlegg og samlekort-animasjoner.
* **3D-motor:** Three.js (eller React Three Fiber) med Post-Processing (`EffectComposer`, `UnrealBloomPass` for frontlykter/neon, `BokehPass` for dybdeskarphet).

### 6.2 Fil- og Mappestruktur (Forslag for planlegging)
```text
bildex-desktop/
├── src-tauri/                  # Native desktop-integrasjon, filsystem og vindushåndtering
├── public/
│   ├── models/                 # Optimaliserte .glb 3D-bilmodeller og miljøelementer
│   └── audio/                  # Motorlyder (looping RPM), kameralukker og miljølyd
├── src/
│   ├── engine/
│   │   ├── SceneManager.ts     # Three.js renderer, lys, vær-shaders og kamera
│   │   ├── CarSpawner.ts       # Trafikk-AI, kjørefelt, hastighet og raycast-siktlinje
│   │   ├── PhotoCapture.ts     # Eksponeringsberegning, bildekomposisjon og EXIF
│   │   └── AudioEngine.ts      # Web Audio API / Doppler-effekt for passerende biler
│   ├── data/
│   │   ├── cars.ts             # Komplett bildatabase med stats, trivia og modellstier
│   │   ├── locations.ts        # Baner, fartsgrenser og sjeldenhetsvekting
│   │   └── bounties.ts         # Oppdragsmaler og progresjonsregler
│   ├── services/
│   │   ├── StorageService.ts   # Lagring av savegame.json og bildefiler til disk
│   │   └── AiStudioService.ts  # Integrasjon mot bildegenerering (Nano Banana)
│   └── ui/
│       ├── HudOverlay.tsx      # Søker, panoreringsmåler, radarvarsel og hurtigvalg
│       ├── DexModal.tsx        # Samleoversikt med filtrering og 3D-inspeksjon
│       ├── AlbumModal.tsx      # Fotoalbum med eksport til PNG/JPG på brukerens PC
│       └── ShopModal.tsx       # Utstyrsoppgraderinger og opplåsing av veier
└── package.json
```

---

## 7. Utviklingsmilepæler (Roadmap for Antigravity)

1. **Milepæl 1 – Desktop-skall og 3D-grunnmur:** Sette opp Tauri/Electron-prosjektet, Three.js-scenen, kamerapanorering og filbasert lagring (`savegame.json`).
2. **Milepæl 2 – Oppgraderte 3D-bilmodeller og Post-Processing:** Erstatte prosedyre-geometri med detaljerte `.glb`-modeller (eller hybrid-meshes), legge til *Bloom* på lykter og refleksjoner i våt asfalt.
3. **Milepæl 3 – Doppler-lyd og Fysikk:** Implementere realistisk Doppler-lyd basert på bilens avstand og hastighet relativt til kameraet, samt fjæringsfysikk ved bremsing/akselerasjon.
4. **Milepæl 4 – Fotoalbum med Lokal Eksport & AI-studio:** Lagre høyoppløselige bilder direkte i brukerens `Bilder/BilDex`-mappe med valgfritt vannmerke/EXIF-ramme og AI-studiogenerering.
5. **Milepæl 5 – Utvidet innhold og Steam/Desktop-polering:** Legge til Rudskogen banedag, flere nordiske biler, achievements og kontrollerstøtte (gamepad).