import { apiUrl } from './index';
import type { DashboardSummary, DashboardTimeseries, TimeRangeKey, TopTypesResponse, RecentRunsResponse } from '../types/dashboard';

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(apiUrl(path));
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error || `Erro HTTP ${response.status}`;
    throw new Error(message);
  }
  return data as T;
}

export function fetchDashboardSummary(range: TimeRangeKey) {
  return getJson<DashboardSummary>(`/api/dashboard/summary?range=${range}`);
}

export function fetchDashboardTimeseries(range: TimeRangeKey, bucket: 'day' | 'hour' = 'day') {
  return getJson<DashboardTimeseries>(`/api/dashboard/timeseries?range=${range}&bucket=${bucket}`);
}

export function fetchDashboardTopTypes(range: TimeRangeKey = '30d', limit = 10) {
  return getJson<TopTypesResponse>(`/api/dashboard/top-types?range=${range}&limit=${limit}`);
}

export function fetchDashboardRecentRuns(limit = 10) {
  return getJson<RecentRunsResponse>(`/api/dashboard/recent-runs?limit=${limit}`);
}
