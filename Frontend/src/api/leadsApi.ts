import { apiUrl } from './index';

export type GenerateLeadsRequest = {
  mode: 'nearby' | 'text';
  city: string;
  radiusKm: number;
  type: string;
  query?: string;
  maxResults: number;
  onlyNewPlaceIds?: boolean;
};

export type LeadDTO = {
  placeId: string;
  name: string | null;
  website: string | null;
  phoneNational: string | null;
  phoneInternational: string | null;
  email: null;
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

export type GenerateLeadsResponse = {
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
  leads: LeadDTO[];
};

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

export async function generateLeads(filters: GenerateLeadsRequest): Promise<GenerateLeadsResponse> {
  const response = await fetch(apiUrl('/api/leads/generate'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(filters)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error || `Erro HTTP ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return data as GenerateLeadsResponse;
}

export async function downloadRunExport(runId: string): Promise<Blob> {
  const response = await fetch(apiUrl(`/api/leads/runs/${runId}/export`));
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const message = data?.error || `Erro HTTP ${response.status}`;
    throw new ApiError(message, response.status);
  }
  return response.blob();
}
