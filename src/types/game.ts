export type RarityId = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type CarCategoryId =
  | 'norwegian_icon'
  | 'jdm'
  | 'gatebil'
  | 'classic'
  | 'modern'
  | 'muscle'
  | 'supercar'
  | 'hypercar';

export type BodyStyleId =
  | 'wagon'
  | 'micro_ev'
  | 'hatchback'
  | 'sedan'
  | 'rally'
  | 'coupe'
  | 'muscle'
  | 'supercar'
  | 'hypercar';

export type EngineProfileId =
  | 'ev'
  | 'inline4'
  | 'boxer_rally'
  | 'inline6_jdm'
  | 'v8_muscle'
  | 'v10_v12_exotic';

export type LiveryId = 'none' | 'rally_555' | 'racing_stripes' | 'two_tone' | 'motorsport_tri';

export type LocationId =
  | 'bygdevei'
  | 'oslo_sentrum'
  | 'e6_motorvei'
  | 'trollstigen'
  | 'rudskogen';

export type WeatherId = 'daylight' | 'golden_hour' | 'rain' | 'night';

export type UpgradeTrackId = 'gimbal' | 'shutter_zoom' | 'radar' | 'magazine';

export interface CarStats {
  horsepower: number;
  topSpeedKmh: number;
  zeroToHundred: number;
}

export interface CarSpec {
  id: string;
  name: string;
  year: number;
  rarity: RarityId;
  category: CarCategoryId;
  baseSp: number;
  bodyStyle: BodyStyleId;
  engineProfile: EngineProfileId;
  primaryColor: string;
  accentColor: string;
  wheelColor: string;
  hasUnderglow: boolean;
  hasSpoiler: boolean;
  livery?: LiveryId;
  stats: CarStats;
  trivia: string;
  locations: LocationId[];
  rainBoost?: number;
  modelPath?: string;
}

export interface LocationSpec {
  id: LocationId;
  name: string;
  subtitle: string;
  speedLimitKmh: number;
  unlockCostSp: number;
  trafficIntervalSec: [number, number];
  oncomingChance: number;
  rarityWeights: Record<RarityId, number>;
  categoryWeights: Partial<Record<CarCategoryId, number>>;
}

export interface WeatherSpec {
  id: WeatherId;
  name: string;
  shortcut: string;
  spMultiplier: number;
  description: string;
  isoBase: number;
}

export interface UpgradeState {
  gimbal: number;       // 1..5
  shutter_zoom: number; // 1..5
  radar: number;        // 1..3
  magazine: number;     // 1..5
}

export interface ExifData {
  focalLengthMm: number;
  shutterSpeed: string;
  aperture: string;
  iso: number;
  focusPercent: number;
  weatherName: string;
  locationName: string;
  capturedAt: string;
}

export interface CapturedPhoto {
  id: string;
  carId: string;
  carName: string;
  rarity: RarityId;
  locationId: LocationId;
  weatherId: WeatherId;
  spEarned: number;
  focusPercent: number;
  isOccluded: boolean;
  isNewDiscovery: boolean;
  exif: ExifData;
  imageDataUrl: string;
  exportedPath?: string;
}

export type BountyConditionType =
  | 'panning_focus'
  | 'category_spot'
  | 'weather_spot'
  | 'rarity_spot'
  | 'combo_reach'
  | 'location_spot';

export interface ActiveBounty {
  id: string;
  templateId: string;
  title: string;
  description: string;
  conditionType: BountyConditionType;
  targetCount: number;
  progress: number;
  minFocus?: number;
  category?: CarCategoryId;
  weathers?: WeatherId[];
  rarities?: RarityId[];
  locationId?: LocationId;
  rewardSp: number;
  rewardXp: number;
}

export interface SaveGame {
  schemaVersion: 1;
  sp: number;
  xp: number;
  combo: number;
  bestCombo: number;
  totalPhotos: number;
  discoveredIds: string[];
  aiStudioImages: Record<string, string>;
  photos: CapturedPhoto[];
  unlockedLocations: LocationId[];
  currentLocationId: LocationId;
  currentWeatherId: WeatherId;
  upgrades: UpgradeState;
  activeBounties: ActiveBounty[];
  completedBountyCount: number;
  unlockedAchievements: string[];
  settings: {
    masterVolume: number;
    muted: boolean;
    watermarkOnExport: boolean;
    aimAssist: boolean;
  };
}
