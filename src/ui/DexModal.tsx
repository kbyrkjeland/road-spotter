import React, { useMemo, useState } from 'react';
import { Lock, Sparkles, X } from 'lucide-react';
import { CAR_BY_ID, CARS, CATEGORY_LABELS, RARITY_META } from '../data/cars';
import { useGameStore } from '../store/gameStore';
import type { CarCategoryId, RarityId } from '../types/game';
import { CarTurntablePreview } from './CarTurntablePreview';

const RARITY_ORDER: RarityId[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

function getCardStyleClass(rarity: RarityId, discovered: boolean): string {
  if (!discovered) {
    return 'bg-slate-900/70 border-slate-800 text-slate-500';
  }
  switch (rarity) {
    case 'rare':
      return 'holo-rare border-blue-400/70 shadow-lg shadow-blue-900/30';
    case 'epic':
      return 'holo-epic border-purple-400/75 shadow-lg shadow-purple-900/30';
    case 'legendary':
      return 'holo-legendary border-amber-400/85 shadow-lg shadow-amber-900/40';
    case 'uncommon':
      return 'bg-emerald-950/40 border-emerald-500/50';
    default:
      return 'bg-slate-900/90 border-slate-700';
  }
}

export const DexModal: React.FC = () => {
  const {
    save,
    selectedDexCarId,
    setSelectedDexCarId,
    setActiveModal,
    generateAiStudioPhoto,
    aiGeneratingCarId
  } = useGameStore();
  const [rarityFilter, setRarityFilter] = useState<RarityId | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<CarCategoryId | 'all'>('all');

  const selectedCar = selectedDexCarId ? CAR_BY_ID[selectedDexCarId] ?? null : null;

  const discoveredSet = useMemo(() => new Set(save.discoveredIds), [save.discoveredIds]);

  const filteredCars = useMemo(() => {
    return CARS.filter((c) => {
      if (rarityFilter !== 'all' && c.rarity !== rarityFilter) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      return true;
    });
  }, [rarityFilter, categoryFilter]);

  const latestPhotoForCar = (carId: string) =>
    save.photos.find((p) => p.carId === carId && !p.isOccluded)?.imageDataUrl;

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-6">
      <div className="w-full max-w-6xl h-[86vh] bg-slate-950 border border-slate-700/80 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-white">
              BilDex — Samleoversikt ({save.discoveredIds.length}/{CARS.length})
            </h2>
            <p className="text-xs text-slate-400">
              Klikk på en oppdaget bil for 3D-inspeksjon, fakta og Nano Banana AI-fotostudio.
            </p>
          </div>
          <button
            onClick={() => setActiveModal('none')}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 px-6 py-3 border-b border-slate-800/80 bg-slate-900/40">
          <button
            onClick={() => setRarityFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
              rarityFilter === 'all' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Alle sjeldenheter
          </button>
          {RARITY_ORDER.map((r) => (
            <button
              key={r}
              onClick={() => setRarityFilter(r)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer border ${
                rarityFilter === r
                  ? 'border-white text-white'
                  : 'border-transparent bg-slate-800/80 text-slate-300'
              }`}
              style={rarityFilter === r ? { backgroundColor: RARITY_META[r].color } : undefined}
            >
              {RARITY_META[r].label}
            </button>
          ))}

          <div className="h-4 w-px bg-slate-700 mx-1" />

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as CarCategoryId | 'all')}
            className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 cursor-pointer"
          >
            <option value="all">Alle kategorier</option>
            {(Object.keys(CATEGORY_LABELS) as CarCategoryId[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-hidden flex">
          {/* Card Grid */}
          <div className="flex-1 min-h-0 overflow-y-auto p-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 items-start">
              {filteredCars.map((car) => {
                const discovered = discoveredSet.has(car.id);
                const aiPhoto = save.aiStudioImages[car.id];
                const snapPhoto = latestPhotoForCar(car.id);
                const previewImg = aiPhoto ?? snapPhoto;

                return (
                  <button
                    key={car.id}
                    onClick={() => discovered && setSelectedDexCarId(car.id)}
                    className={`text-left rounded-xl border p-3 transition flex flex-col gap-2 ${getCardStyleClass(
                      car.rarity,
                      discovered
                    )} ${
                      selectedDexCarId === car.id ? 'ring-2 ring-sky-400' : ''
                    } ${discovered ? 'cursor-pointer hover:scale-[1.02]' : 'cursor-default opacity-75'}`}
                  >
                    <div className="h-24 w-full shrink-0 rounded-lg bg-slate-950/80 overflow-hidden flex items-center justify-center relative">
                      {discovered && previewImg ? (
                        <img
                          src={previewImg}
                          alt={car.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : discovered ? (
                        <div
                          className="w-16 h-8 rounded-md border border-white/25 shadow-inner"
                          style={{ backgroundColor: car.primaryColor }}
                        />
                      ) : (
                        <Lock className="w-6 h-6 text-slate-600" />
                      )}
                      <span
                        className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase text-white"
                        style={{
                          backgroundColor: discovered ? RARITY_META[car.rarity].color : '#334155'
                        }}
                      >
                        {RARITY_META[car.rarity].label}
                      </span>
                      {aiPhoto && (
                        <span className="absolute top-1.5 right-1.5 bg-amber-500 text-slate-950 text-[9px] font-bold px-1.5 py-0.5 rounded">
                          AI-STUDIO
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-xs text-white truncate">
                        {discovered ? car.name : '??? Ukjent bil'}
                      </div>
                      <div className="text-[11px] text-slate-300/80 flex items-center justify-between mt-0.5">
                        <span>{CATEGORY_LABELS[car.category]}</span>
                        <span className="font-mono">{car.year}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail + 3D Turntable + Nano Banana AI Studio Sidebar */}
          {selectedCar && (
            <div className="w-96 border-l border-slate-800 bg-slate-900/70 p-5 overflow-y-auto flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase text-white mb-1"
                    style={{ backgroundColor: RARITY_META[selectedCar.rarity].color }}
                  >
                    {RARITY_META[selectedCar.rarity].label} • {CATEGORY_LABELS[selectedCar.category]}
                  </span>
                  <h3 className="text-lg font-bold text-white">{selectedCar.name}</h3>
                  <div className="text-xs text-slate-400">Årsmodell {selectedCar.year}</div>
                </div>
                <button
                  onClick={() => setSelectedDexCarId(null)}
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <CarTurntablePreview car={selectedCar} />

              {/* Specs */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-950/80 rounded-lg p-2 border border-slate-800">
                  <div className="text-[10px] text-slate-400 font-mono">EFFEKT</div>
                  <div className="text-sm font-bold text-white">{selectedCar.stats.horsepower} hk</div>
                </div>
                <div className="bg-slate-950/80 rounded-lg p-2 border border-slate-800">
                  <div className="text-[10px] text-slate-400 font-mono">0–100</div>
                  <div className="text-sm font-bold text-white">{selectedCar.stats.zeroToHundred}s</div>
                </div>
                <div className="bg-slate-950/80 rounded-lg p-2 border border-slate-800">
                  <div className="text-[10px] text-slate-400 font-mono">TOPPFART</div>
                  <div className="text-sm font-bold text-white">{selectedCar.stats.topSpeedKmh} km/t</div>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-lg border border-slate-800">
                {selectedCar.trivia}
              </p>

              {/* Nano Banana AI-fotostudio */}
              <div className="space-y-2">
                <button
                  disabled={aiGeneratingCarId === selectedCar.id}
                  onClick={() => void generateAiStudioPhoto(selectedCar)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-60 transition shadow-lg"
                >
                  <Sparkles className="w-4 h-4" />
                  {aiGeneratingCarId === selectedCar.id
                    ? 'Genererer studiobilde...'
                    : 'Nano Banana AI-foto'}
                </button>

                {save.aiStudioImages[selectedCar.id] && (
                  <div className="rounded-xl overflow-hidden border border-amber-400/50">
                    <img
                      src={save.aiStudioImages[selectedCar.id]}
                      alt={`${selectedCar.name} Studio`}
                      className="w-full object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
