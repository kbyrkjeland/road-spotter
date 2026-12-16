import type { LocationId, LocationSpec } from '../types/game';

export const LOCATIONS: LocationSpec[] = [
  {
    id: 'bygdevei',
    name: 'Bygdevei',
    subtitle: 'Furuskog, rød låve og autovern — klassikere og norske ikoner',
    speedLimitKmh: 60,
    unlockCostSp: 0,
    trafficIntervalSec: [2.8, 4.6],
    oncomingChance: 0.32,
    rarityWeights: {
      common: 52,
      uncommon: 28,
      rare: 13,
      epic: 5.5,
      legendary: 1.5
    },
    categoryWeights: {
      norwegian_icon: 2.1,
      classic: 1.6,
      gatebil: 1.3
    }
  },
  {
    id: 'oslo_sentrum',
    name: 'Oslo Sentrum',
    subtitle: 'Bygårder, gatelys og tett trafikk — elbiler og sportsbiler',
    speedLimitKmh: 50,
    unlockCostSp: 0,
    trafficIntervalSec: [2.1, 3.6],
    oncomingChance: 0.42,
    rarityWeights: {
      common: 44,
      uncommon: 31,
      rare: 15,
      epic: 7,
      legendary: 3
    },
    categoryWeights: {
      modern: 1.9,
      norwegian_icon: 1.3,
      supercar: 1.4
    }
  },
  {
    id: 'e6_motorvei',
    name: 'E6 Motorvei',
    subtitle: 'Firefelts motorvei, støyskjermer og skiltportaler — høy fart',
    speedLimitKmh: 110,
    unlockCostSp: 400,
    trafficIntervalSec: [1.7, 3.0],
    oncomingChance: 0.55,
    rarityWeights: {
      common: 32,
      uncommon: 30,
      rare: 22,
      epic: 11,
      legendary: 5
    },
    categoryWeights: {
      supercar: 1.6,
      muscle: 1.6,
      modern: 1.4
    }
  },
  {
    id: 'trollstigen',
    name: 'Trollstigen',
    subtitle: 'Dramatiske fjelltopper og fossefall — eksotiske super- og hyperbiler',
    speedLimitKmh: 80,
    unlockCostSp: 1000,
    trafficIntervalSec: [2.3, 3.8],
    oncomingChance: 0.35,
    rarityWeights: {
      common: 18,
      uncommon: 24,
      rare: 26,
      epic: 20,
      legendary: 12
    },
    categoryWeights: {
      hypercar: 2.2,
      supercar: 1.9,
      classic: 1.3
    }
  },
  {
    id: 'rudskogen',
    name: 'Rudskogen / Gatebil',
    subtitle: 'Banedag med curbs og dekkstabler — JDM, Gatebil og banebiler',
    speedLimitKmh: 145,
    unlockCostSp: 2500,
    trafficIntervalSec: [1.5, 2.7],
    oncomingChance: 0.14,
    rarityWeights: {
      common: 12,
      uncommon: 22,
      rare: 29,
      epic: 22,
      legendary: 15
    },
    categoryWeights: {
      jdm: 2.4,
      gatebil: 2.4,
      hypercar: 1.8,
      supercar: 1.7
    }
  }
];

export const LOCATION_BY_ID: Record<LocationId, LocationSpec> = Object.fromEntries(
  LOCATIONS.map((loc) => [loc.id, loc])
) as Record<LocationId, LocationSpec>;
