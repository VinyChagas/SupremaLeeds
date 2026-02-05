import type { BucketKey, TimeRangeKey } from '../types/dashboard.js';

const RANGE_TO_MS: Record<TimeRangeKey, number> = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000
};

export function parseRange(raw?: string): TimeRangeKey {
  if (raw === '24h' || raw === '7d' || raw === '30d') return raw;
  return '7d';
}

export function parseBucket(raw?: string, fallback: BucketKey = 'day'): BucketKey {
  if (raw === 'hour' || raw === 'day') return raw;
  return fallback;
}

export function getRangeWindow(range: TimeRangeKey, now = new Date()) {
  const to = new Date(now);
  const from = new Date(now.getTime() - RANGE_TO_MS[range]);
  return { from, to };
}

export function floorToBucket(date: Date, bucket: BucketKey) {
  const value = new Date(date);
  if (bucket === 'day') {
    value.setUTCHours(0, 0, 0, 0);
    return value;
  }
  value.setUTCMinutes(0, 0, 0);
  return value;
}

export function addBucket(date: Date, bucket: BucketKey, amount = 1) {
  const value = new Date(date);
  if (bucket === 'day') {
    value.setUTCDate(value.getUTCDate() + amount);
    return value;
  }
  value.setUTCHours(value.getUTCHours() + amount);
  return value;
}

export function formatBucket(date: Date, bucket: BucketKey) {
  const iso = date.toISOString();
  if (bucket === 'day') return iso.slice(0, 10);
  return `${iso.slice(0, 13)}:00`;
}

export function bucketKeyForDate(date: Date, bucket: BucketKey) {
  return formatBucket(floorToBucket(date, bucket), bucket);
}

export function buildBuckets(range: TimeRangeKey, bucket: BucketKey, now = new Date()) {
  const { from, to } = getRangeWindow(range, now);
  const buckets: { key: string; start: Date; end: Date }[] = [];
  let cursor = floorToBucket(from, bucket);
  while (cursor <= to) {
    const start = new Date(cursor);
    const end = addBucket(cursor, bucket);
    buckets.push({ key: formatBucket(start, bucket), start, end });
    cursor = end;
  }
  return buckets;
}
