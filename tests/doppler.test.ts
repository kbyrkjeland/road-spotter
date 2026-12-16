import { describe, expect, it } from 'vitest';
import { computeDopplerSpatial } from '../src/core/doppler';

describe('doppler spatial math', () => {
  it('shifts pitch higher when approaching, neutral at apex, and lower when receding', () => {
    const approaching = computeDopplerSpatial({
      carPosX: -30,
      carPosZ: 0,
      carVelX: 30,
      carVelZ: 0,
      cameraPosX: 0,
      cameraPosZ: 11.5
    });

    const apex = computeDopplerSpatial({
      carPosX: 0,
      carPosZ: 0,
      carVelX: 30,
      carVelZ: 0,
      cameraPosX: 0,
      cameraPosZ: 11.5
    });

    const receding = computeDopplerSpatial({
      carPosX: 30,
      carPosZ: 0,
      carVelX: 30,
      carVelZ: 0,
      cameraPosX: 0,
      cameraPosZ: 11.5
    });

    expect(approaching.pitchRatio).toBeGreaterThan(1.0);
    expect(apex.pitchRatio).toBe(1.0);
    expect(receding.pitchRatio).toBeLessThan(1.0);
    expect(approaching.pan).toBeLessThan(0);
    expect(apex.pan).toBe(0);
    expect(receding.pan).toBeGreaterThan(0);
    expect(apex.gain).toBeGreaterThan(approaching.gain);
  });
});
