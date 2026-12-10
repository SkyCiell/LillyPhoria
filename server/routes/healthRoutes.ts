import { Router } from 'express';
import { checkDatabaseHealth } from '../config/db.js';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  const health = await checkDatabaseHealth();
  const ok = health.configured && health.connected && health.schemaReady;
  res.status(ok ? 200 : 503).json({
    ok,
    ...health,
  });
});
