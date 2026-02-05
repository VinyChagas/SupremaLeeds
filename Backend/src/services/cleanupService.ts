import supabase from '../supabase.js';
import { logInfo, logWarn } from '../utils/logger.js';

export async function cleanupExpiredRuns() {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('lead_runs')
    .delete()
    .lt('expires_at', now)
    .select('run_id');

  if (error) {
    logWarn('Falha ao limpar execucoes expiradas', { message: error.message });
    return;
  }

  const deleted = data?.length ?? 0;
  if (deleted > 0) {
    logInfo('Execucoes expiradas removidas', { deleted });
  }
}
