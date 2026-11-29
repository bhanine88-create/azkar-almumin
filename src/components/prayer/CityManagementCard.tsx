import React from 'react';
import { Compass, Globe, MapPin, Navigation, Search, X } from 'lucide-react';
import { cn } from '../../lib/utils';

/**
 * City management card shown at the top of the prayer settings modal: current
 * city, a button that jumps to the city search, GPS / network detection, and the
 * list of saved cities to switch between or delete.
 */
export interface SavedPrayerCity {
  id: string;
  name: string;
  country: string;
  lat: string;
  lng: string;
  timezone?: string;
}

export interface CityManagementCardProps {
  currentCityLabel: string;
  sourceBadge: string;
  detailLine: string;
  savedCities: SavedPrayerCity[];
  activeCityId: string | null;
  isLocationLoading: boolean;
  formatCityCountry: (city: SavedPrayerCity) => string;
  labels: {
    title: string;
    changeCity: string;
    currentCity: string;
    gps: string;
    network: string;
    savedCities: string;
    deleteCity: string;
  };
  onSearchCity: () => void;
  onDetectLocation: (mode: 'gps' | 'ip') => void;
  onSelectSavedCity: (city: SavedPrayerCity) => void;
  onDeleteSavedCity: (id: string) => void;
}

export const CityManagementCard: React.FC<CityManagementCardProps> = ({
  currentCityLabel,
  sourceBadge,
  detailLine,
  savedCities,
  activeCityId,
  isLocationLoading,
  formatCityCountry,
  labels,
  onSearchCity,
  onDetectLocation,
  onSelectSavedCity,
  onDeleteSavedCity,
}) => (
  <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/60 dark:border-emerald-800/50 rounded-2xl space-y-3 text-start">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <MapPin size={16} className="text-[#0d5d44] dark:text-emerald-400 shrink-0" />
        <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{labels.title}</span>
      </div>
      <button
        type="button"
        onClick={onSearchCity}
        className="shrink-0 px-2.5 py-1 bg-[#0d5d44] hover:bg-[#0a4734] text-white rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition shadow-xs"
      >
        <Search size={12} />
        <span>{labels.changeCity}</span>
      </button>
    </div>

    <div className="bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40 space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400 font-medium shrink-0">{labels.currentCity}</span>
        <span className="font-bold text-emerald-800 dark:text-emerald-300 text-end min-w-0 break-words">{currentCityLabel}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-block text-[10px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
          {sourceBadge}
        </span>
        <Compass
          size={14}
          className={cn('text-emerald-600 dark:text-emerald-400 shrink-0', isLocationLoading && 'animate-spin')}
        />
      </div>
      <p className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold">{detailLine}</p>
    </div>

    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={() => onDetectLocation('gps')}
        disabled={isLocationLoading}
        className="p-2 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition cursor-pointer disabled:opacity-50"
      >
        <Navigation size={13} className="text-emerald-600 shrink-0" />
        <span>{labels.gps}</span>
      </button>
      <button
        type="button"
        onClick={() => onDetectLocation('ip')}
        disabled={isLocationLoading}
        className="p-2 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition cursor-pointer disabled:opacity-50"
      >
        <Globe size={13} className="text-emerald-600 shrink-0" />
        <span>{labels.network}</span>
      </button>
    </div>

    {savedCities.length > 0 && (
      <div className="space-y-1.5 pt-1">
        <span className="block text-[10px] font-bold text-slate-400">{labels.savedCities}</span>
        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
          {savedCities.map((c) => {
            const isActive = c.id === activeCityId;
            return (
              <div
                key={c.id}
                className={cn(
                  'ps-2.5 pe-1.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 transition',
                  isActive
                    ? 'bg-[#0d5d44] text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectSavedCity(c)}
                  disabled={isActive || isLocationLoading}
                  className="cursor-pointer hover:underline disabled:cursor-default disabled:no-underline"
                  title={formatCityCountry(c)}
                >
                  {c.name}
                </button>
                {!isActive && (
                  <button
                    type="button"
                    onClick={() => onDeleteSavedCity(c.id)}
                    className="w-5 h-5 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
                    title={labels.deleteCity}
                    aria-label={`${labels.deleteCity}: ${c.name}`}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    )}
  </div>
);
