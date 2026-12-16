export interface PhotoFramingInput {
  distanceMeters: number;
  carLengthMeters: number;
  carHeightMeters: number;
  aspect: number;
  playerZoomFactor: number;
}

export interface PhotoFramingResult {
  verticalFovDeg: number;
  effectiveFocalLengthMm: number;
}

const MIN_TELE_FOV_DEG = 6.5;
const MAX_TELE_FOV_DEG = 26.0;
const FULL_FRAME_SENSOR_HEIGHT_MM = 24;

/**
 * Computes a crisp telephoto vertical FOV so the captured car fills ~55-68%
 * of the photo width regardless of whether it was spotted up close or far away.
 */
export function computeAutoCarPhotoFov(input: PhotoFramingInput): PhotoFramingResult {
  const safeDist = Math.max(6, input.distanceMeters);
  const safeAspect = Math.max(0.8, input.aspect);

  // Tighter framing when the player also zoomed in manually
  const zoomTightness = Math.max(0.78, 1.0 - Math.max(0, input.playerZoomFactor - 1.0) * 0.12);
  const desiredWorldWidth = Math.max(5.8, input.carLengthMeters * 1.55) * zoomTightness;
  const desiredWorldHeight = Math.max(2.6, input.carHeightMeters * 2.3) * zoomTightness;

  const horizHalfTan = (desiredWorldWidth * 0.5) / safeDist;
  const vertHalfTanFromWidth = horizHalfTan / safeAspect;
  const vertHalfTanFromHeight = (desiredWorldHeight * 0.5) / safeDist;
  const vertHalfTan = Math.max(vertHalfTanFromWidth, vertHalfTanFromHeight);

  const rawVertFovDeg = (2 * Math.atan(vertHalfTan) * 180) / Math.PI;
  const verticalFovDeg = Number(
    Math.max(MIN_TELE_FOV_DEG, Math.min(MAX_TELE_FOV_DEG, rawVertFovDeg)).toFixed(2)
  );

  // Approximate 35mm-equivalent focal length for display
  const fovRad = (verticalFovDeg * Math.PI) / 180;
  const effectiveFocalLengthMm = Math.round(
    FULL_FRAME_SENSOR_HEIGHT_MM / (2 * Math.tan(fovRad / 2))
  );

  return { verticalFovDeg, effectiveFocalLengthMm };
}
