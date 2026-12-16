import React, { useEffect, useRef } from 'react';
import { SceneManager } from '../engine/SceneManager';
import { useGameStore } from '../store/gameStore';
import { AlbumModal } from './AlbumModal';
import { DexModal } from './DexModal';
import { HudOverlay } from './HudOverlay';
import { SettingsModal } from './SettingsModal';
import { ShopModal } from './ShopModal';

export const App: React.FC = () => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SceneManager | null>(null);

  const hydrated = useGameStore((s) => s.hydrated);
  const save = useGameStore((s) => s.save);
  const activeModal = useGameStore((s) => s.activeModal);
  const carMeetSecondsLeft = useGameStore((s) => s.carMeetSecondsLeft);
  const toasts = useGameStore((s) => s.toasts);
  const hydrate = useGameStore((s) => s.hydrate);
  const tickTimers = useGameStore((s) => s.tickTimers);

  // Hydrate persistent savegame on startup
  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // 1-second timer for Biltreff-rykte consumable
  useEffect(() => {
    const id = setInterval(() => tickTimers(), 1000);
    return () => clearInterval(id);
  }, [tickTimers]);

  // Mount imperative Three.js SceneManager once
  useEffect(() => {
    if (!hydrated || !canvasHostRef.current) return;

    const manager = new SceneManager(canvasHostRef.current, {
      onHudTelemetry: (telemetry) => useGameStore.getState().setHudTelemetry(telemetry),
      onCapture: (payload) => {
        const res = useGameStore.getState().handleCapture(payload);
        if (res.isNewDiscovery) {
          manager.audio.playDiscoveryFanfare();
        }
      },
      onEmptyShutter: () => useGameStore.getState().handleEmptyShutter(),
      onRadarAlert: (car) => useGameStore.getState().triggerRadarAlert(car)
    });
    engineRef.current = manager;

    return () => {
      manager.dispose();
      engineRef.current = null;
    };
  }, [hydrated]);

  // Sync game state changes into imperative Three.js engine
  useEffect(() => {
    engineRef.current?.syncState({
      locationId: save.currentLocationId,
      weatherId: save.currentWeatherId,
      upgrades: save.upgrades,
      carMeetBoostActive: carMeetSecondsLeft > 0,
      inputPaused: activeModal !== 'none',
      aimAssistEnabled: save.settings.aimAssist,
      masterVolume: save.settings.masterVolume,
      muted: save.settings.muted
    });
  }, [
    hydrated,
    save.currentLocationId,
    save.currentWeatherId,
    save.upgrades,
    save.settings.aimAssist,
    save.settings.masterVolume,
    save.settings.muted,
    carMeetSecondsLeft,
    activeModal
  ]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      const store = useGameStore.getState();

      if (e.key === 'Escape') {
        store.setActiveModal('none');
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        store.setActiveModal(store.activeModal === 'dex' ? 'none' : 'dex');
        return;
      }
      if (e.key === 'b' || e.key === 'B') {
        store.setActiveModal(store.activeModal === 'shop' ? 'none' : 'shop');
        return;
      }
      if (e.key === 'g' || e.key === 'G') {
        store.setActiveModal(store.activeModal === 'album' ? 'none' : 'album');
        return;
      }
      if (e.key === 'h' || e.key === 'H' || e.key === '?') {
        store.setActiveModal(store.activeModal === 'settings' ? 'none' : 'settings');
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        store.toggleMute();
        return;
      }
      if (store.activeModal !== 'none') return;

      if (e.key === '1') store.setWeather('daylight');
      else if (e.key === '2') store.setWeather('golden_hour');
      else if (e.key === '3') store.setWeather('rain');
      else if (e.key === '4') store.setWeather('night');
      else if (e.key === '5') store.selectOrUnlockLocation('bygdevei');
      else if (e.key === '6') store.selectOrUnlockLocation('oslo_sentrum');
      else if (e.key === '7') store.selectOrUnlockLocation('e6_motorvei');
      else if (e.key === '8') store.selectOrUnlockLocation('trollstigen');
      else if (e.key === '9') store.selectOrUnlockLocation('rudskogen');
      else if (e.key === 'z' || e.key === 'Z') engineRef.current?.toggleZoomPreset();
      else if (e.key === 'l' || e.key === 'L') engineRef.current?.togglePointerLock();
      else if (e.key === 't' || e.key === 'T') store.toggleAimAssist();
      else if ((e.key === 'f' || e.key === 'F') && store.lastCapture) {
        void store.exportPhotoToDisk(store.lastCapture.photo.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleToggleFullscreen = () => {
    if (window.roadSpotter) {
      void window.roadSpotter.toggleFullscreen();
    } else if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  return (
    <div className="relative w-screen h-screen bg-[#090d14] overflow-hidden">
      {/* Imperative Three.js 3D Viewport */}
      <div ref={canvasHostRef} className="w-full h-full cursor-crosshair" />

      {/* Mirrorless Viewfinder HUD */}
      {hydrated && (
        <HudOverlay
          onToggleFullscreen={handleToggleFullscreen}
          onTogglePointerLock={() => engineRef.current?.togglePointerLock()}
        />
      )}

      {/* Modals */}
      {activeModal === 'dex' && <DexModal />}
      {activeModal === 'album' && <AlbumModal />}
      {activeModal === 'shop' && <ShopModal />}
      {activeModal === 'settings' && <SettingsModal />}

      {/* Floating Notification Toasts */}
      <div className="fixed top-24 right-8 z-40 flex flex-col gap-2 w-80 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-xl px-4 py-2.5 border backdrop-blur-md shadow-xl text-xs ${
              t.tone === 'legendary'
                ? 'bg-amber-950/90 border-amber-400 text-amber-100'
                : t.tone === 'success'
                  ? 'bg-emerald-950/90 border-emerald-400/70 text-emerald-100'
                  : t.tone === 'warning'
                    ? 'bg-rose-950/90 border-rose-400/70 text-rose-100'
                    : 'bg-slate-900/90 border-slate-600 text-slate-100'
            }`}
          >
            <div className="font-bold">{t.title}</div>
            {t.detail && <div className="opacity-85 mt-0.5">{t.detail}</div>}
          </div>
        ))}
      </div>
    </div>
  );
};
