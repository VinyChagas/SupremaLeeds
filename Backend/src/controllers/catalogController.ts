import type { Request, Response } from 'express';
import { ZodError, z } from 'zod';
import { exportCatalogCsv } from '../services/exportService.js';
import { getCatalogSummary } from '../services/catalogService.js';
import { logError } from '../utils/logger.js';

const exportSchema = z.object({
  primaryType: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  firstSeenFrom: z.string().optional(),
  firstSeenTo: z.string().optional()
});

export async function catalogSummaryController(req: Request, res: Response) {
  try {
    const rangeDays = Math.min(Math.max(Number(req.query.rangeDays) || 7, 1), 365);
    const summary = await getCatalogSummary(rangeDays);
    return res.json(summary);
  } catch (error) {
    logError('Erro ao buscar resumo do catalogo', { message: (error as Error)?.message });
    return res.status(500).json({ error: 'Erro interno' });
  }
}

export async function catalogExportController(req: Request, res: Response) {
  try {
    const input = exportSchema.parse(req.body ?? {});
    const csv = await exportCatalogCsv(input);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="catalogo-leads.csv"');
    return res.send(csv);
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({ error: 'Entrada invalida', details: error.flatten() });
    }
    logError('Erro ao exportar catalogo', { message: (error as Error)?.message });
    return res.status(500).json({ error: (error as Error).message || 'Erro interno' });
  }
}
