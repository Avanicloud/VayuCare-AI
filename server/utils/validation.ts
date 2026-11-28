import { Type } from '@google/genai';
import { classifyAqi, sanitizeAirQualityInput } from '../../src/utils/aqiHelpers.ts';
import type { AirQualityInput, AirQualityPlan } from '../../src/types/airQuality.ts';

/**
 * Structured JSON schema enforced on Gemini 2.5 Flash responses
 * to guarantee deterministic sections for the VayuCare AI frontend.
 */
export const airQualityPlanSchema = {
  type: Type.OBJECT,
  properties: {
    summaryHeadline: {
      type: Type.STRING,
      description:
        'A crisp 8-14 word summary of today’s smog strategy tailored to the city and household.',
    },
    clinicalAdvisory: {
      type: Type.STRING,
      description:
        'A 1-2 sentence clinical health advisory addressing the specific household sensitivities and AQI.',
    },
    dailyRoutine: {
      type: Type.ARRAY,
      description:
        'Exactly 3 time blocks: Morning (6–10 AM), Afternoon (12–4 PM), and Evening (6–10 PM).',
      items: {
        type: Type.OBJECT,
        properties: {
          timeBlock: {
            type: Type.STRING,
            description:
              'Must be one of: "Morning (6–10 AM)", "Afternoon (12–4 PM)", "Evening (6–10 PM)".',
          },
          inversionContext: {
            type: Type.STRING,
            description:
              '1 concise sentence explaining winter smog thermal inversion or boundary-layer dispersion at this hour.',
          },
          activityGuidance: {
            type: Type.STRING,
            description:
              'Specific outdoor/indoor schedule adjustments tailored to the household commute and sensitivities.',
          },
          maskAdvice: {
            type: Type.STRING,
            description:
              'Specific respirator or filtration advice (e.g., N95/FFP2 seal check vs. surgical vs. indoor filtration).',
          },
          exposureRiskLevel: {
            type: Type.STRING,
            enum: ['Low', 'Moderate', 'High', 'Critical'],
            description: 'Categorical exposure risk for this specific time block.',
          },
          exposureRiskScore: {
            type: Type.INTEGER,
            description:
              'Numeric exposure risk score from 1 (lowest) to 100 (highest) for this time block.',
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
            description:
              'Specific home zone, e.g., "Kitchen", "Bedroom", "Living Area", "Windows & Entryway".',
          },
          title: {
            type: Type.STRING,
            description: 'Short, actionable title for the indoor intervention.',
          },
          actionSteps: {
            type: Type.STRING,
            description:
              '2-3 concise, practical sentences describing exact steps tailored to the user’s home setup.',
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
      description:
        'Exactly 3 high-impact daily sustainable swaps tailored to the user’s commute and home setup.',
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
            description:
              'Quantified metric with explicit units and timeframe (e.g., "~1.8 kg CO₂ saved/day & 45% lower personal PM2.5 inhalation").',
          },
          scientificExplanation: {
            type: Type.STRING,
            description:
              '1-2 plain-language sentences explaining the atmospheric or respiratory physics behind why this swap reduces particulate exposure or emissions.',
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
 * Validates raw HTTP request body and returns either a sanitized AirQualityInput
 * or a descriptive 400 validation error message.
 *
 * @param body - Parsed JSON request body from Express.
 * @returns Discriminated union containing either sanitized data or an error string.
 */
export function validatePlanRequestBody(
  body: unknown
): { ok: true; data: AirQualityInput } | { ok: false; error: string } {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return {
      ok: false,
      error: 'Invalid request payload. Expected a JSON object with household air profile fields.',
    };
  }

  const rawBody = body as Partial<AirQualityInput>;
  const hasCityOrAqi =
    typeof rawBody.city === 'string' ||
    (typeof rawBody.aqi === 'number' && Number.isFinite(rawBody.aqi));

  if (!hasCityOrAqi) {
    return {
      ok: false,
      error: 'Malformed request: at least city or numeric aqi must be provided.',
    };
  }

  const data = sanitizeAirQualityInput({
    city: typeof rawBody.city === 'string' ? rawBody.city : 'New Delhi',
    aqi: typeof rawBody.aqi === 'number' ? rawBody.aqi : Number(rawBody.aqi ?? 245),
    sensitivities: Array.isArray(rawBody.sensitivities) ? rawBody.sensitivities : [],
    commuteMode: rawBody.commuteMode ?? 'Metro / Public Transit',
    homeSetup: Array.isArray(rawBody.homeSetup) ? rawBody.homeSetup : [],
  });

  return { ok: true, data };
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
