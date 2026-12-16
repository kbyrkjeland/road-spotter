import React, { useState } from 'react';
import { Award, Check, Lock, MapPin, Sparkles, Wrench, X } from 'lucide-react';
import { getNextUpgradeCost } from '../core/upgrades';
import { ACHIEVEMENTS } from '../data/achievements';
import { LOCATIONS } from '../data/locations';
import { CAR_MEET_RUMOR_COST_SP, UPGRADE_TRACKS } from '../data/upgrades';
import { useGameStore } from '../store/gameStore';

export const ShopModal: React.FC = () => {
  const {
    save,
    carMeetSecondsLeft,
    setActiveModal,
    buyUpgrade,
    activateCarMeetRumor,
    selectOrUnlockLocation
  } = useGameStore();
  const [tab, setTab] = useState<'gear' | 'locations' | 'achievements'>('gear');

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-6">
      <div className="w-full max-w-4xl h-[82vh] bg-slate-950 border border-slate-700/80 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-white">Kamerabutikk, Veier & Prestasjoner</h2>
            <p className="text-xs text-slate-400">
              Saldo:{' '}
              <span className="font-mono font-bold text-amber-300">
                {save.sp.toLocaleString('nb-NO')} SP
              </span>{' '}
              • XP: <span className="font-mono text-sky-300">{save.xp.toLocaleString('nb-NO')}</span>
            </p>
          </div>
          <button
            onClick={() => setActiveModal('none')}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 px-6 py-3 border-b border-slate-800 bg-slate-900/40">
          <button
            onClick={() => setTab('gear')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'gear' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" /> Kamerautstyr
          </button>
          <button
            onClick={() => setTab('locations')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'locations' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" /> Spotter-steder ({save.unlockedLocations.length}/
            {LOCATIONS.length})
          </button>
          <button
            onClick={() => setTab('achievements')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'achievements' ? 'bg-purple-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Award className="w-3.5 h-3.5" /> Prestasjoner ({save.unlockedAchievements.length}/
            {ACHIEVEMENTS.length})
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {tab === 'gear' && (
            <>
              {/* Consumable: Biltreff-rykte */}
              <div className="rounded-xl bg-gradient-to-r from-amber-950/70 to-orange-950/60 border border-amber-500/50 p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 font-bold text-amber-200">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    Biltreff-rykte (Forbruksvare — 30 sek)
                  </div>
                  <p className="text-xs text-amber-100/80 mt-1">
                    Aktiverer 30 sekunder med 3× høyere sannsynlighet for Sjeldne, Episke og
                    Legendariske biler!
                  </p>
                </div>
                <button
                  disabled={carMeetSecondsLeft > 0 || save.sp < CAR_MEET_RUMOR_COST_SP}
                  onClick={activateCarMeetRumor}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-mono font-bold text-xs cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {carMeetSecondsLeft > 0
                    ? `Aktiv (${carMeetSecondsLeft}s)`
                    : `Aktiver • ${CAR_MEET_RUMOR_COST_SP} SP`}
                </button>
              </div>

              {/* 4 Upgrade Tracks */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {UPGRADE_TRACKS.map((track) => {
                  const level = save.upgrades[track.id];
                  const nextCost = getNextUpgradeCost(save.upgrades, track.id);
                  const isMax = nextCost === null;
                  const canAfford = nextCost !== null && save.sp >= nextCost;

                  return (
                    <div
                      key={track.id}
                      className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-sm text-white">{track.name}</h3>
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-sky-300">
                            Nivå {level}/{track.maxLevel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{track.description}</p>
                        <div className="text-xs text-emerald-300 font-mono mt-2">
                          Nå: {track.effectSummary(level)}
                        </div>
                      </div>

                      <button
                        disabled={isMax || !canAfford}
                        onClick={() => buyUpgrade(track.id)}
                        className={`w-full py-2 rounded-lg text-xs font-bold font-mono cursor-pointer transition ${
                          isMax
                            ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 cursor-default'
                            : canAfford
                              ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isMax ? 'MAKS NIVÅ OPPNÅDD' : `Oppgrader til Nivå ${level + 1} • ${nextCost} SP`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'locations' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {LOCATIONS.map((loc) => {
                const unlocked = save.unlockedLocations.includes(loc.id);
                const active = save.currentLocationId === loc.id;
                const canAfford = save.sp >= loc.unlockCostSp;

                return (
                  <div
                    key={loc.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                      active
                        ? 'bg-sky-950/40 border-sky-400'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-sm text-white">{loc.name}</h3>
                        <span className="font-mono text-xs text-slate-400">
                          {loc.id === 'rudskogen' ? 'Fri fart' : `${loc.speedLimitKmh} km/t`}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{loc.subtitle}</p>
                    </div>

                    <button
                      disabled={!unlocked && !canAfford}
                      onClick={() => {
                        selectOrUnlockLocation(loc.id);
                        if (unlocked || canAfford) setActiveModal('none');
                      }}
                      className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-sky-500/30 border border-sky-400 text-sky-200'
                          : unlocked
                            ? 'bg-slate-800 hover:bg-slate-700 text-white'
                            : canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {active ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Aktivt sted
                        </>
                      ) : unlocked ? (
                        'Reis hit'
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" /> Lås opp • {loc.unlockCostSp} SP
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'achievements' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = save.unlockedAchievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                      unlocked
                        ? 'bg-purple-950/35 border-purple-400/60'
                        : 'bg-slate-900/60 border-slate-800 opacity-70'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm text-white flex items-center gap-2">
                        {unlocked && <Check className="w-4 h-4 text-emerald-400" />}
                        {ach.title}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">{ach.description}</div>
                    </div>
                    <span className="font-mono text-xs font-bold text-amber-300 whitespace-nowrap">
                      +{ach.rewardSp} SP
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
