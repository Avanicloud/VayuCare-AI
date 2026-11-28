import React from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { AirQualityInput, HomeSetupOption, SensitivityProfile } from '../types/airQuality';
import { CityAqiFields } from './CityAqiFields';
import { ProfileSelectors } from './ProfileSelectors';

interface InputFormProps {
  input: AirQualityInput;
  onChange: (next: AirQualityInput) => void;
  onSubmit: () => void;
  onLoadDemo: () => void;
  isLoading: boolean;
}

/**
 * Accessible household air profile form capturing city, AQI, sensitivities,
 * primary daily commute, and home cooking/ventilation equipment.
 */
export const InputForm: React.FC<InputFormProps> = React.memo(
  ({ input, onChange, onSubmit, onLoadDemo, isLoading }) => {
    const handleSensitivityToggle = (profile: SensitivityProfile) => {
      const exists = input.sensitivities.includes(profile);
      if (exists && input.sensitivities.length === 1) {
        return;
      }
      onChange({
        ...input,
        sensitivities: exists
          ? input.sensitivities.filter((item) => item !== profile)
          : [...input.sensitivities, profile],
      });
    };

    const handleHomeSetupToggle = (option: HomeSetupOption) => {
      const exists = input.homeSetup.includes(option);
      if (exists && input.homeSetup.length === 1) {
        return;
      }
      onChange({
        ...input,
        homeSetup: exists
          ? input.homeSetup.filter((item) => item !== option)
          : [...input.homeSetup, option],
      });
    };

    const handleFormSubmit = (event: React.FormEvent) => {
      event.preventDefault();
      onSubmit();
    };

    return (
      <section
        id="planner"
        aria-labelledby="planner-heading"
        className="no-print rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="mb-6 border-b border-slate-100 pb-4">
          <h2 id="planner-heading" className="font-display text-lg font-semibold text-slate-900">
            Household Air Profile
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Enter local smog conditions and your household setup to generate a tailored protection
            plan.
          </p>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-6" noValidate>
          <CityAqiFields
            city={input.city}
            aqi={input.aqi}
            onCityChange={(city) => onChange({ ...input, city })}
            onAqiChange={(aqi) => onChange({ ...input, aqi })}
          />

          <ProfileSelectors
            sensitivities={input.sensitivities}
            commuteMode={input.commuteMode}
            homeSetup={input.homeSetup}
            onSensitivityToggle={handleSensitivityToggle}
            onCommuteChange={(commuteMode) => onChange({ ...input, commuteMode })}
            onHomeSetupToggle={handleHomeSetupToggle}
          />

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Generating Action Plan...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Generate Action Plan</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onLoadDemo}
              disabled={isLoading}
              className="inline-flex w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
            >
              Load Demo Scenario (Severe AQI 440)
            </button>
          </div>
        </form>
      </section>
    );
  }
);

InputForm.displayName = 'InputForm';
