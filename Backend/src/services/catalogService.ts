import supabase from '../supabase.js';

export type CatalogSummaryItem = {
  primaryType: string | null;
  total: number;
  newCount: number;
  lastSeenAt: string | null;
};

export async function getCatalogSummary(rangeDays: number): Promise<{ rangeDays: number; items: CatalogSummaryItem[] }> {
  const { data, error } = await supabase
    .from('places_catalog')
    .select('place_id, primary_type, first_seen_at, last_seen_at');

  if (error) {
    throw new Error(`Erro ao buscar catalogo: ${error.message}`);
  }

  const since = Date.now() - rangeDays * 24 * 60 * 60 * 1000;
  const groups = new Map<string, CatalogSummaryItem>();

  (data ?? []).forEach((row: any) => {
    const key = row.primary_type ?? '—';
    const existing = groups.get(key) ?? {
      primaryType: row.primary_type ?? null,
      total: 0,
      newCount: 0,
      lastSeenAt: null
    };
    existing.total += 1;
    const firstSeenAt = row.first_seen_at ? new Date(row.first_seen_at).getTime() : 0;
    if (firstSeenAt >= since) {
      existing.newCount += 1;
    }
    if (!existing.lastSeenAt || (row.last_seen_at && row.last_seen_at > existing.lastSeenAt)) {
      existing.lastSeenAt = row.last_seen_at ?? existing.lastSeenAt;
    }
    groups.set(key, existing);
  });

  const items = Array.from(groups.values()).sort((a, b) => b.total - a.total);
  return { rangeDays, items };
}
