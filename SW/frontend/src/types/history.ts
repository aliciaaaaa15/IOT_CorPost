// src/types/history.ts
export type HistoryPeriod = 'day' | 'week' | 'month';

export interface HourlyBarData {
  label: string;       // Ej: '08', '09', ... '18'
  goodPct: number;     // 0-100 (Azul)
  slouchPct: number;   // 0-100 (Rojo)
  walkingPct: number;  // 0-100 (Gris)
  isHighlight?: boolean;
}

export interface TimelineEvent {
  id: string;
  type: 'slouch' | 'walking' | 'sitting';
  title: string;
  subtitle: string;
  time: string;
}