import { phase04Text as lm } from '../i18n/phase04Text';
import { useTranslation } from '../i18n';
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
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
} from 'lucide-react';
import { cn } from '../lib/utils';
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

interface StorySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefs: StoriesPreferences;
  onChange: (nextPrefs: StoriesPreferences) => void;
  todayCompletedCount?: number;
}

export const StorySettingsModal: React.FC<StorySettingsModalProps> = ({
  isOpen,
  onClose,
  prefs,
  onChange,
  todayCompletedCount = 0,
}) => {
  const { isRtl } = useTranslation();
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

  if (!isOpen || typeof document === 'undefined') return null;

  const activeTheme = STORY_THEMES[prefs.theme];
  const activeFont = STORY_FONTS[prefs.fontFamily];
  const activeSpacing = LINE_SPACING_MAP[prefs.lineSpacing];
  const isDarkModal = activeTheme.isDark;

  const updatePrefs = (patch: Partial<StoriesPreferences>) => {
    const next: StoriesPreferences = { ...prefs, ...patch };
    saveStoriesPreferences(next);
    onChange(next);
  };

  const handleReset = () => {
    const defaults = resetStoriesPreferences();
    onChange(defaults);
  };

  const modalShellClass = isDarkModal
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-stone-200 text-slate-900';

  const modalMutedClass = isDarkModal ? 'text-slate-400' : 'text-slate-500';
  const modalBorderClass = isDarkModal ? 'border-slate-800' : 'border-stone-200';
  const modalSubtleBg = isDarkModal ? 'bg-slate-800/70' : 'bg-stone-100/80';

  const goalPercent = Math.min(
    100,
    Math.round((todayCompletedCount / Math.max(1, prefs.dailyGoal)) * 100)
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      dir={isRtl ? "rtl" : "ltr"}
      onClick={onClose}
      data-testid="story-settings-modal" role="dialog"
      aria-modal="true"
      aria-label={lm("إعدادات القراءة والمظهر لقسم القصص")}
    >
      <div
        className={cn(
          'w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]',
          modalShellClass
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={cn(
            'px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0',
            modalBorderClass
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0">
              <SlidersHorizontal size={17} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black leading-tight truncate">
                {lm("إعدادات العرض والقراءة الذكية")}</h2>
              <p className={cn('text-xs truncate', modalMutedClass)}>
                {lm("خصّص الثيمات، الخطوط العربية، والراحة البصرية للقسم بالكامل")}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={cn(
              'min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center cursor-pointer transition-colors shrink-0',
              isDarkModal
                ? 'text-slate-300 hover:bg-slate-800'
                : 'text-slate-600 hover:bg-stone-100'
            )}
            aria-label={lm("إغلاق الإعدادات")}
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* 1. Live Interactive Preview */}
          <section className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <Eye size={14} className="text-emerald-700" />
                <span>{lm("معاينة حية مباشرة")}</span>
              </span>
              <span className={cn('tabular-nums font-medium', modalMutedClass)}>
                {lm(activeTheme.name)} · {lm(activeFont.name)} · {prefs.fontSize}px
              </span>
            </div>

            <div
              className={cn(
                'relative rounded-2xl border p-4 sm:p-5 overflow-hidden transition-colors',
                activeTheme.cardClass
              )}
            >
              {prefs.warmEyeCare && (
                <div
                  className="absolute inset-0 bg-amber-500/[0.08] pointer-events-none"
                  aria-hidden="true"
                />
              )}
              <div className="relative space-y-2.5">
                <div className={cn('text-xs font-bold', activeTheme.accentTextClass)}>
                  {lm("قصة نبي الله يوسف عليه السلام")}</div>
                <p
                  style={{
                    fontFamily: activeFont.cssFamily,
                    fontSize: `${Math.min(22, prefs.fontSize)}px`,
                    lineHeight: activeSpacing.value,
                  }}
                >
                  {lm("تعلّمنا سيرة الأنبياء أن الصبر الجميل وحُسن التوكل على الله يفتحان أبواب الفرج مهما اشتدت المحن.")}</p>
                <div
                  className={cn(
                    'pt-2 text-center',
                    prefs.highlightVerses
                      ? cn('rounded-xl px-3 py-2.5 border', activeTheme.ayahBoxClass)
                      : cn('border-t', activeTheme.hairlineClass)
                  )}
                >
                  <p
                    className={cn('text-sm sm:text-base font-bold', activeTheme.secondaryAccentTextClass)}
                    style={{ fontFamily: activeFont.cssFamily }}
                  >
                    {lm("﴿لَقَدْ كَانَ فِي قَصَصِهِمْ عِبْرَةٌ لِّأُولِي الْأَلْبَابِ﴾")}</p>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Smart One-Tap Presets */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <Sparkles size={14} className="text-amber-600" />
              <span>{lm("أوضاع ذكية بلمسة واحدة")}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SMART_STORY_PRESETS.map((preset) => {
                const isSelected =
                  prefs.theme === preset.patch.theme &&
                  prefs.fontFamily === preset.patch.fontFamily;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updatePrefs(preset.patch)}
                    className={cn(
                      'min-h-[54px] px-3.5 py-2.5 rounded-2xl border text-start transition-colors cursor-pointer flex items-center justify-between gap-2',
                      modalBorderClass,
                      isSelected
                        ? isDarkModal
                          ? 'border-emerald-500 bg-emerald-500/10'
                          : 'border-emerald-800 bg-emerald-800/[0.06]'
                        : isDarkModal
                          ? 'hover:bg-slate-800/70'
                          : 'hover:bg-stone-50'
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{lm(preset.title)}</p>
                      <p className={cn('text-[11px] truncate mt-0.5', modalMutedClass)}>
                        {lm(preset.subtitle)}
                      </p>
                    </div>
                    {isSelected && (
                      <Check size={15} className="text-emerald-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Reading Themes (5 Curated Themes) */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <Palette size={14} className="text-emerald-700" />
              <span>{lm("ثيمات صفحة القصص والقراءة (٥ ثيمات)")}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {(Object.keys(STORY_THEMES) as StoryThemeId[]).map((themeId) => {
                const theme = STORY_THEMES[themeId];
                const isSelected = prefs.theme === theme.id;
                return (
                  <button
                    key={theme.id} data-story-theme={themeId}
                    type="button"
                    onClick={() => updatePrefs({ theme: theme.id })}
                    className={cn(
                      'min-h-[56px] p-3 rounded-2xl border text-start transition-all cursor-pointer flex items-center gap-2.5',
                      modalBorderClass,
                      isSelected
                        ? isDarkModal
                          ? 'border-emerald-500 bg-emerald-500/10'
                          : 'border-emerald-800 bg-emerald-800/[0.06]'
                        : isDarkModal
                          ? 'hover:bg-slate-800/70'
                          : 'hover:bg-stone-50'
                    )}
                  >
                    <span
                      className="w-7 h-7 rounded-full border shrink-0 flex items-center justify-center"
                      style={{
                        backgroundColor: theme.swatchBg,
                        borderColor: theme.swatchBorder,
                      }}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: theme.swatchAccent }}
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{lm(theme.name)}</p>
                      <p className={cn('text-[10px] truncate', modalMutedClass)}>
                        {lm(theme.subtitle)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Arabic Font Families (5 Curated Loaded Fonts) */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <Type size={14} className="text-emerald-700" />
              <span>{lm("خطوط القراءة العربية (٥ خطوط)")}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(Object.keys(STORY_FONTS) as StoryFontId[]).map((fontId) => {
                const font = STORY_FONTS[fontId];
                const isSelected = prefs.fontFamily === font.id;
                return (
                  <button
                    key={font.id} data-story-font={fontId}
                    type="button"
                    onClick={() => updatePrefs({ fontFamily: font.id })}
                    className={cn(
                      'min-h-[54px] px-3.5 py-2.5 rounded-2xl border text-start transition-colors cursor-pointer flex items-center justify-between gap-2',
                      modalBorderClass,
                      isSelected
                        ? isDarkModal
                          ? 'border-emerald-500 bg-emerald-500/10'
                          : 'border-emerald-800 bg-emerald-800/[0.06]'
                        : isDarkModal
                          ? 'hover:bg-slate-800/70'
                          : 'hover:bg-stone-50'
                    )}
                  >
                    <div className="min-w-0">
                      <p
                        className="text-sm font-bold truncate"
                        style={{ fontFamily: font.cssFamily }}
                      >
                        {lm(font.name)}
                      </p>
                      <p className={cn('text-[11px] truncate', modalMutedClass)}>
                        {lm(font.tag)}
                      </p>
                    </div>
                    {isSelected && (
                      <Check size={15} className="text-emerald-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 5. Font Size & Line Spacing */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className={cn('rounded-2xl border p-3.5 space-y-2.5', modalBorderClass)}>
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{lm("حجم خط القراءة")}</span>
                <span className="tabular-nums text-emerald-700">
                  {prefs.fontSize} px
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updatePrefs({ fontSize: Math.max(16, prefs.fontSize - 1) })
                  }
                  disabled={prefs.fontSize <= 16}
                  className={cn(
                    'flex-1 min-h-[42px] rounded-xl flex items-center justify-center gap-1 text-xs font-bold cursor-pointer disabled:opacity-40',
                    modalSubtleBg
                  )}
                >
                  <Minus size={14} />
                  <span>{lm("تصغير")}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePrefs({ fontSize: Math.min(28, prefs.fontSize + 1) })
                  }
                  disabled={prefs.fontSize >= 28}
                  className={cn(
                    'flex-1 min-h-[42px] rounded-xl flex items-center justify-center gap-1 text-xs font-bold cursor-pointer disabled:opacity-40',
                    modalSubtleBg
                  )}
                >
                  <Plus size={14} />
                  <span>{lm("تكبير")}</span>
                </button>
              </div>
            </div>

            <div className={cn('rounded-2xl border p-3.5 space-y-2.5', modalBorderClass)}>
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{lm("تباعد الأسطر")}</span>
                <span className="text-emerald-700">{lm(activeSpacing.label)}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(LINE_SPACING_MAP) as StoryLineSpacingId[]).map((sp) => {
                  const item = LINE_SPACING_MAP[sp];
                  const active = prefs.lineSpacing === sp;
                  return (
                    <button
                      key={sp} data-line-spacing={sp}
                      type="button"
                      onClick={() => updatePrefs({ lineSpacing: sp })}
                      className={cn(
                        'min-h-[42px] rounded-xl text-[11px] font-bold cursor-pointer transition-colors',
                        active
                          ? 'bg-emerald-800 text-white'
                          : modalSubtleBg
                      )}
                    >
                      {lm(item.label)}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 6. Daily Reading Goal & Smart Toggles */}
          <section className="space-y-3">
            {/* Daily Goal */}
            <div className={cn('rounded-2xl border p-4 space-y-3', modalBorderClass)}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Target size={16} className="text-emerald-700 shrink-0" />
                  <div>
                    <p className="text-xs font-bold">{lm("هدف القراءة اليومي الذكي")}</p>
                    <p className={cn('text-[11px]', modalMutedClass)}>
                      {lm("أتممت اليوم")} {todayCompletedCount} {lm("من")} {prefs.dailyGoal} ({goalPercent}%)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {[1, 2, 3].map((goal) => (
                    <button
                      key={goal} data-daily-goal={goal}
                      type="button"
                      onClick={() => updatePrefs({ dailyGoal: goal })}
                      className={cn(
                        'min-w-[38px] min-h-[38px] rounded-xl text-xs font-black tabular-nums cursor-pointer transition-colors',
                        prefs.dailyGoal === goal
                          ? 'bg-emerald-800 text-white'
                          : modalSubtleBg
                      )}
                    >
                      {goal}
                    </button>
                  ))}
                </div>
              </div>
              <div
                className={cn(
                  'h-1.5 rounded-full overflow-hidden',
                  isDarkModal ? 'bg-slate-800' : 'bg-stone-200'
                )}
              >
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${goalPercent}%` }}
                />
              </div>
            </div>

            {/* Smart Toggle Switches */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                {
                  key: 'warmEyeCare' as const,
                  icon: Eye,
                  label: lm("حماية العين المسائية"),
                  desc: lm("فلتر دافئ خفيف يقلل إجهاد الإضاءة"),
                },
                {
                  key: 'highlightVerses' as const,
                  icon: BookOpenCheck,
                  label: lm("تمييز الآيات والشواهد"),
                  desc: lm("إبراز الشواهد القرآنية بإطار هادئ"),
                },
                {
                  key: 'focusMode' as const,
                  icon: Focus,
                  label: lm("وضع القراءة المركزة"),
                  desc: lm("واجهة صافية بدون تشتيت أو تفاصيل زائدة"),
                },
                {
                  key: 'showCardSummary' as const,
                  icon: Layers,
                  label: lm("نبذة القصة في المكتبة"),
                  desc: lm("عرض سطور التلخيص أسفل كل عنوان قصة"),
                },
                {
                  key: 'showQuiz' as const,
                  icon: HelpCircle,
                  label: lm("أسئلة التدبر التفاعلية"),
                  desc: lm("إظهار سؤال تثبيت الفهم بنهاية القصة"),
                },
              ].map((toggle) => {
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
                      'min-h-[58px] p-3 rounded-2xl border text-start flex items-center justify-between gap-3 cursor-pointer transition-colors',
                      modalBorderClass,
                      enabled
                        ? isDarkModal
                          ? 'bg-emerald-500/10 border-emerald-500/50'
                          : 'bg-emerald-800/[0.05] border-emerald-800/40'
                        : isDarkModal
                          ? 'hover:bg-slate-800/60'
                          : 'hover:bg-stone-50'
                    )}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Icon
                        size={16}
                        className={cn(
                          'mt-0.5 shrink-0',
                          enabled ? 'text-emerald-700' : modalMutedClass
                        )}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{toggle.label}</p>
                        <p className={cn('text-[11px] truncate', modalMutedClass)}>
                          {toggle.desc}
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        'w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0',
                        enabled
                          ? 'bg-emerald-700 justify-start'
                          : isDarkModal
                            ? 'bg-slate-700 justify-end'
                            : 'bg-stone-300 justify-end'
                      )}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div
          className={cn(
            'px-5 py-3.5 border-t flex items-center justify-between gap-3 shrink-0',
            modalBorderClass
          )}
        >
          <button
            type="button"
            onClick={handleReset}
            className={cn(
              'min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0',
              modalBorderClass,
              modalMutedClass,
              isDarkModal ? 'hover:bg-slate-800' : 'hover:bg-stone-100'
            )}
          >
            <RotateCcw size={14} />
            <span>{lm("استعادة الافتراضي")}</span>
          </button>

          <button
            type="button"
            data-testid="story-settings-save" onClick={onClose}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            {lm("حفظ وإغلاق")}</button>
        </div>
      </div>
    </div>,
    document.body
  );
};
