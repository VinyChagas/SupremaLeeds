import supabase from '../supabase.js';
import { logInfo } from '../utils/logger.js';

export type CatalogUpsertResult = {
  newPlaceIds: string[];
  reusedPlaceIds: string[];
};

type CatalogMeta = {
  primaryType: string | null;
  city: string | null;
  state: string | null;
};

export type CatalogUpsertOptions = {
  /** Quando true, apenas insere novos place_ids; não atualiza existentes (útil para "somente novos") */
  onlyInsertNew?: boolean;
};

export async function upsertPlacesCatalog(
  placeIds: string[],
  meta: CatalogMeta,
  options?: CatalogUpsertOptions
): Promise<CatalogUpsertResult> {
  if (placeIds.length === 0) {
    return { newPlaceIds: [], reusedPlaceIds: [] };
  }

  const uniqueIds = Array.from(new Set(placeIds));
  const { data, error } = await supabase
    .from('places_catalog')
    .select('place_id, seen_count')
    .in('place_id', uniqueIds);

  if (error) {
    throw new Error(`Erro ao consultar catalogo: ${error.message}`);
  }

  const existing = new Map<string, number>();
  (data ?? []).forEach((row: { place_id: string; seen_count: number }) => {
    existing.set(row.place_id, row.seen_count ?? 0);
  });

  const now = new Date().toISOString();
  const newPlaceIds: string[] = [];
  const reusedPlaceIds: string[] = [];

  const inserts = uniqueIds
    .filter((placeId) => !existing.has(placeId))
    .map((placeId) => {
      newPlaceIds.push(placeId);
      return {
        place_id: placeId,
        primary_type: meta.primaryType,
        first_seen_at: now,
        last_seen_at: now,
        seen_count: 1,
        last_city: meta.city,
        last_state: meta.state,
        status: 'active'
      };
    });

  if (inserts.length > 0) {
    const { error: insertError } = await supabase.from('places_catalog').insert(inserts);
    if (insertError) {
      throw new Error(`Erro ao inserir catalogo: ${insertError.message}`);
    }
  }

  const toUpdate = uniqueIds.filter((placeId) => existing.has(placeId));
  for (const placeId of toUpdate) {
    reusedPlaceIds.push(placeId);
  }
  if (!options?.onlyInsertNew && toUpdate.length > 0) {
    for (const placeId of toUpdate) {
      const seenCount = (existing.get(placeId) ?? 0) + 1;
      const { error: updateError } = await supabase
        .from('places_catalog')
        .update({
          last_seen_at: now,
          seen_count: seenCount,
          last_city: meta.city,
          last_state: meta.state,
          primary_type: meta.primaryType,
          status: 'active'
        })
        .eq('place_id', placeId);
      if (updateError) {
        throw new Error(`Erro ao atualizar catalogo: ${updateError.message}`);
      }
    }
  }

  logInfo('Catalogo atualizado', {
    newCount: newPlaceIds.length,
    reusedCount: reusedPlaceIds.length,
    primaryType: meta.primaryType
  });

  return { newPlaceIds, reusedPlaceIds };
}
