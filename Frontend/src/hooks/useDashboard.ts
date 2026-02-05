import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchDashboardRecentRuns,
  fetchDashboardSummary,
  fetchDashboardTimeseries,
  fetchDashboardTopTypes
} from '../api/dashboardApi';
import type { DashboardSummary, DashboardTimeseries, RecentRunItem, TimeRangeKey, TopTypeItem } from '../types/dashboard';

type SummaryMap = Record<TimeRangeKey, DashboardSummary | null>;

const initialSummary: SummaryMap = {
  '24h': null,
  '7d': null,
  '30d': null
};

export function useDashboard(range: TimeRangeKey) {
  const [summaries, setSummaries] = useState<SummaryMap>(initialSummary);
  const [timeseries, setTimeseries] = useState<DashboardTimeseries | null>(null);
  const [topTypes, setTopTypes] = useState<TopTypeItem[]>([]);
  const [recentRuns, setRecentRuns] = useState<RecentRunItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const applySummaryUpdate = useCallback((rangeKey: TimeRangeKey, summary: DashboardSummary) => {
    setSummaries((prev) => ({ ...prev, [rangeKey]: summary }));
  }, []);

  const fetchSummary = useCallback(async (rangeKey: TimeRangeKey) => {
    const summary = await fetchDashboardSummary(rangeKey);
    applySummaryUpdate(rangeKey, summary);
  }, [applySummaryUpdate]);

  const fetchTimeseries = useCallback(async (rangeKey: TimeRangeKey) => {
    const bucket = rangeKey === '24h' ? 'hour' : 'day';
    const series = await fetchDashboardTimeseries(rangeKey, bucket);
    setTimeseries(series);
  }, []);

  const fetchAux = useCallback(async () => {
    const [types, runs] = await Promise.all([
      fetchDashboardTopTypes('30d', 10),
      fetchDashboardRecentRuns(10)
    ]);
    setTopTypes(types.items);
    setRecentRuns(runs.items);
  }, []);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([fetchSummary(range), fetchTimeseries(range), fetchAux()]);
    } catch (err) {
      setError((err as Error)?.message || 'Falha ao carregar dashboard');
    } finally {
      setLoading(false);
    }
  }, [fetchAux, fetchSummary, fetchTimeseries, range]);

  const refetchSummaries = useCallback(async (ranges: TimeRangeKey[]) => {
    try {
      await Promise.all(ranges.map((rangeKey) => fetchSummary(rangeKey)));
    } catch (err) {
      setError((err as Error)?.message || 'Falha ao atualizar resumo');
    }
  }, [fetchSummary]);

  const refreshRecentRuns = useCallback(async () => {
    try {
      const runs = await fetchDashboardRecentRuns(10);
      setRecentRuns(runs.items);
    } catch {
      // silencioso para nao poluir a UI
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadInitial = async () => {
      setLoading(true);
      setError(null);
      try {
        await Promise.all([
          fetchSummary('24h'),
          fetchSummary('7d'),
          fetchSummary('30d'),
          fetchTimeseries(range),
          fetchAux()
        ]);
      } catch (err) {
        if (isMounted) {
          setError((err as Error)?.message || 'Falha ao carregar dashboard');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadInitial();
    return () => {
      isMounted = false;
    };
  }, [fetchAux, fetchSummary, fetchTimeseries]);

  useEffect(() => {
    fetchSummary(range).catch(() => null);
    fetchTimeseries(range).catch(() => null);
  }, [fetchSummary, fetchTimeseries, range]);

  const summaryForRange = useMemo(() => summaries[range], [range, summaries]);

  return {
    summaries,
    summaryForRange,
    timeseries,
    topTypes,
    recentRuns,
    loading,
    error,
    refetch,
    refetchSummaries,
    refreshRecentRuns,
    applySummaryUpdate,
    setRecentRuns
  };
}
