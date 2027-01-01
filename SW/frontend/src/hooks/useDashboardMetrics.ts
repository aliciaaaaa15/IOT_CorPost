// src/hooks/useDashboardMetrics.ts
import { useMemo } from 'react';
import { useBle } from '@/context/BleContext';
import { percent, useStats } from '@/hooks/useStats';

export function useDashboardMetrics() {
  const ble = useBle();

  const isConnected = ble.status === 'connected';
  const angleDeg = ble.latestReading?.angle_deg ?? 0;

  // Tolerancia real del HW (zona segura = ±safeZoneDeg, rango total = ±maxRangeDeg)
  const safeZoneDeg = ble.toleranceDegrees || 10;
  const maxRangeDeg = safeZoneDeg * 2;
  const clampedAngle = Math.max(-maxRangeDeg, Math.min(maxRangeDeg, angleDeg));
  const markerPercent = ((clampedAngle + maxRangeDeg) / (maxRangeDeg * 2)) * 100;

  const alignmentState = useMemo(() => {
    if (!isConnected || !ble.latestReading) {
      return {
        badge: 'WAITING',
        message: 'Connect your clip to start live tracking',
        isOptimal: false,
      };
    }
    if (ble.latestReading.status === 'OK') {
      return {
        badge: `${angleDeg >= 0 ? '+' : ''}${angleDeg.toFixed(0)}° OPTIMAL`,
        message: 'Great alignment — Stay steady',
        isOptimal: true,
      };
    }
    if (ble.latestReading.status === 'BAD') {
      return {
        badge: `${angleDeg >= 0 ? '+' : ''}${angleDeg.toFixed(0)}° ALERT`,
        message: 'Slouch detected — Gently straighten up',
        isOptimal: false,
      };
    }
    return {
      badge: 'MOVING',
      message: 'Movement detected — Pausing posture score',
      isOptimal: false,
    };
  }, [isConnected, ble.latestReading, angleDeg]);

  // Today's score compared with yesterday's (one request covers both days)
  const { series, isLoading, error } = useStats(1, 'hour');
  const todayStart = new Date().setHours(0, 0, 0, 0);
  const totalsOf = (points: typeof series) =>
    points.reduce(
      (sum, p) => ({
        total: sum.total + p.total_readings,
        valid: sum.valid + p.valid_readings,
        good: sum.good + p.good_readings,
      }),
      { total: 0, valid: 0, good: 0 }
    );
  const today = totalsOf(series.filter((p) => new Date(p.start).getTime() >= todayStart));
  const yesterday = totalsOf(series.filter((p) => new Date(p.start).getTime() < todayStart));

  const scorePct = percent(today.good, today.valid);
  const yesterdayPct = percent(yesterday.good, yesterday.valid);
  let trendText = 'No data to compare';
  if (isLoading) {
    trendText = 'Loading...';
  } else if (scorePct !== null && yesterdayPct !== null) {
    const change = scorePct - yesterdayPct;
    trendText = `${change >= 0 ? '+' : ''}${change}% vs. Yesterday`;
  }

  const dailySummary = {
    goodPosturePct: scorePct,
    vsYesterdayPct: trendText,
    dailyGoalPct: 85, // fixed goal for now
    trackingCoveragePct: percent(today.valid, today.total) ?? 0,
    error,
  };

  return {
    ...ble,
    isConnected,
    safeZoneDeg,
    maxRangeDeg,
    markerPercent,
    alignmentState,
    dailySummary,
  };
}