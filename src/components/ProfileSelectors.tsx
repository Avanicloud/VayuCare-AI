import React from 'react';
import {
  COMMUTE_OPTIONS,
  CommuteMode,
  HOME_SETUP_OPTIONS,
  HomeSetupOption,
  SENSITIVITY_OPTIONS,
  SensitivityProfile,
} from '../types/airQuality';

interface ProfileSelectorsProps {
  sensitivities: SensitivityProfile[];
  commuteMode: CommuteMode;
  homeSetup: HomeSetupOption[];
  onSensitivityToggle: (profile: SensitivityProfile) => void;
  onCommuteChange: (mode: CommuteMode) => void;
  onHomeSetupToggle: (option: HomeSetupOption) => void;
}

/**
 * Accessible selectors for household sensitivity groups, primary daily commute,
 * and cooking fuel / indoor ventilation equipment.
 */
export const ProfileSelectors: React.FC<ProfileSelectorsProps> = React.memo(
  ({
    sensitivities,
    commuteMode,
    homeSetup,
    onSensitivityToggle,
    onCommuteChange,
    onHomeSetupToggle,
  }) => {
    return (
      <>
        <fieldset>
          <legend className="text-sm font-medium text-slate-900">
            Household Sensitivity Profile
          </legend>
          <p className="mt-0.5 text-xs text-slate-600">
            Select all groups living in your household.
          </p>
          <div className="mt-2 space-y-2">
            {SENSITIVITY_OPTIONS.map((profile) => {
              const checked = sensitivities.includes(profile);
              const id = `sensitivity-${profile.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
              return (
                <label
                  key={profile}
                  htmlFor={id}
                  className={`flex min-h-[42px] cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2 text-sm transition-colors focus-within:ring-2 focus-within:ring-emerald-700 ${
                    checked
                      ? 'border-emerald-700 bg-emerald-50/70 text-slate-900 font-medium'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    id={id}
                    type="checkbox"
                    checked={checked}
                    onChange={() => onSensitivityToggle(profile)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-700 accent-emerald-700 focus-visible:ring-2 focus-visible:ring-emerald-700"
                  />
                  <span>{profile}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor="commute-select" className="block text-sm font-medium text-slate-900">
            Primary Daily Commute
          </label>
          <select
            id="commute-select"
            name="commuteMode"
            value={commuteMode}
            onChange={(e) => onCommuteChange(e.target.value as CommuteMode)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            {COMMUTE_OPTIONS.map((mode) => (
              <option key={mode} value={mode}>
                {mode}
              </option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-slate-900">
            Cooking Fuel &amp; Home Setup
          </legend>
          <p className="mt-0.5 text-xs text-slate-600">
            Select applicable cooking and ventilation equipment.
          </p>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {HOME_SETUP_OPTIONS.map((option) => {
              const checked = homeSetup.includes(option);
              const id = `home-setup-${option.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
              return (
                <label
                  key={option}
                  htmlFor={id}
                  className={`flex min-h-[42px] cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2 text-sm transition-colors focus-within:ring-2 focus-within:ring-emerald-700 ${
                    checked
                      ? 'border-emerald-700 bg-emerald-50/70 text-slate-900 font-medium'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    id={id}
                    type="checkbox"
                    checked={checked}
                    onChange={() => onHomeSetupToggle(option)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-700 accent-emerald-700 focus-visible:ring-2 focus-visible:ring-emerald-700"
                  />
                  <span>{option}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </>
    );
  }
);

ProfileSelectors.displayName = 'ProfileSelectors';
