import type { GenerateLeadsRequest } from '../api/leadsApi';

export const PRICE_SEARCH_PER_1000 = 0.0;
export const PRICE_DETAILS_PER_1000 = 0.0;

export function estimateCostLocal(filters: GenerateLeadsRequest): number {
  const estimatedDetailsCalls = filters.maxResults;
  const estimatedSearchCalls = filters.mode === 'nearby' ? 1 : filters.maxResults <= 50 ? 1 : filters.maxResults <= 100 ? 2 : 3;
  const cost = (estimatedSearchCalls / 1000) * PRICE_SEARCH_PER_1000 + (estimatedDetailsCalls / 1000) * PRICE_DETAILS_PER_1000;
  return Number(cost.toFixed(6));
}

export function formatUsd(value: number) {
  return `~US$ ${value.toFixed(4)}`;
}
