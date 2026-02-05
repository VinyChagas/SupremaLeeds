import type { Request, Response } from 'express';
import { ZodError, z } from 'zod';
import { getAppSettings, updateAppSettings } from '../services/settings.service.js';
import { logError } from '../utils/logger.js';

const updateSchema = z.object({
  googleApiKey: z.string().min(10).optional(),
  maxLeadsPerRun: z.coerce.number().int().positive().optional(),
  retentionDays: z.coerce.number().int().optional()
});

export async function getSettingsController(_req: Request, res: Response) {
  try {
    const settings = await getAppSettings();
    return res.json(settings);
  } catch (error) {
    logError('Erro ao buscar configuracoes', { message: (error as Error)?.message });
    return res.status(500).json({ error: 'Erro interno' });
  }
}

export async function updateSettingsController(req: Request, res: Response) {
  try {
    const input = updateSchema.parse(req.body);
    const updated = await updateAppSettings(input);
    return res.json(updated);
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({ error: 'Entrada invalida', details: error.flatten() });
    }
    logError('Erro ao atualizar configuracoes', { message: (error as Error)?.message });
    return res.status(500).json({ error: (error as Error).message || 'Erro interno' });
  }
}
