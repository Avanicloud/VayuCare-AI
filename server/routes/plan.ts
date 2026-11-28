import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  buildOfflineFallbackPlan,
  OFFLINE_FALLBACK_NOTICE,
} from '../../src/utils/offlineFallback.ts';
import type { AirQualityPlan } from '../../src/types/airQuality.ts';
import {
  airQualityPlanSchema,
  buildPrompt,
  isValidAirQualityPlan,
  validatePlanRequestBody,
} from '../utils/validation.ts';

export const GEMINI_MODEL = 'gemini-2.5-flash';
const REQUEST_TIMEOUT_MS = 28_000;

export type GeminiClientLike = Pick<GoogleGenAI, 'models'>;
export type GeminiClientFactory = (apiKey: string) => GeminiClientLike;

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

/**
 * Creates the Express route handler for POST /api/generate-plan,
 * enforcing API key checks, payload sanitization, Gemini generation,
 * and deterministic AQI-band offline fallback on transient failures.
 *
 * @param aiFactory - Optional factory for injecting a mock Gemini client in tests.
 * @returns Express async request handler.
 */
export function createGeneratePlanHandler(
  aiFactory: GeminiClientFactory = defaultGeminiClientFactory
) {
  return async (req: Request, res: Response): Promise<void> => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(500).json({
        error:
          'GEMINI_API_KEY is not configured. Please add your Gemini API key in the Settings > Secrets panel.',
      });
      return;
    }

    const validation = validatePlanRequestBody(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const normalizedInput = validation.data;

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

      const fallbackPlan = buildOfflineFallbackPlan(normalizedInput);
      res.status(200).json({
        plan: fallbackPlan,
        normalizedInput,
        generatedAt: new Date().toISOString(),
        isOfflineFallback: true,
        fallbackNotice: OFFLINE_FALLBACK_NOTICE,
      });
    }
  };
}
