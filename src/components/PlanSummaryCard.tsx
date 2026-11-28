import { Check, Copy, Printer } from 'lucide-react';
import type { PlanGenerationResult } from '../types/airQuality';
import { classifyAqi } from '../utils/aqiHelpers';

export interface PlanSummaryCardProps {
  result: PlanGenerationResult;
  copied: boolean;
  onCopyPlan: () => void;
  onPrint: () => void;
}

/**
 * Header summary card for a generated air quality action plan, displaying the
 * AQI severity badge, household profile metadata, clinical advisory, and export buttons.
 */
export function PlanSummaryCard({ result, copied, onCopyPlan, onPrint }: PlanSummaryCardProps) {
  const activeAqiInfo = classifyAqi(result.normalizedInput.aqi);

  return (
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
              <span className="font-medium text-slate-800">{result.normalizedInput.city}</span>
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

        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCopyPlan}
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
            onClick={onPrint}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            <Printer className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      <p className="mt-4 text-sm text-slate-700 leading-relaxed">{result.plan.clinicalAdvisory}</p>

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
  );
}
