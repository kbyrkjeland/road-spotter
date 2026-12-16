import { describe, expect, it } from 'vitest';
import { computeAutoCarPhotoFov } from '../src/core/photoFraming';

describe('auto car telephoto photo framing', () => {
  it('uses tighter telephoto FOV for distant cars than nearby cars', () => {
    const near = computeAutoCarPhotoFov({
      distanceMeters: 15,
      carLengthMeters: 4.6,
      carHeightMeters: 1.35,
      aspect: 16 / 10,
      playerZoomFactor: 1.0
    });

    const far = computeAutoCarPhotoFov({
      distanceMeters: 48,
      carLengthMeters: 4.6,
      carHeightMeters: 1.35,
      aspect: 16 / 10,
      playerZoomFactor: 1.0
    });

    expect(far.verticalFovDeg).toBeLessThan(near.verticalFovDeg);
    expect(far.verticalFovDeg).toBeGreaterThanOrEqual(6.5);
    expect(near.verticalFovDeg).toBeLessThanOrEqual(26);
    expect(far.effectiveFocalLengthMm).toBeGreaterThan(near.effectiveFocalLengthMm);
  });

  it('frames even tighter when the player used optical zoom', () => {
    const wide = computeAutoCarPhotoFov({
      distanceMeters: 24,
      carLengthMeters: 4.5,
      carHeightMeters: 1.3,
      aspect: 16 / 10,
      playerZoomFactor: 1.0
    });
    const zoomed = computeAutoCarPhotoFov({
      distanceMeters: 24,
      carLengthMeters: 4.5,
      carHeightMeters: 1.3,
      aspect: 16 / 10,
      playerZoomFactor: 2.5
    });

    expect(zoomed.verticalFovDeg).toBeLessThan(wide.verticalFovDeg);
  });
});
