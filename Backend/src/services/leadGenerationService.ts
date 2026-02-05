import { randomUUID } from 'node:crypto';
import supabase from '../supabase.js';
import { env } from '../config.js';
import { parseAddressComponents } from '../utils/addressParser.js';
import { estimateCostUsd } from '../utils/cost.js';
import { runWithConcurrency } from '../utils/concurrencyPool.js';
import { logError, logInfo } from '../utils/logger.js';
import {
  getPlaceDetails,
  resolveCityCenter,
  searchPlaces,
  getSearchCentersForContinuation,
  PLACES_SEARCH_MAX_TOTAL
} from './googlePlaces.js';
import { getGoogleApiKey, getAppSettings } from './settings.service.js';
import { upsertPlacesCatalog } from './placesCatalogService.js';
import { getDashboardSummary } from './dashboard.service.js';
import sseHub from './sseHub.js';

export type GenerateFilters = {
  mode: 'nearby' | 'text';
  city: string;
  radiusKm: number;
  type: string;
  query?: string;
  maxResults: number;
  onlyNewPlaceIds?: boolean;
};

export type Lead = {
  placeId: string;
  name: string | null;
  website: string | null;
  phoneNational: string | null;
  phoneInternational: string | null;
  formattedAddress: string | null;
  street: string | null;
  streetNumber: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  lat: number | null;
  lng: number | null;
  types: string[];
};

type GenerateResult = {
  runId: string;
  expiresAt: string;
  counts: {
    found: number;
    afterDedupe: number;
    newPlaceIds: number;
    reusedPlaceIds: number;
  };
  requests: {
    search: number;
    details: number;
  };
  cost: {
    estimated_usd: number;
  };
  leads: Lead[];
};

function parseCityState(city: string) {
  const parts = city.split(',').map((item) => item.trim()).filter(Boolean);
  if (parts.length === 0) return { city: city.trim(), state: null };
  if (parts.length === 1) return { city: parts[0], state: null };
  return { city: parts[0], state: parts[parts.length - 1] };
}

function dedupeByPlaceId(leads: { placeId: string }[]) {
  const map = new Map<string, any>();
  leads.forEach((lead) => {
    if (!map.has(lead.placeId)) {
      map.set(lead.placeId, lead);
    }
  });
  return Array.from(map.values());
}

function buildLead(placeId: string, details: any, fallback: any): Lead {
  const components = details?.addressComponents;
  const parsed = parseAddressComponents(components);

  return {
    placeId,
    name: details?.name ?? fallback?.name ?? null,
    website: details?.websiteUri ?? null,
    phoneNational: details?.nationalPhoneNumber ?? null,
    phoneInternational: details?.internationalPhoneNumber ?? null,
    formattedAddress: details?.formattedAddress ?? fallback?.formattedAddress ?? null,
    street: parsed.street,
    streetNumber: parsed.streetNumber,
    neighborhood: parsed.neighborhood,
    city: parsed.city ?? null,
    state: parsed.state ?? null,
    postalCode: parsed.postalCode ?? null,
    lat: details?.location?.lat ?? fallback?.location?.lat ?? null,
    lng: details?.location?.lng ?? fallback?.location?.lng ?? null,
    types: details?.types ?? fallback?.types ?? []
  };
}

export async function generateLeads(filters: GenerateFilters): Promise<GenerateResult> {
  const settings = await getAppSettings();
  const runId = randomUUID();
  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + settings.retentionDays * 24 * 60 * 60 * 1000);
  const requestedMax = Math.min(filters.maxResults, settings.maxLeadsPerRun, 60);
  const runFilters = { ...filters, maxResults: requestedMax };
  const apiKey = await getGoogleApiKey();

  logInfo('Iniciando geracao de leads', { runId, filters: runFilters });
  sseHub.publish('run_started', { runId, filters: runFilters, startedAt: startedAt.toISOString() });

  const { error: insertRunError } = await supabase.from('lead_runs').insert({
    run_id: runId,
    created_at: startedAt.toISOString(),
    expires_at: expiresAt.toISOString(),
    filters: runFilters,
    requested_max: requestedMax,
    effective_max: 0,
    results_found: 0,
    results_after_dedupe: 0,
    new_place_ids: 0,
    reused_place_ids: 0,
    estimated_cost_usd: 0,
    status: 'running'
  });

  if (insertRunError) {
    logError('Erro ao criar lead_run', { runId, message: insertRunError.message });
    throw new Error(`Erro ao registrar execucao: ${insertRunError.message}. Execute no Supabase o script Backend/db/2026-01-31-fix-lead-runs-schema.sql`);
  }

  const { data: runRow, error: runCheckError } = await supabase
    .from('lead_runs')
    .select('run_id')
    .eq('run_id', runId)
    .maybeSingle();

  if (runCheckError || !runRow) {
    logError('Run inserido mas nao encontrado (possivel RLS)', { runId, error: runCheckError?.message });
    throw new Error(
      'Execucao registrada mas o registro nao foi encontrado. No Supabase, em Table Editor -> lead_runs, desative RLS ou crie uma policy que permita leitura/escrita. Ou execute Backend/db/2026-01-31-fix-lead-runs-schema.sql'
    );
  }

  try {
    sseHub.publish('run_progress', { runId, stage: 'search', progressPct: 5 });
    const center = await resolveCityCenter(apiKey, runFilters.city);
    const continuationCenters = getSearchCentersForContinuation(center, runFilters.radiusKm);
    const targetCount = runFilters.maxResults;

    const accumulated = new Map<string, { placeId: string; name: string | null; formattedAddress: string | null; location: { lat: number | null; lng: number | null }; types: string[] }>();
    let totalSearchRequests = 0;

    for (let round = 0; round < continuationCenters.length; round++) {
      if (accumulated.size >= targetCount) break;
      const searchResponse = await searchPlaces(apiKey, {
        ...runFilters,
        center: continuationCenters[round],
        maxResults: PLACES_SEARCH_MAX_TOTAL
      });
      totalSearchRequests += searchResponse.requestCount;
      let added = 0;
      for (const place of searchResponse.places) {
        if (accumulated.size >= targetCount) break;
        if (!accumulated.has(place.placeId)) {
          accumulated.set(place.placeId, place);
          added += 1;
        }
      }
      const pct = 5 + Math.round((25 * (round + 1)) / continuationCenters.length);
      sseHub.publish('run_progress', { runId, stage: 'search', progressPct: Math.min(30, pct), found: accumulated.size });
      if (round > 0 && added === 0) break;
      if (round < continuationCenters.length - 1 && accumulated.size < targetCount) {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }

    const searchDeduped = Array.from(accumulated.values()).slice(0, targetCount);
    const found = searchDeduped.length;
    const searchResponse = { places: searchDeduped, requestCount: totalSearchRequests, pageSize: PLACES_SEARCH_MAX_TOTAL };
    sseHub.publish('run_progress', { runId, stage: 'search', progressPct: 30, found });

    const { city, state } = parseCityState(runFilters.city);
    const catalogResult = await upsertPlacesCatalog(
      searchDeduped.map((place) => place.placeId),
      {
        primaryType: runFilters.type ?? null,
        city,
        state
      },
      runFilters.onlyNewPlaceIds ? { onlyInsertNew: true } : undefined
    );

    let filtered = searchDeduped;
    if (runFilters.onlyNewPlaceIds) {
      const newSet = new Set(catalogResult.newPlaceIds);
      filtered = searchDeduped.filter((place) => newSet.has(place.placeId));
    }

    let detailsRequests = 0;
    let detailsDone = 0;
    let lastProgressAt = Date.now();
    const totalDetails = filtered.length;
    const detailsResults = await runWithConcurrency(filtered, env.DETAILS_CONCURRENCY, async (place) => {
      const details = await getPlaceDetails(apiKey, place.placeId);
      detailsRequests += details.requestCount;
      detailsDone += 1;
      const shouldEmit = detailsDone === totalDetails || Date.now() - lastProgressAt > 800;
      if (shouldEmit) {
        lastProgressAt = Date.now();
        const progressPct = totalDetails > 0 ? 30 + (detailsDone / totalDetails) * 60 : 90;
        sseHub.publish('run_progress', {
          runId,
          stage: 'details',
          progressPct: Math.min(90, Math.round(progressPct)),
          detailsDone,
          detailsTotal: totalDetails
        });
      }
      return { place, details: details.place };
    });

    const leads = detailsResults.map(({ place, details }) => buildLead(place.placeId, details, place));

    sseHub.publish('run_progress', { runId, stage: 'saving', progressPct: 92 });
    if (filtered.length > 0) {
      const runPlacesPayload = filtered.map((place) => ({
        run_id: runId,
        place_id: place.placeId,
        is_new: runFilters.onlyNewPlaceIds ? true : catalogResult.newPlaceIds.includes(place.placeId)
      }));
      const { error: linkError } = await supabase.from('lead_run_places').insert(runPlacesPayload);
      if (linkError) {
        throw new Error(`Erro ao associar places: ${linkError.message}`);
      }
    }
    sseHub.publish('run_progress', { runId, stage: 'saving', progressPct: 99 });

    const estimatedCost = estimateCostUsd(
      searchResponse.requestCount,
      detailsRequests,
      env.PLACES_PRICE_SEARCH_PER_1000,
      env.PLACES_PRICE_DETAILS_PER_1000
    );

    const runNewCount = catalogResult.newPlaceIds.length;
    const runReusedCount = runFilters.onlyNewPlaceIds ? 0 : catalogResult.reusedPlaceIds.length;

    await supabase
      .from('lead_runs')
      .update({
        results_found: found,
        results_after_dedupe: filtered.length,
        effective_max: filtered.length,
        new_place_ids: runNewCount,
        reused_place_ids: runReusedCount,
        estimated_cost_usd: estimatedCost,
        status: 'finished'
      })
      .eq('run_id', runId);

    sseHub.publish('run_finished', {
      runId,
      finishedAt: new Date().toISOString(),
      status: 'finished',
      costUsd: estimatedCost,
      leadsSaved: filtered.length,
      durationSec: Math.round((Date.now() - startedAt.getTime()) / 1000)
    });

    const [summary24h, summary7d] = await Promise.all([
      getDashboardSummary('24h'),
      getDashboardSummary('7d')
    ]);
    sseHub.publish('dashboard_updated', { range: '24h', summary: summary24h });
    sseHub.publish('dashboard_updated', { range: '7d', summary: summary7d });

    return {
      runId,
      expiresAt: expiresAt.toISOString(),
      counts: {
        found,
        afterDedupe: filtered.length,
        newPlaceIds: runNewCount,
        reusedPlaceIds: runReusedCount
      },
      requests: {
        search: searchResponse.requestCount,
        details: detailsRequests
      },
      cost: {
        estimated_usd: estimatedCost
      },
      leads
    };
  } catch (error) {
    await supabase
      .from('lead_runs')
      .update({
        status: 'error'
      })
      .eq('run_id', runId);
    sseHub.publish('run_finished', {
      runId,
      finishedAt: new Date().toISOString(),
      status: 'error',
      costUsd: 0,
      leadsSaved: 0,
      durationSec: Math.round((Date.now() - startedAt.getTime()) / 1000)
    });
    logError('Erro ao gerar leads', { runId, message: (error as Error)?.message });
    throw error;
  }
}
