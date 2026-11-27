# VayuCare AI — Urban Air Quality Assistant

VayuCare AI is an accessible, full-stack environmental-health web application that helps urban families and communities navigate severe winter smog. Powered by Google Gemini (`gemini-2.5-flash`) with strict JSON Schema enforcement (`responseSchema`), it generates personalized daily routines, room-by-room indoor air quality interventions, and scientifically grounded sustainable habit swaps—backed by an AQI-band-matched offline fallback so guidance remains available even under upstream API congestion.

---

## System Architecture

```mermaid
flowchart LR
    UI["React 19 + Tailwind CSS UI<br/>(ErrorBoundary, InputForm, aria-live Dashboard)"]
    Cache["Session Cache<br/>(In-Memory Map, max 30 entries)"]
    API["Express API Server<br/>(POST /api/generate-plan & GET /api/health)"]
    Guard["Security & Resilience Layer<br/>(16kb JSON cap, Input Sanitizer, 15 req/min IP Rate Limiter)"]
    Gemini["Gemini 2.5 Flash<br/>(Strict responseSchema JSON + 28s Timeout + Retry)"]
    Fallback["Offline Fallback Engine<br/>(AQI-Band-Matched Guidance)"]

    UI -->|"Check normalized key"| Cache
    Cache -->|"Cache hit (instant)"| UI
    Cache -->|"Cache miss (30s AbortController)"| API
    API --> Guard
    Guard -->|"Valid & within rate limit"| Gemini
    Gemini -->|"Structured JSON Plan"| API
    Gemini -->|"Transient 429 / Timeout"| Fallback
    Fallback -->|"200 + Offline Notice"| API
    API -->|"Validated AirQualityPlan"| UI
```

---

## Features & Problem Alignment Checklist (Challenge 6)

- **Accessible Household Air Profile (`src/components/InputForm.tsx`)**
  - [x] City / Locality input with quick-fill buttons (`New Delhi`, `Vadodara`, `Mumbai`, `Bengaluru`).
  - [x] Numeric & slider AQI control (`0–500`) with 1-click severity presets (`Moderate 120`, `Poor 245`, `Very Poor 330`, `Severe 440`) and live CPCB band classification.
  - [x] Multi-select household sensitivity profiles (`General Adult`, `Infants / Young Children`, `Elderly (65+)`, `Asthma / Respiratory Condition`, `Outdoor Worker`).
  - [x] Primary daily commute & cooking fuel / home setup selectors + one-click **Load Demo Scenario**.
- **Deliverable 1 — Personalized Low-Emission Daily Routine (`src/components/RoutineSection.tsx`)**
  - [x] 3 inversion-aware time blocks (`Morning 6–10 AM`, `Afternoon 12–4 PM`, `Evening 6–10 PM`).
  - [x] Activity adjustments, respirator/mask protocols (`N95/FFP2` vs. indoor filtration), and categorical + numeric exposure risk scores (`0–100`).
- **Deliverable 2 — Room-by-Room Indoor Air Quality Hacks (`src/components/IndoorHacksSection.tsx`)**
  - [x] 4 practical, room-specific interventions tailored to cooking fuel (`LPG / Gas`, `Induction / Electric`) and ventilation (`Air Purifier Available`, `Natural Ventilation Only`).
  - [x] Clear `Effort Level` (`Zero Cost` / `Low Cost`) and `Effectiveness Rating` (`Moderate` / `High` / `Very High`) indicators.
- **Deliverable 3 — Sustainable Swaps with Clear Impact Explanations (`src/components/SwapsSection.tsx`)**
  - [x] 3 high-leverage daily swaps displaying `Current Habit` → `Sustainable Swap`.
  - [x] Quantified CO₂ & PM2.5 impact metrics and plain-language atmospheric/respiratory explanations.
- **Export & Reliability Utilities**
  - [x] One-click **Copy Action Plan** (plain-text export) and **Print / Save PDF** (`@media print` stylesheet).
  - [x] Graceful AQI-band-matched offline fallback banner (`"Live AI busy — showing evidence-based offline guidance"`) on transient Gemini 429/timeout failures.

---

## Codebase Structure

```text
├── .github/workflows/ci.yml        # GitHub Actions CI (lint, test, build)
├── server.ts                       # Express server, rate limiter, /api/health, /api/generate-plan
├── src/
│   ├── types/airQuality.ts         # Strict TypeScript interfaces & domain presets
│   ├── utils/
│   │   ├── aqiHelpers.ts           # AQI classification, input sanitization, & cache keys
│   │   └── offlineFallback.ts      # Deterministic AQI-band-matched fallback plan builder
│   ├── services/geminiService.ts   # Session Map cache, 30s AbortController timeout & API client
│   ├── components/
│   │   ├── ErrorBoundary.tsx       # React ErrorBoundary recovery wrapper
│   │   ├── Header.tsx              # Semantic 3-zone top navigation bar
│   │   ├── InputForm.tsx           # WCAG 2.1 AA accessible input panel
│   │   ├── RoutineSection.tsx      # 3-block daily routine cards
│   │   ├── IndoorHacksSection.tsx  # 4 room-by-room indoor air hack cards
│   │   └── SwapsSection.tsx        # 3 quantified sustainable swap cards
│   ├── tests/
│   │   ├── aqiHelpers.test.ts      # Unit tests for AQI bands, sanitization & caching
│   │   ├── geminiService.test.ts   # Unit tests for client session cache & error propagation
│   │   ├── server.test.ts          # Unit tests for prompt builder, schema guard & retries
│   │   └── routes.test.ts          # HTTP route tests (/api/health, 400, 429, 500, fallback)
│   ├── App.tsx                     # Root layout with aria-live dashboard & export controls
│   ├── main.tsx                    # StrictMode + ErrorBoundary entrypoint
│   └── index.css                   # Tailwind v4 theme, typography & print styles
├── .env.example                    # Environment variable template
└── package.json
```

---

## Setup & Environment Variables

### 1. Prerequisites
- Node.js `>= 20`
- A Google Gemini API key

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and configure `GEMINI_API_KEY`:
```bash
cp .env.example .env
```
In `.env`:
```env
GEMINI_API_KEY="your-gemini-api-key"
```
> **Security Note:** `GEMINI_API_KEY` is accessed strictly on the server inside `server.ts` (`process.env.GEMINI_API_KEY`) and is never bundled into client-side JavaScript or exposed in the browser.

### 3. Install & Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## Verification & Test Commands

```bash
# 1. TypeScript static verification (tsc --noEmit)
npm run lint

# 2. Run full Vitest suite (helpers, client cache, server logic, HTTP routes)
npm test

# 3. Build production Vite bundle
npm run build
```

---

## Accessibility & Security Highlights

- **WCAG 2.1 AA Compliant**: Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`), skip-to-content link, explicit `<label htmlFor="...">` pairings, `aria-live="polite"` + `aria-busy` results announcements, visible `focus-visible:ring-2` indicators, `>= 4.5:1` text contrast, and `prefers-reduced-motion` support.
- **Hardened API Surface**: Client & server input sanitization (`sanitizeTextInput`, `clampAqi`), `16kb` JSON payload cap, `15 req/min` per-IP rate limiting with `Retry-After` headers, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and zero `dangerouslySetInnerHTML` usage.
