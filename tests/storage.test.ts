import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  exportPhotoToPictures,
  loadSaveGame,
  sanitizeFilename,
  writeSaveGameAtomic
} from '../electron/services/storage';
import { createDefaultSave } from '../src/core/saveSchema';

describe('electron storage service', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'road-spotter-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('writes and reloads savegame.json atomically without leaving temp files', async () => {
    const save = createDefaultSave(() => 0.2);
    save.sp = 1337;
    save.discoveredIds = ['troll-sportcoupe-1956'];

    const writeRes = await writeSaveGameAtomic(tempDir, save);
    expect(writeRes.ok).toBe(true);

    const files = await fs.readdir(tempDir);
    expect(files).toEqual(['savegame.json']);

    const loaded = await loadSaveGame(tempDir);
    expect(loaded.sp).toBe(1337);
    expect(loaded.discoveredIds).toEqual(['troll-sportcoupe-1956']);
  });

  it('returns default save if savegame.json is corrupt', async () => {
    await fs.writeFile(path.join(tempDir, 'savegame.json'), '{not valid json', 'utf8');
    const loaded = await loadSaveGame(tempDir);
    expect(loaded.schemaVersion).toBe(1);
    expect(loaded.activeBounties).toHaveLength(3);
  });

  it('exports sanitized PNG photos into BilDex folder and blocks path traversal', async () => {
    expect(sanitizeFilename('../../etc/passwd')).toBe('passwd.png');

    const tinyPngBase64 =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const res = await exportPhotoToPictures(tempDir, '../volvo 240!.png', tinyPngBase64);
    expect(res.ok).toBe(true);
    expect(res.filePath).toBe(path.join(tempDir, 'BilDex', 'volvo_240_.png'));

    const stat = await fs.stat(res.filePath!);
    expect(stat.size).toBeGreaterThan(20);
  });
});
