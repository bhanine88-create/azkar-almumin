import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Calculator,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  HelpCircle,
  RotateCcw,
  Settings,
  Share2,
  SlidersHorizontal,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { BackButton } from './ui/BackButton';
import { cn, copyTextToClipboard, getLocaleCode, shareContent } from '../lib/utils';
import { useAppContext } from '../AppContext';
import { useTranslation } from '../i18n';
import { useAndroidBackClose } from '../hooks/useAndroidBackClose';
import { useLocalizedContent } from '../i18n/contentTranslations';
import { useSmartNavigation } from '../lib/navigation';
import { useAppStability } from '../services/stabilityManager';
import { safeJsonParse, safeLocalStorageGetItem, safeLocalStorageSetItem } from '../utils/storage';
import {
  FASTING_CATEGORY_TABS,
  FASTING_INVALIDATORS,
  FASTING_RULES,
  FastingInvalidatorItem,
  FastingRuleItem,
  FastingTopicCategory,
  InvalidatorVerdict,
} from '../data/fastingFiqhData';

const BOOKMARKS_KEY = 'believer_fasting_fiqh_bookmarks_v1';
const SETTINGS_KEY = 'believer_fasting_fiqh_settings_v2';
const LEGACY_TYPO_KEY = 'believer_fasting_typography_v1';

type FilterTab = 'all' | FastingTopicCategory | 'favorites';
type InvalidatorFilter = 'all' | InvalidatorVerdict;
type CalcTab = 'zakat_fitr' | 'fidyah';
type TextWeightLevel = 'medium' | 'bold' | 'extrabold';
type TextSizeLevel = 'normal' | 'large' | 'xlarge';
type TitleColorTheme = 'emerald' | 'navy' | 'amber' | 'burgundy';
type ExpandMode = 'basics' | 'all_open' | 'all_collapsed';

interface FastingHubSettings {
  weight: TextWeightLevel;
  size: TextSizeLevel;
  titleTheme: TitleColorTheme;
  expandMode: ExpandMode;
  showEvidence: boolean;
  showNotes: boolean;
  showInvalidatorsInAll: boolean;
  showCalculator: boolean;
  currency: string;
  defaultUnitPrice: string;
  defaultPeopleCount: number;
}

const DEFAULT_SETTINGS: FastingHubSettings = {
  weight: 'bold',
  size: 'large',
  titleTheme: 'emerald',
  expandMode: 'basics',
  showEvidence: true,
  showNotes: true,
  showInvalidatorsInAll: true,
  showCalculator: true,
  currency: 'ر.س',
  defaultUnitPrice: '15',
  defaultPeopleCount: 4,
};

const WEIGHT_LABELS: Record<TextWeightLevel, { labelKey: string; label: string }> = {
  medium: { labelKey: 'p7f_weight_medium', label: 'متوسط' },
  bold: { labelKey: 'p7f_weight_bold', label: 'سميك' },
  extrabold: { labelKey: 'p7f_weight_extrabold', label: 'سميك جداً' },
};

const SIZE_LABELS: Record<TextSizeLevel, { labelKey: string; label: string }> = {
  normal: { labelKey: 'p7f_size_normal', label: 'عادي' },
  large: { labelKey: 'p7f_size_large', label: 'كبير' },
  xlarge: { labelKey: 'p7f_size_xlarge', label: 'أكبر' },
};

const TITLE_THEMES: Record<
  TitleColorTheme,
  { labelKey: string; label: string; textClass: string; swatchClass: string }
> = {
  emerald: {
    labelKey: 'p7f_theme_emerald',
    label: 'زمردي',
    textClass: 'text-emerald-800 dark:text-emerald-300',
    swatchClass: 'bg-emerald-700',
  },
  navy: {
    labelKey: 'p7f_theme_navy',
    label: 'كحلي ملكي',
    textClass: 'text-sky-900 dark:text-sky-300',
    swatchClass: 'bg-sky-800',
  },
  amber: {
    labelKey: 'p7f_theme_amber',
    label: 'ذهبي داكن',
    textClass: 'text-amber-800 dark:text-amber-300',
    swatchClass: 'bg-amber-700',
  },
  burgundy: {
    labelKey: 'p7f_theme_burgundy',
    label: 'عنابي',
    textClass: 'text-rose-900 dark:text-rose-300',
    swatchClass: 'bg-rose-800',
  },
};

const CURRENCY_OPTIONS: { value: string; labelKey: string; label: string }[] = [
  { value: 'ر.س', labelKey: 'p7f_currency_sar', label: 'ر.س' },
  { value: 'د.إ', labelKey: 'p7f_currency_aed', label: 'د.إ' },
  { value: 'ج.م', labelKey: 'p7f_currency_egp', label: 'ج.م' },
  { value: 'د.م', labelKey: 'p7f_currency_mad', label: 'د.م' },
  { value: 'د.أ', labelKey: 'p7f_currency_jod', label: 'د.أ' },
  { value: 'د.ك', labelKey: 'p7f_currency_kwd', label: 'د.ك' },
  { value: '$', labelKey: 'p7f_currency_usd', label: '$' },
];

function loadInitialSettings(): FastingHubSettings {
  const saved = safeLocalStorageGetItem(SETTINGS_KEY);
  const parsed = safeJsonParse<Partial<FastingHubSettings>>(saved, {});
  if (saved && parsed && typeof parsed === 'object') {
    return {
      weight:
        parsed.weight === 'medium' || parsed.weight === 'extrabold'
          ? parsed.weight
          : DEFAULT_SETTINGS.weight,
      size:
        parsed.size === 'normal' || parsed.size === 'xlarge'
          ? parsed.size
          : DEFAULT_SETTINGS.size,
      titleTheme:
        parsed.titleTheme && parsed.titleTheme in TITLE_THEMES
          ? parsed.titleTheme
          : DEFAULT_SETTINGS.titleTheme,
      expandMode:
        parsed.expandMode === 'all_open' || parsed.expandMode === 'all_collapsed'
          ? parsed.expandMode
          : DEFAULT_SETTINGS.expandMode,
      showEvidence: parsed.showEvidence !== false,
      showNotes: parsed.showNotes !== false,
      showInvalidatorsInAll: parsed.showInvalidatorsInAll !== false,
      showCalculator: parsed.showCalculator !== false,
      currency: typeof parsed.currency === 'string' && parsed.currency.trim() ? parsed.currency : DEFAULT_SETTINGS.currency,
      defaultUnitPrice:
        typeof parsed.defaultUnitPrice === 'string'
          ? parsed.defaultUnitPrice
          : DEFAULT_SETTINGS.defaultUnitPrice,
      defaultPeopleCount: Math.max(
        1,
        Math.min(100, Number(parsed.defaultPeopleCount) || DEFAULT_SETTINGS.defaultPeopleCount)
      ),
    };
  }

  // Migrate typography from v1 if present
  const legacyRaw = safeLocalStorageGetItem(LEGACY_TYPO_KEY);
  const legacy = safeJsonParse<{ weight?: TextWeightLevel; size?: TextSizeLevel }>(legacyRaw, {});
  return {
    ...DEFAULT_SETTINGS,
    weight:
      legacy?.weight === 'medium' || legacy?.weight === 'extrabold'
        ? legacy.weight
        : DEFAULT_SETTINGS.weight,
    size:
      legacy?.size === 'normal' || legacy?.size === 'xlarge'
        ? legacy.size
        : DEFAULT_SETTINGS.size,
  };
}

function buildExpandedMap(mode: ExpandMode): Record<string, boolean> {
  if (mode === 'all_open') {
    return FASTING_RULES.reduce<Record<string, boolean>>((acc, rule) => {
      acc[rule.id] = true;
      return acc;
    }, {});
  }
  if (mode === 'all_collapsed') {
    return {};
  }
  return {
    'fasting-obligation-conditions': true,
    'fasting-pillars': true,
  };
}

export const FastingFiqhHub: React.FC = () => {
  useAppStability({
    componentName: 'FastingFiqhHub',
    autoRecycleOnUnmount: true,
  });

  const { navigate } = useSmartNavigation();
  const { settings } = useAppContext();
  const { t, isRtl } = useTranslation(settings.appLanguage);
  const numLocale = getLocaleCode(settings.appLanguage);
  const latnDigits = settings.appLanguage === 'ar' || settings.appLanguage === 'ur';
  const fmtNum = (value: number | string | undefined, digits?: number): string =>
    Number(value).toLocaleString(numLocale, {
      ...(digits !== undefined ? { minimumFractionDigits: digits, maximumFractionDigits: digits } : {}),
      ...(latnDigits ? { numberingSystem: 'latn' } : {}),
    } as Intl.NumberFormatOptions);

  const tabs = useLocalizedContent('fasting', 'FASTING_CATEGORY_TABS', FASTING_CATEGORY_TABS, settings.appLanguage);
  const rules = useLocalizedContent('fasting', 'FASTING_RULES', FASTING_RULES, settings.appLanguage);
  const invalidators = useLocalizedContent('fasting', 'FASTING_INVALIDATORS', FASTING_INVALIDATORS, settings.appLanguage);

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [hubSettings, setHubSettings] = useState<FastingHubSettings>(() => loadInitialSettings());
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  useAndroidBackClose(showSettingsModal, () => setShowSettingsModal(false));

  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [invalidatorFilter, setInvalidatorFilter] = useState<InvalidatorFilter>('all');
  const [expandedRuleIds, setExpandedRuleIds] = useState<Record<string, boolean>>(() =>
    buildExpandedMap(loadInitialSettings().expandMode)
  );
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    const raw = safeLocalStorageGetItem(BOOKMARKS_KEY);
    const parsed = safeJsonParse<string[]>(raw, []);
    return Array.isArray(parsed) ? parsed : [];
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClearBookmarks, setConfirmClearBookmarks] = useState(false);

  // Calculator state
  const [calcTab, setCalcTab] = useState<CalcTab>('zakat_fitr');
  const [peopleCount, setPeopleCount] = useState<number>(() => hubSettings.defaultPeopleCount);
  const [unitPrice, setUnitPrice] = useState<string>(() => hubSettings.defaultUnitPrice);
  const [fidyahDays, setFidyahDays] = useState<number>(10);

  useEffect(() => {
    safeLocalStorageSetItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    safeLocalStorageSetItem(SETTINGS_KEY, JSON.stringify(hubSettings));
  }, [hubSettings]);

  const updateSettings = (patch: Partial<FastingHubSettings>) => {
    setHubSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.expandMode && patch.expandMode !== prev.expandMode) {
        setExpandedRuleIds(buildExpandedMap(patch.expandMode));
      }
      if (typeof patch.defaultPeopleCount === 'number') {
        setPeopleCount(patch.defaultPeopleCount);
      }
      if (typeof patch.defaultUnitPrice === 'string') {
        setUnitPrice(patch.defaultUnitPrice);
      }
      return next;
    });
  };

  const handleResetSettings = () => {
    setHubSettings(DEFAULT_SETTINGS);
    setExpandedRuleIds(buildExpandedMap(DEFAULT_SETTINGS.expandMode));
    setPeopleCount(DEFAULT_SETTINGS.defaultPeopleCount);
    setUnitPrice(DEFAULT_SETTINGS.defaultUnitPrice);
  };

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleRuleExpand = (id: string) => {
    setExpandedRuleIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = async (id: string, text: string) => {
    await copyTextToClipboard(text);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 1800);
  };

  // Typography classes driven by Settings
  const titleTextClass =
    hubSettings.size === 'xlarge'
      ? 'text-xl sm:text-2xl font-black leading-snug'
      : hubSettings.size === 'large'
        ? 'text-lg sm:text-xl font-black leading-snug'
        : 'text-base sm:text-lg font-black leading-snug';

  const bodyWeightClass =
    hubSettings.weight === 'extrabold'
      ? 'font-black'
      : hubSettings.weight === 'bold'
        ? 'font-bold'
        : 'font-medium';

  const bodySizeClass =
    hubSettings.size === 'xlarge'
      ? 'text-[17px] sm:text-lg leading-loose'
      : hubSettings.size === 'large'
        ? 'text-[15.5px] sm:text-[17px] leading-relaxed'
        : 'text-sm sm:text-[15.5px] leading-relaxed';

  const explanationColorClass = 'text-slate-800 dark:text-slate-100';
  const titleColorClass = TITLE_THEMES[hubSettings.titleTheme].textClass;

  const currencyLabel = (value: string): string => {
    const option = CURRENCY_OPTIONS.find((c) => c.value === value);
    return option ? t(option.labelKey, option.label) : value;
  };
  const currencyText = currencyLabel(hubSettings.currency);

  const handleTabChange = (tab: FilterTab) => {
    setActiveTab(tab);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  };

  const filteredRules = useMemo<FastingRuleItem[]>(() => {
    return rules.filter((rule) => {
      if (activeTab === 'favorites' && !bookmarks.includes(rule.id)) return false;
      if (
        activeTab !== 'all' &&
        activeTab !== 'favorites' &&
        rule.category !== activeTab
      ) {
        return false;
      }
      return true;
    });
  }, [activeTab, bookmarks, rules]);

  const filteredInvalidators = useMemo<FastingInvalidatorItem[]>(() => {
    const allowedInTab =
      activeTab === 'invalidators' ||
      activeTab === 'favorites' ||
      (activeTab === 'all' && hubSettings.showInvalidatorsInAll);

    if (!allowedInTab) return [];

    return invalidators.filter((item) => {
      if (activeTab === 'favorites' && !bookmarks.includes(item.id)) return false;
      if (invalidatorFilter !== 'all' && item.verdict !== invalidatorFilter) return false;
      return true;
    });
  }, [activeTab, bookmarks, hubSettings.showInvalidatorsInAll, invalidatorFilter, invalidators]);

  const calculatorSummary = useMemo(() => {
    const parsedPrice = Math.max(0, Number(unitPrice) || 0);
    if (calcTab === 'zakat_fitr') {
      const count = Math.max(1, peopleCount);
      const minKg = (count * 2.5).toFixed(1);
      const maxKg = (count * 3).toFixed(1);
      const totalValue = (count * parsedPrice).toFixed(2);
      return { count, minKg, maxKg, totalValue };
    }
    const days = Math.max(1, fidyahDays);
    const kgFood = (days * 1.5).toFixed(1);
    const totalValue = (days * parsedPrice).toFixed(2);
    return { days, kgFood, totalValue };
  }, [calcTab, fidyahDays, peopleCount, unitPrice]);

  const renderVerdictBadge = (item: FastingInvalidatorItem) => {
    if (item.verdict === 'does_not_break') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{item.verdictLabel}</span>
        </span>
      );
    }
    if (item.verdict === 'breaks') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-rose-700 dark:text-rose-400">
          <AlertTriangle size={16} className="shrink-0" />
          <span>{item.verdictLabel}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-amber-700 dark:text-amber-400">
        <HelpCircle size={16} className="shrink-0" />
        <span>{item.verdictLabel}</span>
      </span>
    );
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="flex flex-col h-full w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden"
    >
      {/* Pinned Top Chrome: Title Bar + Fixed Category Tabs */}
      <header className="shrink-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="max-w-6xl mx-auto px-2.5 sm:px-6 h-[64px] sm:h-[70px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <BackButton forceFallback={true} />
            <div className="min-w-0 flex-1">
              <h1 className="text-base sm:text-xl font-black text-slate-900 dark:text-white leading-tight whitespace-nowrap truncate">
                {t('p7f_title', 'فقه الصيام وأحكامه')}
              </h1>
              <p className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                {t('p7f_subtitle', 'الشروط · الأركان · المفطرات · زكاة الفطر')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setConfirmClearBookmarks(false);
                setShowSettingsModal(true);
              }}
              className="relative group w-9 h-9 sm:w-10 sm:h-10 min-w-[2.25rem] min-h-[2.25rem] sm:min-w-[2.5rem] sm:min-h-[2.5rem] shrink-0 flex items-center justify-center rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-2 border-[#006A4E] dark:border-emerald-400 ring-2 ring-emerald-500/20 dark:ring-emerald-400/25 shadow-xs shadow-emerald-700/15 dark:shadow-emerald-950/40 hover:border-[#00523C] dark:hover:border-emerald-300 hover:ring-emerald-500/40 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 transition-all active:scale-95"
              aria-label={t('p7f_settings_aria', 'إعدادات صفحة فقه الصيام')}
              title={t('p7f_settings', 'الإعدادات')}
            >
              <Settings
                size={20}
                strokeWidth={2.8}
                className="text-[#006A4E] dark:text-emerald-400 shrink-0"
              />
            </button>

            <button
              type="button"
              onClick={() => navigate('/fasting-tracker')}
              className="min-h-[40px] sm:min-h-[44px] px-3 sm:px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap"
            >
              <CalendarDays size={16} strokeWidth={2.2} />
              <span className="sm:hidden">{t('p7f_tracker_short', 'العدّاد')}</span>
              <span className="hidden sm:inline">{t('p7f_tracker_full', 'عدّاد الصيام')}</span>
            </button>
          </div>
        </div>

        {/* Pinned Category Tabs Row (Always fixed at top during scroll) */}
        <nav
          aria-label={t('p7f_sections_aria', 'أقسام فقه الصيام')}
          className="border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/90"
        >
          <div className="max-w-6xl mx-auto px-2.5 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto hide-scrollbar">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={cn(
                    'min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors',
                    isActive
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleTabChange('favorites')}
              className={cn(
                'min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors inline-flex items-center gap-1.5',
                activeTab === 'favorites'
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-400'
              )}
            >
              <Bookmark size={14} />
              <span className="tabular-nums">{t('p7f_tab_saved', 'المحفوظة ({{count}})', { count: fmtNum(bookmarks.length) })}</span>
            </button>
          </div>
        </nav>
      </header>

      {/* Scrollable Content Region */}
      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto momentum-scroll custom-scrollbar pb-12"
      >
        <main className="max-w-6xl mx-auto px-2 sm:px-5 pt-3.5 space-y-4">
          {/* Responsive Main Workspace — Maximized Card Width */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Primary Column: Full-Width Cards */}
            <div
              className={cn(
                'space-y-4 w-full min-w-0',
                hubSettings.showCalculator ? 'lg:col-span-8' : 'lg:col-span-12'
              )}
            >
              {/* Structured Fiqh Rules Cards */}
              <section className="space-y-4 w-full">
                {filteredRules.length === 0 && filteredInvalidators.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-2">
                    <BookOpen size={28} className="mx-auto text-slate-400" />
                    <h3 className="text-base font-black text-slate-800 dark:text-white">
                      {activeTab === 'favorites'
                        ? t('p7f_empty_saved_title', 'لا توجد مسائل محفوظة بعد')
                        : t('p7f_empty_section_title', 'لا توجد عناصر في هذا القسم حالياً')}
                    </h3>
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                      {activeTab === 'favorites'
                        ? t('p7f_empty_saved_hint', 'اضغط على أيقونة الحفظ بجانب أي مسألة للرجوع إليها لاحقاً.')
                        : t('p7f_empty_section_hint', 'اختر تبويباً آخر من الأعلى لاستعراض الأحكام والدروس.')}
                    </p>
                  </div>
                ) : (
                  filteredRules.map((rule) => {
                    const isOpen = !!expandedRuleIds[rule.id];
                    const isSaved = bookmarks.includes(rule.id);
                  const categoryLabel =
                    tabs.find((tb) => tb.id === rule.category)?.label || '';
                  const shareText = `${rule.title}\n\n${rule.summary}\n\n${rule.details
                    .map((d) => `• ${d}`)
                    .join('\n')}${rule.evidence ? `\n\n${rule.evidence}` : ''}`;

                  return (
                    <article
                      key={rule.id}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-3"
                    >
                      {/* Top Utility Line */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-[13px] font-extrabold text-amber-700 dark:text-amber-400">
                          {categoryLabel}
                          {rule.source ? ' · ' : ''}
                          {rule.source ? (
                            <span dir="rtl" lang="ar">
                              {rule.source}
                            </span>
                          ) : null}
                        </span>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleBookmark(rule.id)}
                            className={cn(
                              'w-9 h-9 rounded-lg flex items-center justify-center transition-colors',
                              isSaved
                                ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40'
                                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                            )}
                            aria-label={t('p7f_save_lesson_aria', 'حفظ الدرس')}
                          >
                            {isSaved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleRuleExpand(rule.id)}
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            aria-label={isOpen ? t('p7f_collapse_details', 'طي التفاصيل') : t('p7f_expand_details', 'عرض التفاصيل')}
                          >
                            {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                          </button>
                        </div>
                      </div>

                      {/* Full-Width Title & Summary */}
                      <button
                        type="button"
                        onClick={() => toggleRuleExpand(rule.id)}
                        className="w-full text-start block space-y-2"
                      >
                        <h3 className={cn(titleTextClass, titleColorClass)}>
                          {rule.title}
                        </h3>
                        <p className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}>
                          {rule.summary}
                        </p>
                      </button>

                      {/* Expanded Full-Width Details */}
                      {isOpen && (
                        <div className="pt-3.5 mt-1 border-t border-slate-100 dark:border-slate-800 space-y-4">
                          <ul className="space-y-3">
                            {rule.details.map((line, i) => (
                              <li
                                key={i}
                                className={cn(
                                  'flex items-start gap-2.5',
                                  bodySizeClass,
                                  bodyWeightClass,
                                  explanationColorClass
                                )}
                              >
                                <span
                                  className={cn(
                                    'font-black tabular-nums shrink-0',
                                    titleColorClass
                                  )}
                                >
                                  {i + 1}.
                                </span>
                                <span className="flex-1">{line}</span>
                              </li>
                            ))}
                          </ul>

                          {hubSettings.showEvidence && rule.evidence && (
                            <div className="p-4 sm:p-5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 space-y-1.5">
                              <div
                                dir="rtl"
                                lang="ar"
                                className={cn(
                                  'font-serif text-amber-950 dark:text-amber-100',
                                  bodyWeightClass,
                                  hubSettings.size === 'xlarge'
                                    ? 'text-lg sm:text-xl leading-loose'
                                    : hubSettings.size === 'large'
                                      ? 'text-base sm:text-lg leading-loose'
                                      : 'text-sm sm:text-base leading-relaxed'
                                )}
                              >
                                {rule.evidence}
                              </div>
                              {rule.source && (
                                <div className="text-xs font-extrabold text-amber-800 dark:text-amber-300">
                                  {t('p7f_source_label', 'المصدر')}:{' '}
                                  <span dir="rtl" lang="ar">
                                    {rule.source}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleCopy(rule.id, shareText)}
                              className="min-h-[40px] px-4 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors"
                            >
                              {copiedId === rule.id ? <Check size={15} /> : <Copy size={15} />}
                              <span>{copiedId === rule.id ? t('p7f_copied', 'تم النسخ') : t('p7f_copy', 'نسخ')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => shareContent(rule.title, shareText)}
                              className="min-h-[40px] px-4 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors"
                            >
                              <Share2 size={15} />
                              <span>{t('p7f_share', 'مشاركة')}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </section>

            {/* Contemporary & General Invalidators Section */}
            {filteredInvalidators.length > 0 && (
              <section className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className={cn(titleTextClass, titleColorClass)}>
                      {t('p7f_inv_title', 'دليل المفطرات والنوازل الطبية المعاصرة')}
                    </h2>
                    <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                      {t('p7f_inv_subtitle', 'تحقق سريع من حكم المسائل اليومية والطبية أثناء الصيام')}
                    </p>
                  </div>

                  {/* Ruling Filter */}
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 self-start sm:self-auto">
                    {[
                      { id: 'all' as const, labelKey: 'p7f_filter_all', label: 'الكل' },
                      { id: 'does_not_break' as const, labelKey: 'p7f_filter_not_break', label: 'لا يفطر' },
                      { id: 'breaks' as const, labelKey: 'p7f_filter_breaks', label: 'يفطر' },
                      { id: 'conditional' as const, labelKey: 'p7f_filter_detail', label: 'تفصيل' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setInvalidatorFilter(opt.id)}
                        className={cn(
                          'min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap',
                          invalidatorFilter === opt.id
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        )}
                      >
                        {t(opt.labelKey, opt.label)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredInvalidators.map((item) => {
                    const isSaved = bookmarks.includes(item.id);
                    const copyPayload = `${item.title}\n${t('p7f_copy_verdict', 'الحكم: {{verdict}}', { verdict: item.verdictLabel })}\n${item.explanation}`;
                    return (
                      <article key={item.id} className="py-4 first:pt-1 last:pb-1 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {renderVerdictBadge(item)}
                            {item.isContemporary && (
                              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                {t('p7f_contemporary_note', '· نازلة طبية معاصرة')}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleBookmark(item.id)}
                              className={cn(
                                'w-9 h-9 rounded-lg flex items-center justify-center transition-colors',
                                isSaved
                                  ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40'
                                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                              )}
                              aria-label={t('p7f_save_favorite_aria', 'حفظ في المفضلة')}
                            >
                              {isSaved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopy(item.id, copyPayload)}
                              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              aria-label={t('p7f_copy_verdict_aria', 'نسخ الحكم')}
                            >
                              {copiedId === item.id ? <Check size={17} /> : <Copy size={17} />}
                            </button>
                          </div>
                        </div>

                        <h3 className={cn(titleTextClass, titleColorClass)}>
                          {item.title}
                        </h3>

                        <p className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}>
                          {item.explanation}
                        </p>
                        {hubSettings.showNotes && item.conditionOrNote && (
                          <p
                            className={cn(
                              'text-teal-800 dark:text-teal-300',
                              bodyWeightClass,
                              hubSettings.size === 'xlarge'
                                ? 'text-base leading-relaxed'
                                : 'text-xs sm:text-sm leading-relaxed'
                            )}
                          >
                            {t('p7f_note_prefix', 'تنبيه: {{note}}', { note: item.conditionOrNote })}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Secondary Column: Interactive Fidyah / Zakat al-Fitr Calculator */}
          {hubSettings.showCalculator && (
            <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-4 w-full">
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Calculator size={18} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <div>
                    <h2 className={cn('text-base font-black', titleColorClass)}>
                      {t('p7f_calc_title', 'حاسبة زكاة الفطر والفدية')}
                    </h2>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {t('p7f_calc_subtitle', 'احسب الوزن بالصاع النبوي أو القيمة ({{currency}})', { currency: currencyText })}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setCalcTab('zakat_fitr')}
                    className={cn(
                      'min-h-[38px] rounded-lg text-xs font-bold transition-colors',
                      calcTab === 'zakat_fitr'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    )}
                  >
                    {t('p7f_calc_tab_zakat', 'زكاة الفطر')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalcTab('fidyah')}
                    className={cn(
                      'min-h-[38px] rounded-lg text-xs font-bold transition-colors',
                      calcTab === 'fidyah'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    )}
                  >
                    {t('p7f_calc_tab_fidyah', 'فدية الإطعام')}
                  </button>
                </div>

                {calcTab === 'zakat_fitr' ? (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {t('p7f_calc_people_label', 'عدد الأفراد (أنت ومن تعول)')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={peopleCount}
                        onChange={(e) => setPeopleCount(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold tabular-nums outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {t('p7f_calc_unit_cost', 'تكلفة الفرد التقديرية ({{currency}})', { currency: currencyText })}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        value={unitPrice}
                        onChange={(e) => setUnitPrice(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold tabular-nums outline-none focus:border-emerald-600"
                      />
                    </div>

                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 space-y-1.5 text-xs sm:text-sm">
                      <div className="font-black text-emerald-950 dark:text-emerald-100 tabular-nums">
                        {t('p7f_calc_required', 'المقدار الواجب: {{count}} صاع', { count: fmtNum(calculatorSummary.count) })}
                      </div>
                      <div className="font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                        {t('p7f_calc_weight', 'الوزن من غالب قوت البلد: {{min}} – {{max}} كجم', { min: fmtNum(calculatorSummary.minKg, 1), max: fmtNum(calculatorSummary.maxKg, 1) })}
                      </div>
                      <div className="font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                        {t('p7f_calc_total_all', 'التكلفة التقديرية الإجمالية: {{total}} {{currency}}', { total: fmtNum(calculatorSummary.totalValue, 2), currency: currencyText })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {t('p7f_calc_days_label', 'عدد الأيام الواجب إطعام مسكين عنها')}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={360}
                        value={fidyahDays}
                        onChange={(e) => setFidyahDays(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold tabular-nums outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {t('p7f_calc_meal_cost', 'قيمة إطعام المسكين الواحد ({{currency}})', { currency: currencyText })}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        value={unitPrice}
                        onChange={(e) => setUnitPrice(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold tabular-nums outline-none focus:border-emerald-600"
                      />
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 space-y-1.5 text-xs sm:text-sm">
                      <div className="font-black text-amber-950 dark:text-amber-100 tabular-nums">
                        {t('p7f_calc_feed', 'إطعام {{days}} مسكيناً', { days: fmtNum(calculatorSummary.days) })}
                      </div>
                      <div className="font-bold text-amber-900 dark:text-amber-300 tabular-nums">
                        {t('p7f_calc_fidyah_weight', 'الوزن الشرعي (نصف صاع/يوم): {{kg}} كجم', { kg: fmtNum(calculatorSummary.kgFood, 1) })}
                      </div>
                      <div className="font-bold text-amber-900 dark:text-amber-300 tabular-nums">
                        {t('p7f_calc_total', 'التكلفة التقديرية: {{total}} {{currency}}', { total: fmtNum(calculatorSummary.totalValue, 2), currency: currencyText })}
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t('p7f_calc_note', 'الأصل عند الجمهور إخراج زكاة الفطر والفدية طعاماً من قوت البلد، وأجاز بعض أهل العلم القيمة للمصلحة الراجحة.')}
                </p>
              </section>

              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                <h3 className={cn('text-sm font-black', titleColorClass)}>
                  {t('p7f_qada_title', 'تسجيل قضاء رمضان وصيام التطوع')}
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 leading-relaxed">
                  {t('p7f_qada_text', 'تابع أيام القضاء المتبقية والأيام البيض والاثنين والخميس في العدّاد المخصص للصيام.')}
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/fasting-tracker')}
                  className="w-full min-h-[46px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-xs sm:text-sm hover:opacity-90 transition-opacity"
                >
                  {t('p7f_open_tracker', 'فتح عدّاد الصيام التفاعلي')}
                </button>
              </section>
            </aside>
          )}
        </div>
      </main>
      </div>

      {/* Modern Smart Settings Drawer / Modal (Portaled to body) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showSettingsModal && (
              <div
                dir={isRtl ? 'rtl' : 'ltr'}
                className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setShowSettingsModal(false);
                }}
              >
                <motion.div
                  initial={{ opacity: 0, y: 28 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 28 }}
                  className="bg-white dark:bg-slate-900 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
                >
                  {/* Modal Header */}
                  <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                        <SlidersHorizontal size={18} />
                      </div>
                      <div>
                        <h2 className="text-base font-black text-slate-900 dark:text-white">
                          {t('p7f_set_title', 'إعدادات فقه الصيام وأحكامه')}
                        </h2>
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {t('p7f_set_subtitle', 'تحكم في الخط والألوان وتنظيم عرض الأحكام والحاسبة')}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowSettingsModal(false)}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label={t('p7f_close_settings_aria', 'إغلاق الإعدادات')}
                    >
                      <X size={19} />
                    </button>
                  </div>

                  {/* Scrollable Settings Body */}
                  <div className="p-5 overflow-y-auto space-y-5 text-slate-900 dark:text-slate-100">
                    {/* Live Preview Box */}
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        {t('p7f_preview_caption', 'معاينة مباشرة لشكل العنوان والشرح')}
                      </div>
                      <div className={cn(titleTextClass, titleColorClass)}>
                        {t('p7f_preview_title', 'شروط وجوب الصيام وأركانه')}
                      </div>
                      <p className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}>
                        {t('p7f_preview_body', 'الصيام ركن من أركان الإسلام، ويُشترط لصحته النية والإمساك من الفجر الصادق حتى غروب الشمس.')}
                      </p>
                    </div>

                    {/* 1. Typography Weight & Size */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-black text-slate-800 dark:text-white">
                        <Type size={15} className="text-emerald-700 dark:text-emerald-400" />
                        <span>{t('p7f_typo_heading', 'سمك وحجم النصوص')}</span>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                          {t('p7f_weight_label', 'سمك خط النصوص')}
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['medium', 'bold', 'extrabold'] as TextWeightLevel[]).map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => updateSettings({ weight: w })}
                              className={cn(
                                'min-h-[42px] rounded-xl text-xs font-bold border transition-colors',
                                hubSettings.weight === w
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                              )}
                            >
                              {t(WEIGHT_LABELS[w].labelKey, WEIGHT_LABELS[w].label)}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                          {t('p7f_size_label', 'حجم خط القراءة')}
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['normal', 'large', 'xlarge'] as TextSizeLevel[]).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => updateSettings({ size: s })}
                              className={cn(
                                'min-h-[42px] rounded-xl text-xs font-bold border transition-colors',
                                hubSettings.size === s
                                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                              )}
                            >
                              {t(SIZE_LABELS[s].labelKey, SIZE_LABELS[s].label)}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* 2. Title Color Theme */}
                    <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <label className="block text-xs font-black text-slate-800 dark:text-white">
                        {t('p7f_title_color_label', 'لون العناوين المميز (مفصول عن لون الشرح)')}
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(Object.keys(TITLE_THEMES) as TitleColorTheme[]).map((key) => {
                          const theme = TITLE_THEMES[key];
                          const isSelected = hubSettings.titleTheme === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => updateSettings({ titleTheme: key })}
                              className={cn(
                                'min-h-[42px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors',
                                isSelected
                                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-slate-900 dark:text-white'
                                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                              )}
                            >
                              <span
                                className={cn('w-3.5 h-3.5 rounded-full shrink-0', theme.swatchClass)}
                              />
                              <span>{t(theme.labelKey, theme.label)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 3. Expand & Display Preferences */}
                    <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div className="text-xs font-black text-slate-800 dark:text-white">
                        {t('p7f_display_heading', 'عرض البطاقات والأقسام')}
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'basics' as ExpandMode, labelKey: 'p7f_expand_basics', label: 'الأساسيات مفتوحة' },
                          { id: 'all_open' as ExpandMode, labelKey: 'p7f_expand_all_open', label: 'فتح جميع الدروس' },
                          { id: 'all_collapsed' as ExpandMode, labelKey: 'p7f_expand_all_collapsed', label: 'طي جميع الدروس' },
                        ].map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => updateSettings({ expandMode: mode.id })}
                            className={cn(
                              'min-h-[42px] px-2 rounded-xl text-[11px] font-bold border transition-colors text-center',
                              hubSettings.expandMode === mode.id
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                            )}
                          >
                            {t(mode.labelKey, mode.label)}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-2">
                        {[
                          {
                            key: 'showEvidence' as const,
                            labelKey: 'p7f_toggle_evidence',
                            label: 'إظهار الأدلة الشرعية (الآيات والأحاديث)',
                            value: hubSettings.showEvidence,
                          },
                          {
                            key: 'showNotes' as const,
                            labelKey: 'p7f_toggle_notes',
                            label: 'إظهار التنبيهات والضوابط أسفل المفطرات',
                            value: hubSettings.showNotes,
                          },
                          {
                            key: 'showInvalidatorsInAll' as const,
                            labelKey: 'p7f_toggle_invalidators_all',
                            label: 'عرض دليل المفطرات المعاصرة ضمن تبويب «الكل»',
                            value: hubSettings.showInvalidatorsInAll,
                          },
                          {
                            key: 'showCalculator' as const,
                            labelKey: 'p7f_toggle_calculator',
                            label: 'إظهار حاسبة زكاة الفطر والفدية',
                            value: hubSettings.showCalculator,
                          },
                        ].map((toggle) => (
                          <label
                            key={toggle.key}
                            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer"
                          >
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                              {t(toggle.labelKey, toggle.label)}
                            </span>
                            <input
                              type="checkbox"
                              checked={toggle.value}
                              onChange={(e) =>
                                updateSettings({ [toggle.key]: e.target.checked } as Partial<FastingHubSettings>)
                              }
                              className="w-4 h-4 accent-emerald-700 rounded shrink-0"
                            />
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* 4. Calculator Defaults */}
                    <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div className="text-xs font-black text-slate-800 dark:text-white">
                        {t('p7f_calc_defaults_heading', 'إعدادات الحاسبة الافتراضية')}
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                          {t('p7f_currency_label', 'العملة المستخدمة في الحساب')}
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {CURRENCY_OPTIONS.map((curr) => (
                            <button
                              key={curr.value}
                              type="button"
                              onClick={() => updateSettings({ currency: curr.value })}
                              className={cn(
                                'min-h-[36px] px-3 rounded-lg text-xs font-bold border transition-colors',
                                hubSettings.currency === curr.value
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                              )}
                            >
                              {t(curr.labelKey, curr.label)}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                            {t('p7f_default_people', 'عدد الأفراد الافتراضي')}
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={hubSettings.defaultPeopleCount}
                            onChange={(e) =>
                              updateSettings({
                                defaultPeopleCount: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold tabular-nums outline-none focus:border-emerald-600"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                            {t('p7f_default_value', 'القيمة الافتراضية ({{currency}})', { currency: currencyText })}
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="0.5"
                            value={hubSettings.defaultUnitPrice}
                            onChange={(e) =>
                              updateSettings({ defaultUnitPrice: e.target.value })
                            }
                            className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold tabular-nums outline-none focus:border-emerald-600"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 5. Maintenance & Reset */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      {bookmarks.length > 0 && !confirmClearBookmarks && (
                        <button
                          type="button"
                          onClick={() => setConfirmClearBookmarks(true)}
                          className="min-h-[40px] px-3 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-400 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                        >
                          <Trash2 size={14} />
                          <span>{t('p7f_clear_saved', 'مسح المحفوظات ({{count}})', { count: fmtNum(bookmarks.length) })}</span>
                        </button>
                      )}

                      {confirmClearBookmarks && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setBookmarks([]);
                              setConfirmClearBookmarks(false);
                            }}
                            className="min-h-[38px] px-3 rounded-xl bg-rose-600 text-white text-xs font-bold"
                          >
                            {t('p7f_confirm_clear', 'تأكيد المسح')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmClearBookmarks(false)}
                            className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                          >
                            {t('p7f_cancel', 'إلغاء')}
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleResetSettings}
                        className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors me-auto"
                      >
                        <RotateCcw size={14} />
                        <span>{t('p7f_reset_default', 'استعادة الافتراضي')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Modal Footer */}
                  <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowSettingsModal(false)}
                      className="w-full min-h-[46px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-sm transition-colors"
                    >
                      {t('p7f_save_apply', 'حفظ وتطبيق الإعدادات')}
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};

export default FastingFiqhHub;
