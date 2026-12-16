export interface AimAngles {
  yaw: number;
  pitch: number;
}

export interface AimAssistInput {
  currentYaw: number;
  currentPitch: number;
  targetYaw: number;
  targetPitch: number;
  isTracking: boolean;
  dt: number;
}

export interface AimAssistResult {
  yaw: number;
  pitch: number;
  engaged: boolean;
}

const PASSIVE_MAGNET_YAW_RAD = 0.24;
const PASSIVE_MAGNET_PITCH_RAD = 0.16;
const PASSIVE_PULL_RATE = 2.6;
const TRACKING_PULL_RATE = 7.2;

/**
 * Computes exact Three.js YXZ Euler angles (camera looking down -Z at yaw=0, pitch=0)
 * from camera position toward target 3D point.
 */
export function computeLookAngles(
  camX: number,
  camY: number,
  camZ: number,
  targetX: number,
  targetY: number,
  targetZ: number
): AimAngles {
  const dx = targetX - camX;
  const dy = targetY - camY;
  const dz = targetZ - camZ;
  const horiz = Math.hypot(dx, dz);
  const yaw = Math.atan2(-dx, -dz);
  const pitch = Math.atan2(dy, Math.max(0.001, horiz));
  return { yaw, pitch };
}

/**
 * Smooth exponential aim assist (AF-C):
 * - When idle near a car: gentle magnetic pull toward the passing car.
 * - When holding shutter (isTracking): strong continuous AF-C follow-tracking
 *   so keyboard and mouse players stay smoothly locked on the car while charging Panning Focus.
 */
export function applyAimAssistStep(input: AimAssistInput): AimAssistResult {
  const errYaw = input.targetYaw - input.currentYaw;
  const errPitch = input.targetPitch - input.currentPitch;

  if (!input.isTracking) {
    if (
      Math.abs(errYaw) > PASSIVE_MAGNET_YAW_RAD ||
      Math.abs(errPitch) > PASSIVE_MAGNET_PITCH_RAD
    ) {
      return { yaw: input.currentYaw, pitch: input.currentPitch, engaged: false };
    }
  }

  const rate = input.isTracking ? TRACKING_PULL_RATE : PASSIVE_PULL_RATE;
  const alpha = 1 - Math.exp(-rate * Math.max(0, input.dt));

  return {
    yaw: input.currentYaw + errYaw * alpha,
    pitch: input.currentPitch + errPitch * alpha,
    engaged: true
  };
}
