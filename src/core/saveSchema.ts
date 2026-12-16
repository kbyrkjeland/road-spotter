import { LOCATION_BY_ID } from '../data/locations';
import { WEATHER_BY_ID } from '../data/weather';
import type { LocationId, SaveGame, UpgradeState, WeatherId } from '../types/game';
import { ensureThreeBounties } from './bounties';

export const SAVE_SCHEMA_VERSION = 1 as const;
const MAX_STORED_PHOTOS = 48;

export function createDefaultUpgrades(): UpgradeState {
  return {
    gimbal: 1,
    shutter_zoom: 1,
    radar: 1,
    magazine: 1
  };
}

export function createDefaultSave(rng: () => number = Math.random): SaveGame {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    sp: 120,
    xp: 0,
    combo: 0,
    bestCombo: 0,
    totalPhotos: 0,
    discoveredIds: [],
    aiStudioImages: {},
    photos: [],
    unlockedLocations: ['bygdevei', 'oslo_sentrum'],
    currentLocationId: 'bygdevei',
    currentWeatherId: 'daylight',
    upgrades: createDefaultUpgrades(),
    activeBounties: ensureThreeBounties([], rng),
    completedBountyCount: 0,
    unlockedAchievements: [],
    settings: {
      masterVolume: 0.75,
      muted: false,
      watermarkOnExport: true,
      aimAssist: true
    }
  };
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

export function parseSaveGame(raw: unknown, rng: () => number = Math.random): SaveGame {
  const defaults = createDefaultSave(rng);
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const obj = raw as Record<string, unknown>;
  const rawUpgrades = (obj.upgrades && typeof obj.upgrades === 'object'
    ? obj.upgrades
    : {}) as Record<string, unknown>;

  const unlockedLocationsRaw = Array.isArray(obj.unlockedLocations)
    ? obj.unlockedLocations.filter(
        (id): id is LocationId => typeof id === 'string' && id in LOCATION_BY_ID
      )
    : [];
  const unlockedSet = new Set<LocationId>(['bygdevei', 'oslo_sentrum', ...unlockedLocationsRaw]);
  const unlockedLocations = Array.from(unlockedSet);

  const currentLocationId: LocationId =
    typeof obj.currentLocationId === 'string' && unlockedSet.has(obj.currentLocationId as LocationId)
      ? (obj.currentLocationId as LocationId)
      : 'bygdevei';

  const currentWeatherId: WeatherId =
    typeof obj.currentWeatherId === 'string' && obj.currentWeatherId in WEATHER_BY_ID
      ? (obj.currentWeatherId as WeatherId)
      : 'daylight';

  const discoveredIds = Array.isArray(obj.discoveredIds)
    ? Array.from(new Set(obj.discoveredIds.filter((id): id is string => typeof id === 'string')))
    : [];

  const aiStudioImages: Record<string, string> = {};
  if (obj.aiStudioImages && typeof obj.aiStudioImages === 'object') {
    for (const [k, v] of Object.entries(obj.aiStudioImages as Record<string, unknown>)) {
      if (typeof v === 'string' && v.startsWith('data:image/')) {
        aiStudioImages[k] = v;
      }
    }
  }

  const photos = Array.isArray(obj.photos)
    ? obj.photos
        .filter((p): p is SaveGame['photos'][number] => Boolean(p && typeof p === 'object' && 'id' in p))
        .slice(0, MAX_STORED_PHOTOS)
    : [];

  const activeBounties = Array.isArray(obj.activeBounties)
    ? ensureThreeBounties(
        obj.activeBounties.filter(
          (b): b is SaveGame['activeBounties'][number] =>
            Boolean(b && typeof b === 'object' && 'templateId' in b && 'targetCount' in b)
        ),
        rng
      )
    : defaults.activeBounties;

  const unlockedAchievements = Array.isArray(obj.unlockedAchievements)
    ? Array.from(
        new Set(obj.unlockedAchievements.filter((id): id is string => typeof id === 'string'))
      )
    : [];

  const rawSettings = (obj.settings && typeof obj.settings === 'object'
    ? obj.settings
    : {}) as Record<string, unknown>;

  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    sp: clampInt(obj.sp, 0, 99_999_999, defaults.sp),
    xp: clampInt(obj.xp, 0, 99_999_999, defaults.xp),
    combo: clampInt(obj.combo, 0, 10_000, defaults.combo),
    bestCombo: clampInt(obj.bestCombo, 0, 10_000, defaults.bestCombo),
    totalPhotos: clampInt(obj.totalPhotos, 0, 10_000_000, defaults.totalPhotos),
    discoveredIds,
    aiStudioImages,
    photos,
    unlockedLocations,
    currentLocationId,
    currentWeatherId,
    upgrades: {
      gimbal: clampInt(rawUpgrades.gimbal, 1, 5, 1),
      shutter_zoom: clampInt(rawUpgrades.shutter_zoom, 1, 5, 1),
      radar: clampInt(rawUpgrades.radar, 1, 3, 1),
      magazine: clampInt(rawUpgrades.magazine, 1, 5, 1)
    },
    activeBounties,
    completedBountyCount: clampInt(obj.completedBountyCount, 0, 1_000_000, 0),
    unlockedAchievements,
    settings: {
      masterVolume:
        typeof rawSettings.masterVolume === 'number' && Number.isFinite(rawSettings.masterVolume)
          ? Math.max(0, Math.min(1, rawSettings.masterVolume))
          : 0.75,
      muted: typeof rawSettings.muted === 'boolean' ? rawSettings.muted : false,
      watermarkOnExport:
        typeof rawSettings.watermarkOnExport === 'boolean' ? rawSettings.watermarkOnExport : true,
      aimAssist:
        typeof rawSettings.aimAssist === 'boolean' ? rawSettings.aimAssist : true
    }
  };
}
