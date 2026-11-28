import React from 'react';
import { MAX_AQI, MAX_CITY_LENGTH, MIN_AQI } from '../constants/config';
import { AQI_PRESETS, CITY_QUICK_FILLS } from '../types/airQuality';
import { clampAqi, classifyAqi } from '../utils/aqiHelpers';

interface CityAqiFieldsProps {
  city: string;
  aqi: number;
  onCityChange: (city: string) => void;
  onAqiChange: (aqi: number) => void;
}

/**
 * Accessible city locality input, quick-fill city buttons, numeric/range AQI controls,
 * and one-click severity preset selectors.
 */
export const CityAqiFields: React.FC<CityAqiFieldsProps> = React.memo(
  ({ city, aqi, onCityChange, onAqiChange }) => {
    const aqiInfo = classifyAqi(aqi);

    const handleRawAqiChange = (rawValue: string) => {
      if (rawValue === '') {
        onAqiChange(MIN_AQI);
        return;
      }
      onAqiChange(clampAqi(Number(rawValue)));
    };

    return (
      <>
        <div>
          <label htmlFor="city-input" className="block text-sm font-medium text-slate-900">
            City / Locality
          </label>
          <input
            id="city-input"
            name="city"
            type="text"
            maxLength={MAX_CITY_LENGTH}
            required
            value={city}
            onChange={(e) => onCityChange(e.target.value)}
            placeholder="e.g., New Delhi, Gurugram, Anand Vihar"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          />
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Quick-fill cities">
            {CITY_QUICK_FILLS.map((quickCity) => {
              const isSelected = city.trim().toLowerCase() === quickCity.toLowerCase();
              return (
                <button
                  key={quickCity}
                  type="button"
                  onClick={() => onCityChange(quickCity)}
                  aria-pressed={isSelected}
                  className={`whitespace-nowrap shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {quickCity}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="aqi-input" className="block text-sm font-medium text-slate-900">
              Current AQI Level ({MIN_AQI}–{MAX_AQI})
            </label>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums ${aqiInfo.badgeClasses}`}
            >
              <span>{aqiInfo.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{aqi}</span>
            </span>
          </div>

          <div className="mt-1.5 flex items-center gap-3">
            <input
              id="aqi-input"
              name="aqi"
              type="number"
              min={MIN_AQI}
              max={MAX_AQI}
              step={1}
              required
              value={aqi}
              onChange={(e) => handleRawAqiChange(e.target.value)}
              className="w-24 shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            />
            <input
              id="aqi-slider"
              type="range"
              min={MIN_AQI}
              max={MAX_AQI}
              step={5}
              value={aqi}
              onChange={(e) => handleRawAqiChange(e.target.value)}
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
              const isSelected = aqi === preset.value;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onAqiChange(preset.value)}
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

          <p className="mt-2 text-xs text-slate-600 leading-relaxed">{aqiInfo.healthSummary}</p>
        </div>
      </>
    );
  }
);

CityAqiFields.displayName = 'CityAqiFields';
