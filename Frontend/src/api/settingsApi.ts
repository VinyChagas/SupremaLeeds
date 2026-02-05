import { apiUrl } from './index';

export type AppSettings = {
  id: number;
  googleApiKeyMask: string | null;
  maxLeadsPerRun: number;
  retentionDays: number;
  createdAt: string;
  updatedAt: string;
};

export type AppSettingsInput = {
  googleApiKey?: string;
  maxLeadsPerRun?: number;
  retentionDays?: number;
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

export function fetchSettings() {
  return getJson<AppSettings>('/api/settings');
}

export function updateSettings(payload: AppSettingsInput) {
  return getJson<AppSettings>('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}
