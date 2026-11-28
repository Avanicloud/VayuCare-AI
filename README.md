# VayuCare AI — Urban Air Quality Assistant

VayuCare AI helps urban households navigate winter smog episodes with personalized, actionable exposure plans powered by Google Gemini (`gemini-2.5-flash`) and backed by a deterministic AQI-band offline fallback.

---

## Chosen Vertical

**Urban Air Quality Assistant (Environmental & Community Health)** — Designed for families, commuters, children, older adults, and respiratory-sensitive residents living in smog-affected cities such as New Delhi, Vadodara, Mumbai, and Bengaluru.

---

## Approach and Logic

- **Structured Gemini 2.5 Flash Output (`responseSchema`)**: Enforces a strict JSON schema (`server/utils/validation.ts`) so the UI renders three reliable sections without fragile markdown parsing:
  1. **Personalized Low-Emission Daily Routine**: 3 time blocks (`Morning 6–10 AM`, `Afternoon 12–4 PM`, `Evening 6–10 PM`) calibrated to winter thermal inversions, activity adjustments, respirator advice (`N95/FFP2`), and exposure risk scores (`0–100`).
  2. **Room-by-Room Indoor Air Quality Hacks**: 4 practical interventions tailored to cooking fuel (`LPG / Gas`, `Induction / Electric`) and home setup (`Air Purifier Available`, `Natural Ventilation Only`), labeled with `Effort Level` (`Zero Cost` / `Low Cost`) and `Effectiveness Rating`.
  3. **Sustainable Swaps with Quantified Impact**: 3 daily habit swaps showing `Current Habit` → `Sustainable Swap`, explicit CO₂ / PM2.5 impact metrics, and plain-language atmospheric/respiratory explanations.
- **Deterministic AQI-Band Offline Fallback (`src/utils/offlineFallback.ts`)**: If live Gemini requests fail due to transient `429` rate limits or timeouts after retry, `POST /api/generate-plan` seamlessly returns an AQI-band-matched offline plan with a subtle status banner (`"Live AI busy — showing evidence-based offline guidance"`). Offline fallbacks are excluded from the browser session cache so subsequent retries recover live AI automatically.
- **Defense-in-Depth Input Sanitization & Rate Limiting**:
  - Client and server strip HTML tags, ASCII control characters, template delimiters, and prompt-injection patterns while clamping AQI strictly to `0–500`.
  - Server enforces a `16kb` JSON payload limit, defensive security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy`), and a zero-dependency per-IP rate limiter (`15 requests/minute` with `Retry-After` headers).
  - Browser maintains an in-memory `Map` session cache (up to 30 normalized entries) to eliminate redundant API calls.

---

## How the Solution Works

### Architecture Overview

```mermaid
flowchart LR
    UI["React 19 + Tailwind CSS UI<br/>(ErrorBoundary, useAirQualityPlan, InputForm)"]
    Cache["Browser Session Cache<br/>(Map, max 30 entries)"]
    Server["Express Server Entry<br/>(server.ts + Vite 8 WS Middleware)"]
    Middleware["Security & Rate Limit<br/>(16kb JSON Cap, 15 req/min/IP)"]
    Handler["Plan Route Handler<br/>(server/routes/plan.ts + validation.ts)"]
    Gemini["Gemini 2.5 Flash<br/>(Strict responseSchema + 28s Timeout)"]
    Fallback["Offline Fallback Engine<br/>(src/utils/offlineFallback.ts)"]

    UI -->|"Check normalized key"| Cache
    Cache -->|"Cache hit"| UI
    Cache -->|"Cache miss (30s AbortController)"| Server
    Server --> Middleware --> Handler
    Handler -->|"Valid & API key set"| Gemini
    Gemini -->|"Structured JSON Plan"| Handler
    Gemini -->|"Transient 429 / Timeout"| Fallback
    Fallback -->|"200 + Offline Notice"| Handler
    Handler -->|"Validated AirQualityPlan"| UI
```

### Modular Directory Structure

```text
├── .github/workflows/ci.yml        # GitHub Actions CI (Node 22: lint, format:check, test, build)
├── server.ts                       # Slim Express wiring, /api/health, Vite 8 WS middleware, startup
├── server/
│   ├── middleware/
│   │   ├── rateLimit.ts            # Zero-dependency in-memory per-IP rate limiter (15 req/min)
│   │   └── security.ts             # Security headers, 16kb JSON cap, JSON syntax error handler
│   ├── routes/
│   │   └── plan.ts                 # /api/generate-plan handler, Gemini retry & fallback wiring
│   └── utils/
│       └── validation.ts           # Gemini responseSchema, plan type guard, payload validator, prompt builder
├── src/
│   ├── constants/config.ts         # Shared AQI thresholds, cache/timeout limits, AQI reference table
│   ├── hooks/useAirQualityPlan.ts  # State hook for plan generation, loading/error, copy & print
│   ├── types/airQuality.ts         # Strict TypeScript interfaces & presets
│   ├── utils/
│   │   ├── aqiHelpers.ts           # AQI classification, sanitization, cache keys, text export
│   │   └── offlineFallback.ts      # Deterministic AQI-band offline plan builder
│   ├── services/geminiService.ts   # Session cache, 30s AbortController timeout & API client
│   ├── components/                 # CityAqiFields, ErrorBoundary, Header, IndoorHacksSection, InputForm, LoadingSkeleton, PlanSummaryCard, ProfileSelectors, RoutineSection, SwapsSection, WelcomePanel
│   ├── tests/                      # Vitest suites (aqiHelpers, geminiService, server logic, HTTP routes)
│   ├── App.tsx                     # Concise declarative dashboard layout
│   └── main.tsx                    # StrictMode + ErrorBoundary entrypoint
```

### API Endpoints

- `GET /api/health` — Returns `{ status: 'ok', service: 'VayuCare AI', model: 'gemini-2.5-flash' }`.
- `POST /api/generate-plan` — Validates and sanitizes household inputs, enforces per-IP rate limiting (`15 req/min`), and returns a structured `AirQualityPlan` from Gemini 2.5 Flash (or a `200` offline fallback on transient upstream errors; `400` on malformed payloads, `403` on rejected API keys, `429` on rate limit, `500` when `GEMINI_API_KEY` is missing).

### Local Setup

1. **Prerequisites**: Node.js `>= 20` (CI verified on Node `22`) and a Google Gemini API key.
2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY="your-gemini-api-key"` in `.env` (read strictly server-side; never exposed to the browser).
3. **Install & run**:
   ```bash
   npm install
   npm run dev
   ```
   Open `http://localhost:3000`.

### Test, Lint, Format & Build Commands

```bash
npm run lint          # Strict TypeScript check (tsc --noEmit) + ESLint (--max-warnings 0)
npm run format:check  # Prettier formatting verification across src/, server/, and server.ts
npm test              # Full Vitest suite (27 tests across unit, service, and HTTP route tests)
npm run build         # Production Vite client bundle
```

---

## Assumptions Made

- **CPCB Urban AQI Scale (`0–500`)**: AQI bands follow Indian Central Pollution Control Board thresholds (`0–50` Good, `51–100` Satisfactory, `101–200` Moderate, `201–300` Poor, `301–400` Very Poor, `401–500` Severe). Numeric inputs outside `0–500` are clamped automatically.
- **Stateless Per-IP Rate Limiting**: The in-memory rate limiter resets on server restart and tracks single-instance traffic cleanly (`15 requests/minute/IP` with `trust proxy` enabled for Cloud Run deployments).
- **Graceful Offline Fallback Scope**: Missing or invalid `GEMINI_API_KEY` errors fail explicitly (`500` / `403`) rather than masking misconfiguration, while transient `429` or timeout failures during live demos serve evidence-based offline guidance.
- **Informational Health Guidance**: Output is preventative environmental-health guidance and does not replace clinical medical advice for acute respiratory distress.
