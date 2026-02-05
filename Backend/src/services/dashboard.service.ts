import supabase from '../supabase.js';
import type {
  BucketKey,
  CostByRunResponse,
  DashboardSummary,
  DashboardTimeseries,
  RecentRunsResponse,
  TimeRangeKey,
  TopTypeResponse
} from '../types/dashboard.js';
import { bucketKeyForDate, buildBuckets, getRangeWindow } from '../utils/timeRange.js';

type LeadRunRow = {
  run_id: string;
  created_at: string;
  filters: any;
  results_after_dedupe: number | null;
  results_found?: number | null;
  estimated_cost_usd: number | string | null;
  expires_at?: string | null;
  new_place_ids?: number | null;
  reused_place_ids?: number | null;
  status?: string | null;
};

type SummaryCacheEntry = { at: number; value: DashboardSummary };

const SUMMARY_TTL_MS = 10_000;
const summaryCache = new Map<TimeRangeKey, SummaryCacheEntry>();

function toNumber(value: number | string | null | undefined) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function safeString(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function safeNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

async function fetchRuns(range: TimeRangeKey) {
  const { from, to } = getRangeWindow(range);
  const applyRange = (query: ReturnType<typeof supabase.from>) =>
    query
      .gte('created_at', from.toISOString())
      .lt('created_at', to.toISOString())
      .order('created_at', { ascending: false });

  const { data, error } = await applyRange(
    supabase
      .from('lead_runs')
      .select('run_id, created_at, filters, results_after_dedupe, results_found, estimated_cost_usd, expires_at, new_place_ids, reused_place_ids, status')
  );

  if (!error) {
    return (data ?? []) as LeadRunRow[];
  }

  const message = error.message ?? '';
  if (message.includes('does not exist') && message.includes('lead_runs')) {
    const fallback = await applyRange(
      supabase.from('lead_runs').select('run_id, created_at, filters, results_after_dedupe, estimated_cost_usd')
    );
    if (fallback.error) {
      throw new Error(`Erro ao buscar execucoes: ${fallback.error.message}`);
    }
    return (fallback.data ?? []) as LeadRunRow[];
  }

  throw new Error(`Erro ao buscar execucoes: ${error.message}`);
}

function computeTop<T extends string>(items: T[]) {
  const counter = new Map<T, number>();
  for (const item of items) {
    if (!item) continue;
    counter.set(item, (counter.get(item) ?? 0) + 1);
  }
  let topValue: T | null = null;
  let topCount = 0;
  for (const [value, count] of counter.entries()) {
    if (count > topCount) {
      topValue = value;
      topCount = count;
    }
  }
  return topValue ? { value: topValue, count: topCount } : null;
}

export async function getDashboardSummary(range: TimeRangeKey): Promise<DashboardSummary> {
  const cached = summaryCache.get(range);
  if (cached && Date.now() - cached.at < SUMMARY_TTL_MS) {
    return cached.value;
  }

  const runs = await fetchRuns(range);
  const totalRuns = runs.length;
  const totalLeadsSaved = runs.reduce((acc, run) => acc + (run.results_after_dedupe ?? 0), 0);
  const totalCostUsd = runs.reduce((acc, run) => acc + toNumber(run.estimated_cost_usd), 0);
  const avgDurationSec = 0;

  const avgCostPerLeadUsd = totalLeadsSaved > 0 ? totalCostUsd / totalLeadsSaved : 0;
  const avgRunCostUsd = totalRuns > 0 ? totalCostUsd / totalRuns : 0;

  const lastRun = runs[0];
  const lastSearch = lastRun
    ? {
        runId: lastRun.run_id,
        at: lastRun.created_at,
        type: safeString(lastRun.filters?.type),
        city: safeString(lastRun.filters?.city),
        radiusKm: safeNumber(lastRun.filters?.radiusKm),
        maxResults: safeNumber(lastRun.filters?.maxResults),
        costUsd: toNumber(lastRun.estimated_cost_usd),
        leadsSaved: lastRun.results_after_dedupe ?? 0
      }
    : null;

  const topType = computeTop(runs.map((run) => safeString(run.filters?.type)));
  const topCity = computeTop(runs.map((run) => safeString(run.filters?.city)));

  const summary: DashboardSummary = {
    range,
    kpis: {
      totalRuns,
      totalLeadsSaved,
      totalCostUsd,
      avgCostPerLeadUsd,
      avgRunCostUsd,
      avgDurationSec,
      lastSearch,
      topType: topType ? { type: topType.value, count: topType.count } : null,
      topCity: topCity ? { city: topCity.value, count: topCity.count } : null
    }
  };

  summaryCache.set(range, { at: Date.now(), value: summary });
  return summary;
}

export async function getDashboardTimeseries(range: TimeRangeKey, bucket: BucketKey): Promise<DashboardTimeseries> {
  const runs = await fetchRuns(range);
  const buckets = buildBuckets(range, bucket);
  const series = new Map<string, { costUsd: number; leadsSaved: number; runs: number }>();
  for (const bucketItem of buckets) {
    series.set(bucketItem.key, { costUsd: 0, leadsSaved: 0, runs: 0 });
  }
  for (const run of runs) {
    const key = bucketKeyForDate(new Date(run.created_at), bucket);
    const current = series.get(key);
    if (!current) continue;
    current.costUsd += toNumber(run.estimated_cost_usd);
    current.leadsSaved += run.results_after_dedupe ?? 0;
    current.runs += 1;
  }

  return {
    range,
    bucket,
    series: buckets.map((bucketItem) => ({
      t: bucketItem.key,
      ...series.get(bucketItem.key)!
    }))
  };
}

export async function getTopTypes(range: TimeRangeKey, limit: number): Promise<TopTypeResponse> {
  const runs = await fetchRuns(range);
  const counter = new Map<string, number>();
  for (const run of runs) {
    const type = safeString(run.filters?.type);
    if (!type) continue;
    counter.set(type, (counter.get(type) ?? 0) + 1);
  }
  const items = Array.from(counter.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([type, count]) => ({ type, count }));
  return { items };
}

export async function getRecentRuns(limit: number): Promise<RecentRunsResponse> {
  const buildQuery = (columns: string) =>
    supabase
      .from('lead_runs')
      .select(columns)
      .order('created_at', { ascending: false })
      .limit(limit);

  const { data, error } = await buildQuery(
    'run_id, created_at, filters, results_after_dedupe, results_found, estimated_cost_usd, expires_at, new_place_ids, reused_place_ids, status'
  );

  if (!error) {
    const items = (data ?? []).map((run: LeadRunRow) => ({
      runId: run.run_id,
      at: run.created_at,
      type: safeString(run.filters?.type),
      city: safeString(run.filters?.city),
      status: run.status ?? null,
      leadsSaved: run.results_after_dedupe ?? 0,
      costUsd: toNumber(run.estimated_cost_usd),
      durationSec: null,
      expiresAt: run.expires_at ?? null,
      newPlaceIds: run.new_place_ids ?? 0,
      reusedPlaceIds: run.reused_place_ids ?? 0,
      resultsFound: run.results_found ?? 0,
      resultsAfterDedupe: run.results_after_dedupe ?? 0
    }));
    return { items };
  }

  const message = error.message ?? '';
  if (message.includes('does not exist') && message.includes('lead_runs')) {
    const fallback = await buildQuery('run_id, created_at, filters, results_after_dedupe, estimated_cost_usd');
    if (fallback.error) {
      throw new Error(`Erro ao buscar execucoes recentes: ${fallback.error.message}`);
    }
    const items = (fallback.data ?? []).map((run: LeadRunRow) => ({
      runId: run.run_id,
      at: run.created_at,
      type: safeString(run.filters?.type),
      city: safeString(run.filters?.city),
      status: null,
      leadsSaved: run.results_after_dedupe ?? 0,
      costUsd: toNumber(run.estimated_cost_usd),
      durationSec: null,
      expiresAt: null,
      newPlaceIds: 0,
      reusedPlaceIds: 0,
      resultsFound: 0,
      resultsAfterDedupe: run.results_after_dedupe ?? 0
    }));
    return { items };
  }

  throw new Error(`Erro ao buscar execucoes recentes: ${error.message}`);
}

export async function getCostByRun(range: TimeRangeKey, limit: number): Promise<CostByRunResponse> {
  const { from, to } = getRangeWindow(range);
  const { data, error } = await supabase
    .from('lead_runs')
    .select('run_id, created_at, results_after_dedupe, estimated_cost_usd')
    .gte('created_at', from.toISOString())
    .lt('created_at', to.toISOString())
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Erro ao buscar custos por execucao: ${error.message}`);
  }

  const items = (data ?? []).map((run: LeadRunRow) => ({
    runId: run.run_id,
    at: run.created_at,
    costUsd: toNumber(run.estimated_cost_usd),
    leadsSaved: run.results_after_dedupe ?? 0
  }));

  return { items };
}
