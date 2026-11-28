import express, { Express, NextFunction, Request, Response } from 'express';

const MAX_JSON_BODY_SIZE = '16kb';

/**
 * Applies defensive HTTP security headers, removes X-Powered-By,
 * enforces a 16kb JSON body cap, and handles malformed JSON parse errors.
 *
 * @param app - Express application instance to configure.
 */
export function applySecurityMiddleware(app: Express): void {
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: MAX_JSON_BODY_SIZE }));

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    next(err);
  });
}
