import 'dotenv/config';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

function numberEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function optionalEnv(name: string): string | null {
  const value = process.env[name];
  return value && value.length > 0 ? value : null;
}

export const env = {
  GOOGLE_PLACES_API_KEY: optionalEnv('GOOGLE_PLACES_API_KEY'),
  APP_ENCRYPTION_KEY: optionalEnv('APP_ENCRYPTION_KEY'),
  PLACES_PRICE_SEARCH_PER_1000: numberEnv('PLACES_PRICE_SEARCH_PER_1000', 0),
  PLACES_PRICE_DETAILS_PER_1000: numberEnv('PLACES_PRICE_DETAILS_PER_1000', 0),
  DETAILS_CONCURRENCY: Math.max(1, Math.floor(numberEnv('DETAILS_CONCURRENCY', 6))),
  MAX_RESULTS_LIMIT: Math.max(1, Math.floor(numberEnv('MAX_RESULTS_LIMIT', 200))),
  DEFAULT_RETENTION_DAYS: Math.max(1, Math.floor(numberEnv('DEFAULT_RETENTION_DAYS', 3)))
};
