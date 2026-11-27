import React from 'react';

interface HeaderProps {
  onLoadDemo: () => void;
  isLoading: boolean;
}

/**
 * Top navigation header implementing a semantic three-zone bar with jump links and demo trigger.
 */
export const Header: React.FC<HeaderProps> = React.memo(({ onLoadDemo, isLoading }) => {
  return (
    <header className="no-print border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-4 py-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
        >
          VayuCare AI
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700"
        >
          <a
            href="#planner"
            className="whitespace-nowrap shrink-0 py-1 hover:text-slate-900 hover:underline underline-offset-4 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            Planner
          </a>
          <a
            href="#daily-routine"
            className="whitespace-nowrap shrink-0 py-1 hover:text-slate-900 hover:underline underline-offset-4 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            Daily Routine
          </a>
          <a
            href="#indoor-hacks"
            className="whitespace-nowrap shrink-0 py-1 hover:text-slate-900 hover:underline underline-offset-4 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            Indoor Air
          </a>
          <a
            href="#sustainable-swaps"
            className="whitespace-nowrap shrink-0 py-1 hover:text-slate-900 hover:underline underline-offset-4 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            Swaps
          </a>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onLoadDemo}
            disabled={isLoading}
            className="whitespace-nowrap shrink-0 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
          >
            Load Demo Scenario
          </button>
        </div>
      </div>
    </header>
  );
});

Header.displayName = 'Header';
