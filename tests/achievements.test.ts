import { describe, expect, it } from 'vitest';
import { evaluateAchievements } from '../src/core/achievements';
import { CAR_BY_ID } from '../src/data/cars';

describe('achievements', () => {
  it('unlocks matching achievements once and awards SP', () => {
    const first = evaluateAchievements({
      unlockedIds: [],
      discoveredIds: ['subaru-impreza-wrc-2003'],
      car: CAR_BY_ID['subaru-impreza-wrc-2003'],
      weatherId: 'rain',
      focusPercent: 96,
      isOccluded: false,
      nextCombo: 10
    });

    const ids = first.newlyUnlocked.map((a) => a.id);
    expect(ids).toContain('first-spot');
    expect(ids).toContain('panning-master');
    expect(ids).toContain('rain-rally');
    expect(ids).toContain('combo-10');
    expect(first.bonusSp).toBeGreaterThan(0);

    const repeat = evaluateAchievements({
      unlockedIds: ids,
      discoveredIds: ['subaru-impreza-wrc-2003'],
      car: CAR_BY_ID['subaru-impreza-wrc-2003'],
      weatherId: 'rain',
      focusPercent: 96,
      isOccluded: false,
      nextCombo: 10
    });
    expect(repeat.newlyUnlocked).toHaveLength(0);
    expect(repeat.bonusSp).toBe(0);
  });
});
