import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { catalogExportController, catalogSummaryController } from '../controllers/catalogController.js';

const router = Router();

router.get('/summary', asyncHandler(catalogSummaryController));
router.post('/export', asyncHandler(catalogExportController));

export default router;
