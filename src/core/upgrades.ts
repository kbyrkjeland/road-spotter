import { UPGRADE_TRACK_BY_ID } from '../data/upgrades';
import type { UpgradeState, UpgradeTrackId } from '../types/game';

export interface DerivedCameraStats {
  reticleRadiusNdc: number;
  focusChargeRatePerSec: number;
  maxZoomFactor: number;
  shutterCooldownMs: number;
  radarAlertEnabled: boolean;
  radarSpBonus: boolean;
  magazineMultiplier: number;
}

export function getNextUpgradeCost(
  upgrades: UpgradeState,
  trackId: UpgradeTrackId
): number | null {
  const track = UPGRADE_TRACK_BY_ID[trackId];
  const currentLevel = upgrades[trackId];
  if (currentLevel >= track.maxLevel) {
    return null;
  }
  return track.costs[currentLevel - 1] ?? null;
}

export function purchaseUpgrade(
  sp: number,
  upgrades: UpgradeState,
  trackId: UpgradeTrackId
): { ok: boolean; sp: number; upgrades: UpgradeState; cost: number } {
  const cost = getNextUpgradeCost(upgrades, trackId);
  if (cost === null || sp < cost) {
    return { ok: false, sp, upgrades, cost: cost ?? 0 };
  }
  return {
    ok: true,
    sp: sp - cost,
    upgrades: {
      ...upgrades,
      [trackId]: upgrades[trackId] + 1
    },
    cost
  };
}

export function getDerivedCameraStats(upgrades: UpgradeState): DerivedCameraStats {
  const gimbalBonus = Math.max(0, upgrades.gimbal - 1);
  const shutterBonus = Math.max(0, upgrades.shutter_zoom - 1);
  const magazineBonus = Math.max(0, upgrades.magazine - 1);

  return {
    reticleRadiusNdc: 0.2 + gimbalBonus * 0.036,
    focusChargeRatePerSec: 48 + gimbalBonus * 12,
    maxZoomFactor: Number((1.5 + shutterBonus * 0.25).toFixed(2)),
    shutterCooldownMs: Math.max(260, 900 - shutterBonus * 160),
    radarAlertEnabled: upgrades.radar >= 2,
    radarSpBonus: upgrades.radar >= 3,
    magazineMultiplier: Number((1 + magazineBonus * 0.2).toFixed(2))
  };
}
