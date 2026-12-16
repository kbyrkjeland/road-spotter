import { describe, expect, it } from 'vitest';
import {
  calculatePhotoScore,
  computeComboMultiplier,
  computeFocusMultiplier,
  computeGearMultiplier
} from '../src/core/scoring';
import { CAR_BY_ID } from '../src/data/cars';
import { createDefaultUpgrades } from '../src/core/saveSchema';

describe('scoring', () => {
  it('computes canonical SP formula with weather, focus, discovery, gear, and combo', () => {
    const car = CAR_BY_ID['koenigsegg-jesko-attack']; // legendary = 1000 SP
    const res = calculatePhotoScore({
      car,
      locationId: 'trollstigen',
      weatherId: 'night', // 1.5x
      focusPercent: 100,  // 1.9x
      zoomFactor: 2.5,
      isOccluded: false,
      alreadyDiscovered: false, // 2.0x
      currentCombo: 5, // 1.2x
      upgrades: { gimbal: 2, shutter_zoom: 3, radar: 3, magazine: 2 } // 1.2 * 1.15 = 1.38x
    });

    expect(res.baseSp).toBe(1000);
    expect(res.weatherMultiplier).toBe(1.5);
    expect(res.focusMultiplier).toBe(1.9);
    expect(res.newDiscoveryMultiplier).toBe(2.0);
    expect(res.gearMultiplier).toBe(1.38);
    expect(res.comboMultiplier).toBe(1.2);
    expect(res.totalSp).toBe(Math.round(1000 * 1.5 * 1.9 * 2.0 * 1.38 * 1.2));
    expect(res.isNewDiscovery).toBe(true);
    expect(res.nextCombo).toBe(6);
    expect(res.exif.focalLengthMm).toBe(200);
    expect(res.exif.shutterSpeed).toBe('1/60s');
  });

  it('caps combo multiplier at 10.0x', () => {
    expect(computeComboMultiplier(0)).toBe(1);
    expect(computeComboMultiplier(10)).toBe(1.4);
    expect(computeComboMultiplier(225)).toBe(10.0);
    expect(computeComboMultiplier(999)).toBe(10.0);
  });

  it('scales focus multiplier linearly from 0.7x to 1.9x', () => {
    expect(computeFocusMultiplier(0)).toBe(0.7);
    expect(computeFocusMultiplier(50)).toBe(1.3);
    expect(computeFocusMultiplier(100)).toBe(1.9);
  });

  it('penalizes occluded shots, resets combo, and denies first discovery bonus', () => {
    const car = CAR_BY_ID['volvo-240-gl'];
    const res = calculatePhotoScore({
      car,
      locationId: 'bygdevei',
      weatherId: 'daylight',
      focusPercent: 80,
      zoomFactor: 1.0,
      isOccluded: true,
      alreadyDiscovered: false,
      currentCombo: 12,
      upgrades: createDefaultUpgrades()
    });

    expect(res.isNewDiscovery).toBe(false);
    expect(res.newDiscoveryMultiplier).toBe(1.0);
    expect(res.occlusionMultiplier).toBe(0.2);
    expect(res.nextCombo).toBe(0);
    expect(res.totalSp).toBeLessThan(30);
  });

  it('applies magazine +20% per level and radar level 3 +15% bonus', () => {
    expect(computeGearMultiplier({ gimbal: 1, shutter_zoom: 1, radar: 1, magazine: 1 })).toBe(1);
    expect(computeGearMultiplier({ gimbal: 1, shutter_zoom: 1, radar: 2, magazine: 3 })).toBe(1.4);
    expect(computeGearMultiplier({ gimbal: 1, shutter_zoom: 1, radar: 3, magazine: 5 })).toBe(2.07);
  });
});
