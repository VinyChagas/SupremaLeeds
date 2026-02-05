import { Router } from 'express';
import { generateLeadsController } from '../controllers/leadsController.js';
import { runExportController } from '../controllers/exportController.js';
import { rateLimit } from '../middlewares/rateLimit.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post('/generate', rateLimit({ windowMs: 60_000, max: 20 }), asyncHandler(generateLeadsController));
router.get('/runs/:runId/export', asyncHandler(runExportController));

export default router;
