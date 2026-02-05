export function estimateCostUsd(
  searchRequests: number,
  detailsRequests: number,
  priceSearchPer1000: number,
  priceDetailsPer1000: number
): number {
  const searchCost = (searchRequests / 1000) * priceSearchPer1000;
  const detailsCost = (detailsRequests / 1000) * priceDetailsPer1000;
  return Number((searchCost + detailsCost).toFixed(6));
}
