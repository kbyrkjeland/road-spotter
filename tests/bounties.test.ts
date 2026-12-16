import { describe, expect, it } from 'vitest';
import { ensureThreeBounties, evaluateBountiesOnSpot } from '../src/core/bounties';
import { CAR_BY_ID } from '../src/data/cars';
import type { ActiveBounty } from '../src/types/game';

describe('bounties', () => {
  it('always maintains 3 unique active bounties', () => {
    let seed = 0.1;
    const rng = () => {
      seed = (seed + 0.31) % 1;
      return seed;
    };
    const bounties = ensureThreeBounties([], rng);
    expect(bounties).toHaveLength(3);
    expect(new Set(bounties.map((b) => b.templateId)).size).toBe(3);
  });

  it('completes matching bounties, grants rewards, and draws replacements', () => {
    const initial: ActiveBounty[] = [
      {
        id: 'b1',
        templateId: 'smooth-panning-80',
        title: 'Silkemyk panorering',
        description: 'Ta 2 bilder med minst 80% panoreringsfokus.',
        conditionType: 'panning_focus',
        targetCount: 1,
        progress: 0,
        minFocus: 80,
        rewardSp: 180,
        rewardXp: 90
      },
      {
        id: 'b2',
        templateId: 'norwegian-pride',
        title: 'Norsk bilstolthet',
        description: 'Fang 2 Norske ikoner.',
        conditionType: 'category_spot',
        targetCount: 2,
        progress: 0,
        category: 'norwegian_icon',
        rewardSp: 160,
        rewardXp: 85
      },
      {
        id: 'b3',
        templateId: 'tough-light',
        title: 'Krevende lysforhold',
        description: 'Ta 3 bilder i Regnvær eller Natt.',
        conditionType: 'weather_spot',
        targetCount: 3,
        progress: 0,
        weathers: ['rain', 'night'],
        rewardSp: 220,
        rewardXp: 110
      }
    ];

    const res = evaluateBountiesOnSpot(
      initial,
      {
        car: CAR_BY_ID['volvo-240-gl'],
        focusPercent: 88,
        weatherId: 'rain',
        locationId: 'bygdevei',
        isOccluded: false,
        nextCombo: 1
      },
      () => 0.5
    );

    expect(res.completed).toHaveLength(1);
    expect(res.completed[0].templateId).toBe('smooth-panning-80');
    expect(res.bonusSp).toBe(180);
    expect(res.bonusXp).toBe(90);
    expect(res.bounties).toHaveLength(3);
    expect(res.bounties.find((b) => b.templateId === 'norwegian-pride')?.progress).toBe(1);
    expect(res.bounties.find((b) => b.templateId === 'tough-light')?.progress).toBe(1);
  });

  it('ignores occluded shots for bounty progress', () => {
    const initial = ensureThreeBounties([], () => 0.2);
    const res = evaluateBountiesOnSpot(initial, {
      car: CAR_BY_ID['volvo-240-gl'],
      focusPercent: 100,
      weatherId: 'night',
      locationId: 'bygdevei',
      isOccluded: true,
      nextCombo: 0
    });
    expect(res.completed).toHaveLength(0);
    expect(res.bonusSp).toBe(0);
  });
});
