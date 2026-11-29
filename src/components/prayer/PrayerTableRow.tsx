import React from 'react';
import { Bell, BellOff, CheckCircle2, Square, Volume2 } from 'lucide-react';
import { cn } from '../../lib/utils';

/**
 * One row of the always-visible six-prayer table on the prayer-times page.
 *
 * Start side (right in RTL, left in LTR): side border + icon + name.
 * End side: time, listen-to-adhan, mark-as-done (obligatory prayers only), bell.
 * Uses logical (start/end) classes so the order mirrors naturally in LTR languages.
 */
export interface PrayerTableRowProps {
  prayerKey: string;
  name: string;
  icon: React.ReactNode;
  time: string;
  /** Shown under the name only when the user shifted this prayer by hand. */
  offsetLabel?: string;
  isNext: boolean;
  /** Inside the 20-minute window after the adhan. */
  isCurrent: boolean;
  isPast: boolean;
  isObligatory: boolean;
  isDone: boolean;
  isAlertOn: boolean;
  isPlaying: boolean;
  labels: {
    now: string;
    listen: string;
    done: string;
    markDone: string;
    alertOn: string;
    alertOff: string;
  };
  onTogglePlay: () => void;
  onMarkDone: () => void;
  onToggleAlert: () => void;
}

export const PrayerTableRow: React.FC<PrayerTableRowProps> = ({
  prayerKey,
  name,
  icon,
  time,
  offsetLabel,
  isNext,
  isCurrent,
  isPast,
  isObligatory,
  isDone,
  isAlertOn,
  isPlaying,
  labels,
  onTogglePlay,
  onMarkDone,
  onToggleAlert,
}) => (
  <div
    data-prayer-key={prayerKey}
    data-prayer-state={isCurrent ? 'now' : isNext ? 'upcoming' : isDone ? 'done' : isPast ? 'past' : 'later'}
    className={cn(
      'ps-2.5 pe-2 sm:px-5 py-3 sm:py-4 flex items-center justify-between gap-1.5 sm:gap-2 border-s-4 transition-colors',
      isNext
        ? 'bg-emerald-100/90 dark:bg-emerald-900/40 border-s-[#0d5d44] dark:border-s-emerald-400 shadow-xs'
        : isCurrent
          ? 'bg-amber-100/90 dark:bg-amber-900/40 border-s-amber-500 shadow-xs'
          : isPast
            ? 'border-s-transparent opacity-85 hover:bg-slate-50/60 dark:hover:bg-slate-800/40'
            : 'border-s-transparent hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
    )}
  >
    {/* Start: icon + name */}
    <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
      <div
        className={cn(
          'p-1.5 sm:p-2 rounded-xl transition-colors shrink-0',
          isNext
            ? 'bg-[#0d5d44] text-white shadow-xs'
            : isCurrent
              ? 'bg-amber-600 text-white shadow-xs'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
        )}
      >
        {icon}
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'text-[15px] sm:text-lg whitespace-nowrap',
              isNext
                ? 'text-[#0d5d44] dark:text-emerald-300 font-black'
                : isCurrent
                  ? 'text-amber-800 dark:text-amber-200 font-black'
                  : 'text-slate-800 dark:text-slate-100 font-bold'
            )}
          >
            {name}
          </span>
          {isCurrent && (
            <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-200/80 dark:bg-amber-900/50 px-2 py-0.5 rounded-full animate-pulse shrink-0">
              {labels.now}
            </span>
          )}
        </div>
        {offsetLabel && (
          <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 leading-tight">{offsetLabel}</span>
        )}
      </div>
    </div>

    {/* End: time + actions */}
    <div className="flex items-center gap-1 sm:gap-3 min-w-0">
      <span
        dir="ltr"
        className={cn(
          'text-[15px] sm:text-lg tracking-tight tabular-nums whitespace-nowrap',
          isNext
            ? 'text-[#0d5d44] dark:text-emerald-300 font-black'
            : isCurrent
              ? 'text-amber-700 dark:text-amber-300 font-black'
              : 'text-slate-700 dark:text-slate-200 font-bold'
        )}
      >
        {time}
      </span>

      <button
        type="button"
        onClick={onTogglePlay}
        aria-pressed={isPlaying}
        className={cn(
          'w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 transition-all cursor-pointer',
          isPlaying
            ? 'bg-emerald-600 text-white animate-pulse'
            : isNext
              ? 'text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200/70 dark:hover:bg-emerald-900/50'
              : 'text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        )}
        title={labels.listen}
        aria-label={labels.listen}
      >
        {isPlaying ? <Square size={10} className="fill-current" /> : <Volume2 size={14} />}
      </button>

      {isObligatory ? (
        <button
          type="button"
          onClick={onMarkDone}
          aria-pressed={isDone}
          className={cn(
            'w-6 h-6 rounded-md flex items-center justify-center shrink-0 border transition-all cursor-pointer active:scale-90',
            isDone
              ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
              : isNext
                ? 'border-emerald-400 dark:border-emerald-600 bg-white/70 dark:bg-slate-800/70 text-transparent hover:border-emerald-600'
                : 'border-slate-200 dark:border-slate-700 text-transparent hover:border-emerald-500'
          )}
          title={isDone ? labels.done : labels.markDone}
          aria-label={isDone ? labels.done : labels.markDone}
        >
          <CheckCircle2 size={14} className="stroke-[3px]" />
        </button>
      ) : (
        // Keeps the bells of all six rows in one column.
        <span className="w-6 h-6 shrink-0" aria-hidden="true" />
      )}

      <button
        type="button"
        onClick={onToggleAlert}
        aria-pressed={isAlertOn}
        className={cn(
          'w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-90',
          isAlertOn
            ? isNext
              ? 'text-[#0d5d44] dark:text-emerald-300 hover:bg-emerald-200/70 dark:hover:bg-emerald-900/50'
              : 'text-[#0d5d44] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
            : 'text-slate-300 dark:text-slate-600 hover:text-slate-400 dark:hover:text-slate-500'
        )}
        title={isAlertOn ? labels.alertOn : labels.alertOff}
        aria-label={isAlertOn ? labels.alertOn : labels.alertOff}
      >
        {isAlertOn ? <Bell size={18} className="fill-current" /> : <BellOff size={18} />}
      </button>
    </div>
  </div>
);
