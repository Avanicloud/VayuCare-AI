import React from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import {
  AQI_PRESETS,
  AirQualityInput,
  CITY_QUICK_FILLS,
  COMMUTE_OPTIONS,
  CommuteMode,
  HOME_SETUP_OPTIONS,
  HomeSetupOption,
  SENSITIVITY_OPTIONS,
  SensitivityProfile,
} from '../types/airQuality';
import { clampAqi, classifyAqi } from '../utils/aqiHelpers';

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
export const InputForm: React.FC<InputFormProps> = React.memo(({
  input,
  onChange,
  onSubmit,
  onLoadDemo,
  isLoading,
}) => {
  const aqiInfo = classifyAqi(input.aqi);

  const handleCityChange = (city: string) => {
    onChange({ ...input, city });
  };

  const handleAqiChange = (rawValue: string) => {
    if (rawValue === '') {
      onChange({ ...input, aqi: 0 });
      return;
    }
    const parsed = Number(rawValue);
    onChange({ ...input, aqi: clampAqi(parsed) });
  };

  const handleSensitivityToggle = (profile: SensitivityProfile) => {
    const exists = input.sensitivities.includes(profile);
    if (exists) {
      if (input.sensitivities.length === 1) {
        return; // Require at least one profile
      }
      onChange({
        ...input,
        sensitivities: input.sensitivities.filter((item) => item !== profile),
      });
    } else {
      onChange({
        ...input,
        sensitivities: [...input.sensitivities, profile],
      });
    }
  };

  const handleHomeSetupToggle = (option: HomeSetupOption) => {
    const exists = input.homeSetup.includes(option);
    if (exists) {
      if (input.homeSetup.length === 1) {
        return; // Require at least one home setup selection
      }
      onChange({
        ...input,
        homeSetup: input.homeSetup.filter((item) => item !== option),
      });
    } else {
      onChange({
        ...input,
        homeSetup: [...input.homeSetup, option],
      });
    }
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
        <h2
          id="planner-heading"
          className="font-display text-lg font-semibold text-slate-900"
        >
          Household Air Profile
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Enter local smog conditions and your household setup to generate a tailored protection plan.
        </p>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-6" noValidate>
        {/* City / Locality */}
        <div>
          <label
            htmlFor="city-input"
            className="block text-sm font-medium text-slate-900"
          >
            City / Locality
          </label>
          <input
            id="city-input"
            name="city"
            type="text"
            maxLength={60}
            required
            value={input.city}
            onChange={(e) => handleCityChange(e.target.value)}
            placeholder="e.g., New Delhi, Gurugram, Anand Vihar"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          />
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Quick-fill cities">
            {CITY_QUICK_FILLS.map((city) => {
              const isSelected = input.city.trim().toLowerCase() === city.toLowerCase();
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => handleCityChange(city)}
                  aria-pressed={isSelected}
                  className={`whitespace-nowrap shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {city}
                </button>
              );
            })}
          </div>
        </div>

        {/* Current AQI Level */}
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="aqi-input"
              className="block text-sm font-medium text-slate-900"
            >
              Current AQI Level (0–500)
            </label>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums ${aqiInfo.badgeClasses}`}
            >
              <span>{aqiInfo.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{input.aqi}</span>
            </span>
          </div>

          <div className="mt-1.5 flex items-center gap-3">
            <input
              id="aqi-input"
              name="aqi"
              type="number"
              min={0}
              max={500}
              step={1}
              required
              value={input.aqi}
              onChange={(e) => handleAqiChange(e.target.value)}
              className="w-24 shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            />
            <input
              id="aqi-slider"
              type="range"
              min={0}
              max={500}
              step={5}
              value={input.aqi}
              onChange={(e) => handleAqiChange(e.target.value)}
              aria-label="Adjust current AQI level slider"
              className="h-2 w-full cursor-pointer accent-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded"
            />
          </div>

          <div
            className="mt-2.5 grid grid-cols-2 gap-2"
            role="group"
            aria-label="AQI severity presets"
          >
            {AQI_PRESETS.map((preset) => {
              const isSelected = input.aqi === preset.value;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChange({ ...input, aqi: preset.value })}
                  aria-pressed={isSelected}
                  className={`flex items-center justify-between rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="whitespace-nowrap">{preset.label}</span>
                  <span className="font-mono tabular-nums">{preset.value}</span>
                </button>
              );
            })}
          </div>

          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            {aqiInfo.healthSummary}
          </p>
        </div>

        {/* Household Sensitivity Profile */}
        <fieldset>
          <legend className="text-sm font-medium text-slate-900">
            Household Sensitivity Profile
          </legend>
          <p className="mt-0.5 text-xs text-slate-600">
            Select all groups living in your household.
          </p>
          <div className="mt-2 space-y-2">
            {SENSITIVITY_OPTIONS.map((profile) => {
              const checked = input.sensitivities.includes(profile);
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
                    onChange={() => handleSensitivityToggle(profile)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-700 accent-emerald-700 focus-visible:ring-2 focus-visible:ring-emerald-700"
                  />
                  <span>{profile}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Primary Daily Commute */}
        <div>
          <label
            htmlFor="commute-select"
            className="block text-sm font-medium text-slate-900"
          >
            Primary Daily Commute
          </label>
          <select
            id="commute-select"
            name="commuteMode"
            value={input.commuteMode}
            onChange={(e) =>
              onChange({ ...input, commuteMode: e.target.value as CommuteMode })
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            {COMMUTE_OPTIONS.map((mode) => (
              <option key={mode} value={mode}>
                {mode}
              </option>
            ))}
          </select>
        </div>

        {/* Home & Cooking Setup */}
        <fieldset>
          <legend className="text-sm font-medium text-slate-900">
            Cooking Fuel &amp; Home Setup
          </legend>
          <p className="mt-0.5 text-xs text-slate-600">
            Select applicable cooking and ventilation equipment.
          </p>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {HOME_SETUP_OPTIONS.map((option) => {
              const checked = input.homeSetup.includes(option);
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
                    onChange={() => handleHomeSetupToggle(option)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-700 accent-emerald-700 focus-visible:ring-2 focus-visible:ring-emerald-700"
                  />
                  <span>{option}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Submit & Demo Actions */}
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
});

InputForm.displayName = 'InputForm';
