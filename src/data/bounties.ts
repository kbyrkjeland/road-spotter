import type { BountyConditionType, CarCategoryId, LocationId, RarityId, WeatherId } from '../types/game';

export interface BountyTemplate {
  templateId: string;
  title: string;
  description: string;
  conditionType: BountyConditionType;
  targetCount: number;
  minFocus?: number;
  category?: CarCategoryId;
  weathers?: WeatherId[];
  rarities?: RarityId[];
  locationId?: LocationId;
  rewardSp: number;
  rewardXp: number;
}

export const BOUNTY_TEMPLATES: BountyTemplate[] = [
  {
    templateId: 'smooth-panning-80',
    title: 'Silkemyk panorering',
    description: 'Ta 2 bilder med minst 80% panoreringsfokus.',
    conditionType: 'panning_focus',
    targetCount: 2,
    minFocus: 80,
    rewardSp: 180,
    rewardXp: 90
  },
  {
    templateId: 'norwegian-pride',
    title: 'Norsk bilstolthet',
    description: 'Fang 2 Norske ikoner med fri sikt.',
    conditionType: 'category_spot',
    targetCount: 2,
    category: 'norwegian_icon',
    rewardSp: 160,
    rewardXp: 85
  },
  {
    templateId: 'tough-light',
    title: 'Krevende lysforhold',
    description: 'Ta 3 bilder i Regnvær eller Natt.',
    conditionType: 'weather_spot',
    targetCount: 3,
    weathers: ['rain', 'night'],
    rewardSp: 220,
    rewardXp: 110
  },
  {
    templateId: 'golden-magic',
    title: 'Gyllen time',
    description: 'Fang 3 biler i Golden Hour.',
    conditionType: 'weather_spot',
    targetCount: 3,
    weathers: ['golden_hour'],
    rewardSp: 170,
    rewardXp: 85
  },
  {
    templateId: 'jdm-nights',
    title: 'JDM-jeger',
    description: 'Spot 2 JDM-biler med fri sikt.',
    conditionType: 'category_spot',
    targetCount: 2,
    category: 'jdm',
    rewardSp: 210,
    rewardXp: 100
  },
  {
    templateId: 'rare-hunter',
    title: 'Holografisk fangst',
    description: 'Fang 2 Sjeldne, Episke eller Legendariske biler.',
    conditionType: 'rarity_spot',
    targetCount: 2,
    rarities: ['rare', 'epic', 'legendary'],
    rewardSp: 300,
    rewardXp: 150
  },
  {
    templateId: 'combo-streak-5',
    title: 'Stødig på avtrekkeren',
    description: 'Oppnå en combo-rekke på minst 5 vellykkede bilder.',
    conditionType: 'combo_reach',
    targetCount: 5,
    rewardSp: 190,
    rewardXp: 95
  },
  {
    templateId: 'supercar-scout',
    title: 'Eksotisk speider',
    description: 'Fang 1 Superbil eller Hyperbil.',
    conditionType: 'rarity_spot',
    targetCount: 1,
    rarities: ['epic', 'legendary'],
    rewardSp: 320,
    rewardXp: 160
  },
  {
    templateId: 'razor-sharp-92',
    title: 'Knivskarpt magasinbilde',
    description: 'Ta 1 bilde med minst 92% panoreringsfokus.',
    conditionType: 'panning_focus',
    targetCount: 1,
    minFocus: 92,
    rewardSp: 240,
    rewardXp: 120
  },
  {
    templateId: 'muscle-thunder',
    title: 'V8-torden',
    description: 'Fang 2 Muskelbiler eller Klassikere.',
    conditionType: 'category_spot',
    targetCount: 2,
    category: 'classic',
    rewardSp: 185,
    rewardXp: 90
  }
];
