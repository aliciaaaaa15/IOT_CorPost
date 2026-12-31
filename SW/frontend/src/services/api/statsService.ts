import { api } from './client';

export type StatsGroupBy = 'hour' | 'day' | 'week' | 'month';

// One time bucket of GET /stats (only the fields the app uses)
export interface StatsPoint {
  start: string;
  total_readings: number;
  valid_readings: number;
  good_readings: number;
  bad_readings: number;
  invalid_readings: number;
}

interface StatsResponse {
  series: StatsPoint[];
}

export const statsService = {
  getStats: (from: Date, to: Date, groupBy: StatsGroupBy) =>
    api.get<StatsResponse>(
      `/stats?date_from=${from.toISOString()}&date_to=${to.toISOString()}&group_by=${groupBy}`
    ),
};
