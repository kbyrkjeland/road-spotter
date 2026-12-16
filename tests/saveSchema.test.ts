import { describe, expect, it } from 'vitest';
import { createDefaultSave, parseSaveGame } from '../src/core/saveSchema';

describe('saveSchema', () => {
  it('round-trips a valid SaveGame cleanly', () => {
    const original = createDefaultSave(() => 0.15);
    original.sp = 950;
    original.discoveredIds = ['volvo-240-gl', 'koenigsegg-jesko-attack'];
    original.unlockedLocations = ['bygdevei', 'oslo_sentrum', 'e6_motorvei'];
    original.currentLocationId = 'e6_motorvei';
    original.upgrades.gimbal = 4;

    const restored = parseSaveGame(JSON.parse(JSON.stringify(original)));
    expect(restored.sp).toBe(950);
    expect(restored.discoveredIds).toEqual(['volvo-240-gl', 'koenigsegg-jesko-attack']);
    expect(restored.currentLocationId).toBe('e6_motorvei');
    expect(restored.upgrades.gimbal).toBe(4);
    expect(restored.activeBounties).toHaveLength(3);
  });

  it('recovers gracefully from corrupt or out-of-bounds payloads', () => {
    const recovered = parseSaveGame({
      sp: -500,
      currentLocationId: 'unknown_road',
      currentWeatherId: 'tornado',
      upgrades: { gimbal: 99, radar: -2 }
    });
    expect(recovered.sp).toBe(0);
    expect(recovered.currentLocationId).toBe('bygdevei');
    expect(recovered.currentWeatherId).toBe('daylight');
    expect(recovered.upgrades.gimbal).toBe(5);
    expect(recovered.upgrades.radar).toBe(1);
    expect(recovered.activeBounties).toHaveLength(3);
  });
});
