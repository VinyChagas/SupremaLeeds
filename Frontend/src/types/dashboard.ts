export type TimeRangeKey = '24h' | '7d' | '30d';
export type BucketKey = 'hour' | 'day';

export type DashboardSummary = {
  range: TimeRangeKey;
  kpis: {
    totalRuns: number;
    totalLeadsSaved: number;
    totalCostUsd: number;
    avgCostPerLeadUsd: number;
    avgRunCostUsd: number;
    avgDurationSec: number;
    lastSearch: {
      runId: string;
      at: string;
      type: string;
      city: string;
      radiusKm: number;
      maxResults: number;
      costUsd: number;
      leadsSaved: number;
    } | null;
    topType: { type: string; count: number } | null;
    topCity: { city: string; count: number } | null;
  };
};

export type DashboardTimeseries = {
  range: TimeRangeKey;
  bucket: BucketKey;
  series: Array<{
    t: string;
    costUsd: number;
    leadsSaved: number;
    runs: number;
  }>;
};

export type TopTypeItem = { type: string; count: number };
export type TopTypesResponse = { items: TopTypeItem[] };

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

export type DashboardStreamEventMap = {
  hello: { at: string };
  run_started: { runId: string; filters: any; startedAt: string };
  run_progress: {
    runId: string;
    stage: 'search' | 'details' | 'saving';
    progressPct: number;
    found?: number;
    detailsDone?: number;
    detailsTotal?: number;
  };
  run_finished: {
    runId: string;
    finishedAt: string;
    status: 'finished' | 'error';
    costUsd: number;
    leadsSaved: number;
    durationSec: number;
  };
  dashboard_updated: { range: TimeRangeKey; summary: DashboardSummary };
};
