import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import leadsRoutes from './routes/leadsRoutes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import settingsRoutes from './routes/settings.routes.js';
import catalogRoutes from './routes/catalog.routes.js';
import { cleanupExpiredRuns } from './services/cleanupService.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const PORT = process.env.PORT || 4000;

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/auth', authRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/catalog', catalogRoutes);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = err?.statusCode || 500;
  const message = err?.message || 'Erro interno';
  res.status(status).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`Server on http://localhost:${PORT}`);
});

const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;
setInterval(() => {
  cleanupExpiredRuns().catch(() => null);
}, CLEANUP_INTERVAL_MS);
cleanupExpiredRuns().catch(() => null);