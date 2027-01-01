// src/services/ai/aiReportService.ts
import { api } from '@/services/api/client';
import {
  DailyRecommendation,
  QuestionnaireAnswerItem,
  QuestionnaireQuestion,
  WeeklyReportApiResponse,
} from '@/types/aiCoach';

interface DailyRecommendationsResponse {
  recommendations: DailyRecommendation[];
}

interface QuestionnaireStatementResponse {
  questions: QuestionnaireQuestion[];
}

export const recommendationsApiService = {
  getDaily: () =>
    api.get<DailyRecommendationsResponse>('/recommendations/daily'),

  getQuestionnaire: () =>
    api.get<QuestionnaireStatementResponse>('/recommendations/weekly/questionnaire'),

  generateWeeklyReport: (answers: QuestionnaireAnswerItem[]) =>
    api.post<WeeklyReportApiResponse>('/recommendations/weekly', { answers }),

  getWeeklyReport: () =>
    api.get<WeeklyReportApiResponse>('/recommendations/weekly'),
};