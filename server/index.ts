import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { env } from './config/env.js';
import { authRouter } from './routes/authRoutes.js';
import { bookRouter } from './routes/bookRoutes.js';
import { chapterRouter } from './routes/chapterRoutes.js';
import { healthRouter } from './routes/healthRoutes.js';
import { memberRouter } from './routes/memberRoutes.js';
import { transactionRouter } from './routes/transactionRoutes.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  // Serve locally uploaded book covers
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/books', bookRouter);
  app.use('/api/chapters', chapterRouter);
  app.use('/api/transactions', transactionRouter);
  app.use('/api/members', memberRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      const message =
        err instanceof Error ? err.message : 'Internal server error.';
      res.status(500).json({ error: message });
    }
  );

  return app;
}

const isEntryPoint =
  process.argv[1]?.endsWith('index.ts') || process.argv[1]?.endsWith('index.js');

if (isEntryPoint && !process.env.VERCEL) {
  const app = createApp();
  app.listen(env.port, () => {
    console.log(
      `LillyPhoria MySQL API server listening on http://127.0.0.1:${env.port}`
    );
  });
}
