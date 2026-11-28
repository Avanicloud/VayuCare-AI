import { AlertCircle, Info, RotateCcw } from 'lucide-react';
import { Header } from './components/Header';
import { IndoorHacksSection } from './components/IndoorHacksSection';
import { InputForm } from './components/InputForm';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { PlanSummaryCard } from './components/PlanSummaryCard';
import { RoutineSection } from './components/RoutineSection';
import { SwapsSection } from './components/SwapsSection';
import { WelcomePanel } from './components/WelcomePanel';
import { useAirQualityPlan } from './hooks/useAirQualityPlan';
import { OFFLINE_FALLBACK_NOTICE } from './utils/offlineFallback';

/**
 * Root VayuCare AI application rendering the household air profile form,
 * accessible aria-live action plan dashboard, and export controls.
 */
export default function App() {
  const {
    input,
    setInput,
    result,
    isLoading,
    error,
    copied,
    handleSubmit,
    handleLoadDemo,
    handleCopyPlan,
    handlePrint,
  } = useAirQualityPlan();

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
          <div className="no-print mb-8 max-w-3xl">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Urban Winter Smog Action Planner
            </h1>
            <p className="mt-2 text-base text-slate-600 leading-relaxed">
              Generate a personalized daily exposure routine, room-by-room indoor air interventions,
              and scientifically grounded habit swaps calibrated to your city&apos;s live AQI and
              household sensitivities.
            </p>
          </div>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5 xl:col-span-4">
              <InputForm
                input={input}
                onChange={setInput}
                onSubmit={handleSubmit}
                onLoadDemo={handleLoadDemo}
                isLoading={isLoading}
              />
            </div>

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
                    <AlertCircle
                      className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
                      aria-hidden="true"
                    />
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

              {isLoading && <LoadingSkeleton city={input.city} aqi={input.aqi} />}

              {!isLoading && !result && (
                <WelcomePanel
                  city={input.city}
                  onSubmit={handleSubmit}
                  onLoadDemo={handleLoadDemo}
                />
              )}

              {!isLoading && result && (
                <div className="space-y-8">
                  {result.isOfflineFallback && (
                    <div
                      role="status"
                      className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950"
                    >
                      <Info className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
                      <span>{result.fallbackNotice || OFFLINE_FALLBACK_NOTICE}</span>
                    </div>
                  )}

                  <PlanSummaryCard
                    result={result}
                    copied={copied}
                    onCopyPlan={handleCopyPlan}
                    onPrint={handlePrint}
                  />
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
            VayuCare AI — Environmental health guidance for urban households. Informational only;
            consult a physician for acute respiratory symptoms.
          </p>
          <p className="shrink-0">Session-cached locally · No personal data persisted</p>
        </div>
      </footer>
    </div>
  );
}
