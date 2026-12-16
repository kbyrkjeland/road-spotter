export interface GamepadFrameInput {
  connected: boolean;
  yawDelta: number;
  pitchDelta: number;
  zoomDelta: number;
  shutterPressed: boolean;
}

const DEADZONE = 0.16;

function applyDeadzone(val: number): number {
  return Math.abs(val) < DEADZONE ? 0 : val;
}

export class GamepadController {
  poll(dt: number): GamepadFrameInput {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) {
      return { connected: false, yawDelta: 0, pitchDelta: 0, zoomDelta: 0, shutterPressed: false };
    }
    const pads = navigator.getGamepads();
    const pad = pads.find((p): p is Gamepad => Boolean(p && p.connected));
    if (!pad) {
      return { connected: false, yawDelta: 0, pitchDelta: 0, zoomDelta: 0, shutterPressed: false };
    }

    // Use right stick or left stick for smooth camera aiming
    const rawX = applyDeadzone(pad.axes[2] ?? 0) || applyDeadzone(pad.axes[0] ?? 0);
    const rawY = applyDeadzone(pad.axes[3] ?? 0) || applyDeadzone(pad.axes[1] ?? 0);

    // L2 (6) zooms out, R2 (7) zooms in; LB (4) / RB (5) also supported
    const zoomIn = (pad.buttons[7]?.value ?? 0) > 0.25 || Boolean(pad.buttons[5]?.pressed);
    const zoomOut = (pad.buttons[6]?.value ?? 0) > 0.25 || Boolean(pad.buttons[4]?.pressed);
    const zoomDelta = (zoomIn ? 1 : 0) - (zoomOut ? 1 : 0);

    // A (0) or X (2) holds panning focus and shoots on release
    const shutterPressed = Boolean(pad.buttons[0]?.pressed || pad.buttons[2]?.pressed);

    return {
      connected: true,
      yawDelta: -rawX * 1.45 * dt,
      pitchDelta: -rawY * 0.85 * dt,
      zoomDelta: zoomDelta * 1.6 * dt,
      shutterPressed
    };
  }
}
