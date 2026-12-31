import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { statsService, StatsGroupBy, StatsPoint } from '@/services/api/statsService';

// Stats from `daysBack` days ago (at midnight) until now. Reloads every time the screen is shown
export function useStats(daysBack: number, groupBy: StatsGroupBy) {
  const [series, setSeries] = useState<StatsPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true; // ignore answers that arrive after leaving or changing period
      const from = new Date();
      from.setHours(0, 0, 0, 0);
      from.setDate(from.getDate() - daysBack);

      setSeries([]);
      setError(null);
      setIsLoading(true);
      statsService
        .getStats(from, new Date(), groupBy)
        .then((response) => active && setSeries(response.series))
        .catch((e) => active && setError(e instanceof Error ? e.message : 'Could not load stats.'))
        .finally(() => active && setIsLoading(false));

      return () => {
        active = false;
      };
    }, [daysBack, groupBy])
  );

  return { series, isLoading, error };
}

// Percentage, or null when there is nothing to divide by
export function percent(part: number, total: number): number | null {
  return total ? Math.round((part / total) * 100) : null;
}
