import React from 'react';
import { Check, Home, TrendingUp } from 'lucide-react';
import {
  EffortLevel,
  EffectivenessRating,
  IndoorHack,
} from '../types/airQuality';

interface IndoorHacksSectionProps {
  hacks: IndoorHack[];
}

function getEffortStyle(effort: EffortLevel): string {
  return effort === 'Zero Cost'
    ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
    : 'border-slate-300 bg-slate-100 text-slate-800';
}

function getEffectivenessStyle(rating: EffectivenessRating): string {
  if (rating === 'Very High') {
    return 'border-emerald-300 bg-emerald-50 text-emerald-900';
  }
  if (rating === 'High') {
    return 'border-teal-300 bg-teal-50 text-teal-900';
  }
  return 'border-slate-300 bg-slate-50 text-slate-800';
}

/**
 * Renders 4 room-by-room indoor air quality interventions with effort and effectiveness badges.
 */
export const IndoorHacksSection: React.FC<IndoorHacksSectionProps> = React.memo(({ hacks }) => {
  return (
    <section
      id="indoor-hacks"
      aria-labelledby="indoor-heading"
      className="space-y-4"
    >
      <div>
        <h3
          id="indoor-heading"
          className="font-display text-lg font-semibold text-slate-900"
        >
          2. Room-by-Room Indoor Air Quality Hacks
        </h3>
        <p className="mt-0.5 text-sm text-slate-600">
          Low-cost, practical interventions tailored to your cooking fuel and home filtration setup.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {hacks.map((hack, index) => (
          <article
            key={`${hack.room}-${hack.title}-${index}`}
            className="print-break-inside-avoid flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <Home className="h-3.5 w-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>{hack.room}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">0{index + 1}</span>
              </div>

              <h4 className="mt-2 font-display text-base font-semibold text-slate-900">
                {hack.title}
              </h4>

              <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                {hack.actionSteps}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${getEffortStyle(
                  hack.effortLevel
                )}`}
              >
                <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Effort: {hack.effortLevel}</span>
              </span>

              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${getEffectivenessStyle(
                  hack.effectivenessRating
                )}`}
              >
                <TrendingUp className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Effectiveness: {hack.effectivenessRating}</span>
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
});

IndoorHacksSection.displayName = 'IndoorHacksSection';
