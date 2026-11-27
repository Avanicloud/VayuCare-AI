import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Shield,
  ShieldAlert,
} from 'lucide-react';
import { ExposureRiskLevel, TimeBlockRoutine } from '../types/airQuality';

interface RoutineSectionProps {
  routine: TimeBlockRoutine[];
}

function getRiskPresentation(level: ExposureRiskLevel): {
  classes: string;
  Icon: React.FC<{ className?: string }>;
} {
  switch (level) {
    case 'Low':
      return {
        classes: 'bg-emerald-50 text-emerald-900 border-emerald-300',
        Icon: CheckCircle2,
      };
    case 'Moderate':
      return {
        classes: 'bg-amber-50 text-amber-950 border-amber-300',
        Icon: Shield,
      };
    case 'High':
      return {
        classes: 'bg-orange-50 text-orange-950 border-orange-300',
        Icon: AlertTriangle,
      };
    case 'Critical':
    default:
      return {
        classes: 'bg-red-100 text-red-950 border-red-400',
        Icon: ShieldAlert,
      };
  }
}

/**
 * Displays the 3 inversion-aware daily routine blocks with activity guidance,
 * respirator/mask advice, and categorical/numeric exposure risk indicators.
 */
export const RoutineSection: React.FC<RoutineSectionProps> = React.memo(({ routine }) => {
  return (
    <section
      id="daily-routine"
      aria-labelledby="routine-heading"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3
            id="routine-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            1. Personalized Low-Emission Daily Routine
          </h3>
          <p className="mt-0.5 text-sm text-slate-600">
            Timed around winter thermal inversion peaks and boundary-layer dispersion windows.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {routine.map((block, index) => {
          const { classes, Icon } = getRiskPresentation(block.exposureRiskLevel);
          return (
            <article
              key={`${block.timeBlock}-${index}`}
              className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <h4 className="font-display text-base font-semibold text-slate-900">
                    {block.timeBlock}
                  </h4>
                </div>

                <div
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold tabular-nums ${classes}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{block.exposureRiskLevel} Risk</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{block.exposureRiskScore}/100</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-slate-600">
                    Inversion &amp; Dispersion
                  </p>
                  <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                    {block.inversionContext}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold tracking-wide text-slate-600">
                    Activity Adjustment
                  </p>
                  <p className="mt-1 text-sm text-slate-800 leading-relaxed">
                    {block.activityGuidance}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <p className="text-xs font-semibold text-slate-700">
                  Mask &amp; Protection Protocol
                </p>
                <p className="mt-0.5 text-sm text-slate-800">
                  {block.maskAdvice}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
});

RoutineSection.displayName = 'RoutineSection';
