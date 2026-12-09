// src/services/ai/mockAiReportService.ts
import { WeeklyReportData } from '@/types/aiCoach';

export const MOCK_WEEKLY_REPORT: WeeklyReportData = {
  dateRange: 'Nov 9 – Nov 16',
  modelVersion: 'CorPost v2.4',
  summaryText:
    'Despite long library sessions on Thursday, your overall good posture held strong at 84%. Your morning sessions maintained an impressive 92% alignment. We noticed your slouching was concentrated between 3:00 PM and 5:30 PM, specifically on days when you worked on a flat laptop surface rather than your standard external monitor setup.',
  detectedPattern: 'Ergonomic workstation delta',
  avgScorePct: 84,
  scoreTrendText: '+4% vs last week',
  trackedHours: '28h',
  activeDaysText: '5 active days',
  bestDay: 'Tuesday',
  bestDayPctText: '91% optimal',
  totalAlerts: 48,
  lumbarSlouchPct: 62,
  cervicalTiltPct: 38,
  peakClusterText:
    'Peak alert cluster: Thursday 3:45 PM coincided with 14 continuous minutes of forward cervical neck flex.',
  recommendations: [
    {
      id: 1,
      text: 'Raise laptop screen height by 5–8 cm during afternoon study blocks to reduce cervical neck load.',
      tag: 'Ergonomic setup',
    },
    {
      id: 2,
      text: 'Schedule a 60-second micro-break at 3:15 PM before natural muscle fatigue begins.',
      tag: 'Fatigue prevention',
    },
    {
      id: 3,
      text: 'Engage thoracic shoulder blade retractions after 2 hours of typing.',
      tag: 'Physical reset',
    },
  ],
};

export async function generateWeeklyReportMock(reflection: string): Promise<WeeklyReportData> {
  // Simula tiempo de procesamiento de la IA
  await new Promise((resolve) => setTimeout(resolve, 900));

  if (!reflection.trim()) {
    return MOCK_WEEKLY_REPORT;
  }

  return {
    ...MOCK_WEEKLY_REPORT,
    summaryText: `${MOCK_WEEKLY_REPORT.summaryText}\n\nContext noted: "${reflection.trim()}"`,
  };
}