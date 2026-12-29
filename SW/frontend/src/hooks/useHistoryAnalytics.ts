import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { percent } from '@/hooks/useStats';
import { statsService, StatsGroupBy, StatsPoint } from '@/services/api/statsService';
import { HistoryPeriod, HourlyBarData, TimelineEvent } from '@/types/history';

const PERIOD_META: Record<HistoryPeriod, { groupBy: StatsGroupBy; chartTitle: string }> = {
  day: { groupBy: 'hour', chartTitle: 'Hourly Posture Breakdown' },
  week: { groupBy: 'day', chartTitle: 'Daily Posture Breakdown' },
  month: { groupBy: 'week', chartTitle: 'Weekly Posture Breakdown' },
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function startOfDay(d: Date): Date {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  return out;
}

function endOfDay(d: Date): Date {
  const out = new Date(d);
  out.setHours(23, 59, 59, 999);
  return out;
}

// Lunes como inicio de semana
function startOfWeek(d: Date): Date {
  const out = startOfDay(d);
  const day = out.getDay(); // 0 = dom, 1 = lun
  const diff = day === 0 ? -6 : 1 - day;
  out.setDate(out.getDate() + diff);
  return out;
}

function endOfWeek(d: Date): Date {
  const out = startOfWeek(d);
  out.setDate(out.getDate() + 6);
  return endOfDay(out);
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
}

function endOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

function getRangeFor(period: HistoryPeriod, anchor: Date): { from: Date; to: Date } {
  const now = new Date();
  if (period === 'day') {
    const from = startOfDay(anchor);
    const to = endOfDay(anchor);
    return { from, to: to > now ? now : to };
  }
  if (period === 'week') {
    const from = startOfWeek(anchor);
    const to = endOfWeek(anchor);
    return { from, to: to > now ? now : to };
  }
  const from = startOfMonth(anchor);
  const to = endOfMonth(anchor);
  return { from, to: to > now ? now : to };
}

function barLabel(start: string, groupBy: StatsGroupBy): string {
  const date = new Date(start);
  if (groupBy === 'hour') return String(date.getHours()).padStart(2, '0');
  if (groupBy === 'day') return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
  return `${date.getDate()}/${date.getMonth() + 1}`;
}

function toBar(point: StatsPoint, groupBy: StatsGroupBy): HourlyBarData {
  return {
    label: barLabel(point.start, groupBy),
    goodPct: percent(point.good_readings, point.total_readings) ?? 0,
    slouchPct: percent(point.bad_readings, point.total_readings) ?? 0,
    walkingPct: percent(point.invalid_readings, point.total_readings) ?? 0,
  };
}

function formatDateLabel(period: HistoryPeriod, anchor: Date): string {
  const today = startOfDay(new Date());
  if (period === 'day') {
    if (startOfDay(anchor).getTime() === today.getTime()) return 'Today';
    return `${anchor.getDate()} ${MONTHS[anchor.getMonth()]} ${anchor.getFullYear()}`;
  }
  if (period === 'week') {
    const s = startOfWeek(anchor);
    const e = endOfWeek(anchor);
    return `${s.getDate()} ${MONTHS[s.getMonth()]} - ${e.getDate()} ${MONTHS[e.getMonth()]}`;
  }
  return `${MONTHS[anchor.getMonth()]} ${anchor.getFullYear()}`;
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
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [minDate, setMinDate] = useState<Date>(() => startOfDay(new Date()));

  const [series, setSeries] = useState<StatsPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { groupBy, chartTitle } = PERIOD_META[period];

  // Buscar la fecha de la primera lectura registrada (para limitar el botón "<")
  useEffect(() => {
    let active = true;
    const earliest = new Date('2025-01-01T00:00:00Z');
    statsService
      .getStats(earliest, new Date(), 'month')
      .then((res) => {
        if (!active || res.series.length === 0) return;
        const firstMonth = new Date(res.series[0].start);
        setMinDate(startOfMonth(firstMonth));
      })
      .catch(() => {
        // Si no hay datos o falla, mantenemos hoy como mínimo
      });
    return () => {
      active = false;
    };
  }, []);

  const { from, to } = useMemo(
    () => getRangeFor(period, selectedDate),
    [period, selectedDate]
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setSeries([]);
      setError(null);
      setIsLoading(true);

      statsService
        .getStats(from, to, groupBy)
        .then((response) => active && setSeries(response.series))
        .catch((e) =>
          active && setError(e instanceof Error ? e.message : 'Could not load stats.')
        )
        .finally(() => active && setIsLoading(false));

      return () => {
        active = false;
      };
    }, [from, to, groupBy])
  );

  const today = new Date();

  const canGoNext = useMemo(() => {
    if (period === 'day') return startOfDay(selectedDate) < startOfDay(today);
    if (period === 'week') return startOfWeek(selectedDate) < startOfWeek(today);
    return startOfMonth(selectedDate) < startOfMonth(today);
  }, [period, selectedDate]);

  const canGoPrev = useMemo(() => {
    if (period === 'day') return startOfDay(selectedDate) > startOfDay(minDate);
    if (period === 'week') return startOfWeek(selectedDate) > startOfWeek(minDate);
    return startOfMonth(selectedDate) > startOfMonth(minDate);
  }, [period, selectedDate, minDate]);

  const shiftPeriod = (direction: -1 | 1) => {
    setSelectedDate((prev) => {
      const next = new Date(prev);
      if (period === 'day') next.setDate(next.getDate() + direction);
      else if (period === 'week') next.setDate(next.getDate() + 7 * direction);
      else next.setMonth(next.getMonth() + direction);

      if (next > new Date()) return new Date();
      if (next < minDate) return minDate;
      return next;
    });
  };

  const handleSelectPeriod = (nextPeriod: HistoryPeriod) => {
    setPeriod(nextPeriod);
    setSelectedDate(new Date()); // al cambiar de vista volvemos al día/semana/mes actual
  };

  const totalReadings = series.reduce((sum, p) => sum + p.total_readings, 0);

  function buildFullBars(
  period: HistoryPeriod,
  anchor: Date,
  series: StatsPoint[],
  groupBy: StatsGroupBy
): HourlyBarData[] {
  // Mapa rápido por clave de fecha local para cruzar con lo que devuelve el backend
  const byKey = new Map<string, StatsPoint>();
  for (const p of series) {
    const d = new Date(p.start);
    const key =
      groupBy === 'hour'
        ? `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${d.getHours()}`
        : groupBy === 'day'
        ? `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
        : `${startOfWeek(d).getFullYear()}-${startOfWeek(d).getMonth()}-${startOfWeek(d).getDate()}`;
    byKey.set(key, p);
  }

  const buckets: { key: string; label: string }[] = [];

  if (period === 'day') {
    const dayStart = startOfDay(anchor);
    for (let h = 0; h < 24; h++) {
      const d = new Date(dayStart);
      d.setHours(h);
      buckets.push({
        key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${h}`,
        label: String(h).padStart(2, '0'),
      });
    }
  } else if (period === 'week') {
    const mon = startOfWeek(anchor);
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 0; i < 7; i++) {
      const d = new Date(mon);
      d.setDate(mon.getDate() + i);
      buckets.push({
        key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
        label: names[d.getDay()],
      });
    }
  } else {
    // month: todas las semanas que tocan el mes seleccionado
    const first = startOfMonth(anchor);
    const last = endOfMonth(anchor);
    let cursor = startOfWeek(first);
    while (cursor <= last) {
      const end = new Date(cursor);
      end.setDate(cursor.getDate() + 6);
      buckets.push({
        key: `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`,
        label: `${String(cursor.getDate()).padStart(2, '0')}/${String(cursor.getMonth() + 1).padStart(2, '0')} \n ${String(end.getDate()).padStart(2, '0')}/${String(end.getMonth() + 1).padStart(2, '0')}`,
      });
      cursor.setDate(cursor.getDate() + 7);
    }
  }

  return buckets.map(({ key, label }) => {
    const point = byKey.get(key);
    if (!point || point.total_readings === 0) {
      return { label, goodPct: 0, slouchPct: 0, walkingPct: 0 };
    }
    return {
      label,
      goodPct: percent(point.good_readings, point.total_readings) ?? 0,
      slouchPct: percent(point.bad_readings, point.total_readings) ?? 0,
      walkingPct: percent(point.invalid_readings, point.total_readings) ?? 0,
    };
  });
}

  return {
    period,
    setPeriod: handleSelectPeriod,
    dateLabel: formatDateLabel(period, selectedDate),
    canGoPrev,
    canGoNext,
    goPrev: () => shiftPeriod(-1),
    goNext: () => shiftPeriod(1),
    chartTitle,
    totalReadings,
    bars: buildFullBars(period, selectedDate, series, groupBy),
    isLoading,
    error,
    timeline: MOCK_TIMELINE,
  };
}