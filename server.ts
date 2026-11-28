import 'dotenv/config';
import express, { Express, Request, Response } from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRateLimiter } from './server/middleware/rateLimit.ts';
import { applySecurityMiddleware } from './server/middleware/security.ts';
import {
  createGeneratePlanHandler,
  GEMINI_MODEL,
  type GeminiClientFactory,
} from './server/routes/plan.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 15;

export type { GeminiClientFactory } from './server/routes/plan.ts';

/**
 * Constructs and configures the Express application with security middleware,
 * rate limiting, health endpoint, and /api/generate-plan route.
 *
 * @param options - Optional rate-limiter settings and Gemini client factory for testing.
 * @returns Configured Express application and rate-limit reset helper.
 */
export function createApp(options?: {
  aiFactory?: GeminiClientFactory;
  rateLimitMaxRequests?: number;
  rateLimitWindowMs?: number;
}): { app: Express; resetRateLimit: () => void } {
  const app = express();
  const rateLimiter = createRateLimiter(
    options?.rateLimitWindowMs ?? RATE_LIMIT_WINDOW_MS,
    options?.rateLimitMaxRequests ?? RATE_LIMIT_MAX_REQUESTS
  );

  applySecurityMiddleware(app);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'VayuCare AI', model: GEMINI_MODEL });
  });

  app.post(
    '/api/generate-plan',
    rateLimiter.middleware,
    createGeneratePlanHandler(options?.aiFactory)
  );

  return { app, resetRateLimit: rateLimiter.reset };
}

/**
 * Boots the Express server and attaches Vite 8 dev middleware or static production assets.
 */
export async function startServer(): Promise<void> {
  const { app } = createApp();

  if (process.env.NODE_ENV !== 'production') {
    const httpServer = http.createServer(app);
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`VayuCare AI server listening on http://0.0.0.0:${PORT}`);
    });
    return;
  }

  const distDir = path.resolve(__dirname, 'dist');
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VayuCare AI server listening on http://0.0.0.0:${PORT}`);
  });
}

if (process.env.NODE_ENV !== 'test' && !process.env.VITEST) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
