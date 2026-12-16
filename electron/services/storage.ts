import { promises as fs } from 'fs';
import path from 'path';
import { createDefaultSave, parseSaveGame } from '../../src/core/saveSchema';
import type { ExportPhotoResult } from '../../src/types/desktop';
import type { SaveGame } from '../../src/types/game';

const SAVE_FILENAME = 'savegame.json';

export function sanitizeFilename(raw: string): string {
  const base = path.basename(raw).replace(/[^a-zA-Z0-9._-]/g, '_');
  const trimmed = base.replace(/^\.+/, '');
  if (!trimmed) {
    return `bildex_${Date.now()}.png`;
  }
  return trimmed.endsWith('.png') || trimmed.endsWith('.jpg') || trimmed.endsWith('.jpeg')
    ? trimmed
    : `${trimmed}.png`;
}

export async function loadSaveGame(userDataDir: string): Promise<SaveGame> {
  const savePath = path.join(userDataDir, SAVE_FILENAME);
  try {
    const text = await fs.readFile(savePath, 'utf8');
    const parsed = JSON.parse(text) as unknown;
    return parseSaveGame(parsed);
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code;
    if (code !== 'ENOENT') {
      console.warn('[storage] Failed to parse savegame.json, returning defaults:', err);
    }
    return createDefaultSave();
  }
}

export async function writeSaveGameAtomic(
  userDataDir: string,
  save: SaveGame
): Promise<{ ok: boolean; error?: string }> {
  const validated = parseSaveGame(save);
  const savePath = path.join(userDataDir, SAVE_FILENAME);
  const tmpPath = path.join(userDataDir, `${SAVE_FILENAME}.tmp.${process.pid}.${Date.now()}`);
  try {
    await fs.mkdir(userDataDir, { recursive: true });
    await fs.writeFile(tmpPath, JSON.stringify(validated, null, 2), 'utf8');
    await fs.rename(tmpPath, savePath);
    return { ok: true };
  } catch (err) {
    try {
      await fs.unlink(tmpPath);
    } catch {
      // ignore cleanup failure
    }
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function exportPhotoToPictures(
  picturesDir: string,
  filename: string,
  dataUrl: string
): Promise<ExportPhotoResult> {
  try {
    const match = /^data:image\/(png|jpeg|jpg);base64,(.+)$/.exec(dataUrl);
    if (!match) {
      return { ok: false, error: 'Invalid image data URL' };
    }
    const safeName = sanitizeFilename(filename);
    const albumDir = path.join(picturesDir, 'BilDex');
    await fs.mkdir(albumDir, { recursive: true });
    const filePath = path.join(albumDir, safeName);
    const buffer = Buffer.from(match[2], 'base64');
    await fs.writeFile(filePath, buffer);
    return { ok: true, filePath };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
