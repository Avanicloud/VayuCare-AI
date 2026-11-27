import 'dotenv/config';
import express, { Express, NextFunction, Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import { sanitizeAirQualityInput, classifyAqi } from './src/utils/aqiHelpers.ts';
import {
  buildOfflineFallbackPlan,
  OFFLINE_FALLBACK_NOTICE,
} from './src/utils/offlineFallback.ts';
import type { AirQualityInput, AirQualityPlan } from './src/types/airQuality.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-2.5-flash';
const REQUEST_TIMEOUT_MS = 28_000;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;
const DEFAULT_RATE_LIMIT_MAX_REQUESTS = 15;

export type GeminiClientLike = Pick<GoogleGenAI, 'models'>;
export type GeminiClientFactory = (apiKey: string) => GeminiClientLike;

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
  windowMs = DEFAULT_RATE_LIMIT_WINDOW_MS,
  maxRequests = DEFAULT_RATE_LIMIT_MAX_REQUESTS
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

/**
 * Structured JSON schema enforced on Gemini 2.5 Flash responses
 * to guarantee deterministic sections for the VayuCare AI frontend.
 */
export const airQualityPlanSchema = {
  type: Type.OBJECT,
  properties: {
    summaryHeadline: {
      type: Type.STRING,
      description: 'A crisp 8-14 word summary of today’s smog strategy tailored to the city and household.',
    },
    clinicalAdvisory: {
      type: Type.STRING,
      description: 'A 1-2 sentence clinical health advisory addressing the specific household sensitivities and AQI.',
    },
    dailyRoutine: {
      type: Type.ARRAY,
      description: 'Exactly 3 time blocks: Morning (6–10 AM), Afternoon (12–4 PM), and Evening (6–10 PM).',
      items: {
        type: Type.OBJECT,
        properties: {
          timeBlock: {
            type: Type.STRING,
            description: 'Must be one of: "Morning (6–10 AM)", "Afternoon (12–4 PM)", "Evening (6–10 PM)".',
          },
          inversionContext: {
            type: Type.STRING,
            description: '1 concise sentence explaining winter smog thermal inversion or boundary-layer dispersion at this hour.',
          },
          activityGuidance: {
            type: Type.STRING,
            description: 'Specific outdoor/indoor schedule adjustments tailored to the household commute and sensitivities.',
          },
          maskAdvice: {
            type: Type.STRING,
            description: 'Specific respirator or filtration advice (e.g., N95/FFP2 seal check vs. surgical vs. indoor filtration).',
          },
          exposureRiskLevel: {
            type: Type.STRING,
            enum: ['Low', 'Moderate', 'High', 'Critical'],
            description: 'Categorical exposure risk for this specific time block.',
          },
          exposureRiskScore: {
            type: Type.INTEGER,
            description: 'Numeric exposure risk score from 1 (lowest) to 100 (highest) for this time block.',
          },
        },
        required: [
          'timeBlock',
          'inversionContext',
          'activityGuidance',
          'maskAdvice',
          'exposureRiskLevel',
          'exposureRiskScore',
        ],
      },
    },
    indoorHacks: {
      type: Type.ARRAY,
      description: 'Exactly 4 room-by-room practical indoor air quality interventions.',
      items: {
        type: Type.OBJECT,
        properties: {
          room: {
            type: Type.STRING,
            description: 'Specific home zone, e.g., "Kitchen", "Bedroom", "Living Area", "Windows & Entryway".',
          },
          title: {
            type: Type.STRING,
            description: 'Short, actionable title for the indoor intervention.',
          },
          actionSteps: {
            type: Type.STRING,
            description: '2-3 concise, practical sentences describing exact steps tailored to the user’s home setup.',
          },
          effortLevel: {
            type: Type.STRING,
            enum: ['Zero Cost', 'Low Cost'],
            description: 'Cost/effort tier.',
          },
          effectivenessRating: {
            type: Type.STRING,
            enum: ['Moderate', 'High', 'Very High'],
            description: 'Expected PM2.5/pollutant reduction effectiveness.',
          },
        },
        required: ['room', 'title', 'actionSteps', 'effortLevel', 'effectivenessRating'],
      },
    },
    sustainableSwaps: {
      type: Type.ARRAY,
      description: 'Exactly 3 high-impact daily sustainable swaps tailored to the user’s commute and home setup.',
      items: {
        type: Type.OBJECT,
        properties: {
          currentHabit: {
            type: Type.STRING,
            description: 'The current emission-heavy or high-exposure habit.',
          },
          sustainableSwap: {
            type: Type.STRING,
            description: 'The concrete, realistic alternative action.',
          },
          quantifiedImpactMetric: {
            type: Type.STRING,
            description: 'Quantified metric with explicit units and timeframe (e.g., "~1.8 kg CO₂ saved/day & 45% lower personal PM2.5 inhalation").',
          },
          scientificExplanation: {
            type: Type.STRING,
            description: '1-2 plain-language sentences explaining the atmospheric or respiratory physics behind why this swap reduces particulate exposure or emissions.',
          },
        },
        required: [
          'currentHabit',
          'sustainableSwap',
          'quantifiedImpactMetric',
          'scientificExplanation',
        ],
      },
    },
  },
  required: [
    'summaryHeadline',
    'clinicalAdvisory',
    'dailyRoutine',
    'indoorHacks',
    'sustainableSwaps',
  ],
};

/**
 * Runtime type guard verifying that parsed Gemini JSON conforms
 * to the required AirQualityPlan structure.
 */
export function isValidAirQualityPlan(value: unknown): value is AirQualityPlan {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.summaryHeadline === 'string' &&
    candidate.summaryHeadline.trim().length > 0 &&
    typeof candidate.clinicalAdvisory === 'string' &&
    candidate.clinicalAdvisory.trim().length > 0 &&
    Array.isArray(candidate.dailyRoutine) &&
    candidate.dailyRoutine.length > 0 &&
    Array.isArray(candidate.indoorHacks) &&
    candidate.indoorHacks.length > 0 &&
    Array.isArray(candidate.sustainableSwaps) &&
    candidate.sustainableSwaps.length > 0
  );
}

/**
 * Builds the structured prompt for Gemini 2.5 Flash from sanitized user inputs.
 *
 * @param input - Sanitized city, AQI, sensitivity, commute, and home setup context.
 * @returns Prompt string instructing the model to generate a 3-part action plan.
 */
export function buildPrompt(input: AirQualityInput): string {
  const band = classifyAqi(input.aqi);
  return [
    `Generate a personalized winter smog & urban air quality action plan for this household:`,
    `- City / Locality: ${input.city}`,
    `- Current AQI: ${input.aqi} (${band.category}, range ${band.rangeLabel})`,
    `- Household Sensitivity Profile: ${input.sensitivities.join(', ')}`,
    `- Primary Daily Commute: ${input.commuteMode}`,
    `- Home & Cooking Setup: ${input.homeSetup.join(', ')}`,
    ``,
    `Requirements:`,
    `1. dailyRoutine MUST contain exactly 3 items in order: "Morning (6–10 AM)", "Afternoon (12–4 PM)", and "Evening (6–10 PM)". Account for winter morning/evening thermal inversions trapping PM2.5 near ground level and afternoon mixing dispersion.`,
    `2. indoorHacks MUST contain exactly 4 practical room-by-room interventions tailored to whether they have an Air Purifier, Natural Ventilation Only, LPG/Gas, or Induction/Electric.`,
    `3. sustainableSwaps MUST contain exactly 3 concrete daily swaps directly relevant to their commute (${input.commuteMode}) and home setup (${input.homeSetup.join(', ')}), each with realistic quantified impact metrics and plain-language scientific explanations.`,
  ].join('\n');
}

/**
 * Invokes Gemini 2.5 Flash with timeout protection, schema validation,
 * and exponential backoff retry on transient failures.
 *
 * @param ai - Configured GoogleGenAI client instance.
 * @param prompt - Formatted air quality prompt.
 * @param retries - Maximum number of retry attempts on transient errors.
 * @returns Validated AirQualityPlan object.
 */
export async function generateWithRetry(
  ai: GeminiClientLike,
  prompt: string,
  retries = 1
): Promise<AirQualityPlan> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const responsePromise = ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are VayuCare AI, an evidence-based environmental health and atmospheric science assistant specializing in urban winter smog and PM2.5 mitigation. Provide clear, clinically sound, non-alarmist, practical guidance tailored to Indian and global urban households. Return valid JSON matching the provided responseSchema only.',
          responseMimeType: 'application/json',
          responseSchema: airQualityPlanSchema,
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        controller.signal.addEventListener('abort', () => {
          reject(new Error('Gemini API request timed out after 28 seconds.'));
        });
      });

      const response = await Promise.race([responsePromise, timeoutPromise]);
      clearTimeout(timeoutId);

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Empty response received from Gemini model.');
      }

      const parsed: unknown = JSON.parse(rawText);
      if (!isValidAirQualityPlan(parsed)) {
        throw new Error('Structured JSON response did not match expected sections.');
      }

      return parsed;
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      const isAuthOrClientError =
        message.includes('API_KEY_INVALID') ||
        message.includes('PERMISSION_DENIED') ||
        message.includes('400') ||
        message.includes('403') ||
        message.includes('404');

      if (isAuthOrClientError || attempt === retries) {
        break;
      }

      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }

  throw lastError;
}

function defaultGeminiClientFactory(apiKey: string): GeminiClientLike {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/**
 * Constructs and configures the Express application with security headers,
 * rate limiting, JSON parsing guards, and API routes.
 *
 * @param options - Optional rate-limiter config and Gemini client factory for testing.
 * @returns Configured Express application instance.
 */
export function createApp(options?: {
  aiFactory?: GeminiClientFactory;
  rateLimitMaxRequests?: number;
  rateLimitWindowMs?: number;
}): { app: Express; resetRateLimit: () => void } {
  const app = express();
  const aiFactory = options?.aiFactory ?? defaultGeminiClientFactory;
  const rateLimiter = createRateLimiter(
    options?.rateLimitWindowMs ?? DEFAULT_RATE_LIMIT_WINDOW_MS,
    options?.rateLimitMaxRequests ?? DEFAULT_RATE_LIMIT_MAX_REQUESTS
  );

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '16kb' }));
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    next(err);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'VayuCare AI', model: GEMINI_MODEL });
  });

  app.post('/api/generate-plan', rateLimiter.middleware, async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(500).json({
        error:
          'GEMINI_API_KEY is not configured. Please add your Gemini API key in the Settings > Secrets panel.',
      });
      return;
    }

    if (typeof req.body !== 'object' || req.body === null || Array.isArray(req.body)) {
      res.status(400).json({
        error: 'Invalid request payload. Expected a JSON object with household air profile fields.',
      });
      return;
    }

    const rawBody = req.body as Partial<AirQualityInput>;
    const hasCityOrAqi =
      typeof rawBody.city === 'string' ||
      (typeof rawBody.aqi === 'number' && Number.isFinite(rawBody.aqi));
    if (!hasCityOrAqi) {
      res.status(400).json({
        error: 'Malformed request: at least city or numeric aqi must be provided.',
      });
      return;
    }

    const normalizedInput = sanitizeAirQualityInput({
      city: typeof rawBody.city === 'string' ? rawBody.city : 'New Delhi',
      aqi: typeof rawBody.aqi === 'number' ? rawBody.aqi : Number(rawBody.aqi ?? 245),
      sensitivities: Array.isArray(rawBody.sensitivities) ? rawBody.sensitivities : [],
      commuteMode: rawBody.commuteMode ?? 'Metro / Public Transit',
      homeSetup: Array.isArray(rawBody.homeSetup) ? rawBody.homeSetup : [],
    });

    try {
      const ai = aiFactory(apiKey);
      const prompt = buildPrompt(normalizedInput);
      const plan = await generateWithRetry(ai, prompt, 1);

      res.json({
        plan,
        normalizedInput,
        generatedAt: new Date().toISOString(),
        isOfflineFallback: false,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected server error.';
      console.error('[VayuCare API Error]:', message);

      if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error:
            'Your Gemini API key was rejected. Please verify your key in the Settings > Secrets panel.',
        });
        return;
      }

      // Return deterministic, AQI-band-matched offline guidance on transient 429, timeout, or upstream errors
      const fallbackPlan = buildOfflineFallbackPlan(normalizedInput);
      res.status(200).json({
        plan: fallbackPlan,
        normalizedInput,
        generatedAt: new Date().toISOString(),
        isOfflineFallback: true,
        fallbackNotice: OFFLINE_FALLBACK_NOTICE,
      });
    }
  });

  return { app, resetRateLimit: rateLimiter.reset };
}

/**
 * Boots the Express server and attaches API routes plus Vite/static middleware.
 */
export async function startServer(): Promise<void> {
  const { app } = createApp();

  if (process.env.NODE_ENV !== 'production') {
    const http = await import('node:http');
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