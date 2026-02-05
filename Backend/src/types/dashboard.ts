export type TimeRangeKey = '24h' | '7d' | '30d';
export type BucketKey = 'hour' | 'day';

export type DashboardLastSearch = {
  runId: string;
  at: string;
  type: string;
  city: string;
  radiusKm: number;
  maxResults: number;
  costUsd: number;
  leadsSaved: number;
};

export type DashboardKpis = {
  totalRuns: number;
  totalLeadsSaved: number;
  totalCostUsd: number;
  avgCostPerLeadUsd: number;
  avgRunCostUsd: number;
  avgDurationSec: number;
  lastSearch: DashboardLastSearch | null;
  topType: { type: string; count: number } | null;
  topCity: { city: string; count: number } | null;
};

export type DashboardSummary = {
  range: TimeRangeKey;
  kpis: DashboardKpis;
};

export type DashboardSeriesPoint = {
  t: string;
  costUsd: number;
  leadsSaved: number;
  runs: number;
};

export type DashboardTimeseries = {
  range: TimeRangeKey;
  bucket: BucketKey;
  series: DashboardSeriesPoint[];
};

export type TopTypeItem = { type: string; count: number };
export type TopTypeResponse = { items: TopTypeItem[] };

export type RecentRunItem = {
  runId: string;
  at: string;
  type: string;
  city: string;
  status: string | null;
  leadsSaved: number;
  costUsd: number;
  durationSec: number | null;
  expiresAt: string | null;
  newPlaceIds: number;
  reusedPlaceIds: number;
  resultsFound: number;
  resultsAfterDedupe: number;
};

export type RecentRunsResponse = { items: RecentRunItem[] };

export type CostByRunItem = {
  runId: string;
  at: string;
  costUsd: number;
  leadsSaved: number;
};

export type CostByRunResponse = { items: CostByRunItem[] };
