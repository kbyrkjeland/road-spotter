# Changelog

All notable changes to **Road Spotter (BilDex 3D – CarSpotter)** are documented here.

## [1.0.1] — 2026-12-16

### Added
- **Auto-Telephoto Car Framing (`src/core/photoFraming.ts`, `SceneManager.ts`):** New captured photos automatically render a crisp 960×600 telephoto close-up framed around the spotted car (~60% frame width) before seamlessly restoring the player's viewfinder camera.
- **Direct Album → BilDex Navigation:** Clicking any album photo, car title, or the new **BilDex** button on album cards and HUD capture toasts jumps straight to that car's 3D turntable, specs, Norwegian trivia, and Nano Banana AI Studio panel in BilDex.

### Fixed
- **Album & BilDex Thumbnail Collapse:** Separated the flex scroll container (`flex-1 min-h-0 overflow-y-auto`) from the inner CSS grid and locked thumbnail aspect ratios (`shrink-0 aspect-[16/10]`) so large 48-photo albums scroll smoothly without squishing cards.

### Linux Installation (`v1.0.1`)
- **Ubuntu / Debian (`.deb`):**
  ```bash
  sudo apt install ./dist/road-spotter_1.0.1_amd64.deb
  ```
- **Portable AppImage:**
  ```bash
  "./dist/Road Spotter-1.0.1.AppImage" --no-sandbox
  ```

---

## [1.0.0] — 2026-12-15

First complete Linux Desktop release of **Road Spotter (BilDex 3D – CarSpotter)**.

### Highlights
- **3D Mirrorless Camera Engine (Three.js + Post-Processing):**
  - Smooth yaw/pitch panning, optical telezoom (`24mm`–`200mm`), hold-to-track **Panoreringsfokus** (`0% → 100%`) with motion-blur speedlines, ACES Filmic tone mapping, and `UnrealBloomPass`.
  - Full **keyboard controls** (`WASD` / Arrow keys + `Shift` fast pan, `Space` / `Enter` focus & shoot, `Q`/`E` & `+`/`-` zoom, `C` center), **mouse** (free cursor + optional Pointer Lock `L`), and **Gamepad** support.
  - Built-in **Aim Assist (AF-C følgefokus)** toggleable with `T` or in Settings.
- **36-Car BilDex & Hybrid 3D Fleet:**
  - All 36 iconic cars across 5 rarities (*Vanlig, Uvanlig, Sjelden, Episk, Legendarisk*) and 8 categories, including 6 Norwegian icons (*Volvo 240 GL, Think City, Kewet Buddy, Volvo V70 R, Petter Solbergs Subaru Impreza WRC, Troll Sportcoupé*).
  - Stylized multi-part procedural 3D meshes with liveries, spinning wheels, suspension bounce, night headlights & underglow, plus drop-in `.glb` model support (`public/models/`).
  - Holographic animated BilDex cards (Blue/Purple/Gold), interactive **3D turntable inspector**, and **«Nano Banana AI-foto»** (cloud Gemini API + built-in offline 3D Studio magazine render fallback).
- **5 Norwegian Locations & 4 Atmospheric Modes:**
  - *Bygdevei, Oslo Sentrum, E6 Motorvei, Trollstigen,* and *Rudskogen / Gatebil*.
  - Live weather switching (`1`–`4`): *Dagslys (1.0x), Golden Hour (1.25x), Regnvær (1.35x, wet reflective asphalt + rain + rally boost),* and *Natt (1.5x, stars + volumetric headlights + neon underglow)*.
- **Spatial Doppler Web Audio:**
  - 6 procedural engine profiles with real-time velocity Doppler pitch shift and stereo panning, shutter/focus/radar/fanfare SFX, and weather ambience.
- **Progression, Local Saves & Album Export:**
  - Exact EXIF & SP scoring formula, 3-point raycast occlusion against oncoming vans/buses/trucks, 4 upgrade tracks + *Biltreff-rykte* consumable, 3-slot auto-rotating Bounties, 9 Achievements.
  - Atomic `savegame.json` persistence, EXIF-watermarked PNG export to `<Pictures>/BilDex/`, and a dedicated **Innstillinger & Kontroller** menu (`H` / `?`).

### Linux Installation
- **Ubuntu / Debian (`.deb`):**
  ```bash
  sudo apt install ./dist/road-spotter_1.0.0_amd64.deb
  ```
- **Portable AppImage:**
  ```bash
  chmod +x ./dist/Road\ Spotter-1.0.0.AppImage
  ./dist/Road\ Spotter-1.0.0.AppImage --no-sandbox
  ```
  *(Note: On Ubuntu 24.04+/26.10 with AppArmor userns restrictions, pass `--no-sandbox` when running the AppImage directly, or install the `.deb` package.)*
