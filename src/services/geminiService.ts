import { CLIENT_TIMEOUT_MS, MAX_CACHE_ENTRIES } from '../constants/config';
import { AirQualityInput, AirQualityPlan, PlanGenerationResult } from '../types/airQuality';
import { buildCacheKey, sanitizeAirQualityInput } from '../utils/aqiHelpers';

/**
 * In-memory session cache keyed by normalized input parameters.
 * Repeated identical queries return immediately without redundant API calls.
 */
const sessionPlanCache = new Map<string, PlanGenerationResult>();

/**
 * Clears all cached air quality plans for the current session.
 */
export function clearPlanCache(): void {
  sessionPlanCache.clear();
}

/**
 * Returns the number of normalized plans currently stored in the session cache.
 */
export function getPlanCacheSize(): number {
  return sessionPlanCache.size;
}

function validatePlanPayload(plan: unknown): plan is AirQualityPlan {
  if (!plan || typeof plan !== 'object') return false;
  const candidate = plan as Partial<AirQualityPlan>;
  return (
    typeof candidate.summaryHeadline === 'string' &&
    typeof candidate.clinicalAdvisory === 'string' &&
    Array.isArray(candidate.dailyRoutine) &&
    candidate.dailyRoutine.length > 0 &&
    Array.isArray(candidate.indoorHacks) &&
    candidate.indoorHacks.length > 0 &&
    Array.isArray(candidate.sustainableSwaps) &&
    candidate.sustainableSwaps.length > 0
  );
}

/**
 * Generates (or retrieves from session cache) a personalized winter smog action plan.
 * Sanitizes inputs, enforces timeout via AbortController, and handles API errors gracefully.
 */
export async function generateAirQualityPlan(
  rawInput: AirQualityInput
): Promise<PlanGenerationResult> {
  const normalizedInput = sanitizeAirQualityInput(rawInput);
  const cacheKey = buildCacheKey(normalizedInput);

  const cached = sessionPlanCache.get(cacheKey);
  if (cached) {
    return {
      ...cached,
      fromCache: true,
    };
  }

  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

  try {
    const response = await fetch('/api/generate-plan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(normalizedInput),
      signal: controller.signal,
    });

    const payload = (await response.json().catch(() => ({}))) as {
      error?: string;
      plan?: unknown;
      generatedAt?: string;
      normalizedInput?: AirQualityInput;
      isOfflineFallback?: boolean;
      fallbackNotice?: string;
    };

    if (!response.ok) {
      throw new Error(
        payload.error || `Request failed with status ${response.status}. Please try again.`
      );
    }

    if (!validatePlanPayload(payload.plan)) {
      throw new Error('Received an incomplete air quality plan format. Please try again.');
    }

    const isOfflineFallback = Boolean(payload.isOfflineFallback);
    const result: PlanGenerationResult = {
      plan: payload.plan,
      fromCache: false,
      generatedAt: payload.generatedAt ?? new Date().toISOString(),
      normalizedInput: payload.normalizedInput ?? normalizedInput,
      isOfflineFallback,
      fallbackNotice: payload.fallbackNotice,
    };

    // Only cache live Gemini responses so users can recover live AI on retry
    if (!isOfflineFallback) {
      if (sessionPlanCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = sessionPlanCache.keys().next().value;
        if (oldestKey !== undefined) {
          sessionPlanCache.delete(oldestKey);
        }
      }
      sessionPlanCache.set(cacheKey, result);
    }

    return result;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        'The request timed out after 30 seconds. Check your connection and try again.',
        { cause: err }
      );
    }
    if (err instanceof Error) {
      throw err;
    }
    throw new Error('An unexpected error occurred while generating your air quality plan.', {
      cause: err,
    });
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}
