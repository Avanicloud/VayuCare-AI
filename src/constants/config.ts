import type { CommuteMode, HomeSetupOption, SensitivityProfile } from '../types/airQuality.ts';

/** Minimum allowed Air Quality Index value. */
export const MIN_AQI = 0;

/** Maximum allowed Air Quality Index value. */
export const MAX_AQI = 500;

/** Maximum character length permitted for the city / locality input. */
export const MAX_CITY_LENGTH = 60;

/** Upper inclusive AQI boundaries for standard CPCB urban air quality bands. */
export const AQI_THRESHOLDS = {
  GOOD_MAX: 50,
  SATISFACTORY_MAX: 100,
  MODERATE_MAX: 200,
  POOR_MAX: 300,
  VERY_POOR_MAX: 400,
  SEVERE_MAX: 500,
} as const;

/** AQI threshold above which N95 respirators are strongly advised during evening inversions. */
export const EVENING_MASK_AQI_THRESHOLD = 150;

/** Canonical home setup equipment labels referenced across fallback and validation logic. */
export const HOME_SETUP_FLAGS = {
  LPG_GAS: 'LPG / Gas',
  INDUCTION_ELECTRIC: 'Induction / Electric',
  AIR_PURIFIER: 'Air Purifier Available',
  NATURAL_VENTILATION: 'Natural Ventilation Only',
} as const satisfies Record<string, HomeSetupOption>;

/** Household sensitivity profiles requiring elevated PM2.5 protection. */
export const HIGH_RISK_SENSITIVITIES: readonly SensitivityProfile[] = [
  'Infants / Young Children',
  'Elderly (65+)',
  'Asthma / Respiratory Condition',
  'Outdoor Worker',
] as const;

/** Canonical daily commute mode labels referenced across fallback builders. */
export const COMMUTE_MODE_FLAGS = {
  SOLO_CAR: 'Solo Car',
  TWO_WHEELER: 'Two-Wheeler',
  METRO_TRANSIT: 'Metro / Public Transit',
  WORK_FROM_HOME: 'Work From Home',
} as const satisfies Record<string, CommuteMode>;

/** Client-side fetch timeout for plan generation requests (milliseconds). */
export const CLIENT_TIMEOUT_MS = 30_000;

/** Maximum normalized action plans retained in the browser session cache. */
export const MAX_CACHE_ENTRIES = 30;

/** Duration to show the "Copied Plan" confirmation state (milliseconds). */
export const COPY_FEEDBACK_DURATION_MS = 2_500;

/** Reference scale displayed in the dashboard before generating a plan. */
export const AQI_SCALE_GUIDE = [
  { band: 'Good', range: '0–50', guidance: 'Minimal impact; normal outdoor activity.' },
  { band: 'Satisfactory', range: '51–100', guidance: 'Minor discomfort for sensitive groups.' },
  {
    band: 'Moderate',
    range: '101–200',
    guidance: 'Limit prolonged exertion for asthma & elderly.',
  },
  {
    band: 'Poor',
    range: '201–300',
    guidance: 'Wear N95 outdoors; restrict morning/evening walks.',
  },
  { band: 'Very Poor', range: '301–400', guidance: 'Shift exercise indoors; run air filtration.' },
  { band: 'Severe', range: '401–500', guidance: 'Health emergency; seal windows & stay indoors.' },
] as const;
