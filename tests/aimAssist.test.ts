import { describe, expect, it } from 'vitest';
import { applyAimAssistStep, computeLookAngles } from '../src/core/aimAssist';

describe('aim assist (AF-C)', () => {
  it('computes accurate Three.js YXZ look angles toward left/center/right targets', () => {
    const center = computeLookAngles(0, 1.68, 11.8, 0, 0.8, -2.2);
    expect(center.yaw).toBeCloseTo(0, 5);
    expect(center.pitch).toBeLessThan(0);

    const leftCar = computeLookAngles(0, 1.68, 11.8, -10, 0.8, -2.2);
    expect(leftCar.yaw).toBeGreaterThan(0);

    const rightCar = computeLookAngles(0, 1.68, 11.8, 10, 0.8, -2.2);
    expect(rightCar.yaw).toBeLessThan(0);
  });

  it('engages gentle magnetism near a car and stronger AF-C tracking while holding shutter', () => {
    const passive = applyAimAssistStep({
      currentYaw: 0,
      currentPitch: 0,
      targetYaw: 0.18,
      targetPitch: -0.05,
      isTracking: false,
      dt: 0.1
    });
    expect(passive.engaged).toBe(true);
    expect(passive.yaw).toBeGreaterThan(0);
    expect(passive.yaw).toBeLessThan(0.18);

    const active = applyAimAssistStep({
      currentYaw: 0,
      currentPitch: 0,
      targetYaw: 0.18,
      targetPitch: -0.05,
      isTracking: true,
      dt: 0.1
    });
    expect(active.engaged).toBe(true);
    expect(active.yaw).toBeGreaterThan(passive.yaw);
  });

  it('does not pull camera passively when target is far outside magnet cone', () => {
    const far = applyAimAssistStep({
      currentYaw: 0,
      currentPitch: 0,
      targetYaw: 0.85,
      targetPitch: 0,
      isTracking: false,
      dt: 0.1
    });
    expect(far.engaged).toBe(false);
    expect(far.yaw).toBe(0);
  });
});
