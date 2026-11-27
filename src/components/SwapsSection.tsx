import React from 'react';
import { ArrowRight, BarChart3, FlaskConical } from 'lucide-react';
import { SustainableSwap } from '../types/airQuality';

interface SwapsSectionProps {
  swaps: SustainableSwap[];
}

/**
 * Renders 3 high-impact daily sustainable swaps with quantified CO2/PM2.5 impact
 * metrics and plain-language scientific explanations.
 */
export const SwapsSection: React.FC<SwapsSectionProps> = React.memo(({ swaps }) => {
  return (
    <section
      id="sustainable-swaps"
      aria-labelledby="swaps-heading"
      className="space-y-4"
    >
      <div>
        <h3
          id="swaps-heading"
          className="font-display text-lg font-semibold text-slate-900"
        >
          3. Sustainable Swaps with Clear Impact Explanations
        </h3>
        <p className="mt-0.5 text-sm text-slate-600">
          High-leverage daily habit changes that cut both ambient emissions and personal PM2.5 inhalation.
        </p>
      </div>

      <div className="space-y-4">
        {swaps.map((swap, index) => (
          <article
            key={`${swap.sustainableSwap}-${index}`}
            className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <span className="font-mono font-semibold text-emerald-800 tabular-nums">
                0{index + 1}.
              </span>
              <span>Daily Habit Swap</span>
            </div>

            <div className="mt-3 grid grid-cols-1 items-stretch gap-3 sm:grid-cols-[1fr_auto_1fr]">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <p className="text-xs font-medium text-slate-600">Current Habit</p>
                <p className="mt-0.5 text-sm font-medium text-slate-800">
                  {swap.currentHabit}
                </p>
              </div>

              <div className="flex items-center justify-center text-emerald-700" aria-hidden="true">
                <ArrowRight className="h-5 w-5 rotate-90 sm:rotate-0" />
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
                <p className="text-xs font-medium text-emerald-800">Sustainable Swap</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {swap.sustainableSwap}
                </p>
              </div>
            </div>

            <div className="mt-3.5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-emerald-950">
              <BarChart3 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-emerald-900">
                  Quantified Impact
                </p>
                <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-emerald-950">
                  {swap.quantifiedImpactMetric}
                </p>
              </div>
            </div>

            <div className="mt-3.5 flex items-start gap-2.5">
              <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-slate-600">
                  Why This Works
                </p>
                <p className="mt-0.5 text-sm text-slate-700 leading-relaxed">
                  {swap.scientificExplanation}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
});

SwapsSection.displayName = 'SwapsSection';
