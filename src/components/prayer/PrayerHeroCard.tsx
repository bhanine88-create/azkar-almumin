import React from 'react';
import { MapPin, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/utils';

/**
 * Emerald hero at the top of the prayer-times page: location chip, countdown to
 * the next adhan (same timeline as the Home card) and the date bar. It replaces
 * the former live-clock header and the separate «next prayer» countdown card.
 */
export interface PrayerHeroCardProps {
  locationLabel: string;
  onOpenLocation: () => void;
  refreshLabel: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  /** «Time remaining until the X adhan». */
  untilNextLabel: string;
  /** Set during the 20-minute window after an adhan («It is now time for X»). */
  currentPrayerLabel?: string;
  timeRemaining: { hours: number; minutes: number; seconds: number; progress: number } | null;
  dayAndHijri: string;
  gregorian: string;
  clock: string;
  clockLabel: string;
}

const pad = (n: number) => n.toString().padStart(2, '0');

export const PrayerHeroCard: React.FC<PrayerHeroCardProps> = ({
  locationLabel,
  onOpenLocation,
  refreshLabel,
  isRefreshing,
  onRefresh,
  untilNextLabel,
  currentPrayerLabel,
  timeRemaining,
  dayAndHijri,
  gregorian,
  clock,
  clockLabel,
}) => (
  <div className="bg-[#0d5d44] text-white rounded-3xl shadow-lg relative overflow-hidden">
    <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:18px_18px] opacity-40 pointer-events-none" />

    <div className="px-4 pt-4 pb-6 text-center relative z-10 space-y-2">
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={onOpenLocation}
          className="inline-flex items-center justify-center gap-1.5 min-w-0 max-w-full text-xs sm:text-sm font-semibold text-emerald-100 hover:text-white bg-black/10 hover:bg-black/20 px-3 py-1 rounded-full border border-white/10 transition-all cursor-pointer group"
        >
          <MapPin size={14} className="text-emerald-300 shrink-0 group-hover:scale-110 transition-transform" />
          <span className="truncate">{locationLabel}</span>
        </button>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="w-7 h-7 shrink-0 rounded-full flex items-center justify-center bg-black/10 hover:bg-black/20 border border-white/10 text-emerald-100 hover:text-white transition-all cursor-pointer disabled:opacity-60"
          title={refreshLabel}
          aria-label={refreshLabel}
        >
          <RefreshCw size={13} className={cn(isRefreshing && 'animate-spin')} />
        </button>
      </div>

      <p className="text-sm sm:text-base font-bold text-emerald-100/90 pt-1">
        {currentPrayerLabel
          ? <span className="text-amber-200">{currentPrayerLabel}</span>
          : <span>{untilNextLabel}</span>}
      </p>

      {timeRemaining ? (
        <div className="flex items-baseline justify-center gap-2 pt-1 font-mono select-none tabular-nums" dir="ltr">
          <span className="text-5xl sm:text-6xl font-black text-white tracking-tight drop-shadow-md">
            {pad(timeRemaining.hours)}:{pad(timeRemaining.minutes)}
          </span>
          <span className="text-2xl sm:text-3xl font-bold text-emerald-200/90 -translate-y-4">
            {pad(timeRemaining.seconds)}
          </span>
        </div>
      ) : (
        <div className="h-16 flex items-center justify-center">
          <div className="w-8 h-8 border-[3px] border-white/30 border-t-white rounded-full animate-spin" />
        </div>
      )}

      {currentPrayerLabel && timeRemaining && (
        <p className="text-xs font-semibold text-emerald-100/80">{untilNextLabel}</p>
      )}

      {timeRemaining && (
        <div className="max-w-xs mx-auto mt-2 w-full bg-black/20 h-1 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-300/80 rounded-full transition-all duration-1000"
            style={{ width: `${timeRemaining.progress}%` }}
          />
        </div>
      )}
    </div>

    <div className="relative z-10 bg-[#094734] border-t border-emerald-950/40 py-2.5 px-4 flex items-center justify-between gap-3">
      <div className="flex flex-col items-start text-start min-w-0">
        <span className="text-sm sm:text-base font-bold text-white leading-snug max-w-full break-words" style={{ fontFamily: 'Amiri, serif' }}>
          {/* Keep the year and its era mark («1448 هـ») together when the line wraps. */}
          {dayAndHijri.replace(/\s+(\S+)$/, ' $1')}
        </span>
        <span className="text-xs text-emerald-200/90 font-medium mt-0.5 max-w-full break-words">{gregorian}</span>
      </div>
      <span
        className="shrink-0 text-sm font-mono font-black text-amber-200 bg-black/20 px-2.5 py-1 rounded-xl border border-white/10 tabular-nums"
        dir="ltr"
        title={clockLabel}
      >
        {clock}
      </span>
    </div>
  </div>
);
