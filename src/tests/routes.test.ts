import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, GeminiClientFactory } from '../../server.ts';
import { OFFLINE_FALLBACK_NOTICE } from '../utils/offlineFallback.ts';

async function startTestServer(aiFactory?: GeminiClientFactory, maxRequests = 15) {
  const { app } = createApp({
    aiFactory,
    rateLimitMaxRequests: maxRequests,
    rateLimitWindowMs: 60_000,
  });

  const server = await new Promise<Server>((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const port = (server.address() as AddressInfo).port;
  return {
    server,
    baseUrl: `http://127.0.0.1:${port}`,
  };
}

describe('VayuCare AI HTTP Routes (/api/health & /api/generate-plan)', () => {
  const originalApiKey = process.env.GEMINI_API_KEY;
  let activeServer: Server | null = null;

  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'test-key-value';
  });

  afterEach(async () => {
    process.env.GEMINI_API_KEY = originalApiKey;
    if (activeServer) {
      await new Promise<void>((resolve, reject) => {
        activeServer!.close((err) => (err ? reject(err) : resolve()));
      });
      activeServer = null;
    }
  });

  it('returns 200 OK on GET /api/health', async () => {
    const started = await startTestServer();
    activeServer = started.server;

    const response = await fetch(`${started.baseUrl}/api/health`);
    expect(response.status).toBe(200);
    const body = (await response.json()) as { status: string; service: string; model: string };
    expect(body).toEqual({
      status: 'ok',
      service: 'VayuCare AI',
      model: 'gemini-2.5-flash',
    });
  });

  it('returns 500 on POST /api/generate-plan when GEMINI_API_KEY is missing', async () => {
    delete process.env.GEMINI_API_KEY;
    const started = await startTestServer();
    activeServer = started.server;

    const response = await fetch(`${started.baseUrl}/api/generate-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ city: 'New Delhi', aqi: 300 }),
    });

    expect(response.status).toBe(500);
    const body = (await response.json()) as { error: string };
    expect(body.error).toContain('GEMINI_API_KEY');
  });

  it('returns 400 on malformed JSON or invalid payload shapes', async () => {
    const started = await startTestServer();
    activeServer = started.server;

    const malformedJsonRes = await fetch(`${started.baseUrl}/api/generate-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"city": "New Delhi", badJson',
    });
    expect(malformedJsonRes.status).toBe(400);

    const arrayBodyRes = await fetch(`${started.baseUrl}/api/generate-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(['not-an-object']),
    });
    expect(arrayBodyRes.status).toBe(400);

    const emptyObjectRes = await fetch(`${started.baseUrl}/api/generate-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(emptyObjectRes.status).toBe(400);
  });

  it('enforces per-IP rate limiting with HTTP 429 and Retry-After header', async () => {
    const mockFactory: GeminiClientFactory = () => ({
      models: {
        generateContent: vi.fn().mockRejectedValue(new Error('429 RESOURCE_EXHAUSTED')),
      } as never,
    });

    const started = await startTestServer(mockFactory, 2);
    activeServer = started.server;

    const makeRequest = () =>
      fetch(`${started.baseUrl}/api/generate-plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city: 'Mumbai', aqi: 180 }),
      });

    const res1 = await makeRequest();
    const res2 = await makeRequest();
    const res3 = await makeRequest();

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    expect(res3.status).toBe(429);
    expect(res3.headers.get('retry-after')).toBeTruthy();
  });

  it('serves an AQI-band-matched offline fallback plan when Gemini hits a transient 429 or timeout', async () => {
    const mockFactory: GeminiClientFactory = () => ({
      models: {
        generateContent: vi.fn().mockRejectedValue(new Error('429 RESOURCE_EXHAUSTED')),
      } as never,
    });

    const started = await startTestServer(mockFactory);
    activeServer = started.server;

    const response = await fetch(`${started.baseUrl}/api/generate-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        city: 'New Delhi',
        aqi: 440,
        sensitivities: ['Asthma / Respiratory Condition'],
        commuteMode: 'Two-Wheeler',
        homeSetup: ['LPG / Gas', 'Natural Ventilation Only'],
      }),
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      isOfflineFallback: boolean;
      fallbackNotice: string;
      plan: {
        summaryHeadline: string;
        dailyRoutine: Array<{ exposureRiskLevel: string }>;
        indoorHacks: unknown[];
        sustainableSwaps: unknown[];
      };
    };

    expect(body.isOfflineFallback).toBe(true);
    expect(body.fallbackNotice).toBe(OFFLINE_FALLBACK_NOTICE);
    expect(body.plan.summaryHeadline).toContain('Severe');
    expect(body.plan.dailyRoutine).toHaveLength(3);
    expect(body.plan.indoorHacks).toHaveLength(4);
    expect(body.plan.sustainableSwaps).toHaveLength(3);
  });
});
