import { phase04Text as lm } from '../../i18n/phase04Text';
import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sunrise,
  Sun,
  Sunset,
  Moon,
  Clock,
  Sparkles,
  BookOpen,
  BarChart3,
  ChevronRight,
} from 'lucide-react';
import { cn, getDayName, triggerHaptic } from '../../lib/utils';
import { DayPhase, SmartMode, MODES_ORDER, TouchRipple } from './useSmartHeroUpdate';

// 1) طبقة التأثير الضوئي الخفيف عند اللمس (تُوضع مباشرة داخل حاوية البطاقة الرئيسية)
export const TouchRippleOverlay: React.FC<{ ripples: TouchRipple[] }> = ({ ripples }) => (
  <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl z-[1]">
    <AnimatePresence>
      {ripples.map((r) => (
        <motion.span
          key={r.id}
          initial={{ opacity: 0.34, scale: 0.15 }}
          animate={{ opacity: 0, scale: 2.1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.46, ease: [0.16, 1, 0.3, 1] }}
          style={{
            left: r.x - 80,
            top: r.y - 80,
            width: 160,
            height: 160,
            background:
              'radial-gradient(circle, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.1) 50%, transparent 72%)',
          }}
          className="absolute rounded-full will-change-transform motion-reduce:hidden"
        />
      ))}
    </AnimatePresence>
  </div>
);

// 2) الشريط العلوي المدمج: اسم اليوم + فترة اليوم + العد التنازلي للصلاة أو عدد الأذكار المنجزة
export const SmartTopHeaderStrip: React.FC<{
  now: Date;
  currentLang: string;
  dayPhase: DayPhase;
  phaseLabel: string;
  prayerInfo: { nextName: string; hours: number; minutes: number } | null;
  completedDhikrs: number;
  onNavigate: (path: string) => void;
}> = ({ now, currentLang, dayPhase, phaseLabel, prayerInfo, completedDhikrs, onNavigate }) => {
  const PhaseIcon =
    dayPhase === 'fajr' || dayPhase === 'morning'
      ? Sunrise
      : dayPhase === 'afternoon'
        ? Sun
        : dayPhase === 'evening'
          ? Sunset
          : Moon;

  return (
    <div data-testid="hero-header" className="flex flex-wrap items-center justify-between gap-2 px-0.5">
      <div className="flex items-center gap-1.5 min-w-0">
        <PhaseIcon size={14} className="text-amber-300 shrink-0" />
        <span className="text-[13px] font-black text-white leading-none truncate">
          {getDayName(now, currentLang)}
        </span>
        <span aria-hidden="true" className="text-white/35 text-xs">·</span>
        <span className="text-[11px] font-bold text-white/75 truncate">{phaseLabel}</span>
      </div>

      {prayerInfo ? (
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onNavigate('/prayer-times');
          }}
          className="inline-flex items-center gap-1 text-[11px] font-extrabold text-white/90 hover:text-white transition-opacity active:opacity-75 cursor-pointer tabular-nums shrink-0"
        >
          <Clock size={11} className="text-emerald-300" />
          <span>{lm(prayerInfo.nextName)} {lm('{{value0}}س {{value1}}د', { value0: prayerInfo.hours, value1: prayerInfo.minutes })}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onNavigate('/adhkar-stats');
          }}
          className="text-[11px] font-extrabold text-emerald-200/90 hover:text-white transition-opacity active:opacity-75 cursor-pointer tabular-nums shrink-0"
        >
          {completedDhikrs} {lm("ذكراً")}</button>
      )}
    </div>
  );
};

// 3) الشريط التفاعلي الذكي (سطر واحد يتبدّل بالضغط بين التنبيه الإيماني، آية الوقت، وإنجاز اليوم)
export const SmartInteractiveTicker: React.FC<{
  activeMode: SmartMode;
  isRtl: boolean;
  smartReminder: { text: string; route: string };
  currentAyah: { text: string; source: string };
  metrics: { completedDhikrs: number; todayTasbih: number; streakDays: number };
  onCycleMode: () => void;
  onNavigate: (path: string) => void;
}> = ({ activeMode, isRtl, smartReminder, currentAyah, metrics, onCycleMode, onNavigate }) => {
  const ticker =
    activeMode === 'insight'
      ? {
          icon: Sparkles,
          iconColor: 'text-emerald-300',
          content: smartReminder.text,
          route: smartReminder.route,
        }
      : activeMode === 'ayah'
        ? {
            icon: BookOpen,
            iconColor: 'text-amber-200',
            content: `«${currentAyah.text}» · ${currentAyah.source}`,
            route: '/quran',
          }
        : {
            icon: BarChart3,
            iconColor: 'text-sky-200',
            content: lm("أُنجز اليوم {{value0}} ذكراً · {{value1}} تسبيحة{{value2}}", {value0: metrics.completedDhikrs, value1: metrics.todayTasbih, value2: metrics.streakDays > 0 ? ` · ${lm('مواظبة {{value0}} يوم', { value0: metrics.streakDays })}` : ''}),
            route: '/adhkar-stats',
          };

  const TickerIcon = ticker.icon;

  return (
    <div data-testid="hero-ticker" className="flex items-center justify-between gap-2 rounded-xl bg-black/25 border border-white/12 px-2.5 py-1.5 min-h-[36px]">
      <button
        type="button"
        data-testid="hero-cycle" onClick={onCycleMode}
        className={cn(
          'flex-1 min-w-0 flex items-center gap-2 cursor-pointer active:opacity-75 transition-opacity',
          isRtl ? 'text-right' : 'text-left'
        )}
        title={lm("اضغط للتبديل بين التنبيه، آية الوقت، وإنجازك")}
      >
        <TickerIcon size={14} className={cn('shrink-0', ticker.iconColor)} />
        <div className="flex-1 min-w-0 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.span
              key={activeMode}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.15 }}
              className="block text-[11.5px] font-bold text-white/95 truncate"
            >
              {ticker.content}
            </motion.span>
          </AnimatePresence>
        </div>
      </button>

      <div className="flex items-center gap-1.5 shrink-0">
        <div className="flex items-center gap-1 px-1" aria-hidden="true">
          {MODES_ORDER.map((m) => (
            <span
              key={m}
              className={cn(
                'h-1 rounded-full transition-all duration-200',
                activeMode === m ? 'w-3 bg-white' : 'w-1 bg-white/35'
              )}
            />
          ))}
        </div>

        <button
          type="button"
          data-testid="hero-open" aria-label={lm("فتح القسم")}
          onClick={() => {
            triggerHaptic('light');
            onNavigate(ticker.route);
          }}
          className="w-6 h-6 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-transform active:scale-90 cursor-pointer"
        >
          <ChevronRight size={13} className="rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
};
