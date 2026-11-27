import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Info,
  Printer,
  RotateCcw,
  ShieldCheck,
  Wind,
} from 'lucide-react';
import { Header } from './components/Header';
import { InputForm } from './components/InputForm';
import { RoutineSection } from './components/RoutineSection';
import { IndoorHacksSection } from './components/IndoorHacksSection';
import { SwapsSection } from './components/SwapsSection';
import { generateAirQualityPlan } from './services/geminiService';
import {
  AirQualityInput,
  DEFAULT_INPUT,
  DEMO_SCENARIO_INPUT,
  PlanGenerationResult,
} from './types/airQuality';
import { classifyAqi, formatPlanAsPlainText } from './utils/aqiHelpers';

const AQI_SCALE_GUIDE = [
  { band: 'Good', range: '0–50', guidance: 'Minimal impact; normal outdoor activity.' },
  { band: 'Satisfactory', range: '51–100', guidance: 'Minor discomfort for sensitive groups.' },
  { band: 'Moderate', range: '101–200', guidance: 'Limit prolonged exertion for asthma & elderly.' },
  { band: 'Poor', range: '201–300', guidance: 'Wear N95 outdoors; restrict morning/evening walks.' },
  { band: 'Very Poor', range: '301–400', guidance: 'Shift exercise indoors; run air filtration.' },
  { band: 'Severe', range: '401–500', guidance: 'Health emergency; seal windows & stay indoors.' },
] as const;

/**
 * Root VayuCare AI application coordinating household input state,
 * Gemini plan generation, session-cached results, and print/clipboard exports.
 */
export default function App() {
  const [input, setInput] = useState<AirQualityInput>(DEFAULT_INPUT);
  const [result, setResult] = useState<PlanGenerationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const runGeneration = useCallback(async (targetInput: AirQualityInput) => {
    setIsLoading(true);
    setError(null);
    setCopied(false);

    try {
      const generated = await generateAirQualityPlan(targetInput);
      setResult(generated);
      setInput(generated.normalizedInput);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to generate your air quality action plan. Please try again.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleSubmit = useCallback(() => {
    void runGeneration(input);
  }, [input, runGeneration]);

  const handleLoadDemo = useCallback(() => {
    setInput(DEMO_SCENARIO_INPUT);
    void runGeneration(DEMO_SCENARIO_INPUT);
  }, [runGeneration]);

  const handleCopyPlan = useCallback(async () => {
    if (!result) return;
    const plainText = formatPlanAsPlainText(result.normalizedInput, result.plan);
    try {
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2500);
    } catch {
      setError('Clipboard access was denied. Use Print / Save PDF to export your plan.');
    }
  }, [result]);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const activeAqiInfo = result ? classifyAqi(result.normalizedInput.aqi) : null;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-emerald-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-emerald-900"
      >
        Skip to main content
      </a>

      <Header onLoadDemo={handleLoadDemo} isLoading={isLoading} />

      <main id="main-content" className="flex-1">
        <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
          {/* Intro Header */}
          <div className="no-print mb-8 max-w-3xl">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Urban Winter Smog Action Planner
            </h1>
            <p className="mt-2 text-base text-slate-600 leading-relaxed">
              Generate a personalized daily exposure routine, room-by-room indoor air interventions,
              and scientifically grounded habit swaps calibrated to your city&apos;s live AQI and household sensitivities.
            </p>
          </div>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Left Column: Input Form */}
            <div className="lg:col-span-5 xl:col-span-4">
              <InputForm
                input={input}
                onChange={setInput}
                onSubmit={handleSubmit}
                onLoadDemo={handleLoadDemo}
                isLoading={isLoading}
              />
            </div>

            {/* Right Column: AI Output Dashboard */}
            <div
              className="print-full lg:col-span-7 xl:col-span-8"
              aria-live="polite"
              aria-busy={isLoading}
            >
              {error && (
                <div
                  role="alert"
                  className="mb-6 flex flex-col gap-3 rounded-xl border border-red-300 bg-red-50 p-5 text-red-950 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
                    <div>
                      <h2 className="font-display text-sm font-semibold text-red-950">
                        Could Not Generate Plan
                      </h2>
                      <p className="mt-1 text-sm text-red-900">{error}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={isLoading}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-red-900 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              {isLoading && (
                <div className="space-y-6" aria-label="Generating personalized air quality plan">
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <div className="flex items-center gap-3">
                      <Wind className="h-5 w-5 text-emerald-700 animate-pulse" aria-hidden="true" />
                      <p className="font-display text-base font-semibold text-slate-900">
                        Analyzing winter smog inversion profile for {input.city}...
                      </p>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">
                      Calibrating morning/evening exposure blocks, indoor hacks, and emission swaps for AQI {input.aqi}.
                    </p>
                    <div className="mt-5 space-y-3 animate-pulse">
                      <div className="h-4 w-3/4 rounded bg-slate-200" />
                      <div className="h-4 w-5/6 rounded bg-slate-100" />
                    </div>
                  </div>

                  {[1, 2, 3].map((skeleton) => (
                    <div
                      key={skeleton}
                      className="rounded-xl border border-slate-200 bg-white p-5 animate-pulse"
                    >
                      <div className="h-4 w-40 rounded bg-slate-200" />
                      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="h-16 rounded-lg bg-slate-100" />
                        <div className="h-16 rounded-lg bg-slate-100" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!isLoading && !result && (
                <div className="space-y-6">
                  <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
                    <div className="flex items-center gap-2.5 text-emerald-800">
                      <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span className="text-sm font-semibold">Ready to Generate Your Plan</span>
                    </div>

                    <h2 className="mt-3 font-display text-xl font-semibold text-slate-900">
                      What VayuCare AI Builds for Your Household
                    </h2>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      Adjust your city, current AQI, sensitive family members, commute, and home setup on the left—or trigger a severe-smog demo immediately.
                    </p>

                    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                        <p className="font-mono text-xs font-semibold text-emerald-800">01</p>
                        <h3 className="mt-1 font-display text-sm font-semibold text-slate-900">
                          3-Block Daily Routine
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                          Inversion-aware schedules, risk scores, and N95/filtration guidance for morning, afternoon, and evening.
                        </p>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                        <p className="font-mono text-xs font-semibold text-emerald-800">02</p>
                        <h3 className="mt-1 font-display text-sm font-semibold text-slate-900">
                          4 Indoor Air Hacks
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                          Room-specific zero-cost and low-cost interventions calibrated to your cooking fuel and ventilation.
                        </p>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                        <p className="font-mono text-xs font-semibold text-emerald-800">03</p>
                        <h3 className="mt-1 font-display text-sm font-semibold text-slate-900">
                          3 Quantified Swaps
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                          Actionable commute and home swaps with measurable CO₂ &amp; PM2.5 impact metrics and clear physics.
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleSubmit}
                        className="whitespace-nowrap rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
                      >
                        Generate Plan for {input.city || 'New Delhi'}
                      </button>
                      <button
                        type="button"
                        onClick={handleLoadDemo}
                        className="whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
                      >
                        Load Severe Smog Demo (AQI 440)
                      </button>
                    </div>
                  </div>

                  {/* AQI Reference Table */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      Urban AQI Severity Reference Scale
                    </h3>
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full text-left text-sm border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                            <th className="py-2 pr-4">Category</th>
                            <th className="py-2 pr-4">AQI Range</th>
                            <th className="py-2">Recommended Baseline Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {AQI_SCALE_GUIDE.map((row) => (
                            <tr key={row.band} className="hover:bg-slate-50/70">
                              <td className="py-2.5 pr-4 font-medium text-slate-900 whitespace-nowrap">
                                {row.band}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                                {row.range}
                              </td>
                              <td className="py-2.5 text-slate-600">{row.guidance}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {!isLoading && result && activeAqiInfo && (
                <div className="space-y-8">
                  {result.isOfflineFallback && (
                    <div
                      role="status"
                      className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950"
                    >
                      <Info className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
                      <span>
                        {result.fallbackNotice ||
                          'Live AI busy — showing evidence-based offline guidance'}
                      </span>
                    </div>
                  )}

                  {/* Report Summary Banner */}
                  <section
                    aria-labelledby="report-summary-heading"
                    className="rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold tabular-nums ${activeAqiInfo.badgeClasses}`}
                          >
                            <span>{activeAqiInfo.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">AQI {result.normalizedInput.aqi}</span>
                          </span>

                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                            <span className="font-medium text-slate-800">
                              {result.normalizedInput.city}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{result.normalizedInput.commuteMode}</span>
                            <span aria-hidden="true">·</span>
                            <span>{result.normalizedInput.sensitivities.join(', ')}</span>
                          </div>
                        </div>

                        <h2
                          id="report-summary-heading"
                          className="mt-3 font-display text-xl font-bold text-slate-900"
                        >
                          {result.plan.summaryHeadline}
                        </h2>
                      </div>

                      {/* Export Utility Toolbar */}
                      <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleCopyPlan}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                        >
                          {copied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                              <span>Copied Plan</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                              <span>Copy Action Plan</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handlePrint}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                        >
                          <Printer className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                          <span>Print / Save PDF</span>
                        </button>
                      </div>
                    </div>

                    <p className="mt-4 text-sm text-slate-700 leading-relaxed">
                      {result.plan.clinicalAdvisory}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span>Home Setup: {result.normalizedInput.homeSetup.join(', ')}</span>
                      {result.fromCache && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-emerald-800">
                            Served instantaneously from session cache
                          </span>
                        </>
                      )}
                    </div>
                  </section>

                  <RoutineSection routine={result.plan.dailyRoutine} />
                  <IndoorHacksSection hacks={result.plan.indoorHacks} />
                  <SwapsSection swaps={result.plan.sustainableSwaps} />
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            VayuCare AI — Environmental health guidance for urban households. Informational only; consult a physician for acute respiratory symptoms.
          </p>
          <p className="shrink-0">
            Session-cached locally · No personal data persisted
          </p>
        </div>
      </footer>
    </div>
  );
}
