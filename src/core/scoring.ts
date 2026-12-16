import { RARITY_META } from '../data/cars';
import { LOCATION_BY_ID } from '../data/locations';
import { WEATHER_BY_ID } from '../data/weather';
import type { CarSpec, ExifData, LocationId, UpgradeState, WeatherId } from '../types/game';

export interface PhotoScoreInput {
  car: CarSpec;
  locationId: LocationId;
  weatherId: WeatherId;
  focusPercent: number; // 0..100
  zoomFactor: number;   // 1.0..2.5+
  isOccluded: boolean;
  alreadyDiscovered: boolean;
  currentCombo: number;
  upgrades: UpgradeState;
}

export interface PhotoScoreBreakdown {
  baseSp: number;
  weatherMultiplier: number;
  focusMultiplier: number;
  newDiscoveryMultiplier: number;
  gearMultiplier: number;
  comboMultiplier: number;
  occlusionMultiplier: number;
  totalSp: number;
  xpEarned: number;
  nextCombo: number;
  isNewDiscovery: boolean;
  exif: ExifData;
}

export function computeFocusMultiplier(focusPercent: number): number {
  const clamped = Math.max(0, Math.min(100, focusPercent));
  return Number((0.7 + (clamped / 100) * 1.2).toFixed(3));
}

export function computeGearMultiplier(upgrades: UpgradeState): number {
  const magazineMult = 1 + Math.max(0, upgrades.magazine - 1) * 0.2;
  const radarBonus = upgrades.radar >= 3 ? 1.15 : 1.0;
  return Number((magazineMult * radarBonus).toFixed(4));
}

export function computeComboMultiplier(combo: number): number {
  const safeCombo = Math.max(0, Math.floor(combo));
  return Number(Math.min(10.0, 1 + safeCombo * 0.04).toFixed(4));
}

export function generateExifData(
  locationId: LocationId,
  weatherId: WeatherId,
  focusPercent: number,
  zoomFactor: number,
  nowIso: string = new Date().toISOString()
): ExifData {
  const weather = WEATHER_BY_ID[weatherId];
  const location = LOCATION_BY_ID[locationId];
  const clampedZoom = Math.max(1.0, Math.min(3.5, zoomFactor));
  const focalLengthMm = Math.round(24 + ((clampedZoom - 1.0) / 1.5) * 176);

  // Higher panning focus uses slower artistic panning shutter speed (1/60s..1/125s)
  const shutterSpeed =
    focusPercent >= 85
      ? '1/60s'
      : focusPercent >= 60
        ? '1/125s'
        : focusPercent >= 35
          ? '1/320s'
          : '1/1000s';

  const aperture = focalLengthMm >= 120 ? 'f/2.8' : weatherId === 'night' ? 'f/1.8' : 'f/4.0';
  const iso = Math.round(weather.isoBase * (focalLengthMm >= 135 ? 1.25 : 1.0));

  return {
    focalLengthMm,
    shutterSpeed,
    aperture,
    iso,
    focusPercent: Math.round(Math.max(0, Math.min(100, focusPercent))),
    weatherName: weather.name,
    locationName: location.name,
    capturedAt: nowIso
  };
}

export function calculatePhotoScore(input: PhotoScoreInput): PhotoScoreBreakdown {
  const baseSp = RARITY_META[input.car.rarity].baseSp;
  const weatherMultiplier = WEATHER_BY_ID[input.weatherId].spMultiplier;
  const focusMultiplier = computeFocusMultiplier(input.focusPercent);
  const isNewDiscovery = !input.isOccluded && !input.alreadyDiscovered;
  const newDiscoveryMultiplier = isNewDiscovery ? 2.0 : 1.0;
  const gearMultiplier = computeGearMultiplier(input.upgrades);
  const comboMultiplier = input.isOccluded ? 1.0 : computeComboMultiplier(input.currentCombo);
  const occlusionMultiplier = input.isOccluded ? 0.2 : 1.0;

  const rawSp =
    baseSp *
    weatherMultiplier *
    focusMultiplier *
    newDiscoveryMultiplier *
    gearMultiplier *
    comboMultiplier *
    occlusionMultiplier;

  const totalSp = Math.max(5, Math.round(rawSp));
  const xpEarned = Math.max(5, Math.round(totalSp * 0.45));
  const nextCombo = input.isOccluded ? 0 : input.currentCombo + 1;

  const exif = generateExifData(
    input.locationId,
    input.weatherId,
    input.focusPercent,
    input.zoomFactor
  );

  return {
    baseSp,
    weatherMultiplier,
    focusMultiplier,
    newDiscoveryMultiplier,
    gearMultiplier,
    comboMultiplier,
    occlusionMultiplier,
    totalSp,
    xpEarned,
    nextCombo,
    isNewDiscovery,
    exif
  };
}
