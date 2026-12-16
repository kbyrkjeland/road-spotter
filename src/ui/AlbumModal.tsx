import React from 'react';
import { BookOpen, CheckCircle2, Download, Trash2, X } from 'lucide-react';
import { RARITY_META } from '../data/cars';
import { useGameStore } from '../store/gameStore';

export const AlbumModal: React.FC = () => {
  const {
    save,
    setActiveModal,
    openCarInDex,
    exportPhotoToDisk,
    deletePhoto,
    setWatermarkOnExport
  } = useGameStore();

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-6">
      <div className="w-full max-w-5xl h-[84vh] bg-slate-950 border border-slate-700/80 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-white">Fotoalbum ({save.photos.length})</h2>
            <p className="text-xs text-slate-400">
              Eksporter skarpe bilder direkte til Bilder/BilDex-mappen på PC-en din.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={save.settings.watermarkOnExport}
                onChange={(e) => setWatermarkOnExport(e.target.checked)}
                className="rounded accent-sky-500"
              />
              EXIF-vannmerke ved eksport
            </label>
            <button
              onClick={() => setActiveModal('none')}
              className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {save.photos.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 gap-2">
            <p className="text-sm font-medium">Ingen bilder tatt ennå.</p>
            <p className="text-xs">Sikt på en bil langs veien og hold venstre museknapp for å panorere!</p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
              {save.photos.map((photo) => (
                <div
                  key={photo.id}
                  className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => openCarInDex(photo.carId)}
                    className="relative aspect-[16/10] w-full shrink-0 bg-black group cursor-pointer text-left overflow-hidden"
                    title={`Åpne ${photo.carName} i BilDex (3D-modell og detaljer)`}
                  >
                    <img
                      src={photo.imageDataUrl}
                      alt={photo.carName}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                    <span
                      className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase text-white"
                      style={{ backgroundColor: RARITY_META[photo.rarity].color }}
                    >
                      {RARITY_META[photo.rarity].label}
                    </span>
                    {photo.isOccluded && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold">
                        BLOKKERT
                      </span>
                    )}
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-slate-950/80 border border-white/15 text-[10px] font-semibold text-sky-200 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                      <BookOpen className="w-3 h-3" /> Se i BilDex
                    </span>
                  </button>

                  <div className="p-3 space-y-2 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openCarInDex(photo.carId)}
                          className="font-bold text-sm text-white hover:text-sky-300 underline-offset-2 hover:underline truncate text-left cursor-pointer"
                          title={`Se ${photo.carName} i BilDex`}
                        >
                          {photo.carName}
                        </button>
                        <span className="font-mono text-xs font-bold text-amber-300 shrink-0">
                          +{photo.spEarned} SP
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-1">
                        {photo.exif.locationName} • {photo.exif.weatherName} • Fokus {photo.focusPercent}%
                      </div>
                      <div className="text-[10px] font-mono text-sky-400/90 mt-0.5">
                        {photo.exif.focalLengthMm}mm {photo.exif.aperture} {photo.exif.shutterSpeed} ISO{' '}
                        {photo.exif.iso}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => openCarInDex(photo.carId)}
                        className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-semibold cursor-pointer"
                        title="Åpne bilmodell og detaljer i BilDex"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                        BilDex
                      </button>
                      <button
                        onClick={() => void exportPhotoToDisk(photo.id)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 text-xs font-semibold cursor-pointer"
                      >
                        {photo.exportedPath ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            Eksporter igjen
                          </>
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5" />
                            Eksporter PNG
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => deletePhoto(photo.id)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/70 text-slate-400 hover:text-rose-300 cursor-pointer"
                        title="Slett bilde"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
