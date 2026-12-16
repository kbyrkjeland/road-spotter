export interface DopplerInput {
  carPosX: number;
  carPosZ: number;
  carVelX: number;
  carVelZ: number;
  cameraPosX: number;
  cameraPosZ: number;
}

export interface DopplerResult {
  pitchRatio: number; // ~0.65..1.45
  pan: number;        // -1..1
  gain: number;       // 0..1
  distance: number;   // meters
}

const SPEED_OF_SOUND_MPS = 343;
const REF_DISTANCE_M = 16;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function computeDopplerSpatial(input: DopplerInput): DopplerResult {
  const dx = input.cameraPosX - input.carPosX;
  const dz = input.cameraPosZ - input.carPosZ;
  const distance = Math.hypot(dx, dz);

  if (distance < 0.001) {
    return { pitchRatio: 1.0, pan: 0, gain: 1.0, distance: 0 };
  }

  // Unit vector from car toward camera
  const ux = dx / distance;
  const uz = dz / distance;

  // Positive radial velocity = car approaching camera
  const radialVel = input.carVelX * ux + input.carVelZ * uz;

  const pitchRatio = clamp(
    SPEED_OF_SOUND_MPS / Math.max(60, SPEED_OF_SOUND_MPS - radialVel),
    0.65,
    1.45
  );

  // Relative X of car from camera viewpoint (camera looks toward -Z, so +X is right)
  const relativeX = input.carPosX - input.cameraPosX;
  const pan = clamp(relativeX / 24, -1, 1);

  const gain = clamp(1 / (1 + Math.pow(distance / REF_DISTANCE_M, 1.45)), 0, 1);

  return {
    pitchRatio: Number(pitchRatio.toFixed(4)),
    pan: Number(pan.toFixed(4)),
    gain: Number(gain.toFixed(4)),
    distance: Number(distance.toFixed(2))
  };
}
