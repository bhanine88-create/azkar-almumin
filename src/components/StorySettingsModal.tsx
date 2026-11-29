import { phase04Text as lm } from '../i18n/phase04Text';
import { useTranslation } from '../i18n';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  SlidersHorizontal,
  Palette,
  Type,
  Sparkles,
  Eye,
  Target,
  BookOpenCheck,
  RotateCcw,
  Check,
  Minus,
  Plus,
  Layers,
  Focus,
  HelpCircle,
  ChevronDown,
  AlignJustify,
} from 'lucide-react';
import { cn, triggerHaptic } from '../lib/utils';
import {
  StoriesPreferences,
  StoryFontId,
  StoryLineSpacingId,
  StoryThemeId,
  resetStoriesPreferences,
  saveStoriesPreferences,
} from '../utils/storiesStorage';
import {
  LINE_SPACING_MAP,
  SMART_STORY_PRESETS,
  STORY_FONTS,
  STORY_THEMES,
} from '../utils/storiesTheme';
import { useAndroidBackClose } from '../hooks/useAndroidBackClose';

interface StorySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefs: StoriesPreferences;
  onChange: (nextPrefs: StoriesPreferences) => void;
  todayCompletedCount?: number;
}

/** Short theme labels for the compact one-row theme bar. */
const THEME_SHORT_NAMES: Record<StoryThemeId, string> = {
  parchment: 'المخطوطة',
  light: 'البياض',
  emerald: 'الروضة',
  sepia: 'الورق',
  dark: 'السكون',
};

/** The Quranic preview line stays Arabic: it previews the Arabic reading font. */
const PREVIEW_VERSE = '﴿لَقَدْ كَانَ فِي قَصَصِهِمْ عِبْرَةٌ لِّأُولِي الْأَلْبَابِ﴾';

export const StorySettingsModal: React.FC<StorySettingsModalProps> = ({
  isOpen,
  onClose,
  prefs,
  onChange,
  todayCompletedCount = 0,
}) => {
  const { t, isRtl } = useTranslation();
  const [isFontDropdownOpen, setIsFontDropdownOpen] = useState(false);
  useAndroidBackClose(isOpen, onClose);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    const main = document.querySelector('main');
    const prevMainOverflow = main?.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') closeRef.current(); };
    document.body.style.overflow = 'hidden';
    if (main) main.style.overflow = 'hidden';
    document.addEventListener('keydown', escape);
    return () => {
      document.body.style.overflow = prevOverflow;
      if (main) main.style.overflow = prevMainOverflow || '';
      document.removeEventListener('keydown', escape);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [isOpen]);

  // Collapse the font list whenever the sheet is closed, so it reopens compact.
  useEffect(() => {
    if (!isOpen) setIsFontDropdownOpen(false);
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  const activeTheme = STORY_THEMES[prefs.theme];
  const activeFont = STORY_FONTS[prefs.fontFamily];
  const activeSpacing = LINE_SPACING_MAP[prefs.lineSpacing];
  const isDarkModal = activeTheme.isDark;

  const updatePrefs = (patch: Partial<StoriesPreferences>) => {
    triggerHaptic('light');
    const next: StoriesPreferences = { ...prefs, ...patch };
    saveStoriesPreferences(next);
    onChange(next);
  };

  const handleReset = () => {
    triggerHaptic('medium');
    const defaults = resetStoriesPreferences();
    onChange(defaults);
  };

  const modalShellClass = isDarkModal
    ? 'bg-slate-900 border-slate-800 text-slate-100 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7)]'
    : 'bg-white border-stone-200/90 text-slate-900 shadow-2xl';

  const modalMutedClass = isDarkModal ? 'text-slate-400' : 'text-slate-500';
  const modalBorderClass = isDarkModal ? 'border-slate-800' : 'border-stone-200/80';
  const modalSubtleBg = isDarkModal ? 'bg-slate-800/80' : 'bg-stone-100/80';
  const segmentTrackClass = isDarkModal ? 'bg-slate-800/80' : 'bg-slate-100';
  const segmentActiveClass = isDarkModal
    ? 'bg-slate-700 text-white shadow-xs'
    : 'bg-white text-slate-950 shadow-xs';
  const segmentIdleClass = isDarkModal
    ? 'text-slate-400 hover:text-white'
    : 'text-slate-600 hover:text-slate-900';
  const stepperButtonClass = isDarkModal
    ? 'bg-slate-700 hover:bg-slate-600 text-white'
    : 'bg-white hover:bg-slate-50 text-slate-800';

  const goalPercent = Math.min(
    100,
    Math.round((todayCompletedCount / Math.max(1, prefs.dailyGoal)) * 100)
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 touch-none"
      dir={isRtl ? 'rtl' : 'ltr'}
      onClick={onClose}
      data-testid="story-settings-modal" role="dialog"
      aria-modal="true"
      aria-label={lm('إعدادات القراءة والمظهر لقسم القصص')}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          'w-full max-w-lg rounded-2xl sm:rounded-3xl border overflow-hidden flex flex-col max-h-[90dvh]',
          modalShellClass
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Header */}
        <div
          className={cn(
            'px-4 sm:px-5 py-3 border-b flex items-center justify-between gap-3 shrink-0',
            modalBorderClass
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0 shadow-xs">
              <SlidersHorizontal size={15} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black leading-tight truncate">
                {t('u2_ss_settings_tip', 'إعدادات القراءة والمظهر')}
              </h2>
              <p className={cn('text-[11px] truncate mt-0.5', modalMutedClass)}>
                {lm(activeTheme.name)} · {lm(activeFont.name)} · {prefs.fontSize}px
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={cn(
              'min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center cursor-pointer transition-colors shrink-0',
              isDarkModal
                ? 'text-slate-300 hover:bg-slate-800'
                : 'text-slate-600 hover:bg-stone-100'
            )}
            aria-label={lm('إغلاق الإعدادات')}
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Compact Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3 overscroll-contain touch-pan-y">
          {/* 1. Live preview strip */}
          <div
            className={cn(
              'relative rounded-2xl border p-3 sm:p-3.5 overflow-hidden transition-colors',
              activeTheme.cardClass
            )}
          >
            {prefs.warmEyeCare && (
              <div
                className="absolute inset-0 bg-amber-500/[0.08] pointer-events-none"
                aria-hidden="true"
              />
            )}
            <div className="relative flex flex-col gap-1.5 text-center">
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold">
                <span className={cn('flex items-center gap-1', activeTheme.accentTextClass)}>
                  <Eye size={12} />
                  <span>{lm('معاينة حية مباشرة')}</span>
                </span>
                <span className={cn('tabular-nums font-medium', activeTheme.mutedTextClass)}>
                  {lm(activeSpacing.label)} ({prefs.fontSize}px)
                </span>
              </div>

              <p
                dir="rtl"
                lang="ar"
                className={cn(
                  'font-bold leading-normal',
                  activeTheme.secondaryAccentTextClass,
                  prefs.highlightVerses && cn('rounded-xl px-3 py-2 border', activeTheme.ayahBoxClass)
                )}
                style={{
                  fontFamily: activeFont.cssFamily,
                  fontSize: `${Math.min(20, Math.max(16, prefs.fontSize - 1))}px`,
                  lineHeight: activeSpacing.value,
                }}
              >
                {PREVIEW_VERSE}
              </p>
            </div>
          </div>

          {/* 2. Five reading themes in one row */}
          <div className="space-y-1.5">
            <span className={cn('text-[11px] font-bold flex items-center gap-1', modalMutedClass)}>
              <Palette size={12} className="opacity-75" />
              <span>{lm('ثيمات صفحة القصص والقراءة (٥ ثيمات)')}</span>
            </span>
            <div className={cn('grid grid-cols-5 gap-1.5 p-1 rounded-xl', segmentTrackClass)}>
              {(Object.keys(STORY_THEMES) as StoryThemeId[]).map((themeId) => {
                const theme = STORY_THEMES[themeId];
                const isSelected = prefs.theme === theme.id;
                return (
                  <button
                    key={theme.id} data-story-theme={themeId}
                    type="button"
                    onClick={() => updatePrefs({ theme: theme.id })}
                    aria-pressed={isSelected}
                    aria-label={lm(theme.name)}
                    title={`${lm(theme.name)} · ${lm(theme.subtitle)}`}
                    className={cn(
                      'min-h-[44px] py-1 px-1 rounded-lg transition-all cursor-pointer flex flex-col items-center justify-center gap-1',
                      isSelected
                        ? segmentActiveClass
                        : isDarkModal ? 'hover:bg-slate-700/50' : 'hover:bg-white/50'
                    )}
                  >
                    <span
                      className={cn(
                        'w-5 h-5 rounded-full border shrink-0 flex items-center justify-center transition-transform',
                        isSelected && 'scale-110 ring-2 ring-emerald-600/70'
                      )}
                      style={{
                        backgroundColor: theme.swatchBg,
                        borderColor: theme.swatchBorder,
                      }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: theme.swatchAccent }}
                      />
                    </span>
                    <span
                      className={cn(
                        'text-[10px] max-w-full leading-tight text-center break-words',
                        isSelected ? 'font-black' : cn('font-bold', modalMutedClass)
                      )}
                    >
                      {t(`p5s_theme_short_${themeId}`, THEME_SHORT_NAMES[themeId])}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Font family selector + font size stepper in one row */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsFontDropdownOpen((open) => !open)}
                className={cn(
                  'flex-1 min-w-0 min-h-[44px] px-3 rounded-xl border flex items-center justify-between gap-2 transition-colors cursor-pointer',
                  modalBorderClass,
                  modalSubtleBg
                )}
                aria-expanded={isFontDropdownOpen}
                aria-controls="story-font-options"
                title={lm('خطوط القراءة العربية (٥ خطوط)')}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Type size={15} className="text-emerald-700 shrink-0" />
                  <span
                    className="text-xs sm:text-sm font-bold truncate"
                    style={{ fontFamily: activeFont.cssFamily }}
                  >
                    {lm(activeFont.name)}
                  </span>
                </span>
                <ChevronDown
                  size={15}
                  className={cn(
                    'shrink-0 text-slate-400 transition-transform duration-200',
                    isFontDropdownOpen && 'rotate-180'
                  )}
                />
              </button>

              <div
                className={cn(
                  'shrink-0 flex items-center gap-0.5 p-1 rounded-xl h-[44px] border',
                  modalBorderClass,
                  modalSubtleBg
                )}
              >
                <button
                  type="button"
                  onClick={() =>
                    updatePrefs({ fontSize: Math.max(16, prefs.fontSize - 1) })
                  }
                  disabled={prefs.fontSize <= 16}
                  className={cn(
                    'w-9 h-9 rounded-lg flex items-center justify-center transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shadow-xs',
                    stepperButtonClass
                  )}
                  aria-label={t('decrease_font', 'تصغير الخط')}
                >
                  <Minus size={14} strokeWidth={2.5} />
                </button>
                <span className="font-mono tabular-nums text-xs font-black w-10 text-center select-none" dir="ltr">
                  {prefs.fontSize}px
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updatePrefs({ fontSize: Math.min(28, prefs.fontSize + 1) })
                  }
                  disabled={prefs.fontSize >= 28}
                  className={cn(
                    'w-9 h-9 rounded-lg flex items-center justify-center transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shadow-xs',
                    stepperButtonClass
                  )}
                  aria-label={t('increase_font', 'تكبير الخط')}
                >
                  <Plus size={14} strokeWidth={2.5} />
                </button>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {isFontDropdownOpen && (
                <motion.div
                  id="story-font-options"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className={cn(
                    'grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-2 border-t',
                    modalBorderClass
                  )}
                >
                  {(Object.keys(STORY_FONTS) as StoryFontId[]).map((fontId) => {
                    const font = STORY_FONTS[fontId];
                    const isSelected = prefs.fontFamily === font.id;
                    return (
                      <button
                        key={font.id} data-story-font={fontId}
                        type="button"
                        aria-pressed={isSelected}
                        title={lm(font.tag)}
                        onClick={() => {
                          updatePrefs({ fontFamily: font.id });
                          setIsFontDropdownOpen(false);
                        }}
                        className={cn(
                          'min-h-[40px] px-2.5 py-1.5 text-xs rounded-xl transition cursor-pointer font-bold text-center flex items-center justify-between gap-1.5 border',
                          isSelected
                            ? isDarkModal
                              ? 'bg-white text-slate-900 border-white shadow-xs'
                              : 'bg-slate-900 text-white border-slate-900 shadow-xs'
                            : cn(modalSubtleBg, modalBorderClass, isDarkModal ? 'text-slate-300' : 'text-slate-700')
                        )}
                      >
                        <span className="truncate" style={{ fontFamily: font.cssFamily }}>
                          {lm(font.name)}
                        </span>
                        {isSelected && <Check size={12} className="shrink-0" />}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 4. Line spacing + daily reading goal side by side */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <span className={cn('text-[11px] font-bold flex items-center gap-1', modalMutedClass)}>
                <AlignJustify size={12} className="opacity-75" />
                <span>{lm('تباعد الأسطر')}</span>
              </span>
              <div className={cn('grid grid-cols-3 gap-1 p-1 rounded-xl h-10 items-center', segmentTrackClass)}>
                {(Object.keys(LINE_SPACING_MAP) as StoryLineSpacingId[]).map((sp) => {
                  const item = LINE_SPACING_MAP[sp];
                  const active = prefs.lineSpacing === sp;
                  return (
                    <button
                      key={sp} data-line-spacing={sp}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updatePrefs({ lineSpacing: sp })}
                      className={cn(
                        'h-full min-w-0 px-1 rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center justify-center truncate',
                        active ? segmentActiveClass : segmentIdleClass
                      )}
                    >
                      {lm(item.label)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <span className={cn('text-[11px] font-bold flex items-center justify-between gap-1', modalMutedClass)}>
                <span className="flex items-center gap-1 min-w-0">
                  <Target size={12} className="opacity-75 text-emerald-700 shrink-0" />
                  <span className="truncate">{lm('هدف القراءة اليومي الذكي')}</span>
                </span>
                <span className="text-[10px] font-mono tabular-nums text-emerald-700 font-bold shrink-0" dir="ltr">
                  {todayCompletedCount}/{prefs.dailyGoal} ({goalPercent}%)
                </span>
              </span>
              <div className={cn('grid grid-cols-3 gap-1 p-1 rounded-xl h-10 items-center', segmentTrackClass)}>
                {[1, 2, 3].map((goal) => {
                  const active = prefs.dailyGoal === goal;
                  return (
                    <button
                      key={goal} data-daily-goal={goal}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updatePrefs({ dailyGoal: goal })}
                      className={cn(
                        'h-full min-w-0 px-1 rounded-lg text-[11px] font-black tabular-nums transition-all cursor-pointer flex items-center justify-center truncate',
                        active ? segmentActiveClass : segmentIdleClass
                      )}
                    >
                      {goal === 1
                        ? t('p5s_goal_story_one', '{{count}} قصة', { count: goal })
                        : t('p5s_goal_stories', '{{count}} قصص', { count: goal })}
                    </button>
                  );
                })}
              </div>
              <div
                className={cn('h-1 rounded-full overflow-hidden', isDarkModal ? 'bg-slate-800' : 'bg-stone-200')}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={goalPercent}
                aria-label={lm('هدف القراءة اليومي الذكي')}
              >
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${goalPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* 5. Smart comfort toggles (compact two-column grid) */}
          <div className="space-y-1.5">
            <span className={cn('text-[11px] font-bold block', modalMutedClass)}>
              {t('p5s_comfort_options', 'خيارات الراحة والتدبر الذكية')}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                {
                  key: 'warmEyeCare' as const,
                  icon: Eye,
                  label: lm('حماية العين المسائية'),
                  hint: lm('فلتر دافئ خفيف يقلل إجهاد الإضاءة'),
                },
                {
                  key: 'highlightVerses' as const,
                  icon: BookOpenCheck,
                  label: lm('تمييز الآيات والشواهد'),
                  hint: lm('إبراز الشواهد القرآنية بإطار هادئ'),
                },
                {
                  key: 'focusMode' as const,
                  icon: Focus,
                  label: lm('وضع القراءة المركزة'),
                  hint: lm('واجهة صافية بدون تشتيت أو تفاصيل زائدة'),
                },
                {
                  key: 'showCardSummary' as const,
                  icon: Layers,
                  label: lm('نبذة القصة في المكتبة'),
                  hint: lm('عرض سطور التلخيص أسفل كل عنوان قصة'),
                },
                {
                  key: 'showQuiz' as const,
                  icon: HelpCircle,
                  label: lm('أسئلة التدبر التفاعلية'),
                  hint: lm('إظهار سؤال تثبيت الفهم بنهاية القصة'),
                },
              ].map((toggle, idx) => {
                const Icon = toggle.icon;
                const enabled = prefs[toggle.key];
                return (
                  <button
                    key={toggle.key} data-story-setting={toggle.key}
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => updatePrefs({ [toggle.key]: !enabled })}
                    className={cn(
                      'min-h-[46px] px-3 py-2 rounded-xl border text-start flex items-center justify-between gap-2.5 cursor-pointer transition-colors',
                      modalBorderClass,
                      idx === 4 && 'sm:col-span-2',
                      enabled
                        ? isDarkModal
                          ? 'bg-emerald-500/10 border-emerald-500/50 text-slate-100'
                          : 'bg-emerald-800/[0.06] border-emerald-800/40 text-slate-900'
                        : isDarkModal
                          ? 'bg-slate-800/50 hover:bg-slate-800/80 text-slate-400'
                          : 'bg-stone-50 hover:bg-stone-100/70 text-slate-600'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon
                        size={15}
                        className={cn(
                          'shrink-0',
                          enabled ? (isDarkModal ? 'text-emerald-400' : 'text-emerald-700') : 'opacity-70'
                        )}
                      />
                      <div className="min-w-0 leading-tight">
                        <p className="text-xs font-bold truncate">{toggle.label}</p>
                        <p className={cn('text-[10px] truncate', modalMutedClass)}>
                          {toggle.hint}
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        'w-8 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0',
                        enabled
                          ? 'bg-emerald-700 justify-start'
                          : isDarkModal
                            ? 'bg-slate-700 justify-end'
                            : 'bg-stone-300 justify-end'
                      )}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6. One-tap presets strip */}
          <div className={cn('space-y-1.5 pt-2 border-t', modalBorderClass)}>
            <span className={cn('text-[11px] font-bold flex items-center gap-1', modalMutedClass)}>
              <Sparkles size={12} className="text-amber-500" />
              <span>{lm('أوضاع ذكية بلمسة واحدة')}</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {SMART_STORY_PRESETS.map((preset) => {
                const isSelected =
                  prefs.theme === preset.patch.theme &&
                  prefs.fontFamily === preset.patch.fontFamily;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    title={lm(preset.subtitle)}
                    onClick={() => updatePrefs(preset.patch)}
                    className={cn(
                      'min-h-[38px] min-w-0 px-2.5 py-1.5 rounded-xl border text-center transition-all cursor-pointer flex items-center justify-center gap-1',
                      modalBorderClass,
                      isSelected
                        ? isDarkModal
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300 font-black shadow-xs'
                          : 'border-emerald-800 bg-emerald-800/10 text-emerald-900 font-black shadow-xs'
                        : isDarkModal
                          ? 'bg-slate-800/60 hover:bg-slate-800 text-slate-300'
                          : 'bg-stone-50 hover:bg-stone-100 text-slate-700'
                    )}
                  >
                    <span className="text-[11px] font-bold truncate">{lm(preset.title)}</span>
                    {isSelected && <Check size={12} className="shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Compact Footer */}
        <div
          className={cn(
            'px-4 sm:px-5 py-3 border-t flex items-center justify-between gap-3 shrink-0',
            modalBorderClass
          )}
        >
          <button
            type="button"
            onClick={handleReset}
            className={cn(
              'min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0',
              modalBorderClass,
              modalMutedClass,
              isDarkModal ? 'hover:bg-slate-800' : 'hover:bg-stone-100'
            )}
          >
            <RotateCcw size={13} />
            <span>{lm('استعادة الافتراضي')}</span>
          </button>

          <button
            type="button"
            data-testid="story-settings-save" onClick={onClose}
            className="min-h-[38px] px-5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            {lm('حفظ وإغلاق')}
          </button>
        </div>
      </motion.div>
    </div>,
    document.body
  );
};
