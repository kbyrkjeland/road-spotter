import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { generateNanoBananaPhoto } from '../electron/services/aiStudio';

describe('aiStudio service', () => {
  let tempDir: string;
  const originalKey = process.env.GEMINI_API_KEY;

  beforeEach(async () => {
    delete process.env.GEMINI_API_KEY;
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'road-spotter-ai-'));
  });

  afterEach(async () => {
    if (originalKey !== undefined) {
      process.env.GEMINI_API_KEY = originalKey;
    }
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('returns offline_fallback cleanly when no API key is configured', async () => {
    const res = await generateNanoBananaPhoto(tempDir, {
      carId: 'volvo-240-gl',
      carName: 'Volvo 240 GL',
      year: 1988,
      category: 'norwegian_icon',
      locationName: 'Bygdevei'
    });

    expect(res.mode).toBe('offline_fallback');
    expect(res.reason).toContain('3D Studio');
  });
});
