import { describe, expect, it } from 'vitest';
import { computeKeyboardCameraDelta } from '../src/core/keyboardInput';

describe('keyboard camera controls', () => {
  it('pans left/right/up/down with both arrows and WASD', () => {
    const left = computeKeyboardCameraDelta({
      pressedCodes: new Set(['ArrowLeft']),
      pressedKeys: new Set(['ArrowLeft']),
      zoomFactor: 1.0,
      dt: 0.1
    });
    expect(left.yawDelta).toBeGreaterThan(0);
    expect(left.hasMovement).toBe(true);

    const rightWasd = computeKeyboardCameraDelta({
      pressedCodes: new Set(['KeyD']),
      pressedKeys: new Set(['d']),
      zoomFactor: 1.0,
      dt: 0.1
    });
    expect(rightWasd.yawDelta).toBeLessThan(0);

    const up = computeKeyboardCameraDelta({
      pressedCodes: new Set(['KeyW']),
      pressedKeys: new Set(['w']),
      zoomFactor: 1.0,
      dt: 0.1
    });
    expect(up.pitchDelta).toBeGreaterThan(0);
  });

  it('speeds up panning with Shift and slows down cleanly at high telezoom', () => {
    const normal = computeKeyboardCameraDelta({
      pressedCodes: new Set(['ArrowRight']),
      pressedKeys: new Set(['ArrowRight']),
      zoomFactor: 1.0,
      dt: 0.1
    });
    const fast = computeKeyboardCameraDelta({
      pressedCodes: new Set(['ArrowRight', 'ShiftLeft']),
      pressedKeys: new Set(['ArrowRight', 'Shift']),
      zoomFactor: 1.0,
      dt: 0.1
    });
    const zoomed = computeKeyboardCameraDelta({
      pressedCodes: new Set(['ArrowRight']),
      pressedKeys: new Set(['ArrowRight']),
      zoomFactor: 2.5,
      dt: 0.1
    });

    expect(Math.abs(fast.yawDelta)).toBeGreaterThan(Math.abs(normal.yawDelta));
    expect(Math.abs(zoomed.yawDelta)).toBeLessThan(Math.abs(normal.yawDelta));
  });

  it('supports smooth zoom with Q/E and +/- keys', () => {
    const zoomInE = computeKeyboardCameraDelta({
      pressedCodes: new Set(['KeyE']),
      pressedKeys: new Set(['e']),
      zoomFactor: 1.0,
      dt: 0.1
    });
    const zoomInPlus = computeKeyboardCameraDelta({
      pressedCodes: new Set(['Minus']), // Norwegian ISO '+' physical key
      pressedKeys: new Set(['+']),
      zoomFactor: 1.0,
      dt: 0.1
    });
    const zoomOutQ = computeKeyboardCameraDelta({
      pressedCodes: new Set(['KeyQ']),
      pressedKeys: new Set(['q']),
      zoomFactor: 1.5,
      dt: 0.1
    });

    expect(zoomInE.zoomDelta).toBeGreaterThan(0);
    expect(zoomInPlus.zoomDelta).toBeGreaterThan(0);
    expect(zoomOutQ.zoomDelta).toBeLessThan(0);
  });
});
