import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseBucket, parseRange } from '../utils/timeRange.js';
import {
  getCostByRun,
  getDashboardSummary,
  getDashboardTimeseries,
  getRecentRuns,
  getTopTypes
} from '../services/dashboard.service.js';
import sseHub from '../services/sseHub.js';

const router = Router();

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const range = parseRange(req.query.range as string | undefined);
    const summary = await getDashboardSummary(range);
    res.json(summary);
  })
);

router.get(
  '/timeseries',
  asyncHandler(async (req, res) => {
    const range = parseRange(req.query.range as string | undefined);
    const bucket = parseBucket(req.query.bucket as string | undefined, range === '24h' ? 'hour' : 'day');
    const series = await getDashboardTimeseries(range, bucket);
    res.json(series);
  })
);

router.get(
  '/top-types',
  asyncHandler(async (req, res) => {
    const range = parseRange(req.query.range as string | undefined);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const items = await getTopTypes(range, limit);
    res.json(items);
  })
);

router.get(
  '/recent-runs',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const items = await getRecentRuns(limit);
    res.json(items);
  })
);

router.get(
  '/cost-by-run',
  asyncHandler(async (req, res) => {
    const range = parseRange(req.query.range as string | undefined);
    const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
    const items = await getCostByRun(range, limit);
    res.json(items);
  })
);

router.get('/stream', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
    'Access-Control-Allow-Origin': '*'
  });
  res.flushHeaders?.();
  res.write('retry: 10000\n\n');

  sseHub.addClient(res);

  req.on('close', () => {
    sseHub.removeClient(res);
  });
});

export default router;
