import { logError, logWarn } from '../utils/logger.js';

const PLACES_BASE = 'https://places.googleapis.com/v1';

type PlaceSearchResult = {
  placeId: string;
  name: string | null;
  formattedAddress: string | null;
  location: { lat: number | null; lng: number | null };
  types: string[];
};

type PlaceDetailsResult = {
  placeId: string;
  name: string | null;
  formattedAddress: string | null;
  addressComponents?: unknown[];
  location: { lat: number | null; lng: number | null };
  nationalPhoneNumber: string | null;
  internationalPhoneNumber: string | null;
  websiteUri: string | null;
  types: string[];
};

export type CityCenter = { lat: number; lng: number; placeId: string };

type SearchFilters = {
  mode: 'nearby' | 'text';
  city: string;
  radiusKm: number;
  type: string;
  query?: string;
  maxResults: number;
  center: CityCenter;
};

const CITY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const cityCache = new Map<string, { value: CityCenter; expiresAt: number }>();

/** Máximo de resultados por página na API Google Places (New) searchText. Valores > 20 são truncados pela API. */
export const PLACES_SEARCH_PAGE_SIZE = 20;
/** Limite total de resultados da API Google Places (New) searchText: até 3 páginas × 20 = 60. Não é do nosso código. */
export const PLACES_SEARCH_MAX_TOTAL = 60;

/**
 * Centros para "busca contínua": primeiro o centro da cidade (busca normal);
 * depois deslocamentos na mesma região para simular "Gerar Leads de novo",
 * descartando IDs já obtidos e trazendo só IDs novos até fechar o total ou esgotar.
 * (A API do Google retorna no máximo 60 por busca; para mais, precisamos buscar de outro ponto na mesma região.)
 */
export function getSearchCentersForContinuation(
  center: CityCenter,
  radiusKm: number
): CityCenter[] {
  const kmPerDegLat = 111;
  const latRad = (center.lat * Math.PI) / 180;
  const kmPerDegLng = 111 * Math.cos(latRad);
  const stepKm = Math.max(2, radiusKm / 3);
  const stepLat = stepKm / kmPerDegLat;
  const stepLng = stepKm / kmPerDegLng;

  const points: CityCenter[] = [{ ...center }];
  const offsets: [number, number][] = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1]
  ];
  for (const [di, dj] of offsets) {
    points.push({
      lat: center.lat + di * stepLat,
      lng: center.lng + dj * stepLng,
      placeId: ''
    });
  }
  return points;
}

function cityCacheKey(city: string) {
  return city.trim().toLowerCase();
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url: string, options: RequestInit, context?: Record<string, unknown>) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      data?.error?.message ||
      data?.error ||
      `Erro Google Places (${response.status})`;
    const error = new Error(typeof message === 'string' ? message : JSON.stringify(message));
    (error as any).statusCode = response.status;
    logError('Falha Google Places', {
      url,
      status: response.status,
      message: typeof message === 'string' ? message : 'Erro Google Places',
      context
    });
    throw error;
  }
  return data;
}

export async function resolveCityCenter(apiKey: string, city: string): Promise<CityCenter> {
  const key = cityCacheKey(city);
  const cached = cityCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const autocomplete = await fetchJson(`${PLACES_BASE}/places:autocomplete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'suggestions.placePrediction.placeId'
    },
    body: JSON.stringify({
      input: city,
      languageCode: 'pt-BR',
      regionCode: 'BR'
    })
  }, { step: 'autocomplete', city });

  const placeId =
    autocomplete?.suggestions?.[0]?.placePrediction?.placeId ??
    autocomplete?.suggestions?.[0]?.placePrediction?.place?.placeId;
  if (!placeId) {
    throw new Error('Nao foi possivel resolver a cidade');
  }

  const details = await fetchJson(`${PLACES_BASE}/places/${placeId}`, {
    method: 'GET',
    headers: {
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'location'
    }
  }, { step: 'city-details', placeId });

  const lat = details?.location?.latitude;
  const lng = details?.location?.longitude;
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    throw new Error('Localizacao da cidade indisponivel');
  }

  const value = { lat, lng, placeId };
  cityCache.set(key, { value, expiresAt: Date.now() + CITY_CACHE_TTL_MS });
  return value;
}

export async function searchPlaces(apiKey: string, filters: SearchFilters): Promise<{
  places: PlaceSearchResult[];
  requestCount: number;
  pageSize: number;
}> {
  const pageSize = PLACES_SEARCH_PAGE_SIZE;
  let pageToken: string | undefined;
  let requestCount = 0;
  const places: PlaceSearchResult[] = [];

  const circle = {
    center: { latitude: filters.center.lat, longitude: filters.center.lng },
    radius: Math.max(1, Math.floor(filters.radiusKm * 1000))
  };
  const textQuery =
    filters.mode === 'text' && filters.query?.trim()
      ? `${filters.query} em ${filters.city}`
      : `${filters.type} em ${filters.city}`;

  while (places.length < filters.maxResults) {
    const body: Record<string, unknown> = {
      textQuery,
      pageSize,
      regionCode: 'BR',
      languageCode: 'pt-BR',
      locationBias: { circle }
    };
    if (pageToken) body.pageToken = pageToken;

    const data = await fetchJson(
      `${PLACES_BASE}/places:searchText`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.location,places.types,nextPageToken'
        },
        body: JSON.stringify(body)
      },
      {
        step: 'search-text',
        type: filters.type,
        city: filters.city,
        radiusKm: filters.radiusKm
      }
    );

    requestCount += 1;
    const batch = data?.places ?? [];
    for (const place of batch) {
      const placeId = place?.id || place?.name?.replace?.('places/', '');
      if (!placeId) continue;
      places.push({
        placeId,
        name: place?.displayName?.text ?? place?.displayName ?? null,
        formattedAddress: place?.formattedAddress ?? null,
        location: {
          lat: place?.location?.latitude ?? null,
          lng: place?.location?.longitude ?? null
        },
        types: place?.types ?? []
      });
      if (places.length >= filters.maxResults) break;
    }

    pageToken = data?.nextPageToken;
    if (!pageToken) break;
    await delay(2000);
  }

  return { places, requestCount, pageSize };
}

export async function getPlaceDetails(apiKey: string, placeId: string, maxRetries = 3): Promise<{
  place: PlaceDetailsResult | null;
  requestCount: number;
}> {
  let attempt = 0;
  let requestCount = 0;
  while (attempt < maxRetries) {
    attempt += 1;
    requestCount += 1;
    try {
      const data = await fetchJson(`${PLACES_BASE}/places/${placeId}`, {
        method: 'GET',
        headers: {
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'id,displayName,formattedAddress,addressComponents,location,nationalPhoneNumber,internationalPhoneNumber,websiteUri,types'
        }
      }, { step: 'place-details', placeId });

      return {
        place: {
          placeId: data?.id ?? placeId,
          name: data?.displayName?.text ?? data?.displayName ?? null,
          formattedAddress: data?.formattedAddress ?? null,
          addressComponents: data?.addressComponents ?? [],
          location: {
            lat: data?.location?.latitude ?? null,
            lng: data?.location?.longitude ?? null
          },
          nationalPhoneNumber: data?.nationalPhoneNumber ?? null,
          internationalPhoneNumber: data?.internationalPhoneNumber ?? null,
          websiteUri: data?.websiteUri ?? null,
          types: data?.types ?? []
        },
        requestCount
      };
    } catch (error: any) {
      const status = error?.statusCode;
      if (status === 429 || (status >= 500 && status < 600)) {
        const backoff = Math.pow(2, attempt) * 250;
        await delay(backoff);
        continue;
      }
      logWarn('Falha ao obter detalhes', { placeId, status });
      return { place: null, requestCount };
    }
  }

  logWarn('Detalhes nao retornaram apos retries', { placeId });
  return { place: null, requestCount };
}
