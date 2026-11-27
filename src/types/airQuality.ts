export type SensitivityProfile =
  | 'General Adult'
  | 'Infants / Young Children'
  | 'Elderly (65+)'
  | 'Asthma / Respiratory Condition'
  | 'Outdoor Worker';

export type CommuteMode =
  | 'Solo Car'
  | 'Two-Wheeler'
  | 'Metro / Public Transit'
  | 'Work From Home';

export type HomeSetupOption =
  | 'LPG / Gas'
  | 'Induction / Electric'
  | 'Air Purifier Available'
  | 'Natural Ventilation Only';

export interface AirQualityInput {
  city: string;
  aqi: number;
  sensitivities: SensitivityProfile[];
  commuteMode: CommuteMode;
  homeSetup: HomeSetupOption[];
}

export type ExposureRiskLevel = 'Low' | 'Moderate' | 'High' | 'Critical';

export interface TimeBlockRoutine {
  timeBlock: string;
  inversionContext: string;
  activityGuidance: string;
  maskAdvice: string;
  exposureRiskLevel: ExposureRiskLevel;
  exposureRiskScore: number;
}

export type EffortLevel = 'Zero Cost' | 'Low Cost';
export type EffectivenessRating = 'Moderate' | 'High' | 'Very High';

export interface IndoorHack {
  room: string;
  title: string;
  actionSteps: string;
  effortLevel: EffortLevel;
  effectivenessRating: EffectivenessRating;
}

export interface SustainableSwap {
  currentHabit: string;
  sustainableSwap: string;
  quantifiedImpactMetric: string;
  scientificExplanation: string;
}

export interface AirQualityPlan {
  summaryHeadline: string;
  clinicalAdvisory: string;
  dailyRoutine: TimeBlockRoutine[];
  indoorHacks: IndoorHack[];
  sustainableSwaps: SustainableSwap[];
}

export type AqiCategory =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export interface AqiCategoryInfo {
  category: AqiCategory;
  rangeLabel: string;
  healthSummary: string;
  badgeClasses: string;
}

export interface PlanGenerationResult {
  plan: AirQualityPlan;
  fromCache: boolean;
  generatedAt: string;
  normalizedInput: AirQualityInput;
  isOfflineFallback?: boolean;
  fallbackNotice?: string;
}

export const SENSITIVITY_OPTIONS: readonly SensitivityProfile[] = [
  'General Adult',
  'Infants / Young Children',
  'Elderly (65+)',
  'Asthma / Respiratory Condition',
  'Outdoor Worker',
] as const;

export const COMMUTE_OPTIONS: readonly CommuteMode[] = [
  'Solo Car',
  'Two-Wheeler',
  'Metro / Public Transit',
  'Work From Home',
] as const;

export const HOME_SETUP_OPTIONS: readonly HomeSetupOption[] = [
  'LPG / Gas',
  'Induction / Electric',
  'Air Purifier Available',
  'Natural Ventilation Only',
] as const;

export const CITY_QUICK_FILLS: readonly string[] = [
  'New Delhi',
  'Vadodara',
  'Mumbai',
  'Bengaluru',
] as const;

export interface AqiPreset {
  label: string;
  value: number;
}

export const AQI_PRESETS: readonly AqiPreset[] = [
  { label: 'Moderate', value: 120 },
  { label: 'Poor', value: 245 },
  { label: 'Very Poor', value: 330 },
  { label: 'Severe', value: 440 },
] as const;

export const DEFAULT_INPUT: AirQualityInput = {
  city: 'New Delhi',
  aqi: 245,
  sensitivities: ['General Adult'],
  commuteMode: 'Metro / Public Transit',
  homeSetup: ['LPG / Gas', 'Natural Ventilation Only'],
};

export const DEMO_SCENARIO_INPUT: AirQualityInput = {
  city: 'New Delhi',
  aqi: 440,
  sensitivities: ['Asthma / Respiratory Condition', 'Infants / Young Children'],
  commuteMode: 'Two-Wheeler',
  homeSetup: ['LPG / Gas', 'Natural Ventilation Only'],
};
