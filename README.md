# Road Spotter (BilDex 3D – CarSpotter)

A *Pokémon Snap*-inspired 3D car-spotting game for the Linux desktop. Stand along iconic Norwegian and Nordic roads, track passing cars through a mirrorless camera viewfinder, build a 36-car holographic **BilDex**, upgrade camera gear, and export EXIF-watermarked photos locally.

## Features

- **Mirrorless 3D Camera Engine (Three.js + Post-Processing):**
  - Smooth yaw/pitch aiming, optical telezoom (`24mm`–`200mm`), hold-to-track **Panoreringsfokus** (`0% → 100%`), ACES Filmic tone mapping, and `UnrealBloomPass`.
  - Automatic 960×600 telephoto hero framing on captured photos and 3-point 3D raycast occlusion detection against oncoming heavy traffic.
  - Full **Keyboard**, **Mouse** (free cursor + optional Pointer Lock), **Aim Assist (AF-C)**, and **Gamepad** support.
- **36-Car Holographic BilDex:**
  - 36 cars across 5 rarities (*Vanlig, Uvanlig, Sjelden, Episk, Legendarisk*) and 8 categories, including 6 Norwegian icons (*Volvo 240 GL, Think City, Kewet Buddy, Volvo V70 R, Petter Solbergs Subaru Impreza WRC, Troll Sportcoupé*).
  - Stylized procedural multi-part 3D cars with optional `.glb` drop-in model support (`public/models/`).
  - Interactive **3D turntable inspector**, direct Album → BilDex links, and **Nano Banana AI-foto** (cloud Gemini API via `GEMINI_API_KEY` or built-in offline 3D Studio renderer).
- **5 Norwegian Locations & 4 Weather Modes:**
  - *Bygdevei, Oslo Sentrum, E6 Motorvei, Trollstigen,* and *Rudskogen / Gatebil*.
  - Live atmospheric modes: *Dagslys (`1.0x`), Golden Hour (`1.25x`), Regnvær (`1.35x`, wet reflective asphalt + rain + rally boost),* and *Natt (`1.5x`, stars + volumetric headlights + neon underglow)*.
- **Spatial Doppler Web Audio:**
  - 6 procedural engine synth profiles with velocity-driven Doppler pitch shifting and stereo panning, camera SFX, and weather ambience.
- **Progression & Local Persistence:**
  - 4 camera gear upgrade tracks, *Biltreff-rykte* 30s exotic boost, 3-slot auto-rotating Bounties, 9 Achievements, atomic `savegame.json` persistence, and PNG export to `~/Pictures/BilDex` (`~/Bilder/BilDex`).

## Install on Linux

Download the latest release from [GitHub Releases](https://github.com/kbyrkjeland/road-spotter/releases):

```bash
# Ubuntu / Debian (.deb)
sudo apt install ./road-spotter_1.0.1_amd64.deb

# Or run the portable AppImage
chmod +x "./Road Spotter-1.0.1.AppImage"
"./Road Spotter-1.0.1.AppImage" --no-sandbox
```

## Controls

| Action | Keyboard | Mouse / Gamepad |
| :--- | :--- | :--- |
| Pan camera | `Arrow Keys` or `W A S D` (`Shift` = fast) | Move mouse / Stick |
| Lock focus & shoot | Hold `Space` or `Enter`, release to shoot | Hold Left-Click / `A` |
| Optical zoom | `Q` / `E`, `-` / `+`, or `Z` toggle | Scroll wheel / Right-Click / `L2`/`R2` |
| Center camera | `C` | — |
| Aim Assist (AF-C) | `T` | HUD toggle |
| Weather / Locations | `1`–`4` (weather) / `5`–`9` (roads) | HUD pills |
| Menus | `Tab` BilDex • `G` Album • `B` Shop • `H` Settings | HUD buttons |
| System | `F` Export photo • `M` Mute • `L` Pointer Lock • `F11` Fullscreen | HUD buttons |

## Development

Built with Electron, `electron-vite`, TypeScript, React, Tailwind CSS, Three.js, Zustand, and Vitest.

```bash
npm install
npm run dev          # Launch Linux desktop app (Electron + Vite HMR)
npm run dev:web      # Browser-only renderer preview
npm run typecheck    # Strict TypeScript check
npm test             # Run Vitest unit test suite
npm run smoke        # Build and run automated Electron smoke test
npm run dist:linux   # Build .deb and .AppImage packages into dist/
```

## License

Licensed under the [MIT License](LICENSE).

*Disclaimer: All vehicle names, model designations, and brand references are trademarks of their respective owners and are used here strictly for non-commercial enthusiast and educational car-spotting enjoyment.*
