import type { WeatherId, WeatherSpec } from '../types/game';

export const WEATHERS: WeatherSpec[] = [
  {
    id: 'daylight',
    name: 'Dagslys',
    shortcut: '1',
    spMultiplier: 1.0,
    description: 'Klart sollys, skarpe skygger og god oversikt.',
    isoBase: 100
  },
  {
    id: 'golden_hour',
    name: 'Golden Hour',
    shortcut: '2',
    spMultiplier: 1.25,
    description: 'Lav kveldssol, varme oransje toner og lange skygger.',
    isoBase: 200
  },
  {
    id: 'rain',
    name: 'Regnvær',
    shortcut: '3',
    spMultiplier: 1.35,
    description: 'Tett regn, speilblank asfalt og økt sjanse for rally-legender.',
    isoBase: 640
  },
  {
    id: 'night',
    name: 'Natt',
    shortcut: '4',
    spMultiplier: 1.5,
    description: 'Stjernehimmel, frontlyktkjegler og underglow-neon.',
    isoBase: 1600
  }
];

export const WEATHER_BY_ID: Record<WeatherId, WeatherSpec> = Object.fromEntries(
  WEATHERS.map((w) => [w.id, w])
) as Record<WeatherId, WeatherSpec>;
