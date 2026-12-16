import React from 'react';
import {
  BookOpen,
  Camera,
  CloudRain,
  Crosshair,
  Download,
  Flame,
  Gamepad2,
  Images,
  Lock,
  Maximize2,
  Moon,
  Radar,
  Settings,
  ShoppingBag,
  Sparkles,
  Sun,
  Sunrise,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { CARS, RARITY_META } from '../data/cars';
import { LOCATIONS } from '../data/locations';
import { WEATHERS } from '../data/weather';
import { useGameStore } from '../store/gameStore';
import type { WeatherId } from '../types/game';

interface HudOverlayProps {
  onToggleFullscreen: () => void;
  onTogglePointerLock: () => void;
}

const WEATHER_ICONS: Record<WeatherId, React.ReactNode> = {
  daylight: <Sun className="w-3.5 h-3.5" />,
  golden_hour: <Sunrise className="w-3.5 h-3.5" />,
  rain: <CloudRain className="w-3.5 h-3.5" />,
  night: <Moon className="w-3.5 h-3.5" />
};

export const HudOverlay: React.FC<HudOverlayProps> = ({
  onToggleFullscreen,
  onTogglePointerLock
}) => {
  const {
    save,
    hud,
    shutterFlashKey,
    lastCapture,
    radarAlertCar,
    carMeetSecondsLeft,
    activeModal,
    setActiveModal,
    openCarInDex,
    setWeather,
    selectOrUnlockLocation,
    toggleMute,
    toggleAimAssist,
    dismissLastCapture,
    exportPhotoToDisk
  } = useGameStore();

  const focusColor =
    hud.focusPercent >= 85
      ? '#facc15'
      : hud.focusPercent >= 50
        ? '#22c55e'
        : hud.lockedCar
          ? '#38bdf8'
          : '#94a3b8';

  const reticleScreenX = hud.targetNdc ? ((hud.targetNdc.x + 1) / 2) * 100 : 50;
  const reticleScreenY = hud.targetNdc ? ((1 - hud.targetNdc.y) / 2) * 100 : 50;

  return (
    <div className="fixed inset-0 pointer-events-none select-none z-10 overflow-hidden">
      {/* Panning Motion-Blur Speedlines Edge Effect */}
      {hud.motionBlurIntensity > 0.15 && activeModal === 'none' && (
        <div
          className="absolute inset-0 speed-lines transition-opacity duration-100"
          style={{
            opacity: Math.min(0.65, hud.motionBlurIntensity * 0.65),
            maskImage: 'radial-gradient(circle at center, transparent 42%, black 92%)'
          }}
        />
      )}

      {/* Shutter Flash */}
      {shutterFlashKey > 0 && (
        <div
          key={shutterFlashKey}
          className="absolute inset-0 bg-white animate-shutter-flash"
        />
      )}

      {/* Mirrorless Viewfinder Frame Corners */}
      <div className="absolute inset-4 border border-white/10 rounded-lg" />
      <div className="absolute top-6 left-6 w-6 h-6 border-t-2 border-l-2 border-white/40" />
      <div className="absolute top-6 right-6 w-6 h-6 border-t-2 border-r-2 border-white/40" />
      <div className="absolute bottom-6 left-6 w-6 h-6 border-b-2 border-l-2 border-white/40" />
      <div className="absolute bottom-6 right-6 w-6 h-6 border-b-2 border-r-2 border-white/40" />

      {/* Center Reticle + Panning Focus Gauge */}
      {activeModal === 'none' && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="relative w-32 h-24 transition-transform duration-75"
            style={{
              transform: hud.isTracking ? 'scale(0.92)' : 'scale(1)'
            }}
          >
            {/* AF Corner Brackets */}
            <div
              className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2"
              style={{ borderColor: focusColor }}
            />
            <div
              className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2"
              style={{ borderColor: focusColor }}
            />
            <div
              className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2"
              style={{ borderColor: focusColor }}
            />
            <div
              className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2"
              style={{ borderColor: focusColor }}
            />
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: focusColor }}
            />

            {hud.aimAssistActive && (
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/70 text-[10px] font-mono font-bold text-emerald-200 tracking-wider whitespace-nowrap">
                AF-C LÅST
              </div>
            )}

            {/* Panning Focus Charge Meter */}
            {(hud.isTracking || hud.focusPercent > 0) && (
              <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-40 flex flex-col items-center gap-1">
                <div className="w-full h-1.5 bg-slate-900/80 rounded-full overflow-hidden border border-white/15">
                  <div
                    className="h-full transition-all duration-75"
                    style={{
                      width: `${hud.focusPercent}%`,
                      backgroundColor: focusColor
                    }}
                  />
                </div>
                <span className="text-[11px] font-mono font-semibold tracking-wider text-white drop-shadow">
                  PANORERING {hud.focusPercent}%
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dynamic Target Lock Marker */}
      {activeModal === 'none' && hud.lockedCar && hud.targetNdc && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-75"
          style={{ left: `${reticleScreenX}%`, top: `${reticleScreenY}%` }}
        >
          <div
            className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold whitespace-nowrap shadow-lg border ${
              hud.targetOccludedPreview
                ? 'bg-red-950/90 border-red-400 text-red-200'
                : 'bg-slate-950/85 border-sky-400/70 text-sky-100'
            }`}
          >
            {hud.targetOccludedPreview ? 'BLOKKERT SIKT!' : hud.lockedCar.name}
          </div>
        </div>
      )}

      {/* Top Bar: Brand, SP/Combo, Locations, Actions */}
      <div className="absolute top-6 left-8 right-8 flex items-start justify-between gap-4">
        {/* Left: SP, Combo, BilDex count & Location switcher */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-xl px-4 py-2 pointer-events-auto">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-amber-400" />
              <span className="font-bold tracking-tight text-sm">BilDex 3D</span>
            </div>
            <div className="h-4 w-px bg-white/15" />
            <span className="font-mono text-sm font-bold text-amber-300">
              {save.sp.toLocaleString('nb-NO')} SP
            </span>
            <div className="h-4 w-px bg-white/15" />
            <span className="font-mono text-xs text-sky-300">
              BilDex {save.discoveredIds.length}/{CARS.length}
            </span>
            {save.combo > 0 && (
              <>
                <div className="h-4 w-px bg-white/15" />
                <span className="flex items-center gap-1 font-mono text-xs font-bold text-orange-400">
                  <Flame className="w-3.5 h-3.5" />
                  {save.combo}x
                </span>
              </>
            )}
            {carMeetSecondsLeft > 0 && (
              <span className="flex items-center gap-1 bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-mono px-2 py-0.5 rounded-full">
                <Sparkles className="w-3 h-3" /> Biltreff {carMeetSecondsLeft}s
              </span>
            )}
          </div>

          {/* Location Switcher Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
            {LOCATIONS.map((loc) => {
              const unlocked = save.unlockedLocations.includes(loc.id);
              const active = save.currentLocationId === loc.id;
              return (
                <button
                  key={loc.id}
                  onClick={() => selectOrUnlockLocation(loc.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                    active
                      ? 'bg-sky-500/30 border-sky-400 text-white'
                      : unlocked
                        ? 'bg-slate-950/65 border-white/10 text-slate-300 hover:bg-slate-900/85'
                        : 'bg-slate-950/55 border-amber-500/30 text-amber-300/90 hover:bg-amber-950/40'
                  }`}
                >
                  {!unlocked && <Lock className="w-3 h-3" />}
                  <span>{loc.name}</span>
                  {!unlocked && <span className="font-mono text-[10px] opacity-80">{loc.unlockCostSp} SP</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Weather Switcher + Modals + System buttons */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5 bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-xl p-1.5 pointer-events-auto">
            <button
              onClick={() => setActiveModal('dex')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs font-semibold cursor-pointer transition"
              title="Åpne BilDex (Tab)"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              BilDex
            </button>
            <button
              onClick={() => setActiveModal('album')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs font-semibold cursor-pointer transition"
              title="Åpne Fotoalbum (G)"
            >
              <Images className="w-3.5 h-3.5 text-emerald-400" />
              Album ({save.photos.length})
            </button>
            <button
              onClick={() => setActiveModal('shop')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs font-semibold cursor-pointer transition"
              title="Åpne Utstyrsbutikk (B)"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
              Butikk
            </button>
            <button
              onClick={() => setActiveModal('settings')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs font-semibold cursor-pointer transition"
              title="Innstillinger & Tastaturkontroller (H)"
            >
              <Settings className="w-3.5 h-3.5 text-slate-300" />
              Innstillinger
            </button>
            <div className="h-5 w-px bg-white/15 mx-0.5" />
            <button
              onClick={toggleMute}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
              title="Lyd av/på (M)"
            >
              {save.settings.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={toggleAimAssist}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono cursor-pointer transition ${
                save.settings.aimAssist
                  ? 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-200'
                  : 'hover:bg-slate-800 text-slate-400 border border-transparent'
              }`}
              title="Aim Assist / AF-C følgefokus av/på (T)"
            >
              <Crosshair className="w-3.5 h-3.5" />
              AF-C {save.settings.aimAssist ? 'PÅ' : 'AV'}
            </button>
            <button
              onClick={onTogglePointerLock}
              className={`px-2 py-1 rounded-lg text-[11px] font-mono cursor-pointer ${
                hud.pointerLocked ? 'bg-sky-500/30 text-sky-200' : 'hover:bg-slate-800 text-slate-300'
              }`}
              title="Veksle musefangst (L)"
            >
              {hud.pointerLocked ? 'LÅST' : 'FRI MUS'}
            </button>
            <button
              onClick={onToggleFullscreen}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
              title="Fullskjerm (F11)"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          {/* Weather Selector (1-4) */}
          <div className="flex items-center gap-1 bg-slate-950/70 backdrop-blur-md border border-white/10 rounded-xl p-1 pointer-events-auto">
            {WEATHERS.map((w) => {
              const active = save.currentWeatherId === w.id;
              return (
                <button
                  key={w.id}
                  onClick={() => setWeather(w.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs transition cursor-pointer ${
                    active
                      ? 'bg-amber-500/25 border border-amber-400/70 text-amber-100'
                      : 'text-slate-300 hover:bg-slate-800/80 border border-transparent'
                  }`}
                >
                  {WEATHER_ICONS[w.id]}
                  <span>{w.name}</span>
                  <span className="font-mono text-[10px] opacity-75">{w.spMultiplier}x</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Trafikkradar Pro Early Warning Banner */}
      {radarAlertCar && (
        <div className="absolute top-28 left-1/2 -translate-x-1/2 bg-amber-950/90 border border-amber-400/80 rounded-xl px-4 py-2 flex items-center gap-2.5 shadow-2xl animate-pulse">
          <Radar className="w-5 h-5 text-amber-400" />
          <div className="text-xs">
            <div className="font-mono font-bold text-amber-300 tracking-wider">
              TRAFIKKRADAR PRO • {RARITY_META[radarAlertCar.rarity].label.toUpperCase()} NÆRMER SEG!
            </div>
            <div className="text-white font-semibold">{radarAlertCar.name}</div>
          </div>
        </div>
      )}

      {/* Left Bottom: 3 Active Bounties (Spotter-oppdrag) */}
      <div className="absolute bottom-14 left-8 w-72 flex flex-col gap-1.5">
        <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 px-1">
          Spotter-oppdrag
        </div>
        {save.activeBounties.map((b) => (
          <div
            key={b.id}
            className="bg-slate-950/70 backdrop-blur-md border border-white/10 rounded-lg px-3 py-2 text-xs"
          >
            <div className="flex items-center justify-between font-semibold text-slate-100">
              <span>{b.title}</span>
              <span className="font-mono text-[11px] text-amber-300">+{b.rewardSp} SP</span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">{b.description}</div>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all"
                  style={{ width: `${Math.min(100, (b.progress / b.targetCount) * 100)}%` }}
                />
              </div>
              <span className="font-mono text-[10px] text-slate-300">
                {b.progress}/{b.targetCount}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Right Bottom: Latest Capture Photo Card Toast */}
      {lastCapture && activeModal === 'none' && (
        <div className="absolute bottom-14 right-8 w-80 bg-slate-950/90 backdrop-blur-md border border-white/20 rounded-xl overflow-hidden shadow-2xl pointer-events-auto">
          <div className="relative h-36 bg-slate-900">
            <img
              src={lastCapture.photo.imageDataUrl}
              alt={lastCapture.photo.carName}
              className="w-full h-full object-cover"
            />
            <button
              onClick={dismissLastCapture}
              className="absolute top-2 right-2 p-1 rounded-full bg-black/60 hover:bg-black text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <span
              className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase text-white shadow"
              style={{ backgroundColor: RARITY_META[lastCapture.photo.rarity].color }}
            >
              {RARITY_META[lastCapture.photo.rarity].label}
            </span>
          </div>
          <div className="p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-white truncate">
                {lastCapture.photo.carName}
              </span>
              <span className="font-mono text-sm font-bold text-amber-300">
                +{lastCapture.photo.spEarned} SP
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>
                Fokus {lastCapture.photo.focusPercent}% ({lastCapture.breakdown.focusMultiplier}x)
              </span>
              <span>
                {lastCapture.photo.exif.focalLengthMm}mm • {lastCapture.photo.exif.shutterSpeed}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <button
                onClick={() => openCarInDex(lastCapture.photo.carId)}
                className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-semibold cursor-pointer transition"
                title="Åpne bilmodell og fakta i BilDex"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                BilDex
              </button>
              <button
                onClick={() => void exportPhotoToDisk(lastCapture.photo.id)}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 text-xs font-semibold cursor-pointer transition"
              >
                <Download className="w-3.5 h-3.5" />
                Lagre PNG
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Camera EXIF Telemetry Strip */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-slate-950/75 backdrop-blur-md border border-white/10 rounded-full px-5 py-1.5 text-[11px] font-mono text-slate-300 whitespace-nowrap">
        <span className="text-sky-300 font-bold">{hud.focalLengthMm}mm ({hud.zoomFactor.toFixed(1)}x)</span>
        <span>•</span>
        <span>Piltaster/WASD: Sikt (+Shift rask)</span>
        <span>•</span>
        <span>Hold Space: Panorer &amp; Skyt</span>
        <span>•</span>
        <span>Q/E eller Z: Zoom</span>
        <span>•</span>
        <span>C: Sentrer</span>
        <span>•</span>
        <span className="text-slate-400">{hud.fps} FPS</span>
        {hud.gamepadConnected && (
          <>
            <span>•</span>
            <span className="flex items-center gap-1 text-emerald-300">
              <Gamepad2 className="w-3.5 h-3.5" /> Gamepad
            </span>
          </>
        )}
      </div>
    </div>
  );
};
