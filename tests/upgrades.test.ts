import { describe, expect, it } from 'vitest';
import { createDefaultUpgrades } from '../src/core/saveSchema';
import { getDerivedCameraStats, getNextUpgradeCost, purchaseUpgrade } from '../src/core/upgrades';

describe('upgrades', () => {
  it('purchases valid upgrades and deducts exact SP', () => {
    const upgrades = createDefaultUpgrades();
    const cost = getNextUpgradeCost(upgrades, 'gimbal');
    expect(cost).toBe(180);

    const res = purchaseUpgrade(250, upgrades, 'gimbal');
    expect(res.ok).toBe(true);
    expect(res.sp).toBe(70);
    expect(res.upgrades.gimbal).toBe(2);
  });

  it('rejects upgrade when SP is insufficient or track is maxed', () => {
    const upgrades = createDefaultUpgrades();
    const poor = purchaseUpgrade(50, upgrades, 'gimbal');
    expect(poor.ok).toBe(false);
    expect(poor.sp).toBe(50);

    const maxed = { ...upgrades, radar: 3 };
    expect(getNextUpgradeCost(maxed, 'radar')).toBeNull();
    const res = purchaseUpgrade(9999, maxed, 'radar');
    expect(res.ok).toBe(false);
    expect(res.upgrades.radar).toBe(3);
  });

  it('derives stronger zoom, faster shutter, and radar alerts at higher levels', () => {
    const base = getDerivedCameraStats({ gimbal: 1, shutter_zoom: 1, radar: 1, magazine: 1 });
    const max = getDerivedCameraStats({ gimbal: 5, shutter_zoom: 5, radar: 3, magazine: 5 });

    expect(max.maxZoomFactor).toBe(2.5);
    expect(max.shutterCooldownMs).toBeLessThan(base.shutterCooldownMs);
    expect(max.focusChargeRatePerSec).toBeGreaterThan(base.focusChargeRatePerSec);
    expect(base.radarAlertEnabled).toBe(false);
    expect(max.radarAlertEnabled).toBe(true);
    expect(max.radarSpBonus).toBe(true);
  });
});
