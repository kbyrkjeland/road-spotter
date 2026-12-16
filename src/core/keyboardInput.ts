export interface KeyboardCameraDelta {
  yawDelta: number;
  pitchDelta: number;
  zoomDelta: number;
  hasMovement: boolean;
}

export interface KeyboardDeltaInput {
  pressedCodes: ReadonlySet<string>;
  pressedKeys: ReadonlySet<string>;
  zoomFactor: number;
  dt: number;
}

const BASE_YAW_SPEED_RAD_PER_SEC = 1.65;
const BASE_PITCH_SPEED_RAD_PER_SEC = 0.95;
const BASE_ZOOM_SPEED_PER_SEC = 1.5;
const FAST_PAN_MULTIPLIER = 1.65;

export function computeKeyboardCameraDelta(input: KeyboardDeltaInput): KeyboardCameraDelta {
  const { pressedCodes, pressedKeys, zoomFactor, dt } = input;

  const left = pressedCodes.has('ArrowLeft') || pressedCodes.has('KeyA');
  const right = pressedCodes.has('ArrowRight') || pressedCodes.has('KeyD');
  const up = pressedCodes.has('ArrowUp') || pressedCodes.has('KeyW');
  const down = pressedCodes.has('ArrowDown') || pressedCodes.has('KeyS');

  const zoomIn =
    pressedCodes.has('KeyE') ||
    pressedCodes.has('NumpadAdd') ||
    pressedKeys.has('+');
  const zoomOut =
    pressedCodes.has('KeyQ') ||
    pressedCodes.has('NumpadSubtract') ||
    pressedKeys.has('-');

  const fast = pressedCodes.has('ShiftLeft') || pressedCodes.has('ShiftRight');

  const yawDir = (left ? 1 : 0) - (right ? 1 : 0);
  const pitchDir = (up ? 1 : 0) - (down ? 1 : 0);
  const zoomDir = (zoomIn ? 1 : 0) - (zoomOut ? 1 : 0);

  const zoomScale = 1 / Math.max(1, zoomFactor * 0.65);
  const speedBoost = fast ? FAST_PAN_MULTIPLIER : 1.0;

  const yawDelta = yawDir * BASE_YAW_SPEED_RAD_PER_SEC * zoomScale * speedBoost * dt;
  const pitchDelta = pitchDir * BASE_PITCH_SPEED_RAD_PER_SEC * zoomScale * speedBoost * dt;
  const zoomDelta = zoomDir * BASE_ZOOM_SPEED_PER_SEC * dt;

  return {
    yawDelta,
    pitchDelta,
    zoomDelta,
    hasMovement: yawDir !== 0 || pitchDir !== 0 || zoomDir !== 0
  };
}
