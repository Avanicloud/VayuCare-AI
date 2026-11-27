import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearPlanCache,
  generateAirQualityPlan,
  getPlanCacheSize,
} from '../services/geminiService.ts';
import type { AirQualityInput, AirQualityPlan } from '../types/airQuality.ts';

const samplePlan: AirQualityPlan = {
  summaryHeadline: 'Severe winter smog protection plan for New Delhi',
  clinicalAdvisory: 'Avoid outdoor morning exposure and run indoor HEPA filtration.',
  dailyRoutine: [
    {
      timeBlock: 'Morning (6–10 AM)',
      inversionContext: 'Shallow boundary layer traps PM2.5 close to ground level.',
      activityGuidance: 'Stay indoors and postpone outdoor errands until afternoon.',
      maskAdvice: 'Fit-tested N95 respirator required if stepping outside.',
      exposureRiskLevel: 'Critical',
      exposureRiskScore: 92,
    },
  ],
  indoorHacks: [
    {
      room: 'Living Area',
      title: 'Seal Window Perimeter Gaps',
      actionSteps: 'Place damp rolled towels along window sills during peak smog hours.',
      effortLevel: 'Zero Cost',
      effectivenessRating: 'High',
    },
  ],
  sustainableSwaps: [
    {
      currentHabit: 'Burning incense sticks indoors',
      sustainableSwap: 'Switch to essential oil cold diffuser or unlit cedar',
      quantifiedImpactMetric: '~40% reduction in indoor PM2.5 spikes',
      scientificExplanation:
        'Combustion of incense releases ultrafine particulate matter and VOCs directly into enclosed rooms.',
    },
  ],
};

const sampleInput: AirQualityInput = {
  city: '  New Delhi ',
  aqi: 440,
  sensitivities: ['Asthma / Respiratory Condition'],
  commuteMode: 'Metro / Public Transit',
  homeSetup: ['LPG / Gas', 'Natural Ventilation Only'],
};

describe('geminiService client caching and error handling', () => {
  beforeEach(() => {
    clearPlanCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('calls /api/generate-plan once and serves identical subsequent queries from session cache', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        plan: samplePlan,
        normalizedInput: { ...sampleInput, city: 'New Delhi' },
        generatedAt: '2026-11-27T00:00:00.000Z',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const first = await generateAirQualityPlan(sampleInput);
    expect(first.fromCache).toBe(false);
    expect(first.plan.summaryHeadline).toBe(samplePlan.summaryHeadline);
    expect(getPlanCacheSize()).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const second = await generateAirQualityPlan({
      ...sampleInput,
      city: 'new delhi',
    });
    expect(second.fromCache).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('propagates server error messages when response is not ok', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({
        error: 'Gemini API rate limit reached.',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(generateAirQualityPlan(sampleInput)).rejects.toThrow(
      'Gemini API rate limit reached.'
    );
    expect(getPlanCacheSize()).toBe(0);
  });

  it('rejects incomplete plan payloads returned by the API', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        plan: { summaryHeadline: 'Incomplete' },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(generateAirQualityPlan(sampleInput)).rejects.toThrow(
      'Received an incomplete air quality plan format. Please try again.'
    );
    expect(getPlanCacheSize()).toBe(0);
  });
});
