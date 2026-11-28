import { ShieldCheck } from 'lucide-react';
import { AQI_SCALE_GUIDE } from '../constants/config';

export interface WelcomePanelProps {
  city: string;
  onSubmit: () => void;
  onLoadDemo: () => void;
}

/**
 * Initial onboarding panel showing the three plan deliverables, quick-start
 * actions, and the CPCB urban AQI severity reference scale.
 */
export function WelcomePanel({ city, onSubmit, onLoadDemo }: WelcomePanelProps) {
  return (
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
          Adjust your city, current AQI, sensitive family members, commute, and home setup on the
          left—or trigger a severe-smog demo immediately.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="font-mono text-xs font-semibold text-emerald-800">01</p>
            <h3 className="mt-1 font-display text-sm font-semibold text-slate-900">
              3-Block Daily Routine
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Inversion-aware schedules, risk scores, and N95/filtration guidance for morning,
              afternoon, and evening.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="font-mono text-xs font-semibold text-emerald-800">02</p>
            <h3 className="mt-1 font-display text-sm font-semibold text-slate-900">
              4 Indoor Air Hacks
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Room-specific zero-cost and low-cost interventions calibrated to your cooking fuel and
              ventilation.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="font-mono text-xs font-semibold text-emerald-800">03</p>
            <h3 className="mt-1 font-display text-sm font-semibold text-slate-900">
              3 Quantified Swaps
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Actionable commute and home swaps with measurable CO₂ &amp; PM2.5 impact metrics and
              clear physics.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSubmit}
            className="whitespace-nowrap rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
          >
            Generate Plan for {city || 'New Delhi'}
          </button>
          <button
            type="button"
            onClick={onLoadDemo}
            className="whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
          >
            Load Severe Smog Demo (AQI 440)
          </button>
        </div>
      </div>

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
  );
}
