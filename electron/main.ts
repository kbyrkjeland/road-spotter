import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import type { ExportPhotoRequest, GenerateAiPhotoRequest } from '../src/types/desktop';
import type { SaveGame } from '../src/types/game';
import { generateNanoBananaPhoto } from './services/aiStudio';
import { exportPhotoToPictures, loadSaveGame, writeSaveGameAtomic } from './services/storage';

// Native Wayland on Ubuntu/GNOME with automatic X11 fallback
app.commandLine.appendSwitch('ozone-platform-hint', 'auto');
app.commandLine.appendSwitch('enable-features', 'WaylandWindowDecorations');

let mainWindow: BrowserWindow | null = null;
const isSmokeTest = process.argv.includes('--smoke-test');

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1360,
    height: 840,
    minWidth: 1024,
    minHeight: 640,
    show: !isSmokeTest,
    title: 'Road Spotter — BilDex 3D',
    backgroundColor: '#090d14',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  if (isSmokeTest) {
    const rendererErrors: string[] = [];
    win.webContents.on('console-message', (details) => {
      if (details.level === 'error') {
        rendererErrors.push(details.message);
      }
    });
    win.webContents.on('render-process-gone', (_e, details) => {
      console.error('[smoke] Renderer crashed:', details);
      app.exit(1);
    });
    win.webContents.once('did-finish-load', async () => {
      try {
        await new Promise((r) => setTimeout(r, 900));
        const probe = await win.webContents.executeJavaScript(`(async () => {
          const canvas = document.querySelector('canvas');
          const hasBridge = typeof window.roadSpotter === 'object' && typeof window.roadSpotter.loadSave === 'function';
          const save = hasBridge ? await window.roadSpotter.loadSave() : null;
          const hudText = document.body.innerText || '';
          return {
            hasBridge,
            saveSchemaVersion: save ? save.schemaVersion : null,
            hasCanvas: Boolean(canvas),
            canvasWidth: canvas ? canvas.width : 0,
            canvasHeight: canvas ? canvas.height : 0,
            hasHudBrand: hudText.includes('BilDex 3D')
          };
        })()`);
        console.log('[smoke] Probe result:', JSON.stringify(probe));
        if (
          !probe.hasBridge ||
          probe.saveSchemaVersion !== 1 ||
          !probe.hasCanvas ||
          probe.canvasWidth <= 0 ||
          !probe.hasHudBrand ||
          rendererErrors.length > 0
        ) {
          console.error('[smoke] Smoke check failed:', { probe, rendererErrors });
          app.exit(1);
          return;
        }
        console.log('[smoke] SMOKE_TEST_OK');
        app.exit(0);
      } catch (err) {
        console.error('[smoke] Probe threw error:', err);
        app.exit(1);
      }
    });
  }

  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
    }
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void win.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  return win;
}

function registerIpcHandlers(): void {
  const userDataDir = app.getPath('userData');
  const picturesDir = app.getPath('pictures');

  ipcMain.handle('roadspotter:load-save', async () => {
    return loadSaveGame(userDataDir);
  });

  ipcMain.handle('roadspotter:write-save', async (_event, save: SaveGame) => {
    return writeSaveGameAtomic(userDataDir, save);
  });

  ipcMain.handle('roadspotter:export-photo', async (_event, req: ExportPhotoRequest) => {
    return exportPhotoToPictures(picturesDir, req.filename, req.dataUrl);
  });

  ipcMain.handle('roadspotter:generate-ai-photo', async (_event, req: GenerateAiPhotoRequest) => {
    return generateNanoBananaPhoto(userDataDir, req);
  });

  ipcMain.handle('roadspotter:toggle-fullscreen', () => {
    if (!mainWindow) return false;
    const next = !mainWindow.isFullScreen();
    mainWindow.setFullScreen(next);
    return next;
  });

  ipcMain.handle('roadspotter:get-paths', () => ({
    userDataDir,
    picturesDir
  }));
}

app.whenReady().then(() => {
  registerIpcHandlers();
  mainWindow = createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
