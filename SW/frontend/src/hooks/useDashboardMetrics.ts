// src/hooks/useDashboardMetrics.ts
import { useMemo } from 'react';
import { useBle } from '@/context/BleContext';

export function useDashboardMetrics() {
  const ble = useBle();

  const isConnected = ble.status === 'connected';
  const angleDeg = ble.latestReading?.angle_deg ?? 0;

  // Posición porcentual (0% a 100%) en la barra de -20° a +20°
  const clampedAngle = Math.max(-20, Math.min(20, angleDeg));
  const markerPercent = ((clampedAngle + 20) / 40) * 100;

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

  // Métricas diarias (temporales hasta conectar el backend)
  const dailySummary = {
    userName: 'Elena',
    goodPosturePct: 88,
    vsYesterdayPct: '+6% vs. Yesterday',
    dailyGoalPct: 85,
    trackingCoveragePct: 94,
    trackedSession: '4h 20m',
    gentleReminders: 6,
  };

  return {
    ...ble,
    isConnected,
    markerPercent,
    alignmentState,
    dailySummary,
  };
}