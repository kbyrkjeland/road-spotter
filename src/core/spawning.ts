import { CARS } from '../data/cars';
import { LOCATION_BY_ID } from '../data/locations';
import type { CarSpec, LocationId, WeatherId } from '../types/game';

export interface SpawnOptions {
  locationId: LocationId;
  weatherId: WeatherId;
  carMeetBoostActive?: boolean;
  rng?: () => number;
}

export function getCandidateCarsForLocation(locationId: LocationId): CarSpec[] {
  const matching = CARS.filter((car) => car.locations.includes(locationId));
  return matching.length > 0 ? matching : CARS;
}

export function computeCarSpawnWeight(
  car: CarSpec,
  locationId: LocationId,
  weatherId: WeatherId,
  carMeetBoostActive: boolean
): number {
  const location = LOCATION_BY_ID[locationId];
  let weight = location.rarityWeights[car.rarity];

  const catMult = location.categoryWeights[car.category] ?? 1.0;
  weight *= catMult;

  if (weatherId === 'rain' && car.rainBoost) {
    weight *= car.rainBoost;
  }

  if (weatherId === 'night' && (car.hasUnderglow || car.category === 'jdm' || car.category === 'hypercar')) {
    weight *= 1.35;
  }

  if (carMeetBoostActive && (car.rarity === 'rare' || car.rarity === 'epic' || car.rarity === 'legendary')) {
    weight *= 3.0;
  }

  return Math.max(0.01, weight);
}

export function pickSpawnCar(options: SpawnOptions): CarSpec {
  const rng = options.rng ?? Math.random;
  const boost = Boolean(options.carMeetBoostActive);
  const candidates = getCandidateCarsForLocation(options.locationId);

  const weights = candidates.map((car) =>
    computeCarSpawnWeight(car, options.locationId, options.weatherId, boost)
  );
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  let roll = Math.max(0, Math.min(0.999999, rng())) * totalWeight;
  for (let i = 0; i < candidates.length; i++) {
    roll -= weights[i];
    if (roll <= 0) {
      return candidates[i];
    }
  }
  return candidates[candidates.length - 1];
}
