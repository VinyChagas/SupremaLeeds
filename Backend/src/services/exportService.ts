import supabase from '../supabase.js';
import { env } from '../config.js';
import { runWithConcurrency } from '../utils/concurrencyPool.js';
import { parseAddressComponents } from '../utils/addressParser.js';
import { getGoogleApiKey } from './settings.service.js';
import { getPlaceDetails } from './googlePlaces.js';

type CsvLead = {
  placeId: string;
  name: string | null;
  formattedAddress: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  phoneNational: string | null;
  phoneInternational: string | null;
  website: string | null;
  lat: number | null;
  lng: number | null;
  types: string[];
};

function csvEscape(value: string | number | null | undefined) {
  if (value === null || value === undefined) return '';
  const raw = String(value);
  if (raw.includes('"') || raw.includes(',') || raw.includes('\n')) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

function serializeCsv(rows: CsvLead[]) {
  const header = [
    'place_id',
    'name',
    'formatted_address',
    'city',
    'state',
    'postal_code',
    'phone_national',
    'phone_international',
    'website',
    'lat',
    'lng',
    'types'
  ];
  const lines = [header.join(',')];
  rows.forEach((row) => {
    lines.push(
      [
        csvEscape(row.placeId),
        csvEscape(row.name),
        csvEscape(row.formattedAddress),
        csvEscape(row.city),
        csvEscape(row.state),
        csvEscape(row.postalCode),
        csvEscape(row.phoneNational),
        csvEscape(row.phoneInternational),
        csvEscape(row.website),
        csvEscape(row.lat),
        csvEscape(row.lng),
        csvEscape(row.types.join('|'))
      ].join(',')
    );
  });
  return lines.join('\n');
}

async function fetchDetailsForPlaceIds(placeIds: string[]) {
  const apiKey = await getGoogleApiKey();
  const detailsResults = await runWithConcurrency(placeIds, env.DETAILS_CONCURRENCY, async (placeId) => {
    const details = await getPlaceDetails(apiKey, placeId);
    const place = details.place;
    const parsed = parseAddressComponents(place?.addressComponents ?? []);
    return {
      placeId,
      name: place?.name ?? null,
      formattedAddress: place?.formattedAddress ?? null,
      city: parsed.city ?? null,
      state: parsed.state ?? null,
      postalCode: parsed.postalCode ?? null,
      phoneNational: place?.nationalPhoneNumber ?? null,
      phoneInternational: place?.internationalPhoneNumber ?? null,
      website: place?.websiteUri ?? null,
      lat: place?.location?.lat ?? null,
      lng: place?.location?.lng ?? null,
      types: place?.types ?? []
    } as CsvLead;
  });
  return detailsResults;
}

export async function exportRunCsv(runId: string) {
  const { data: run, error } = await supabase
    .from('lead_runs')
    .select('run_id, expires_at, status')
    .eq('run_id', runId)
    .maybeSingle();

  if (error) {
    throw new Error(`Erro ao buscar execucao: ${error.message}`);
  }
  if (!run) {
    throw new Error('Execucao nao encontrada.');
  }
  if (run.status === 'expired' || new Date(run.expires_at).getTime() < Date.now()) {
    throw new Error('Execucao expirada.');
  }

  const { data: links, error: linksError } = await supabase
    .from('lead_run_places')
    .select('place_id')
    .eq('run_id', runId);

  if (linksError) {
    throw new Error(`Erro ao buscar places da execucao: ${linksError.message}`);
  }

  const placeIds = (links ?? []).map((row: { place_id: string }) => row.place_id);
  const rows = await fetchDetailsForPlaceIds(placeIds);
  return serializeCsv(rows);
}

type CatalogFilters = {
  primaryType?: string;
  city?: string;
  state?: string;
  firstSeenFrom?: string;
  firstSeenTo?: string;
};

export async function exportCatalogCsv(filters: CatalogFilters) {
  let query = supabase.from('places_catalog').select('place_id').order('first_seen_at', { ascending: false });

  if (filters.primaryType) {
    query = query.eq('primary_type', filters.primaryType);
  }
  if (filters.city) {
    query = query.ilike('last_city', `%${filters.city}%`);
  }
  if (filters.state) {
    query = query.eq('last_state', filters.state);
  }
  if (filters.firstSeenFrom) {
    query = query.gte('first_seen_at', filters.firstSeenFrom);
  }
  if (filters.firstSeenTo) {
    query = query.lte('first_seen_at', filters.firstSeenTo);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Erro ao buscar catalogo: ${error.message}`);
  }

  const placeIds = (data ?? []).map((row: { place_id: string }) => row.place_id);
  const rows = await fetchDetailsForPlaceIds(placeIds);
  return serializeCsv(rows);
}
