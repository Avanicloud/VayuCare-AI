import { AQI_THRESHOLDS, MAX_AQI, MAX_CITY_LENGTH, MIN_AQI } from '../constants/config';
import {
  AirQualityInput,
  AirQualityPlan,
  AqiCategoryInfo,
  COMMUTE_OPTIONS,
  CommuteMode,
  HOME_SETUP_OPTIONS,
  HomeSetupOption,
  SENSITIVITY_OPTIONS,
  SensitivityProfile,
} from '../types/airQuality';

/**
 * Clamps an arbitrary numeric value to a valid integer AQI range [0, 500].
 */
export function clampAqi(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const rounded = Math.round(value);
  if (rounded < MIN_AQI) return MIN_AQI;
  if (rounded > MAX_AQI) return MAX_AQI;
  return rounded;
}

/**
 * Sanitizes free-text user input to strip HTML, control characters,
 * and common prompt-injection delimiters before sending to the AI model.
 */
export function sanitizeTextInput(raw: string, maxLength = 80): string {
  if (typeof raw !== 'string') {
    return '';
  }

  const withoutTags = raw.replace(/<[^>]*>/g, ' ');
  let withoutControlChars = '';
  for (const ch of withoutTags) {
    const code = ch.charCodeAt(0);
    withoutControlChars += code < 32 || code === 127 ? ' ' : ch;
  }

  let cleaned = withoutControlChars
    // Strip markdown/code delimiters & brace sequences
    .replace(/[`{}[\]$\\]/g, '')
    // Neutralize common prompt-injection keywords
    .replace(
      /\b(ignore|disregard|forget)\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?|rules?)\b/gi,
      ''
    )
    .replace(/\b(system|assistant|user)\s*:/gi, '')
    // Collapse whitespace
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length > maxLength) {
    cleaned = cleaned.slice(0, maxLength).trim();
  }

  return cleaned;
}

/**
 * Validates and normalizes the full AirQualityInput payload.
 */
export function sanitizeAirQualityInput(input: AirQualityInput): AirQualityInput {
  const sanitizedCity = sanitizeTextInput(input.city, MAX_CITY_LENGTH) || 'New Delhi';
  const clampedAqi = clampAqi(Number(input.aqi));

  const validSensitivities = Array.from(
    new Set(
      (Array.isArray(input.sensitivities) ? input.sensitivities : []).filter(
        (item): item is SensitivityProfile =>
          (SENSITIVITY_OPTIONS as readonly string[]).includes(item)
      )
    )
  );

  const sensitivities: SensitivityProfile[] =
    validSensitivities.length > 0 ? validSensitivities : ['General Adult'];

  const commuteMode: CommuteMode = (COMMUTE_OPTIONS as readonly string[]).includes(
    input.commuteMode
  )
    ? input.commuteMode
    : 'Metro / Public Transit';

  const validHomeSetups = Array.from(
    new Set(
      (Array.isArray(input.homeSetup) ? input.homeSetup : []).filter(
        (item): item is HomeSetupOption => (HOME_SETUP_OPTIONS as readonly string[]).includes(item)
      )
    )
  );

  const homeSetup: HomeSetupOption[] =
    validHomeSetups.length > 0 ? validHomeSetups : ['Natural Ventilation Only'];

  return {
    city: sanitizedCity,
    aqi: clampedAqi,
    sensitivities,
    commuteMode,
    homeSetup,
  };
}

/**
 * Generates a deterministic cache key from normalized user inputs.
 */
export function buildCacheKey(input: AirQualityInput): string {
  const normalized = sanitizeAirQualityInput(input);
  const cityKey = normalized.city.toLowerCase();
  const sensitivitiesKey = [...normalized.sensitivities].sort().join('|');
  const homeSetupKey = [...normalized.homeSetup].sort().join('|');

  return `${cityKey}::${normalized.aqi}::${sensitivitiesKey}::${normalized.commuteMode}::${homeSetupKey}`;
}

/**
 * Classifies an AQI value into standard urban air quality severity bands
 * with WCAG 2.1 AA compliant contrast styling.
 */
export function classifyAqi(rawAqi: number): AqiCategoryInfo {
  const aqi = clampAqi(rawAqi);

  if (aqi <= AQI_THRESHOLDS.GOOD_MAX) {
    return {
      category: 'Good',
      rangeLabel: '0–50',
      healthSummary: 'Minimal impact; ideal for normal outdoor activity and cross-ventilation.',
      badgeClasses: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    };
  }

  if (aqi <= AQI_THRESHOLDS.SATISFACTORY_MAX) {
    return {
      category: 'Satisfactory',
      rangeLabel: '51–100',
      healthSummary:
        'Minor breathing discomfort possible only for unusually sensitive individuals.',
      badgeClasses: 'bg-teal-50 text-teal-900 border-teal-300',
    };
  }

  if (aqi <= AQI_THRESHOLDS.MODERATE_MAX) {
    return {
      category: 'Moderate',
      rangeLabel: '101–200',
      healthSummary:
        'Breathing discomfort for people with asthma, heart disease, children, and older adults.',
      badgeClasses: 'bg-amber-50 text-amber-900 border-amber-300',
    };
  }

  if (aqi <= AQI_THRESHOLDS.POOR_MAX) {
    return {
      category: 'Poor',
      rangeLabel: '201–300',
      healthSummary:
        'Breathing discomfort on prolonged exposure; limit strenuous outdoor exertion.',
      badgeClasses: 'bg-orange-50 text-orange-950 border-orange-300',
    };
  }

  if (aqi <= AQI_THRESHOLDS.VERY_POOR_MAX) {
    return {
      category: 'Very Poor',
      rangeLabel: '301–400',
      healthSummary:
        'Respiratory illness risk on prolonged exposure; N95 protection advised outdoors.',
      badgeClasses: 'bg-rose-50 text-rose-950 border-rose-300',
    };
  }

  return {
    category: 'Severe',
    rangeLabel: '401–500',
    healthSummary: 'Health emergency for all groups; avoid outdoor exertion and seal indoor air.',
    badgeClasses: 'bg-red-100 text-red-950 border-red-400',
  };
}

/**
 * Formats the generated action plan into clean plain text for clipboard export.
 */
export function formatPlanAsPlainText(input: AirQualityInput, plan: AirQualityPlan): string {
  const category = classifyAqi(input.aqi);
  const lines: string[] = [
    `VayuCare AI — Urban Air Quality Action Plan`,
    `Location: ${input.city} | AQI: ${input.aqi} (${category.category})`,
    `Household Sensitivity: ${input.sensitivities.join(', ')}`,
    `Commute: ${input.commuteMode} | Home Setup: ${input.homeSetup.join(', ')}`,
    ``,
    `SUMMARY: ${plan.summaryHeadline}`,
    `ADVISORY: ${plan.clinicalAdvisory}`,
    ``,
    `1. PERSONALIZED LOW-EMISSION DAILY ROUTINE`,
    ...plan.dailyRoutine.flatMap((block) => [
      `- ${block.timeBlock} [Risk: ${block.exposureRiskLevel} (${block.exposureRiskScore}/100)]`,
      `  Inversion Context: ${block.inversionContext}`,
      `  Activity: ${block.activityGuidance}`,
      `  Protection: ${block.maskAdvice}`,
    ]),
    ``,
    `2. ROOM-BY-ROOM INDOOR AIR QUALITY HACKS`,
    ...plan.indoorHacks.flatMap((hack) => [
      `- ${hack.room}: ${hack.title} (${hack.effortLevel} | Effectiveness: ${hack.effectivenessRating})`,
      `  ${hack.actionSteps}`,
    ]),
    ``,
    `3. SUSTAINABLE SWAPS & QUANTIFIED IMPACT`,
    ...plan.sustainableSwaps.flatMap((swap, idx) => [
      `${idx + 1}. ${swap.currentHabit} -> ${swap.sustainableSwap}`,
      `   Impact: ${swap.quantifiedImpactMetric}`,
      `   Why it works: ${swap.scientificExplanation}`,
    ]),
  ];

  return lines.join('\n');
}
