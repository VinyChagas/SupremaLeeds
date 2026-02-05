import type { Request, Response } from 'express';
import { exportRunCsv } from '../services/exportService.js';
import { logError } from '../utils/logger.js';

export async function runExportController(req: Request, res: Response) {
  try {
    const runId = req.params.runId;
    const csv = await exportRunCsv(runId);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="leads-run-${runId}.csv"`);
    return res.send(csv);
  } catch (error) {
    logError('Erro ao exportar execucao', { message: (error as Error)?.message });
    return res.status(400).json({ error: (error as Error).message || 'Erro interno' });
  }
}
