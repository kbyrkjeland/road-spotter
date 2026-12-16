import { describe, expect, it } from 'vitest';
import { computeCarSpawnWeight, pickSpawnCar } from '../src/core/spawning';
import { CAR_BY_ID, CARS } from '../src/data/cars';
import { LOCATIONS } from '../src/data/locations';
import { WEATHERS } from '../src/data/weather';

describe('spawning', () => {
  it('contains all 36 cars from the functional specification and 6 Norwegian icons', () => {
    expect(CARS.length).toBe(36);
    expect(new Set(CARS.map((c) => c.id)).size).toBe(36);
    expect(CARS.filter((c) => c.category === 'norwegian_icon')).toHaveLength(6);
    for (const car of CARS) {
      expect(car.locations.length).toBeGreaterThan(0);
    }
  });

  it('picks a valid car for every location and weather combination', () => {
    for (const loc of LOCATIONS) {
      for (const weather of WEATHERS) {
        for (const r of [0, 0.25, 0.5, 0.75, 0.999]) {
          const car = pickSpawnCar({
            locationId: loc.id,
            weatherId: weather.id,
            rng: () => r
          });
          expect(car).toBeDefined();
          expect(car.locations).toContain(loc.id);
        }
      }
    }
  });

  it('boosts rally legends in rain and exotics during Biltreff-rykte', () => {
    const impreza = CAR_BY_ID['subaru-impreza-wrc-2003'];
    const dryWeight = computeCarSpawnWeight(impreza, 'bygdevei', 'daylight', false);
    const rainWeight = computeCarSpawnWeight(impreza, 'bygdevei', 'rain', false);
    expect(rainWeight).toBeGreaterThan(dryWeight * 2);

    const jesko = CAR_BY_ID['koenigsegg-jesko-attack'];
    const normalExotic = computeCarSpawnWeight(jesko, 'trollstigen', 'daylight', false);
    const rumorExotic = computeCarSpawnWeight(jesko, 'trollstigen', 'daylight', true);
    expect(rumorExotic).toBeCloseTo(normalExotic * 3, 2);
  });
});
