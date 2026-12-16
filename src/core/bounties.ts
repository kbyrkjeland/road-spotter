import { BOUNTY_TEMPLATES } from '../data/bounties';
import type { ActiveBounty, CarSpec, LocationId, WeatherId } from '../types/game';

export interface BountySpotEvent {
  car: CarSpec;
  focusPercent: number;
  weatherId: WeatherId;
  locationId: LocationId;
  isOccluded: boolean;
  nextCombo: number;
}

export interface BountyEvaluationResult {
  bounties: ActiveBounty[];
  completed: ActiveBounty[];
  bonusSp: number;
  bonusXp: number;
}

let bountySeq = 1;

function createActiveBountyFromTemplate(
  templateIndex: number,
  idSuffix?: string
): ActiveBounty {
  const tpl = BOUNTY_TEMPLATES[templateIndex];
  const suffix = idSuffix ?? `${Date.now()}-${bountySeq++}`;
  return {
    id: `${tpl.templateId}-${suffix}`,
    templateId: tpl.templateId,
    title: tpl.title,
    description: tpl.description,
    conditionType: tpl.conditionType,
    targetCount: tpl.targetCount,
    progress: 0,
    minFocus: tpl.minFocus,
    category: tpl.category,
    weathers: tpl.weathers,
    rarities: tpl.rarities,
    locationId: tpl.locationId,
    rewardSp: tpl.rewardSp,
    rewardXp: tpl.rewardXp
  };
}

export function rollBounties(
  count: number,
  excludeTemplateIds: string[] = [],
  rng: () => number = Math.random
): ActiveBounty[] {
  const excluded = new Set(excludeTemplateIds);
  const poolIndices: number[] = [];
  for (let i = 0; i < BOUNTY_TEMPLATES.length; i++) {
    if (!excluded.has(BOUNTY_TEMPLATES[i].templateId)) {
      poolIndices.push(i);
    }
  }
  const available = poolIndices.length >= count ? [...poolIndices] : BOUNTY_TEMPLATES.map((_, i) => i);
  const picked: ActiveBounty[] = [];

  while (picked.length < count && available.length > 0) {
    const idx = Math.min(available.length - 1, Math.floor(Math.max(0, rng()) * available.length));
    const [tplIdx] = available.splice(idx, 1);
    picked.push(createActiveBountyFromTemplate(tplIdx));
  }

  return picked;
}

export function ensureThreeBounties(
  current: ActiveBounty[],
  rng: () => number = Math.random
): ActiveBounty[] {
  if (current.length >= 3) {
    return current.slice(0, 3);
  }
  const existingIds = current.map((b) => b.templateId);
  const needed = 3 - current.length;
  return [...current, ...rollBounties(needed, existingIds, rng)];
}

export function evaluateBountiesOnSpot(
  activeBounties: ActiveBounty[],
  event: BountySpotEvent,
  rng: () => number = Math.random
): BountyEvaluationResult {
  if (event.isOccluded) {
    return {
      bounties: ensureThreeBounties(activeBounties, rng),
      completed: [],
      bonusSp: 0,
      bonusXp: 0
    };
  }

  const remaining: ActiveBounty[] = [];
  const completed: ActiveBounty[] = [];
  let bonusSp = 0;
  let bonusXp = 0;

  for (const bounty of activeBounties) {
    let nextProgress = bounty.progress;
    switch (bounty.conditionType) {
      case 'panning_focus':
        if (event.focusPercent >= (bounty.minFocus ?? 80)) {
          nextProgress += 1;
        }
        break;
      case 'category_spot':
        if (event.car.category === bounty.category) {
          nextProgress += 1;
        }
        break;
      case 'weather_spot':
        if (bounty.weathers?.includes(event.weatherId)) {
          nextProgress += 1;
        }
        break;
      case 'rarity_spot':
        if (bounty.rarities?.includes(event.car.rarity)) {
          nextProgress += 1;
        }
        break;
      case 'combo_reach':
        nextProgress = Math.max(nextProgress, event.nextCombo);
        break;
      case 'location_spot':
        if (event.locationId === bounty.locationId) {
          nextProgress += 1;
        }
        break;
    }

    const updated: ActiveBounty = {
      ...bounty,
      progress: Math.min(bounty.targetCount, nextProgress)
    };

    if (updated.progress >= updated.targetCount) {
      completed.push(updated);
      bonusSp += updated.rewardSp;
      bonusXp += updated.rewardXp;
    } else {
      remaining.push(updated);
    }
  }

  const excludeIds = [
    ...remaining.map((b) => b.templateId),
    ...completed.map((b) => b.templateId)
  ];
  const replacements =
    completed.length > 0 ? rollBounties(completed.length, excludeIds, rng) : [];

  return {
    bounties: ensureThreeBounties([...remaining, ...replacements], rng),
    completed,
    bonusSp,
    bonusXp
  };
}
