import { useState } from 'react';
import { percent, useStats } from '@/hooks/useStats';
import { StatsGroupBy, StatsPoint } from '@/services/api/statsService';
import { HistoryPeriod, HourlyBarData, TimelineEvent } from '@/types/history';

const PERIODS: Record<
  HistoryPeriod,
  { daysBack: number; groupBy: StatsGroupBy; dateLabel: string; chartTitle: string }
> = {
  day: { daysBack: 0, groupBy: 'hour', dateLabel: 'Today', chartTitle: 'Hourly Posture Breakdown' },
  week: { daysBack: 6, groupBy: 'day', dateLabel: 'Last 7 days', chartTitle: 'Daily Posture Breakdown' },
  month: { daysBack: 29, groupBy: 'week', dateLabel: 'Last 30 days', chartTitle: 'Weekly Posture Breakdown' },
};

function barLabel(start: string, groupBy: StatsGroupBy): string {
  const date = new Date(start);
  if (groupBy === 'hour') return String(date.getHours()).padStart(2, '0');
  if (groupBy === 'day') return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
  return `${date.getDate()}/${date.getMonth() + 1}`; // week: its first day
}

function toBar(point: StatsPoint, groupBy: StatsGroupBy): HourlyBarData {
  return {
    label: barLabel(point.start, groupBy),
    goodPct: percent(point.good_readings, point.total_readings) ?? 0,
    slouchPct: percent(point.bad_readings, point.total_readings) ?? 0,
    walkingPct: percent(point.invalid_readings, point.total_readings) ?? 0,
  };
}

// TODO: GET /stats has no events, so the timeline is still sample data
const MOCK_TIMELINE: TimelineEvent[] = [
  {
    id: '1',
    type: 'slouch',
    title: 'Slouch detected (16° deviation)',
    subtitle: 'Corrected in 12s via silent haptic buzz',
    time: '16:15',
  },
  {
    id: '2',
    type: 'walking',
    title: 'Movement break (Walking)',
    subtitle: 'Tracking auto-paused for 8 mins',
    time: '15:30',
  },
  {
    id: '3',
    type: 'sitting',
    title: 'Prolonged sitting alert',
    subtitle: 'Micro-stretch completed',
    time: '14:10',
  },
];

export function useHistoryAnalytics() {
  const [period, setPeriod] = useState<HistoryPeriod>('day');
  const { daysBack, groupBy, dateLabel, chartTitle } = PERIODS[period];
  const { series, isLoading, error } = useStats(daysBack, groupBy);

  const totalReadings = series.reduce((sum, p) => sum + p.total_readings, 0);

  return {
    period,
    setPeriod,
    dateLabel,
    chartTitle,
    totalReadings,
    bars: series.map((p) => toBar(p, groupBy)),
    isLoading,
    error,
    timeline: MOCK_TIMELINE,
  };
}
