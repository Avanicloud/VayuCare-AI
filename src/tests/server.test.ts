import { describe, it, expect, vi } from 'vitest';
import { generateWithRetry } from '../../server/routes/plan.ts';
import { buildPrompt, isValidAirQualityPlan } from '../../server/utils/validation.ts';
import type { AirQualityInput, AirQualityPlan } from '../types/airQuality.ts';

const validMockPlan: AirQualityPlan = {
  summaryHeadline: 'High-smog morning protection and indoor filtration strategy',
  clinicalAdvisory: 'Avoid outdoor exertion during morning inversion peaks.',
  dailyRoutine: [
    {
      timeBlock: 'Morning (6–10 AM)',
      inversionContext: 'Shallow winter boundary layer traps PM2.5 near ground level.',
      activityGuidance: 'Shift outdoor walks indoors until midday.',
      maskAdvice: 'Wear a fit-tested N95 respirator outdoors.',
      exposureRiskLevel: 'High',
      exposureRiskScore: 82,
    },
  ],
  indoorHacks: [
    {
      room: 'Kitchen',
      title: 'Exhaust ventilation during cooking',
      actionSteps: 'Run exhaust fan during LPG use and keep doors closed.',
      effortLevel: 'Zero Cost',
      effectivenessRating: 'High',
    },
  ],
  sustainableSwaps: [
    {
      currentHabit: 'Solo car commute',
      sustainableSwap: 'Metro transit with N95 mask',
      quantifiedImpactMetric: '~2.1 kg CO2 saved/day',
      scientificExplanation: 'Reduces tailpipe particulate emissions per passenger-km.',
    },
  ],
};

describe('VayuCare AI Server Logic', () => {
  it('builds a structured prompt containing city, AQI, sensitivities, commute, and home setup', () => {
    const input: AirQualityInput = {
      city: 'New Delhi',
      aqi: 310,
      sensitivities: ['Asthma / Respiratory Condition'],
      commuteMode: 'Metro / Public Transit',
      homeSetup: ['LPG / Gas', 'Natural Ventilation Only'],
    };

    const prompt = buildPrompt(input);
    expect(prompt).toContain('New Delhi');
    expect(prompt).toContain('310');
    expect(prompt).toContain('Asthma / Respiratory Condition');
    expect(prompt).toContain('Metro / Public Transit');
    expect(prompt).toContain('LPG / Gas');
  });

  it('validates well-formed AirQualityPlan objects and rejects incomplete payloads', () => {
    expect(isValidAirQualityPlan(validMockPlan)).toBe(true);
    expect(isValidAirQualityPlan(null)).toBe(false);
    expect(isValidAirQualityPlan([])).toBe(false);
    expect(isValidAirQualityPlan({ summaryHeadline: 'Missing fields' })).toBe(false);
    expect(
      isValidAirQualityPlan({
        ...validMockPlan,
        dailyRoutine: [],
      })
    ).toBe(false);
  });

  it('returns parsed plan on first successful Gemini response', async () => {
    const mockAi = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify(validMockPlan),
        }),
      },
    };

    const plan = await generateWithRetry(mockAi as never, 'test prompt', 1);
    expect(plan.summaryHeadline).toBe(validMockPlan.summaryHeadline);
    expect(mockAi.models.generateContent).toHaveBeenCalledTimes(1);
  });

  it('retries once on transient network errors and succeeds on retry', async () => {
    const mockAi = {
      models: {
        generateContent: vi
          .fn()
          .mockRejectedValueOnce(new Error('503 Service Unavailable'))
          .mockResolvedValueOnce({ text: JSON.stringify(validMockPlan) }),
      },
    };

    const plan = await generateWithRetry(mockAi as never, 'test prompt', 1);
    expect(plan.dailyRoutine).toHaveLength(1);
    expect(mockAi.models.generateContent).toHaveBeenCalledTimes(2);
  });

  it('fails fast without retrying on API_KEY_INVALID errors', async () => {
    const mockAi = {
      models: {
        generateContent: vi.fn().mockRejectedValue(new Error('API_KEY_INVALID: 403')),
      },
    };

    await expect(generateWithRetry(mockAi as never, 'test prompt', 2)).rejects.toThrow(
      'API_KEY_INVALID'
    );
    expect(mockAi.models.generateContent).toHaveBeenCalledTimes(1);
  });

  it('throws a clear error when Gemini returns empty text', async () => {
    const mockAi = {
      models: {
        generateContent: vi.fn().mockResolvedValue({ text: '   ' }),
      },
    };

    await expect(generateWithRetry(mockAi as never, 'test prompt', 0)).rejects.toThrow(
      'Empty response received from Gemini model.'
    );
  });

  it('rejects malformed JSON or incomplete schema payloads from Gemini', async () => {
    const mockMalformedAi = {
      models: {
        generateContent: vi.fn().mockResolvedValue({ text: '{not-valid-json' }),
      },
    };

    await expect(generateWithRetry(mockMalformedAi as never, 'test prompt', 0)).rejects.toThrow();

    const mockIncompleteAi = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({ summaryHeadline: 'Only headline' }),
        }),
      },
    };

    await expect(generateWithRetry(mockIncompleteAi as never, 'test prompt', 0)).rejects.toThrow(
      'Structured JSON response did not match expected sections.'
    );
  });
});
