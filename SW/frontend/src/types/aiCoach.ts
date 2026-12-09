// src/types/aiCoach.ts
export interface WeeklyReportData {
  dateRange: string;
  modelVersion: string;
  summaryText: string;
  detectedPattern: string;
  avgScorePct: number;
  scoreTrendText: string;
  trackedHours: string;
  activeDaysText: string;
  bestDay: string;
  bestDayPctText: string;
  totalAlerts: number;
  lumbarSlouchPct: number;
  cervicalTiltPct: number;
  peakClusterText: string;
  recommendations: {
    id: number;
    text: string;
    tag: string;
  }[];
}