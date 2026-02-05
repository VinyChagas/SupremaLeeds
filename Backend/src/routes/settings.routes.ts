import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getSettingsController, updateSettingsController } from '../controllers/settingsController.js';

const router = Router();

router.get('/', asyncHandler(getSettingsController));
router.put('/', asyncHandler(updateSettingsController));

export default router;
