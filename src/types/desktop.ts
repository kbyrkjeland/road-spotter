import type { SaveGame } from './game';

export interface ExportPhotoRequest {
  filename: string;
  dataUrl: string;
}

export interface ExportPhotoResult {
  ok: boolean;
  filePath?: string;
  error?: string;
}

export interface GenerateAiPhotoRequest {
  carId: string;
  carName: string;
  year: number;
  category: string;
  locationName: string;
}

export interface GenerateAiPhotoResult {
  mode: 'cloud' | 'offline_fallback';
  dataUrl?: string;
  reason?: string;
}

export interface DesktopPaths {
  userDataDir: string;
  picturesDir: string;
}

export interface RoadSpotterDesktopApi {
  loadSave: () => Promise<SaveGame>;
  writeSave: (save: SaveGame) => Promise<{ ok: boolean; error?: string }>;
  exportPhoto: (req: ExportPhotoRequest) => Promise<ExportPhotoResult>;
  generateAiPhoto: (req: GenerateAiPhotoRequest) => Promise<GenerateAiPhotoResult>;
  toggleFullscreen: () => Promise<boolean>;
  getPaths: () => Promise<DesktopPaths>;
}

declare global {
  interface Window {
    roadSpotter?: RoadSpotterDesktopApi;
  }
}
