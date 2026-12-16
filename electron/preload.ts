import { contextBridge, ipcRenderer } from 'electron';
import type {
  ExportPhotoRequest,
  GenerateAiPhotoRequest,
  RoadSpotterDesktopApi
} from '../src/types/desktop';
import type { SaveGame } from '../src/types/game';

const api: RoadSpotterDesktopApi = {
  loadSave: () => ipcRenderer.invoke('roadspotter:load-save'),
  writeSave: (save: SaveGame) => ipcRenderer.invoke('roadspotter:write-save', save),
  exportPhoto: (req: ExportPhotoRequest) => ipcRenderer.invoke('roadspotter:export-photo', req),
  generateAiPhoto: (req: GenerateAiPhotoRequest) =>
    ipcRenderer.invoke('roadspotter:generate-ai-photo', req),
  toggleFullscreen: () => ipcRenderer.invoke('roadspotter:toggle-fullscreen'),
  getPaths: () => ipcRenderer.invoke('roadspotter:get-paths')
};

contextBridge.exposeInMainWorld('roadSpotter', api);
