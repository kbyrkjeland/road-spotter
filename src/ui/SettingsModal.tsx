import React from 'react';
import { Crosshair, Gamepad2, Keyboard, Mouse, Sliders, Volume2, VolumeX, X } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

interface KeyRow {
  keys: string[];
  action: string;
}

const CAMERA_KEYS: KeyRow[] = [
  { keys: ['← ↑ ↓ →', 'W A S D'], action: 'Sikt og panorer kameraet jevnt langs veien' },
  { keys: ['Shift'], action: 'Raskere panorering (nyttig på E6 Motorvei og Rudskogen)' },
  {
    keys: ['Hold Space', 'Enter'],
    action: 'Lås fokus og lad opp Panoreringsfokus (0–100%), slipp for å ta bilde'
  },
  { keys: ['Q / E', '- / +'], action: 'Trinnløs optisk telezoom ut / inn' },
  { keys: ['Z'], action: 'Veksle raskt mellom vidvinkel (24mm) og maks telezoom' },
  { keys: ['C'], action: 'Sentrer kameraet mot midten av veien' },
  { keys: ['T'], action: 'Skru Aim Assist (AF-C følgefokus) av eller på' }
];

const WORLD_KEYS: KeyRow[] = [
  { keys: ['1', '2', '3', '4'], action: 'Bytt vær: Dagslys, Golden Hour, Regnvær, Natt' },
  { keys: ['5', '6', '7', '8', '9'], action: 'Bytt eller lås opp spotter-sted (Bygdevei → Rudskogen)' },
  { keys: ['F'], action: 'Hurtiglagre siste bilde som PNG i Bilder/BilDex' }
];

const MENU_KEYS: KeyRow[] = [
  { keys: ['Tab'], action: 'Åpne / lukk BilDex (36 biler, 3D-inspeksjon & AI-foto)' },
  { keys: ['G'], action: 'Åpne / lukk Fotoalbum' },
  { keys: ['B'], action: 'Åpne / lukk Kamerabutikk, veier & prestasjoner' },
  { keys: ['H', '?'], action: 'Åpne / lukk denne Innstillinger-menyen' },
  { keys: ['M'], action: 'Skru motor- og miljølyd av / på' },
  { keys: ['L'], action: 'Veksle mellom Fri mus og Låst mus (Pointer Lock)' },
  { keys: ['F11'], action: 'Fullskjerm av / på' },
  { keys: ['Esc'], action: 'Lukk aktiv meny' }
];

const KeyBindingList: React.FC<{ title: string; rows: KeyRow[] }> = ({ title, rows }) => (
  <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-2.5">
    <h3 className="text-xs font-mono uppercase tracking-wider text-sky-300 font-bold">{title}</h3>
    <div className="divide-y divide-slate-800/80">
      {rows.map((row) => (
        <div
          key={row.action}
          className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-4 text-xs"
        >
          <span className="text-slate-300">{row.action}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            {row.keys.map((k) => (
              <kbd
                key={k}
                className="px-2 py-0.5 rounded-md bg-slate-950 border border-slate-700 font-mono text-[11px] font-semibold text-amber-200 shadow-sm"
              >
                {k}
              </kbd>
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const SettingsModal: React.FC = () => {
  const {
    save,
    setActiveModal,
    toggleAimAssist,
    toggleMute,
    setMasterVolume,
    setWatermarkOnExport
  } = useGameStore();

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-6">
      <div className="w-full max-w-4xl h-[84vh] bg-slate-950 border border-slate-700/80 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-xl font-bold text-white">Innstillinger & Kontroller</h2>
              <p className="text-xs text-slate-400">
                Tilpass kameraassistanse, lyd, eksport og se alle tastaturkontroller.
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveModal('none')}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Gameplay & Audio Settings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Aim Assist Toggle */}
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-bold text-sm text-white">
                  <Crosshair className="w-4 h-4 text-emerald-400" />
                  Aim Assist (AF-C)
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Utvider søkerområdet og følger biler mykt mens du lader panoreringsfokus.
                </p>
              </div>
              <button
                onClick={toggleAimAssist}
                className={`w-full py-2 rounded-lg text-xs font-mono font-bold cursor-pointer transition border ${
                  save.settings.aimAssist
                    ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-200'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {save.settings.aimAssist ? 'AF-C AKTIVERT (PÅ)' : 'AF-C DEAKTIVERT (AV)'}
              </button>
            </div>

            {/* Audio Volume & Mute */}
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between font-bold text-sm text-white">
                  <span className="flex items-center gap-2">
                    {save.settings.muted ? (
                      <VolumeX className="w-4 h-4 text-rose-400" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-sky-400" />
                    )}
                    Lyd & Doppler
                  </span>
                  <span className="font-mono text-xs text-slate-300">
                    {save.settings.muted ? 'AV' : `${Math.round(save.settings.masterVolume * 100)}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={save.settings.muted ? 0 : Math.round(save.settings.masterVolume * 100)}
                  onChange={(e) => setMasterVolume(Number(e.target.value) / 100)}
                  className="w-full mt-3 accent-sky-400 cursor-pointer"
                />
              </div>
              <button
                onClick={toggleMute}
                className="w-full py-2 rounded-lg text-xs font-mono font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                {save.settings.muted ? 'Skru på lyd (M)' : 'Demp lyd (M)'}
              </button>
            </div>

            {/* Watermark on Export */}
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="font-bold text-sm text-white">EXIF-vannmerke</div>
                <p className="text-xs text-slate-400 mt-1">
                  Legger på brennvidde, lukkertid, ISO og sted når du eksporterer PNG til Bilder/BilDex.
                </p>
              </div>
              <button
                onClick={() => setWatermarkOnExport(!save.settings.watermarkOnExport)}
                className={`w-full py-2 rounded-lg text-xs font-mono font-bold cursor-pointer transition border ${
                  save.settings.watermarkOnExport
                    ? 'bg-sky-500/25 border-sky-400/70 text-sky-200'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {save.settings.watermarkOnExport ? 'VANNMERKE PÅ' : 'VANNMERKE AV'}
              </button>
            </div>
          </div>

          {/* Keyboard Controls Documentation */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Keyboard className="w-4 h-4 text-amber-400" />
              Tastaturkontroller
            </div>

            <KeyBindingList title="Kamera, Sikte & Fotografering" rows={CAMERA_KEYS} />
            <KeyBindingList title="Vær, Spotter-steder & Eksport" rows={WORLD_KEYS} />
            <KeyBindingList title="Menyer & System" rows={MENU_KEYS} />
          </div>

          {/* Mouse & Gamepad Quick Reference */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 text-xs text-slate-300 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-white text-sm mb-1">
                <Mouse className="w-4 h-4 text-sky-400" />
                Mus
              </div>
              <p>• Beveg musen for å panorere (trykk <kbd className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 font-mono text-amber-200">L</kbd> for låst mus).</p>
              <p>• Hold venstre museknapp for panoreringsfokus, slipp for å ta bilde.</p>
              <p>• Musehjul for trinnløs zoom, høyreklikk for hurtigzoom.</p>
            </div>

            <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 text-xs text-slate-300 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-white text-sm mb-1">
                <Gamepad2 className="w-4 h-4 text-emerald-400" />
                Kontroller (Gamepad)
              </div>
              <p>• Venstre eller høyre spak for jevn kamerapanorering.</p>
              <p>• Hold <strong className="text-white">A / X</strong> for panoreringsfokus, slipp for å ta bilde.</p>
              <p>• <strong className="text-white">L2 / R2</strong> eller skulderknapper for optisk telezoom.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
