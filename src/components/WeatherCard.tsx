import React, { useState } from 'react';
import { Cloud, Wind, Droplets, Compass, Sun, Moon, Calendar, ExternalLink, RefreshCw } from 'lucide-react';
import { WeatherReport } from '../lib/externalApis';
import { getStoredPreferences } from '../lib/learningEngine';

interface WeatherCardProps {
  weather: WeatherReport;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export const WeatherCard: React.FC<WeatherCardProps> = ({
  weather,
  onRefresh,
  isRefreshing = false,
}) => {
  const initialUnit = getStoredPreferences().temperatureUnit || 'celsius';
  const [unit, setUnit] = useState<'celsius' | 'fahrenheit'>(initialUnit);

  if (!weather || !weather.current) return null;

  const { city, country, current, forecast, fetchedAt } = weather;
  const temp = unit === 'celsius' ? current.temperatureC : current.temperatureF;
  const apparentTemp = unit === 'celsius' ? current.apparentTemperatureC : current.apparentTemperatureF;
  const unitSymbol = unit === 'celsius' ? '°C' : '°F';
  const windText = unit === 'celsius' ? `${current.windSpeedKmH} km/h` : `${current.windSpeedMph} mph`;

  const isRainy = current.conditionText.toLowerCase().includes('rain') || current.conditionText.toLowerCase().includes('drizzle');
  const isSnow = current.conditionText.toLowerCase().includes('snow');
  const isSunny = current.conditionText.toLowerCase().includes('clear') || current.conditionText.toLowerCase().includes('sun');

  const cardGradient = isSnow
    ? 'from-blue-900/40 via-cyan-900/30 to-slate-900/60 border-cyan-500/30'
    : isRainy
    ? 'from-indigo-950/50 via-slate-900/60 to-blue-950/40 border-indigo-500/30'
    : isSunny
    ? 'from-amber-950/30 via-slate-900/60 to-orange-950/30 border-amber-500/30'
    : 'from-slate-800/50 via-slate-900/60 to-slate-800/40 border-slate-700/50';

  return (
    <div className={`mt-3 mb-2 rounded-2xl border bg-gradient-to-br ${cardGradient} p-4 sm:p-5 shadow-xl backdrop-blur-md transition-all duration-300 text-slate-100`}>
      {/* Top Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-2xl shadow-inner backdrop-blur-sm">
            {current.conditionEmoji}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-base sm:text-lg font-bold text-white tracking-tight">
                {city}
              </h4>
              {country && (
                <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[11px] font-medium text-slate-300">
                  {country}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 capitalize flex items-center gap-1.5">
              <span>{current.conditionText}</span>
              <span className="text-slate-600">•</span>
              <span>{current.isDay ? 'Daytime' : 'Night'}</span>
            </p>
          </div>
        </div>

        {/* Units Toggle and Refresh */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded-lg bg-black/30 p-0.5 border border-white/10">
            <button
              type="button"
              onClick={() => setUnit('celsius')}
              className={`rounded-md px-2 py-1 text-xs font-semibold transition-all ${
                unit === 'celsius'
                  ? 'bg-emerald-500 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              °C
            </button>
            <button
              type="button"
              onClick={() => setUnit('fahrenheit')}
              className={`rounded-md px-2 py-1 text-xs font-semibold transition-all ${
                unit === 'fahrenheit'
                  ? 'bg-emerald-500 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              °F
            </button>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white transition"
              title="Refresh live weather"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Primary Weather Metric Display */}
      <div className="py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-2">
          <span className="text-4xl sm:text-5xl font-black tracking-tight text-white">
            {temp}
          </span>
          <span className="text-2xl sm:text-3xl font-light text-emerald-400">
            {unitSymbol}
          </span>
          <div className="ml-3 text-xs text-slate-400">
            <span className="block">Feels like</span>
            <span className="font-semibold text-slate-200">
              {apparentTemp} {unitSymbol}
            </span>
          </div>
        </div>

        {/* Micro Weather Indicators */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4 text-xs">
          <div className="flex items-center gap-2 rounded-xl bg-white/5 px-2.5 py-1.5 border border-white/5">
            <Droplets className="w-4 h-4 text-blue-400 shrink-0" />
            <div>
              <span className="block text-[10px] text-slate-400 uppercase font-medium">Humidity</span>
              <span className="font-semibold text-white">{current.humidity}%</span>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white/5 px-2.5 py-1.5 border border-white/5">
            <Wind className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <span className="block text-[10px] text-slate-400 uppercase font-medium">Wind</span>
              <span className="font-semibold text-white">{windText}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white/5 px-2.5 py-1.5 border border-white/5">
            <Cloud className="w-4 h-4 text-slate-300 shrink-0" />
            <div>
              <span className="block text-[10px] text-slate-400 uppercase font-medium">Precip</span>
              <span className="font-semibold text-white">{current.precipitation} mm</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3-Day Forecast Strip */}
      {forecast && forecast.length > 0 && (
        <div className="border-t border-white/10 pt-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              Forecast
            </span>
            <span className="text-[10px] text-slate-500">Live Open-Meteo API</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {forecast.map((day, idx) => {
              const max = unit === 'celsius' ? day.maxTempC : day.maxTempF;
              const min = unit === 'celsius' ? day.minTempC : day.minTempF;
              return (
                <div
                  key={idx}
                  className="rounded-xl bg-white/5 p-2 text-center border border-white/5 hover:border-white/20 transition-colors"
                >
                  <p className="text-xs font-semibold text-slate-300">{day.dayName}</p>
                  <div className="my-1 text-xl">{day.conditionEmoji}</div>
                  <div className="text-xs flex items-center justify-center gap-1">
                    <span className="font-bold text-white">{max}°</span>
                    <span className="text-slate-400 text-[11px]">{min}°</span>
                  </div>
                  {day.precipitationProbability > 0 && (
                    <span className="text-[10px] text-blue-300 block mt-0.5">
                      💧 {day.precipitationProbability}%
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
