import supabase from '../supabase.js';
import { env } from '../config.js';
import { decryptSecret, encryptSecret, maskSecret } from '../utils/crypto.js';

export type AppSettings = {
  id: number;
  googleApiKeyMask: string | null;
  maxLeadsPerRun: number;
  retentionDays: number;
  createdAt: string;
  updatedAt: string;
};

export type AppSettingsInput = {
  googleApiKey?: string | null;
  maxLeadsPerRun?: number;
  retentionDays?: number;
};

const SETTINGS_ID = 1;
const VALID_RETENTION_DAYS = new Set([1, 3, 5, 7, 15]);

function normalizeRetentionDays(value: number | undefined) {
  if (!value || !VALID_RETENTION_DAYS.has(value)) {
    return env.DEFAULT_RETENTION_DAYS;
  }
  return value;
}

export async function getAppSettings(): Promise<AppSettings> {
  const { data, error } = await supabase
    .from('app_settings')
    .select('id, google_api_key_mask, max_leads_per_run, retention_days, created_at, updated_at')
    .eq('id', SETTINGS_ID)
    .maybeSingle();

  if (error) {
    throw new Error(`Erro ao buscar configuracoes: ${error.message}`);
  }

  if (!data) {
    const now = new Date().toISOString();
    const { data: created, error: insertError } = await supabase
      .from('app_settings')
      .insert({
        id: SETTINGS_ID,
        max_leads_per_run: env.MAX_RESULTS_LIMIT,
        retention_days: env.DEFAULT_RETENTION_DAYS,
        created_at: now,
        updated_at: now
      })
      .select('id, google_api_key_mask, max_leads_per_run, retention_days, created_at, updated_at')
      .single();

    if (insertError) {
      throw new Error(`Erro ao criar configuracoes: ${insertError.message}`);
    }

    return {
      id: created.id,
      googleApiKeyMask: created.google_api_key_mask ?? null,
      maxLeadsPerRun: created.max_leads_per_run,
      retentionDays: created.retention_days,
      createdAt: created.created_at,
      updatedAt: created.updated_at
    };
  }

  return {
    id: data.id,
    googleApiKeyMask: data.google_api_key_mask ?? null,
    maxLeadsPerRun: data.max_leads_per_run,
    retentionDays: data.retention_days,
    createdAt: data.created_at,
    updatedAt: data.updated_at
  };
}

export async function updateAppSettings(input: AppSettingsInput): Promise<AppSettings> {
  const current = await getAppSettings();
  const now = new Date().toISOString();
  const nextRetention = input.retentionDays ?? current.retentionDays;
  const payload: Record<string, unknown> = {
    max_leads_per_run: input.maxLeadsPerRun ?? current.maxLeadsPerRun,
    retention_days: normalizeRetentionDays(nextRetention),
    updated_at: now
  };

  if (typeof input.googleApiKey === 'string' && input.googleApiKey.trim().length > 0) {
    payload.google_api_key_enc = encryptSecret(input.googleApiKey.trim());
    payload.google_api_key_mask = maskSecret(input.googleApiKey.trim());
  }

  const { data, error } = await supabase
    .from('app_settings')
    .update(payload)
    .eq('id', SETTINGS_ID)
    .select('id, google_api_key_mask, max_leads_per_run, retention_days, created_at, updated_at')
    .single();

  if (error) {
    throw new Error(`Erro ao salvar configuracoes: ${error.message}`);
  }

  return {
    id: data.id,
    googleApiKeyMask: data.google_api_key_mask ?? null,
    maxLeadsPerRun: data.max_leads_per_run,
    retentionDays: data.retention_days,
    createdAt: data.created_at,
    updatedAt: data.updated_at
  };
}

export async function getGoogleApiKey(): Promise<string> {
  const { data, error } = await supabase
    .from('app_settings')
    .select('google_api_key_enc')
    .eq('id', SETTINGS_ID)
    .maybeSingle();

  if (error) {
    throw new Error(`Erro ao buscar chave Google: ${error.message}`);
  }

  if (data?.google_api_key_enc) {
    return decryptSecret(data.google_api_key_enc);
  }

  if (env.GOOGLE_PLACES_API_KEY) {
    return env.GOOGLE_PLACES_API_KEY;
  }

  throw new Error('Chave Google Places nao configurada.');
}
