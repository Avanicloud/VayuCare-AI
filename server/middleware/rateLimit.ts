import type { NextFunction, Request, Response } from 'express';

const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS = 15;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

/**
 * Creates a lightweight, zero-dependency in-memory rate limiter middleware
 * keyed by client IP address.
 *
 * @param windowMs - Sliding window duration in milliseconds (default: 60s).
 * @param maxRequests - Maximum requests allowed per IP per window (default: 15).
 * @returns Express middleware plus a reset helper for testing.
 */
export function createRateLimiter(
  windowMs = DEFAULT_WINDOW_MS,
  maxRequests = DEFAULT_MAX_REQUESTS
): {
  middleware: (req: Request, res: Response, next: NextFunction) => void;
  reset: () => void;
} {
  const buckets = new Map<string, RateLimitBucket>();

  const middleware = (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    if (buckets.size > 1000) {
      for (const [key, entry] of buckets.entries()) {
        if (entry.resetAt <= now) {
          buckets.delete(key);
        }
      }
    }

    const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
    const existing = buckets.get(clientIp);

    if (!existing || existing.resetAt <= now) {
      buckets.set(clientIp, { count: 1, resetAt: now + windowMs });
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - 1)));
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        error: `Rate limit exceeded. Maximum ${maxRequests} requests per minute per IP.`,
      });
      return;
    }

    existing.count += 1;
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - existing.count)));
    next();
  };

  return {
    middleware,
    reset: () => buckets.clear(),
  };
}
