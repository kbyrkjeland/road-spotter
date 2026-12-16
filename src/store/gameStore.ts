import { create } from 'zustand';
import { evaluateAchievements } from '../core/achievements';
import { evaluateBountiesOnSpot } from '../core/bounties';
import { createDefaultSave, parseSaveGame } from '../core/saveSchema';
import { calculatePhotoScore, type PhotoScoreBreakdown } from '../core/scoring';
import { purchaseUpgrade } from '../core/upgrades';
import { LOCATION_BY_ID } from '../data/locations';
import { CAR_MEET_RUMOR_COST_SP, CAR_MEET_RUMOR_DURATION_SEC } from '../data/upgrades';
import { composeWatermarkedPhoto } from '../engine/PhotoCapture';
import type { HudTelemetry, ShutterCapturePayload } from '../engine/SceneManager';
import { renderOfflineStudioPhoto } from '../engine/StudioRenderer';
import type {
  CapturedPhoto,
  CarSpec,
  LocationId,
  SaveGame,
  UpgradeTrackId,
  WeatherId
} from '../types/game';

export type ModalId = 'none' | 'dex' | 'album' | 'shop' | 'settings';

export interface ToastMessage {
  id: string;
  tone: 'info' | 'success' | 'warning' | 'legendary';
  title: string;
  detail?: string;
}

export interface LastCaptureResult {
  photo: CapturedPhoto;
  breakdown: PhotoScoreBreakdown;
}

interface GameStoreState {
  hydrated: boolean;
  save: SaveGame;
  activeModal: ModalId;
  selectedDexCarId: string | null;
  hud: HudTelemetry;
  shutterFlashKey: number;
  lastCapture: LastCaptureResult | null;
  radarAlertCar: CarSpec | null;
  carMeetSecondsLeft: number;
  toasts: ToastMessage[];
  aiGeneratingCarId: string | null;

  hydrate: () => Promise<void>;
  setActiveModal: (modal: ModalId) => void;
  setSelectedDexCarId: (carId: string | null) => void;
  openCarInDex: (carId: string) => void;
  setHudTelemetry: (hud: HudTelemetry) => void;
  setWeather: (weather: WeatherId) => void;
  selectOrUnlockLocation: (locationId: LocationId) => void;
  buyUpgrade: (trackId: UpgradeTrackId) => void;
  activateCarMeetRumor: () => void;
  tickTimers: () => void;
  toggleMute: () => void;
  setMasterVolume: (volume: number) => void;
  toggleAimAssist: () => void;
  setWatermarkOnExport: (enabled: boolean) => void;
  handleCapture: (payload: ShutterCapturePayload) => { isNewDiscovery: boolean };
  handleEmptyShutter: () => void;
  triggerRadarAlert: (car: CarSpec) => void;
  dismissLastCapture: () => void;
  deletePhoto: (photoId: string) => void;
  exportPhotoToDisk: (photoId: string) => Promise<void>;
  generateAiStudioPhoto: (car: CarSpec) => Promise<void>;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
}

const LOCAL_STORAGE_KEY = 'road_spotter_save_v1';
let saveDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let toastSeq = 1;
let photoSeq = 1;

function schedulePersist(save: SaveGame): void {
  if (saveDebounceTimer) {
    clearTimeout(saveDebounceTimer);
  }
  saveDebounceTimer = setTimeout(() => {
    if (window.roadSpotter) {
      void window.roadSpotter.writeSave(save);
    } else {
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(save));
      } catch {
        // Ignore browser quota overflow in dev:web
      }
    }
  }, 350);
}

const DEFAULT_HUD: HudTelemetry = {
  zoomFactor: 1.0,
  focalLengthMm: 24,
  focusPercent: 0,
  isTracking: false,
  lockedCar: null,
  targetNdc: null,
  targetOccludedPreview: false,
  motionBlurIntensity: 0,
  shutterCooldownRatio: 0,
  pointerLocked: false,
  gamepadConnected: false,
  aimAssistActive: false,
  fps: 60
};

export const useGameStore = create<GameStoreState>((set, get) => ({
  hydrated: false,
  save: createDefaultSave(),
  activeModal: 'none',
  selectedDexCarId: null,
  hud: DEFAULT_HUD,
  shutterFlashKey: 0,
  lastCapture: null,
  radarAlertCar: null,
  carMeetSecondsLeft: 0,
  toasts: [],
  aiGeneratingCarId: null,

  hydrate: async () => {
    try {
      let loaded: SaveGame;
      if (window.roadSpotter) {
        loaded = parseSaveGame(await window.roadSpotter.loadSave());
      } else {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        loaded = raw ? parseSaveGame(JSON.parse(raw)) : createDefaultSave();
      }
      set({ save: loaded, hydrated: true });
    } catch {
      set({ save: createDefaultSave(), hydrated: true });
    }
  },

  setActiveModal: (modal) =>
    set((state) => ({
      activeModal: modal,
      selectedDexCarId: modal === 'dex' ? state.selectedDexCarId : null
    })),

  setSelectedDexCarId: (carId) => set({ selectedDexCarId: carId }),

  openCarInDex: (carId) => set({ activeModal: 'dex', selectedDexCarId: carId }),

  setHudTelemetry: (hud) => set({ hud }),

  setWeather: (weatherId) => {
    const nextSave: SaveGame = { ...get().save, currentWeatherId: weatherId };
    set({ save: nextSave });
    schedulePersist(nextSave);
  },

  selectOrUnlockLocation: (locationId) => {
    const { save, pushToast } = get();
    if (save.unlockedLocations.includes(locationId)) {
      const nextSave: SaveGame = { ...save, currentLocationId: locationId };
      set({ save: nextSave });
      schedulePersist(nextSave);
      return;
    }

    const spec = LOCATION_BY_ID[locationId];
    if (save.sp < spec.unlockCostSp) {
      pushToast({
        tone: 'warning',
        title: `Trenger ${spec.unlockCostSp} SP`,
        detail: `Du mangler ${spec.unlockCostSp - save.sp} SP for å låse opp ${spec.name}.`
      });
      return;
    }

    const nextSave: SaveGame = {
      ...save,
      sp: save.sp - spec.unlockCostSp,
      unlockedLocations: [...save.unlockedLocations, locationId],
      currentLocationId: locationId
    };
    set({ save: nextSave });
    schedulePersist(nextSave);
    pushToast({
      tone: 'success',
      title: `${spec.name} låst opp!`,
      detail: spec.subtitle
    });
  },

  buyUpgrade: (trackId) => {
    const { save, pushToast } = get();
    const res = purchaseUpgrade(save.sp, save.upgrades, trackId);
    if (!res.ok) {
      pushToast({
        tone: 'warning',
        title: 'Kan ikke oppgradere',
        detail: res.cost > 0 ? `Trenger ${res.cost} SP.` : 'Allerede på maks nivå!'
      });
      return;
    }

    const nextSave: SaveGame = {
      ...save,
      sp: res.sp,
      upgrades: res.upgrades
    };
    set({ save: nextSave });
    schedulePersist(nextSave);
    pushToast({
      tone: 'success',
      title: 'Utstyr oppgradert!',
      detail: `Brukte ${res.cost} SP.`
    });
  },

  activateCarMeetRumor: () => {
    const { save, carMeetSecondsLeft, pushToast } = get();
    if (carMeetSecondsLeft > 0) {
      pushToast({ tone: 'info', title: 'Biltreff-rykte er allerede aktivt!' });
      return;
    }
    if (save.sp < CAR_MEET_RUMOR_COST_SP) {
      pushToast({
        tone: 'warning',
        title: `Trenger ${CAR_MEET_RUMOR_COST_SP} SP`,
        detail: 'Samle litt mer SP først.'
      });
      return;
    }

    const nextSave: SaveGame = { ...save, sp: save.sp - CAR_MEET_RUMOR_COST_SP };
    set({ save: nextSave, carMeetSecondsLeft: CAR_MEET_RUMOR_DURATION_SEC });
    schedulePersist(nextSave);
    pushToast({
      tone: 'legendary',
      title: 'Biltreff-rykte aktivert (30s)!',
      detail: '3x sjanse for Sjeldne, Episke og Legendariske biler!'
    });
  },

  tickTimers: () => {
    const { carMeetSecondsLeft } = get();
    if (carMeetSecondsLeft > 0) {
      set({ carMeetSecondsLeft: Math.max(0, carMeetSecondsLeft - 1) });
    }
  },

  toggleMute: () => {
    const { save } = get();
    const nextSave: SaveGame = {
      ...save,
      settings: { ...save.settings, muted: !save.settings.muted }
    };
    set({ save: nextSave });
    schedulePersist(nextSave);
  },

  setMasterVolume: (volume) => {
    const { save } = get();
    const clamped = Math.max(0, Math.min(1, volume));
    const nextSave: SaveGame = {
      ...save,
      settings: { ...save.settings, masterVolume: clamped, muted: clamped === 0 }
    };
    set({ save: nextSave });
    schedulePersist(nextSave);
  },

  toggleAimAssist: () => {
    const { save, pushToast } = get();
    const nextEnabled = !save.settings.aimAssist;
    const nextSave: SaveGame = {
      ...save,
      settings: { ...save.settings, aimAssist: nextEnabled }
    };
    set({ save: nextSave });
    schedulePersist(nextSave);
    pushToast({
      tone: 'info',
      title: nextEnabled ? 'Aim Assist (AF-C) aktivert' : 'Aim Assist (AF-C) deaktivert',
      detail: nextEnabled
        ? 'Kameraet hjelper til med å følge biler i siktet.'
        : 'Ren manuell sikting og panorering.'
    });
  },

  setWatermarkOnExport: (enabled) => {
    const { save } = get();
    const nextSave: SaveGame = {
      ...save,
      settings: { ...save.settings, watermarkOnExport: enabled }
    };
    set({ save: nextSave });
    schedulePersist(nextSave);
  },

  handleCapture: (payload) => {
    const { save, pushToast } = get();
    const alreadyDiscovered = save.discoveredIds.includes(payload.car.id);

    const breakdown = calculatePhotoScore({
      car: payload.car,
      locationId: save.currentLocationId,
      weatherId: save.currentWeatherId,
      focusPercent: payload.focusPercent,
      zoomFactor: payload.zoomFactor,
      isOccluded: payload.isOccluded,
      alreadyDiscovered,
      currentCombo: save.combo,
      upgrades: save.upgrades
    });

    const nextDiscovered = breakdown.isNewDiscovery
      ? [...save.discoveredIds, payload.car.id]
      : save.discoveredIds;

    const bountyRes = evaluateBountiesOnSpot(save.activeBounties, {
      car: payload.car,
      focusPercent: payload.focusPercent,
      weatherId: save.currentWeatherId,
      locationId: save.currentLocationId,
      isOccluded: payload.isOccluded,
      nextCombo: breakdown.nextCombo
    });

    const achRes = evaluateAchievements({
      unlockedIds: save.unlockedAchievements,
      discoveredIds: nextDiscovered,
      car: payload.car,
      weatherId: save.currentWeatherId,
      focusPercent: payload.focusPercent,
      isOccluded: payload.isOccluded,
      nextCombo: breakdown.nextCombo
    });

    const photo: CapturedPhoto = {
      id: `photo-${Date.now()}-${photoSeq++}`,
      carId: payload.car.id,
      carName: payload.car.name,
      rarity: payload.car.rarity,
      locationId: save.currentLocationId,
      weatherId: save.currentWeatherId,
      spEarned: breakdown.totalSp,
      focusPercent: payload.focusPercent,
      isOccluded: payload.isOccluded,
      isNewDiscovery: breakdown.isNewDiscovery,
      exif: breakdown.exif,
      imageDataUrl: payload.imageDataUrl
    };

    const nextSave: SaveGame = {
      ...save,
      sp: save.sp + breakdown.totalSp + bountyRes.bonusSp + achRes.bonusSp,
      xp: save.xp + breakdown.xpEarned + bountyRes.bonusXp,
      combo: breakdown.nextCombo,
      bestCombo: Math.max(save.bestCombo, breakdown.nextCombo),
      totalPhotos: save.totalPhotos + 1,
      discoveredIds: nextDiscovered,
      photos: [photo, ...save.photos].slice(0, 48),
      activeBounties: bountyRes.bounties,
      completedBountyCount: save.completedBountyCount + bountyRes.completed.length,
      unlockedAchievements: [
        ...save.unlockedAchievements,
        ...achRes.newlyUnlocked.map((a) => a.id)
      ]
    };

    set((state) => ({
      save: nextSave,
      shutterFlashKey: state.shutterFlashKey + 1,
      lastCapture: { photo, breakdown }
    }));
    schedulePersist(nextSave);

    if (payload.isOccluded) {
      pushToast({
        tone: 'warning',
        title: 'Siktlinje blokkert av møtende trafikk!',
        detail: 'Redusert SP og combo-rekken ble nullstilt.'
      });
    } else if (breakdown.isNewDiscovery) {
      pushToast({
        tone: payload.car.rarity === 'legendary' || payload.car.rarity === 'epic' ? 'legendary' : 'success',
        title: `NY I BILDEX: ${payload.car.name}!`,
        detail: `+${breakdown.totalSp} SP (2.0x ny oppdagelse)`
      });
    }

    for (const done of bountyRes.completed) {
      pushToast({
        tone: 'success',
        title: `Oppdrag fullført: ${done.title}`,
        detail: `+${done.rewardSp} SP og +${done.rewardXp} XP`
      });
    }

    for (const ach of achRes.newlyUnlocked) {
      pushToast({
        tone: 'legendary',
        title: `Prestasjon låst opp: ${ach.title}!`,
        detail: `${ach.description} (+${ach.rewardSp} SP)`
      });
    }

    return { isNewDiscovery: breakdown.isNewDiscovery };
  },

  handleEmptyShutter: () => {
    set((state) => ({ shutterFlashKey: state.shutterFlashKey + 1 }));
    get().pushToast({
      tone: 'info',
      title: 'Ingen bil i siktet',
      detail: 'Sikt mot en passerende bil og hold venstre museknapp for å panorere.'
    });
  },

  triggerRadarAlert: (car) => {
    set({ radarAlertCar: car });
    setTimeout(() => {
      if (get().radarAlertCar?.id === car.id) {
        set({ radarAlertCar: null });
      }
    }, 3600);
  },

  dismissLastCapture: () => set({ lastCapture: null }),

  deletePhoto: (photoId) => {
    const { save } = get();
    const nextSave: SaveGame = {
      ...save,
      photos: save.photos.filter((p) => p.id !== photoId)
    };
    set({ save: nextSave });
    schedulePersist(nextSave);
  },

  exportPhotoToDisk: async (photoId) => {
    const { save, pushToast } = get();
    const photo = save.photos.find((p) => p.id === photoId);
    if (!photo) return;

    const finalDataUrl = await composeWatermarkedPhoto(photo, save.settings.watermarkOnExport);
    const filename = `${photo.carId}_${photo.exif.locationName}_${Date.now()}.png`;

    if (window.roadSpotter) {
      const res = await window.roadSpotter.exportPhoto({ filename, dataUrl: finalDataUrl });
      if (res.ok && res.filePath) {
        const nextPhotos = save.photos.map((p) =>
          p.id === photoId ? { ...p, exportedPath: res.filePath } : p
        );
        const nextSave: SaveGame = { ...save, photos: nextPhotos };
        set({ save: nextSave });
        schedulePersist(nextSave);
        pushToast({
          tone: 'success',
          title: 'Bilde lagret lokalt!',
          detail: res.filePath
        });
      } else {
        pushToast({
          tone: 'warning',
          title: 'Eksport feilet',
          detail: res.error ?? 'Ukjent feil'
        });
      }
    } else {
      // Browser dev:web download fallback
      const a = document.createElement('a');
      a.href = finalDataUrl;
      a.download = filename;
      a.click();
      pushToast({ tone: 'success', title: 'Bilde lastet ned (web-modus)' });
    }
  },

  generateAiStudioPhoto: async (car) => {
    const { save, pushToast } = get();
    set({ aiGeneratingCarId: car.id });

    try {
      const locName = LOCATION_BY_ID[save.currentLocationId].name;
      let finalDataUrl: string | undefined;
      let usedCloud = false;

      if (window.roadSpotter) {
        const res = await window.roadSpotter.generateAiPhoto({
          carId: car.id,
          carName: car.name,
          year: car.year,
          category: car.category,
          locationName: locName
        });
        if (res.mode === 'cloud' && res.dataUrl) {
          finalDataUrl = res.dataUrl;
          usedCloud = true;
        }
      }

      if (!finalDataUrl) {
        finalDataUrl = renderOfflineStudioPhoto(car, locName);
      }

      const nextSave: SaveGame = {
        ...get().save,
        aiStudioImages: {
          ...get().save.aiStudioImages,
          [car.id]: finalDataUrl
        }
      };
      set({ save: nextSave, aiGeneratingCarId: null });
      schedulePersist(nextSave);

      pushToast({
        tone: 'legendary',
        title: usedCloud ? 'Nano Banana AI-foto generert!' : 'BilDex 3D Studio-foto generert!',
        detail: usedCloud
          ? `Lagret på ${car.name}-kortet.`
          : `Offline studio-gjengivelse lagret på ${car.name}-kortet (sett GEMINI_API_KEY for sky-AI).`
      });
    } catch {
      set({ aiGeneratingCarId: null });
      pushToast({ tone: 'warning', title: 'Kunne ikke generere studiobilde' });
    }
  },

  pushToast: (toast) => {
    const id = `toast-${toastSeq++}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { ...toast, id }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4200);
  }
}));
