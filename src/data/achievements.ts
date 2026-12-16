export interface AchievementSpec {
  id: string;
  title: string;
  description: string;
  icon: string;
  rewardSp: number;
}

export const ACHIEVEMENTS: AchievementSpec[] = [
  {
    id: 'first-spot',
    title: 'Første klikk',
    description: 'Ta ditt første vellykkede bilbilde.',
    icon: 'camera',
    rewardSp: 75
  },
  {
    id: 'panning-master',
    title: 'Panoreringsmester',
    description: 'Ta et bilde med minst 95% panoreringsfokus.',
    icon: 'crosshair',
    rewardSp: 180
  },
  {
    id: 'night-owl',
    title: 'Nattugle',
    description: 'Fang en bil i Natt-modus.',
    icon: 'moon',
    rewardSp: 120
  },
  {
    id: 'rain-rally',
    title: 'Rally i regnet',
    description: 'Fang en rally-legende (Impreza WRC, Escort Cosworth, Evo VI eller Lancia Delta) i Regnvær.',
    icon: 'cloud-rain',
    rewardSp: 260
  },
  {
    id: 'norwegian-collector',
    title: 'Norsk bilhistorie',
    description: 'Oppdag alle 6 Norske ikoner i BilDex.',
    icon: 'flag',
    rewardSp: 450
  },
  {
    id: 'legendary-encounter',
    title: 'Legendarisk møte',
    description: 'Fang din første Legendariske hyperbil.',
    icon: 'crown',
    rewardSp: 500
  },
  {
    id: 'combo-10',
    title: 'Ustoppelig fotograf',
    description: 'Oppnå en combo-rekke på 10.',
    icon: 'flame',
    rewardSp: 220
  },
  {
    id: 'dex-halfway',
    title: 'Halvveis i BilDex',
    description: 'Oppdag 18 unike bilmodeller.',
    icon: 'book-open',
    rewardSp: 600
  },
  {
    id: 'dex-complete',
    title: 'Komplett BilDex-mester',
    description: 'Oppdag alle 36 unike biler i Road Spotter.',
    icon: 'trophy',
    rewardSp: 2000
  }
];
