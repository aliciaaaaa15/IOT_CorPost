// src/types/aiCoach.ts
export interface DailyRecommendation {
  code: string;
  message: string;
}

export type QuestionType = 'choice' | 'text';

export interface QuestionOption {
  id: string;
  text: string;
}

export interface QuestionnaireQuestion {
  id: string;
  text: string;
  type: QuestionType;
  options: QuestionOption[];
}

export interface QuestionnaireAnswerItem {
  question_id: string;
  option_id?: string | null;
  text?: string | null;
}

export interface AiReportItem {
  title: string;
  detail: string;
}

export interface AiReportRecommendation {
  title: string;
  detail: string;
  category: 'breaks' | 'workspace' | 'alerts' | 'habits' | string;
}

export interface AiReportContent {
  summary: string;
  highlights: AiReportItem[];
  patterns: AiReportItem[];
  recommendations: AiReportRecommendation[];
}

export type WeeklyReportStatus = 'pending' | 'ready' | 'failed';

export interface WeeklyReportApiResponse {
  status: WeeklyReportStatus;
  report: AiReportContent | null;
}

// Mantenido para compatibilidad con componentes antiguos si se siguen usando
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