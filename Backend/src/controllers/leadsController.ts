import type { Request, Response } from 'express';
import { ZodError, z } from 'zod';
import { generateLeads } from '../services/leadGenerationService.js';
import { getAppSettings } from '../services/settings.service.js';
import { logError } from '../utils/logger.js';

const generateSchema = z.object({
  mode: z.enum(['nearby', 'text']),
  city: z.string().min(2),
  radiusKm: z.coerce.number().positive().default(10),
  type: z.string().min(2),
  query: z.string().optional(),
  maxResults: z.coerce.number().int().min(1).max(60).optional(),
  onlyNewPlaceIds: z.coerce.boolean().optional()
});

export async function generateLeadsController(req: Request, res: Response) {
  try {
    const input = generateSchema.parse(req.body);
    const settings = await getAppSettings();
    const maxResults = Math.min(
      Math.max(1, input.maxResults ?? settings.maxLeadsPerRun),
      Math.min(60, settings.maxLeadsPerRun)
    );

    const result = await generateLeads({
      mode: input.mode,
      city: input.city,
      radiusKm: input.radiusKm,
      type: input.type,
      query: input.query,
      maxResults,
      onlyNewPlaceIds: input.onlyNewPlaceIds ?? false
    });

    return res.json(result);
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({ error: 'Entrada invalida', details: error.flatten() });
    }
    logError('Erro ao gerar leads', { message: (error as Error)?.message });
    const status = (error as any)?.statusCode || 500;
    return res.status(status).json({ error: (error as Error).message || 'Erro interno' });
  }
}
