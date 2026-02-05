import { apiUrl } from './index';

export type CatalogSummaryItem = {
  primaryType: string | null;
  total: number;
  newCount: number;
  lastSeenAt: string | null;
};

export type CatalogSummaryResponse = {
  rangeDays: number;
  items: CatalogSummaryItem[];
};

export type CatalogExportFilters = {
  primaryType?: string;
  city?: string;
  state?: string;
  firstSeenFrom?: string;
  firstSeenTo?: string;
};

async function getJson<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(path), options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error || `Erro HTTP ${response.status}`;
    throw new Error(message);
  }
  return data as T;
}

export function fetchCatalogSummary(rangeDays = 7) {
  return getJson<CatalogSummaryResponse>(`/api/catalog/summary?rangeDays=${rangeDays}`);
}

export async function downloadCatalogExport(filters: CatalogExportFilters): Promise<Blob> {
  const response = await fetch(apiUrl('/api/catalog/export'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(filters)
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const message = data?.error || `Erro HTTP ${response.status}`;
    throw new Error(message);
  }
  return response.blob();
}
