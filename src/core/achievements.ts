import { ACHIEVEMENTS, type AchievementSpec } from '../data/achievements';
import { CARS } from '../data/cars';
import type { CarSpec, WeatherId } from '../types/game';

const RALLY_IDS = new Set([
  'subaru-impreza-wrc-2003',
  'ford-escort-rs-cosworth',
  'mitsubishi-lancer-evo-vi',
  'lancia-delta-hf-integrale'
]);

const NORWEGIAN_ICON_IDS = CARS.filter((c) => c.category === 'norwegian_icon').map((c) => c.id);

export interface AchievementCheckInput {
  unlockedIds: string[];
  discoveredIds: string[];
  car: CarSpec;
  weatherId: WeatherId;
  focusPercent: number;
  isOccluded: boolean;
  nextCombo: number;
}

export function evaluateAchievements(input: AchievementCheckInput): {
  newlyUnlocked: AchievementSpec[];
  bonusSp: number;
} {
  if (input.isOccluded) {
    return { newlyUnlocked: [], bonusSp: 0 };
  }

  const already = new Set(input.unlockedIds);
  const discovered = new Set(input.discoveredIds);
  const newlyUnlocked: AchievementSpec[] = [];

  const check = (id: string, condition: boolean): void => {
    if (already.has(id) || !condition) return;
    const spec = ACHIEVEMENTS.find((a) => a.id === id);
    if (spec) {
      newlyUnlocked.push(spec);
      already.add(id);
    }
  };

  check('first-spot', true);
  check('panning-master', input.focusPercent >= 95);
  check('night-owl', input.weatherId === 'night');
  check('rain-rally', input.weatherId === 'rain' && RALLY_IDS.has(input.car.id));
  check(
    'norwegian-collector',
    NORWEGIAN_ICON_IDS.every((id) => discovered.has(id))
  );
  check('legendary-encounter', input.car.rarity === 'legendary');
  check('combo-10', input.nextCombo >= 10);
  check('dex-halfway', discovered.size >= 18);
  check('dex-complete', discovered.size >= CARS.length);

  const bonusSp = newlyUnlocked.reduce((sum, a) => sum + a.rewardSp, 0);
  return { newlyUnlocked, bonusSp };
}
