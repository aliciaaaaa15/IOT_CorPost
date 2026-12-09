// src/constants/settings.ts
export interface IntervalOption {
  seconds: number;
  title: string;
  batteryEstimate: string;
  badge: string;
}

export interface ToleranceOption {
  degrees: number;
  label: string;
}

export const SAMPLING_INTERVALS: IntervalOption[] = [
  {
    seconds: 60,
    title: 'Intensive • 1 min',
    batteryEstimate: '~24 days battery life',
    badge: 'Rehab',
  },
  {
    seconds: 180,
    title: 'Normal • 3 min (Default)',
    batteryEstimate: '~36 days battery life',
    badge: 'Selected',
  },
  {
    seconds: 300,
    title: 'Battery Saver • 5 min',
    batteryEstimate: '~58 days battery life',
    badge: 'Eco',
  },
];

export const TOLERANCE_OPTIONS: ToleranceOption[] = [
  { degrees: 5, label: 'Strict (±5°)' },
  { degrees: 10, label: 'Normal (±10°)' },
  { degrees: 15, label: 'Relaxed (±15°)' },
];