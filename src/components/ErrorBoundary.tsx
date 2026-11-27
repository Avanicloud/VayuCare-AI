import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Top-level React Error Boundary protecting the VayuCare AI interface
 * from unexpected runtime exceptions and offering a safe recovery action.
 */
export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  public override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[VayuCare ErrorBoundary]:', error, info.componentStack);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  public override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-12 text-[#0F172A]">
          <section
            role="alert"
            className="w-full max-w-lg rounded-xl border border-red-300 bg-white p-6 sm:p-8"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-6 w-6 shrink-0 text-red-700"
                aria-hidden="true"
              />
              <div>
                <h1 className="font-display text-lg font-bold text-slate-900">
                  Something went wrong
                </h1>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                  VayuCare AI encountered an unexpected interface error. Your inputs were not lost on the server.
                </p>
                {this.state.errorMessage && (
                  <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">
                    {this.state.errorMessage}
                  </p>
                )}
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Restore Application</span>
                </button>
              </div>
            </div>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
