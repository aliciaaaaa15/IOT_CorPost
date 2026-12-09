// src/hooks/useHistoryAnalytics.ts
import { useState } from 'react';
import { HistoryPeriod, HourlyBarData, TimelineEvent } from '@/types/history';

const MOCK_HOURLY_DATA: HourlyBarData[] = [
  { label: '08', goodPct: 78, slouchPct: 10, walkingPct: 12 },
  { label: '09', goodPct: 84, slouchPct: 6, walkingPct: 10 },
  { label: '10', goodPct: 72, slouchPct: 14, walkingPct: 14 },
  { label: '11', goodPct: 75, slouchPct: 15, walkingPct: 10 },
  { label: '12', goodPct: 40, slouchPct: 12, walkingPct: 48 },
  { label: '13', goodPct: 68, slouchPct: 18, walkingPct: 14 },
  { label: '14', goodPct: 66, slouchPct: 22, walkingPct: 12 },
  { label: '15', goodPct: 42, slouchPct: 48, walkingPct: 10, isHighlight: true },
  { label: '16', goodPct: 36, slouchPct: 54, walkingPct: 10, isHighlight: true },
  { label: '17', goodPct: 38, slouchPct: 52, walkingPct: 10, isHighlight: true },
  { label: '18', goodPct: 36, slouchPct: 38, walkingPct: 26 },
];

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

  return {
    period,
    setPeriod,
    dateLabel: 'Today, Nov 16',
    totalActiveHours: 'Total: 10 hrs active',
    hourlyBars: MOCK_HOURLY_DATA,
    dailyTrendPct: '+6%',
    dailyTrendProgress: 76,
    challengingWindow: '3:00 PM – 6:00 PM',
    slouchRateText: '52% slouch rate',
    timeline: MOCK_TIMELINE,
  };
}