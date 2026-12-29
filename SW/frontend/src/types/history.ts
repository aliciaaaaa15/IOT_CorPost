// src/types/history.ts
export type HistoryPeriod = 'day' | 'week' | 'month';

export interface HourlyBarData {
  label: string;       // E.g. '08', '09', ... '18'
  goodPct: number;     // 0-100 (blue)
  slouchPct: number;   // 0-100 (red)
  walkingPct: number;  // 0-100 (grey, not measured)
  isHighlight?: boolean;
}