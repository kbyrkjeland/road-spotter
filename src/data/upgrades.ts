import type { UpgradeTrackId } from '../types/game';

export interface UpgradeTrackSpec {
  id: UpgradeTrackId;
  name: string;
  description: string;
  maxLevel: number;
  costs: number[]; // cost to upgrade from level L -> L+1 (index 0 = lv1->lv2)
  effectSummary: (level: number) => string;
}

export const CAR_MEET_RUMOR_COST_SP = 150;
export const CAR_MEET_RUMOR_DURATION_SEC = 30;

export const UPGRADE_TRACKS: UpgradeTrackSpec[] = [
  {
    id: 'gimbal',
    name: '3D Gimbal-stabilisator',
    description: 'Øker søkerradiusen og akselererer opplading av panoreringsfokus.',
    maxLevel: 5,
    costs: [180, 380, 720, 1250],
    effectSummary: (level) => `+${(level - 1) * 18}% søkerradius, +${(level - 1) * 25}% fokushastighet`
  },
  {
    id: 'shutter_zoom',
    name: 'Hurtiglukker & Telezoom',
    description: 'Reduserer lukkerforsinkelsen og øker maks optisk telezoom.',
    maxLevel: 5,
    costs: [200, 420, 800, 1400],
    effectSummary: (level) => {
      const maxZoom = (1.5 + (level - 1) * 0.25).toFixed(2);
      const cooldownMs = Math.max(260, 900 - (level - 1) * 160);
      return `Maks ${maxZoom}x zoom, ${cooldownMs} ms lukker`;
    }
  },
  {
    id: 'radar',
    name: 'Trafikkradar Pro',
    description: 'Gir lyd- og visuelt varsel før Sjeldne, Episke eller Legendariske biler ankommer (+15% SP på maks nivå).',
    maxLevel: 3,
    costs: [320, 950],
    effectSummary: (level) => {
      if (level === 1) return 'Passiv (oppgrader til Nivå 2 for radarvarsel)';
      if (level === 2) return 'Aktivt lyd- og HUD-varsel for Sjeldne+';
      return 'Aktivt varsel + 15% SP-bonus på alle bilder';
    }
  },
  {
    id: 'magazine',
    name: 'Bilmagasin-kontrakt',
    description: 'Øker grunnhonoraret i SP med +20% per nivå.',
    maxLevel: 5,
    costs: [250, 520, 980, 1750],
    effectSummary: (level) => `+${(level - 1) * 20}% SP-honorar`
  }
];

export const UPGRADE_TRACK_BY_ID: Record<UpgradeTrackId, UpgradeTrackSpec> = Object.fromEntries(
  UPGRADE_TRACKS.map((u) => [u.id, u])
) as Record<UpgradeTrackId, UpgradeTrackSpec>;
