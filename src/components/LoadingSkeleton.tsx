import { Wind } from 'lucide-react';

export interface LoadingSkeletonProps {
  city: string;
  aqi: number;
}

/**
 * Accessible loading state displayed while Gemini generates the household
 * winter smog action plan.
 */
export function LoadingSkeleton({ city, aqi }: LoadingSkeletonProps) {
  return (
    <div className="space-y-6" aria-label="Generating personalized air quality plan">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3">
          <Wind className="h-5 w-5 text-emerald-700 animate-pulse" aria-hidden="true" />
          <p className="font-display text-base font-semibold text-slate-900">
            Analyzing winter smog inversion profile for {city}...
          </p>
        </div>
        <p className="mt-1.5 text-sm text-slate-600">
          Calibrating morning/evening exposure blocks, indoor hacks, and emission swaps for AQI{' '}
          {aqi}.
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
  );
}
