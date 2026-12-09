import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  ListChecks,
  MapPin,
  Plus,
  RotateCcw,
  Settings,
  Share2,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { BackButton } from './ui/BackButton';
import { cn, copyTextToClipboard, shareContent, triggerHaptic } from '../lib/utils';
import { useAppContext } from '../AppContext';
import { useTranslation } from '../i18n';
import { useLocalizedContent } from '../i18n/contentTranslations';
import { useAndroidBackClose } from '../hooks/useAndroidBackClose';
import { useAppStability } from '../services/stabilityManager';
import { safeJsonParse, safeLocalStorageGetItem, safeLocalStorageSetItem } from '../utils/storage';
import {
  COMMON_RITUAL_MISTAKES,
  DEFAULT_PACKING_CHECKLIST,
  HAJJ_ANSAK,
  HAJJ_PILLARS_AND_WAJIBS,
  HAJJ_TIMELINE,
  HajjUmrahTab,
  IHRAM_PROHIBITIONS,
  MIQAT_PLACES,
  RITUAL_DUAS,
  UMRAH_STEPS,
} from '../data/hajjUmrahData';

const COUNTER_STORAGE_KEY = 'believer_hajj_counter_v1';
const CHECKLIST_STORAGE_KEY = 'believer_hajj_checklist_v1';
const SETTINGS_STORAGE_KEY = 'believer_hajj_umrah_settings_v1';

interface CounterState {
  mode: 'tawaf' | 'sai';
  tawafLap: number; // 0..7
  saiLap: number; // 0..7
}

interface CustomChecklistItem {
  id: string;
  label: string;
  category: 'ihram' | 'health' | 'documents' | 'spiritual';
}

interface StoredChecklistState {
  checkedIds: string[];
  customItems: CustomChecklistItem[];
}

type TextWeightLevel = 'medium' | 'bold' | 'extrabold';
type TextSizeLevel = 'normal' | 'large' | 'xlarge';
type TitleColorTheme = 'emerald' | 'navy' | 'amber' | 'burgundy';
type ExpandMode = 'first_open' | 'all_open' | 'all_collapsed';

interface HajjHubSettings {
  weight: TextWeightLevel;
  size: TextSizeLevel;
  titleTheme: TitleColorTheme;
  expandMode: ExpandMode;
  showDuas: boolean;
  showTips: boolean;
  showUmrahPillarsCard: boolean;
  showCounterGuidance: boolean;
}

const DEFAULT_SETTINGS: HajjHubSettings = {
  weight: 'bold',
  size: 'large',
  titleTheme: 'emerald',
  expandMode: 'first_open',
  showDuas: true,
  showTips: true,
  showUmrahPillarsCard: true,
  showCounterGuidance: true,
};

const TITLE_THEMES: Record<
  TitleColorTheme,
  { textClass: string; swatchClass: string }
> = {
  emerald: {
    textClass: 'text-emerald-800 dark:text-emerald-300',
    swatchClass: 'bg-emerald-700',
  },
  navy: {
    textClass: 'text-sky-900 dark:text-sky-300',
    swatchClass: 'bg-sky-800',
  },
  amber: {
    textClass: 'text-amber-800 dark:text-amber-300',
    swatchClass: 'bg-amber-700',
  },
  burgundy: {
    textClass: 'text-rose-900 dark:text-rose-300',
    swatchClass: 'bg-rose-800',
  },
};

function loadInitialSettings(): HajjHubSettings {
  const saved = safeLocalStorageGetItem(SETTINGS_STORAGE_KEY);
  const parsed = safeJsonParse<Partial<HajjHubSettings>>(saved, {});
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
      showDuas: parsed.showDuas !== false,
      showTips: parsed.showTips !== false,
      showUmrahPillarsCard: parsed.showUmrahPillarsCard !== false,
      showCounterGuidance: parsed.showCounterGuidance !== false,
    };
  }
  return DEFAULT_SETTINGS;
}

function buildExpandedStepsMap(mode: ExpandMode): Record<string, boolean> {
  if (mode === 'all_open') {
    return UMRAH_STEPS.reduce<Record<string, boolean>>((acc, step) => {
      acc[step.id] = true;
      return acc;
    }, {});
  }
  if (mode === 'all_collapsed') {
    return {};
  }
  return { 'umrah-1': true };
}

export const HajjUmrahHub: React.FC = () => {
  useAppStability({
    componentName: 'HajjUmrahHub',
    autoRecycleOnUnmount: true,
  });

  const { settings } = useAppContext();
  const { t, isRtl } = useTranslation(settings.appLanguage);
  const umrahSteps = useLocalizedContent('hajj', 'UMRAH_STEPS', UMRAH_STEPS, settings.appLanguage);
  const hajjAnsak = useLocalizedContent('hajj', 'HAJJ_ANSAK', HAJJ_ANSAK, settings.appLanguage);
  const hajjTimeline = useLocalizedContent('hajj', 'HAJJ_TIMELINE', HAJJ_TIMELINE, settings.appLanguage);
  const miqatPlaces = useLocalizedContent('hajj', 'MIQAT_PLACES', MIQAT_PLACES, settings.appLanguage);
  const ihramProhibitions = useLocalizedContent('hajj', 'IHRAM_PROHIBITIONS', IHRAM_PROHIBITIONS, settings.appLanguage);
  const hajjPillarsAndWajibs = useLocalizedContent('hajj', 'HAJJ_PILLARS_AND_WAJIBS', HAJJ_PILLARS_AND_WAJIBS, settings.appLanguage);
  const ritualDuas = useLocalizedContent('hajj', 'RITUAL_DUAS', RITUAL_DUAS, settings.appLanguage);
  const commonRitualMistakes = useLocalizedContent('hajj', 'COMMON_RITUAL_MISTAKES', COMMON_RITUAL_MISTAKES, settings.appLanguage);
  const packingChecklist = useLocalizedContent('hajj', 'DEFAULT_PACKING_CHECKLIST', DEFAULT_PACKING_CHECKLIST, settings.appLanguage);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [hubSettings, setHubSettings] = useState<HajjHubSettings>(() => loadInitialSettings());
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  useAndroidBackClose(showSettingsModal, () => setShowSettingsModal(false));

  const [activeTab, setActiveTab] = useState<HajjUmrahTab>('umrah');
  const [expandedStepIds, setExpandedStepIds] = useState<Record<string, boolean>>(() =>
    buildExpandedStepsMap(loadInitialSettings().expandMode)
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmResetCounter, setConfirmResetCounter] = useState(false);

  const [counter, setCounter] = useState<CounterState>(() => {
    const raw = safeLocalStorageGetItem(COUNTER_STORAGE_KEY);
    const parsed = safeJsonParse<CounterState>(raw, { mode: 'tawaf', tawafLap: 0, saiLap: 0 });
    return {
      mode: parsed?.mode === 'sai' ? 'sai' : 'tawaf',
      tawafLap: Math.max(0, Math.min(7, Number(parsed?.tawafLap) || 0)),
      saiLap: Math.max(0, Math.min(7, Number(parsed?.saiLap) || 0)),
    };
  });

  const [checklistState, setChecklistState] = useState<StoredChecklistState>(() => {
    const raw = safeLocalStorageGetItem(CHECKLIST_STORAGE_KEY);
    const parsed = safeJsonParse<StoredChecklistState>(raw, { checkedIds: [], customItems: [] });
    return {
      checkedIds: Array.isArray(parsed?.checkedIds) ? parsed.checkedIds : [],
      customItems: Array.isArray(parsed?.customItems) ? parsed.customItems : [],
    };
  });
  const [newChecklistInput, setNewChecklistInput] = useState('');

  useEffect(() => {
    safeLocalStorageSetItem(COUNTER_STORAGE_KEY, JSON.stringify(counter));
  }, [counter]);

  useEffect(() => {
    safeLocalStorageSetItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checklistState));
  }, [checklistState]);

  useEffect(() => {
    safeLocalStorageSetItem(SETTINGS_STORAGE_KEY, JSON.stringify(hubSettings));
  }, [hubSettings]);

  const updateSettings = (patch: Partial<HajjHubSettings>) => {
    setHubSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.expandMode && patch.expandMode !== prev.expandMode) {
        setExpandedStepIds(buildExpandedStepsMap(patch.expandMode));
      }
      return next;
    });
  };

  const handleResetSettings = () => {
    setHubSettings(DEFAULT_SETTINGS);
    setExpandedStepIds(buildExpandedStepsMap(DEFAULT_SETTINGS.expandMode));
  };

  const handleTabChange = (tab: HajjUmrahTab) => {
    setActiveTab(tab);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  };

  const toggleStepExpand = (id: string) => {
    setExpandedStepIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = async (id: string, text: string) => {
    await copyTextToClipboard(text);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 1800);
  };

  // Typography classes driven by Settings (matching FastingFiqhHub)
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

  const currentLap = counter.mode === 'tawaf' ? counter.tawafLap : counter.saiLap;

  const handleIncrementLap = () => {
    if (currentLap >= 7) return;
    const nextLap = currentLap + 1;
    if (nextLap === 7) {
      triggerHaptic('success');
    } else if (settings.hapticTasbihEnabled === true) {
      triggerHaptic('light');
    }

    setCounter((prev) =>
      prev.mode === 'tawaf'
        ? { ...prev, tawafLap: Math.min(7, prev.tawafLap + 1) }
        : { ...prev, saiLap: Math.min(7, prev.saiLap + 1) }
    );
  };

  const handleDecrementLap = () => {
    if (currentLap <= 0) return;
    setCounter((prev) =>
      prev.mode === 'tawaf'
        ? { ...prev, tawafLap: Math.max(0, prev.tawafLap - 1) }
        : { ...prev, saiLap: Math.max(0, prev.saiLap - 1) }
    );
  };

  const handleResetCurrentCounter = () => {
    setCounter((prev) =>
      prev.mode === 'tawaf' ? { ...prev, tawafLap: 0 } : { ...prev, saiLap: 0 }
    );
  };

  const allChecklistItems = useMemo(
    () => [...packingChecklist, ...checklistState.customItems],
    [packingChecklist, checklistState.customItems]
  );

  const toggleCheckItem = (id: string) => {
    setChecklistState((prev) => ({
      ...prev,
      checkedIds: prev.checkedIds.includes(id)
        ? prev.checkedIds.filter((item) => item !== id)
        : [...prev.checkedIds, id],
    }));
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newChecklistInput.trim();
    if (!label) return;
    const id = `custom-${Date.now()}`;
    setChecklistState((prev) => ({
      ...prev,
      customItems: [...prev.customItems, { id, label, category: 'documents' }],
    }));
    setNewChecklistInput('');
  };

  const handleDeleteCustomItem = (id: string) => {
    setChecklistState((prev) => ({
      checkedIds: prev.checkedIds.filter((cid) => cid !== id),
      customItems: prev.customItems.filter((item) => item.id !== id),
    }));
  };

  // Ring geometry for Tawaf / Sa'i counter
  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (currentLap / 7) * ringCircumference;

  // Contextual guidance for active lap
  const activeLapGuidance = useMemo(() => {
    const total = 7;
    if (counter.mode === 'tawaf') {
      if (currentLap === 0) {
        return {
          title: t('p7h_tawaf_prepare_title', 'الاستعداد للطواف'),
          detail: t(
            'p7h_tawaf_prepare_detail',
            'تأكد من الوضوء، اجعل الكعبة عن يسارك، واستقبل الحجر الأسود قائلاً: بسم الله والله أكبر.'
          ),
        };
      }
      if (currentLap <= 3) {
        return {
          title: t('p7h_tawaf_ramal_title', 'الشوط {{n}} من {{total}} · سنّة الرَّمَل والاضطباع', {
            n: currentLap,
            total,
          }),
          detail: t(
            'p7h_tawaf_ramal_detail',
            'يسنّ للرجل كشف الكتف الأيمن والإسراع في المشي في الأشواط الثلاثة الأولى، والدعاء بين الركنين.'
          ),
        };
      }
      if (currentLap < 7) {
        return {
          title: t('p7h_tawaf_lap_title', 'الشوط {{n}} من {{total}}', { n: currentLap, total }),
          detail: t(
            'p7h_tawaf_lap_detail',
            'امشِ بسكينة وأكثر من الذكر والاستغفار والدعاء، وردد بين الركن اليماني والحجر الأسود: ربنا آتنا في الدنيا حسنة...'
          ),
        };
      }
      return {
        title: t('p7h_tawaf_done_title', 'أتممت أشواط الطواف السبعة بحمد الله'),
        detail: t(
          'p7h_tawaf_done_detail',
          'غطِّ كتفك الأيمن وصلِّ ركعتين خلف مقام إبراهيم أو في أي موضع بالمسجد الحرام، ثم اشرب من ماء زمزم وتوجّه للسعي.'
        ),
      };
    }

    if (currentLap === 0) {
      return {
        title: t('p7h_sai_start_title', 'البدء من الصفا'),
        detail: t(
          'p7h_sai_start_detail',
          'اصعد الصفا واستقبل الكعبة، كبّر ثلاثاً وهلّل وادعُ، ثم ابدأ الشوط الأول متجهاً نحو المروة.'
        ),
      };
    }
    if (currentLap < 7) {
      const nextToGo = currentLap + 1;
      const isOdd = nextToGo % 2 === 1;
      return {
        title: t('p7h_sai_next_lap_title', 'أتممت {{done}} · الشوط القادم ({{next}}): {{route}}', {
          done: currentLap,
          next: nextToGo,
          route: isOdd
            ? t('p7h_sai_route_safa_marwa', 'من الصفا ← إلى المروة')
            : t('p7h_sai_route_marwa_safa', 'من المروة ← إلى الصفا'),
        }),
        detail: t(
          'p7h_sai_next_lap_detail',
          'يُسرع الرجل فقط بين الميلين الأخضرين، ويقف عند الصفا والمروة للدعاء والتكبير.'
        ),
      };
    }
    return {
      title: t('p7h_sai_done_title', 'أتممت أشواط السعي السبعة بفضل الله'),
      detail: t(
        'p7h_sai_done_detail',
        'تختتم الآن عمرتك بحلق الرأس أو تقصيره تعميماً للرجل، وتقصر المرأة قدر أنملة من أطراف شعرها.'
      ),
    };
  }, [counter.mode, currentLap, t]);

  const weightLabels: Record<TextWeightLevel, string> = {
    medium: t('p7h_weight_medium', 'متوسط'),
    bold: t('p7h_weight_bold', 'سميك'),
    extrabold: t('p7h_weight_extrabold', 'سميك جداً'),
  };

  const sizeLabels: Record<TextSizeLevel, string> = {
    normal: t('p7h_size_normal', 'عادي'),
    large: t('p7h_size_large', 'كبير'),
    xlarge: t('p7h_size_xlarge', 'أكبر'),
  };

  const themeLabels: Record<TitleColorTheme, string> = {
    emerald: t('p7h_theme_emerald', 'زمردي'),
    navy: t('p7h_theme_navy', 'كحلي ملكي'),
    amber: t('p7h_theme_amber', 'ذهبي داكن'),
    burgundy: t('p7h_theme_burgundy', 'عنابي'),
  };

  const completedChecklistCount = allChecklistItems.filter((item) =>
    checklistState.checkedIds.includes(item.id)
  ).length;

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
                {t('p7h_hub_title', 'مناسك الحج والعمرة')}
              </h1>
              <p className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                {t('p7h_hub_subtitle', 'صفة العمرة · الحج · عدّاد الطواف · المواقيت')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setConfirmResetCounter(false);
                setShowSettingsModal(true);
              }}
              className="relative group w-9 h-9 sm:w-10 sm:h-10 min-w-[2.25rem] min-h-[2.25rem] sm:min-w-[2.5rem] sm:min-h-[2.5rem] shrink-0 flex items-center justify-center rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-2 border-[#006A4E] dark:border-emerald-400 ring-2 ring-emerald-500/20 dark:ring-emerald-400/25 shadow-xs shadow-emerald-700/15 dark:shadow-emerald-950/40 hover:border-[#00523C] dark:hover:border-emerald-300 hover:ring-emerald-500/40 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40 transition-all active:scale-95"
              aria-label={t('p7h_settings_aria', 'إعدادات صفحة مناسك الحج والعمرة')}
              title={t('p7h_settings_title', 'الإعدادات')}
            >
              <Settings
                size={20}
                strokeWidth={2.8}
                className="text-[#006A4E] dark:text-emerald-400 shrink-0"
              />
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('counter')}
              className="min-h-[40px] sm:min-h-[44px] px-3 sm:px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap tabular-nums"
            >
              <Compass size={16} strokeWidth={2.2} />
              <span className="sm:hidden">
                {t('p7h_tawaf_short_count', 'الطواف ({{n}}/{{total}})', {
                  n: counter.tawafLap,
                  total: 7,
                })}
              </span>
              <span className="hidden sm:inline">
                {t('p7h_tawaf_counter_count', 'عدّاد الطواف ({{n}}/{{total}})', {
                  n: counter.tawafLap,
                  total: 7,
                })}
              </span>
            </button>
          </div>
        </div>

        {/* Pinned Category Tabs Row (Always fixed at top during scroll) */}
        <nav
          role="tablist"
          aria-label={t('p7h_tabs_aria', 'أقسام دليل الحج والعمرة')}
          className="border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/90"
        >
          <div className="max-w-6xl mx-auto px-2.5 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto hide-scrollbar">
            {[
              { id: 'umrah' as HajjUmrahTab, label: t('p7h_tab_umrah', 'صفة العمرة'), icon: Sparkles },
              { id: 'hajj' as HajjUmrahTab, label: t('p7h_tab_hajj', 'مناسك الحج والأنساك'), icon: Calendar },
              { id: 'counter' as HajjUmrahTab, label: t('p7h_tab_counter', 'عدّاد الطواف والسعي'), icon: Compass },
              { id: 'miqat' as HajjUmrahTab, label: t('p7h_tab_miqat', 'المواقيت والمحظورات'), icon: MapPin },
              { id: 'duas' as HajjUmrahTab, label: t('p7h_tab_duas', 'الأدعية والتنبيهات'), icon: BookOpen },
              { id: 'checklist' as HajjUmrahTab, label: t('p7h_tab_checklist', 'حقيبة الاستعداد'), icon: ListChecks },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={cn(
                    'min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors inline-flex items-center gap-1.5',
                    isActive
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                  )}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Scrollable Content Region */}
      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto momentum-scroll custom-scrollbar pb-12"
      >
        <main className="max-w-6xl mx-auto px-2 sm:px-5 pt-3.5 space-y-4">
          {/* TAB 1: UMRAH STEP-BY-STEP (Maximized Card Width + Distinct Title/Body Separation) */}
          {activeTab === 'umrah' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div
                className={cn(
                  'space-y-4 w-full min-w-0',
                  hubSettings.showUmrahPillarsCard ? 'lg:col-span-8' : 'lg:col-span-12'
                )}
              >
                {umrahSteps.map((step) => {
                  const isOpen = !!expandedStepIds[step.id];
                  const shareText = `${step.stepNumber}. ${step.title}\n\n${step.summary}\n\n${step.details
                    .map((d) => `• ${d}`)
                    .join('\n')}${step.duaText ? `\n\n${step.duaText}` : ''}`;

                  return (
                    <article
                      key={step.id}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-3"
                    >
                      {/* Top Utility Line */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-[13px] font-extrabold text-amber-700 dark:text-amber-400 tabular-nums">
                          {t('p7h_step_label', 'الخطوة {{n}} · {{subtitle}}', {
                            n: step.stepNumber,
                            subtitle: step.subtitle,
                          })}
                        </span>

                        <button
                          type="button"
                          onClick={() => toggleStepExpand(step.id)}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                          aria-label={isOpen ? t('p7h_collapse_details', 'طي التفاصيل') : t('p7h_show_details', 'عرض التفاصيل')}
                        >
                          {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                        </button>
                      </div>

                      {/* Full-Width Title & Summary */}
                      <button
                        type="button"
                        onClick={() => toggleStepExpand(step.id)}
                        className="w-full text-start block space-y-2"
                      >
                        <h2 className={cn(titleTextClass, titleColorClass)}>{step.title}</h2>
                        <p className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}>
                          {step.summary}
                        </p>
                      </button>

                      {/* Expanded Details */}
                      {isOpen && (
                        <div className="pt-3.5 mt-1 border-t border-slate-100 dark:border-slate-800 space-y-4">
                          <ul className="space-y-3">
                            {step.details.map((d, idx) => (
                              <li
                                key={idx}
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
                                  {idx + 1}.
                                </span>
                                <span className="flex-1">{d}</span>
                              </li>
                            ))}
                          </ul>

                          {hubSettings.showDuas && step.duaText && (
                            <div className="p-4 sm:p-5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 space-y-2">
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
                                {step.duaText}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopy(step.id, step.duaText || '')}
                                className="text-xs font-extrabold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5 hover:underline"
                              >
                                {copiedId === step.id ? <Check size={14} /> : <Copy size={14} />}
                                <span>
                                  {copiedId === step.id
                                    ? t('p7h_dhikr_copied', 'تم نسخ الذكر')
                                    : t('p7h_copy_dua', 'نسخ الدعاء')}
                                </span>
                              </button>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            {(step.stepNumber === 2 || step.stepNumber === 4) ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setCounter((prev) => ({
                                    ...prev,
                                    mode: step.stepNumber === 2 ? 'tawaf' : 'sai',
                                  }));
                                  handleTabChange('counter');
                                }}
                                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors"
                              >
                                <Compass size={15} />
                                <span>
                                  {step.stepNumber === 2
                                    ? t('p7h_open_tawaf_counter', 'فتح عدّاد أشواط الطواف ({{total}})', {
                                        total: 7,
                                      })
                                    : t('p7h_open_sai_counter', 'فتح عدّاد أشواط السعي ({{total}})', {
                                        total: 7,
                                      })}
                                </span>
                              </button>
                            ) : (
                              <span />
                            )}

                            <div className="flex items-center gap-2 ms-auto">
                              <button
                                type="button"
                                onClick={() => handleCopy(`step-${step.id}`, shareText)}
                                className="min-h-[40px] px-4 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors"
                              >
                                {copiedId === `step-${step.id}` ? (
                                  <Check size={15} />
                                ) : (
                                  <Copy size={15} />
                                )}
                                <span>
                                  {copiedId === `step-${step.id}`
                                    ? t('p7h_copied', 'تم النسخ')
                                    : t('p7h_copy', 'نسخ')}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => shareContent(step.title, shareText)}
                                className="min-h-[40px] px-4 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors"
                              >
                                <Share2 size={15} />
                                <span>{t('p7h_share', 'مشاركة')}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {/* Umrah Pillars & Wajibs Sidebar */}
              {hubSettings.showUmrahPillarsCard && (
                <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-4 w-full">
                  <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                    <h3 className={cn(titleTextClass, titleColorClass)}>
                      {t('p7h_umrah_pillars_wajibs', 'أركان وواجبات العمرة')}
                    </h3>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="text-xs sm:text-sm font-black text-amber-700 dark:text-amber-400">
                          {t('p7h_umrah_pillars_heading', 'الأركان (لا تصح العمرة بدونها)')}
                        </div>
                        {hajjPillarsAndWajibs.umrahPillars.map((p, i) => (
                          <div
                            key={i}
                            className={cn(
                              'tabular-nums',
                              bodySizeClass,
                              bodyWeightClass,
                              explanationColorClass
                            )}
                          >
                            {i + 1}. {p}
                          </div>
                        ))}
                      </div>
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        <div className="text-xs sm:text-sm font-black text-amber-700 dark:text-amber-400">
                          {t('p7h_umrah_wajibs_heading', 'الواجبات (تُجبر بدم عند تركها)')}
                        </div>
                        {hajjPillarsAndWajibs.umrahWajibs.map((w, i) => (
                          <div
                            key={i}
                            className={cn(
                              'tabular-nums',
                              bodySizeClass,
                              bodyWeightClass,
                              explanationColorClass
                            )}
                          >
                            {i + 1}. {w}
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                </aside>
              )}
            </div>
          )}

          {/* TAB 2: HAJJ ANSAK, TIMELINE & PILLARS */}
          {activeTab === 'hajj' && (
            <div className="space-y-5">
              {/* Three Types of Hajj */}
              <section className="space-y-3">
                <div>
                  <h2 className={cn(titleTextClass, titleColorClass)}>
                    {t('p7h_hajj_three_nusuk', 'أنساك الحج الثلاثة والمقارنة بينها')}
                  </h2>
                  <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                    {t(
                      'p7h_hajj_nusuk_intro',
                      'اختر النسك الأنسب لحالك وتعرّف على صفة الإحرام والتحلل والهدي'
                    )}
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {hajjAnsak.map((nusuk) => (
                    <article
                      key={nusuk.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <h3 className={cn(titleTextClass, titleColorClass)}>{nusuk.name}</h3>
                        <p className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}>
                          {nusuk.tagline}
                        </p>
                        <p className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}>
                          {nusuk.summary}
                        </p>
                      </div>
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs sm:text-sm">
                        <div className={cn(bodyWeightClass, explanationColorClass)}>
                          <span className="font-black text-amber-700 dark:text-amber-400">
                            {t('p7h_talbiyah_label', 'التلبية:')}{' '}
                          </span>
                          {nusuk.talbiyah}
                        </div>
                        <div className={cn(bodyWeightClass, explanationColorClass)}>
                          <span className="font-black text-amber-700 dark:text-amber-400">
                            {t('p7h_tahallul_label', 'التحلل:')}{' '}
                          </span>
                          {nusuk.tahallul}
                        </div>
                        <div
                          className={
                            nusuk.hadyRequired
                              ? 'font-extrabold text-amber-700 dark:text-amber-400 pt-1'
                              : 'font-extrabold text-emerald-700 dark:text-emerald-400 pt-1'
                          }
                        >
                          {nusuk.hadyNote}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              {/* Daily Hajj Timeline (8 - 13 Dhul Hijjah) */}
              <section className="space-y-3">
                <h2 className={cn(titleTextClass, titleColorClass)}>
                  {t('p7h_hajj_daily_program', 'برنامج الحاج اليومي ({{from}} إلى {{to}} ذي الحجة)', {
                    from: 8,
                    to: 13,
                  })}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {hajjTimeline.map((day) => (
                    <article
                      key={day.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-3.5"
                    >
                      <div>
                        <div className="text-xs sm:text-[13px] font-extrabold text-amber-700 dark:text-amber-400 tabular-nums">
                          {day.hijriDate} · {day.location}
                        </div>
                        <h3 className={cn(titleTextClass, titleColorClass, 'mt-1')}>
                          {day.dayName}
                        </h3>
                      </div>

                      <ul className="space-y-2.5">
                        {day.actions.map((act, idx) => (
                          <li
                            key={idx}
                            className={cn(
                              'flex items-start gap-2.5',
                              bodySizeClass,
                              bodyWeightClass,
                              explanationColorClass
                            )}
                          >
                            <span
                              className={cn('font-black tabular-nums shrink-0', titleColorClass)}
                            >
                              {idx + 1}.
                            </span>
                            <span className="flex-1">{act}</span>
                          </li>
                        ))}
                      </ul>

                      {hubSettings.showTips && (
                        <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-200 leading-relaxed">
                          {t('p7h_important_note', 'ملاحظة مهمة: {{tip}}', { tip: day.keyTip })}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>

              {/* Hajj Pillars vs Wajibs */}
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-3">
                  <h3 className={cn(titleTextClass, titleColorClass)}>
                    {t('p7h_hajj_pillars_heading', 'أركان الحج الأربعة (لا يصح الحج بترك ركن)')}
                  </h3>
                  <ul className="space-y-2 tabular-nums">
                    {hajjPillarsAndWajibs.hajjPillars.map((item, i) => (
                      <li
                        key={i}
                        className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}
                      >
                        {i + 1}. {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-3 md:border-s md:border-slate-100 dark:md:border-slate-800 md:ps-5">
                  <h3 className={cn(titleTextClass, 'text-amber-700 dark:text-amber-400')}>
                    {t(
                      'p7h_hajj_wajibs_heading',
                      'واجبات الحج السبعة (تُجبر بدم عند الترك بعذر أو نسيان)'
                    )}
                  </h3>
                  <ul className="space-y-2 tabular-nums">
                    {hajjPillarsAndWajibs.hajjWajibs.map((item, i) => (
                      <li
                        key={i}
                        className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}
                      >
                        {i + 1}. {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: INTERACTIVE TAWAF & SA'I 7-LAP COUNTER */}
          {activeTab === 'counter' && (
            <div className="max-w-2xl mx-auto space-y-4">
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
                {/* Mode Switcher */}
                <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setCounter((p) => ({ ...p, mode: 'tawaf' }))}
                    className={cn(
                      'min-h-[44px] rounded-xl text-xs sm:text-sm font-bold transition-colors tabular-nums',
                      counter.mode === 'tawaf'
                        ? 'bg-emerald-700 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    )}
                  >
                    {t('p7h_tawaf_short_count', 'الطواف ({{n}}/{{total}})', {
                      n: counter.tawafLap,
                      total: 7,
                    })}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCounter((p) => ({ ...p, mode: 'sai' }))}
                    className={cn(
                      'min-h-[44px] rounded-xl text-xs sm:text-sm font-bold transition-colors tabular-nums',
                      counter.mode === 'sai'
                        ? 'bg-emerald-700 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    )}
                  >
                    {t('p7h_sai_short_count', 'السعي ({{n}}/{{total}})', {
                      n: counter.saiLap,
                      total: 7,
                    })}
                  </button>
                </div>

                {/* Ring Display */}
                <div className="flex flex-col items-center text-center space-y-4 py-2">
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    <svg className="w-36 h-36 -rotate-90" viewBox="0 0 128 128">
                      <circle
                        cx="64"
                        cy="64"
                        r={ringRadius}
                        fill="none"
                        strokeWidth="9"
                        className="stroke-slate-100 dark:stroke-slate-800"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r={ringRadius}
                        fill="none"
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                        className={cn(
                          'transition-all duration-300',
                          currentLap === 7 ? 'stroke-amber-500' : 'stroke-emerald-600'
                        )}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-4xl font-black tabular-nums text-slate-900 dark:text-white leading-none">
                        {currentLap}
                      </span>
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                        {t('p7h_of_total_laps', 'من {{total}} أشواط', { total: 7 })}
                      </span>
                    </div>
                  </div>

                  {/* Contextual Guidance */}
                  {hubSettings.showCounterGuidance && (
                    <div className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 space-y-1.5 text-start">
                      <div className={cn('text-sm sm:text-base font-black', titleColorClass)}>
                        {activeLapGuidance.title}
                      </div>
                      <p className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}>
                        {activeLapGuidance.detail}
                      </p>
                    </div>
                  )}

                  {/* Primary Thumb-Zone CTA + Undo + Reset */}
                  <div className="w-full space-y-2.5">
                    <button
                      type="button"
                      disabled={currentLap >= 7}
                      onClick={handleIncrementLap}
                      className="w-full min-h-[56px] rounded-2xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-900/40 text-white font-black text-base transition-colors shadow-sm"
                    >
                      {currentLap >= 7
                        ? t('p7h_laps_complete', 'اكتملت الأشواط السبعة بحمد الله')
                        : t('p7h_complete_lap', 'إتمام الشوط رقم {{n}}', { n: currentLap + 1 })}
                    </button>

                    {currentLap >= 7 && counter.mode === 'tawaf' && (
                      <button
                        type="button"
                        onClick={() => setCounter((p) => ({ ...p, mode: 'sai' }))}
                        className="w-full min-h-[46px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm transition-colors"
                      >
                        {t('p7h_go_to_sai_counter', 'الانتقال الآن إلى عدّاد السعي')}
                      </button>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={currentLap <= 0}
                        onClick={handleDecrementLap}
                        className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                      >
                        {t('p7h_undo_lap', 'تراجع شوط (-{{n}})', { n: 1 })}
                      </button>
                      <button
                        type="button"
                        disabled={currentLap === 0}
                        onClick={handleResetCurrentCounter}
                        className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <RotateCcw size={14} />
                        <span>{t('p7h_reset_counter', 'تصفير العدّاد')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: MIQAT & IHRAM PROHIBITIONS */}
          {activeTab === 'miqat' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
                <div>
                  <h2 className={cn(titleTextClass, titleColorClass)}>
                    {t('p7h_five_miqats', 'المواقيت المكانية الخمسة')}
                  </h2>
                  <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                    {t(
                      'p7h_miqat_intro',
                      'لا يجوز لمريد الحج أو العمرة تجاوز ميقاته براً أو بحراً أو جواً إلا محرماً'
                    )}
                  </p>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {miqatPlaces.map((m) => (
                    <div key={m.id} className="py-3.5 first:pt-1 last:pb-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className={cn('text-base sm:text-lg font-black', titleColorClass)}>
                          {m.name}
                        </h3>
                        <span className="text-xs sm:text-sm font-extrabold text-amber-700 dark:text-amber-400 tabular-nums">
                          {m.distanceFromMakkah}
                        </span>
                      </div>
                      <p className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}>
                        {t('p7h_miqat_for', 'ميقات: {{whom}}', { whom: m.forWhom })}
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
                        {t('p7h_current_location', 'الموضع الحالي: {{place}}', {
                          place: m.modernName,
                        })}
                      </p>
                    </div>
                  ))}
                </div>

                {hubSettings.showTips && (
                  <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-100 leading-relaxed">
                    {t(
                      'p7h_makkah_residents_tip',
                      'أهل مكة وما دون المواقيت (كأهل جدة): يحرمون للعمرة من أدنى الحل (مثل التنعيم)، ويحرمون للحج من بيوتهم بمكة.'
                    )}
                  </div>
                )}
              </section>

              <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldAlert size={20} className="text-rose-600 dark:text-rose-400 shrink-0" />
                  <h2 className={cn(titleTextClass, titleColorClass)}>{t('p7h_ihram_prohibitions', 'محظورات الإحرام')}</h2>
                </div>

                <div className="space-y-3.5">
                  {ihramProhibitions.map((item, idx) => (
                    <div
                      key={idx}
                      className="pb-3.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0 last:pb-0 space-y-1.5"
                    >
                      <h3 className={cn('text-sm sm:text-base font-black tabular-nums', titleColorClass)}>
                        {idx + 1}. {item.title}
                      </h3>
                      <p className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}>
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>

                {hubSettings.showTips && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-200 leading-relaxed">
                    {t(
                      'p7h_ihram_permitted_tip',
                      'يُباح للمحرم: الاغتسال، غسل الإحرام وتبديله، لبس الساعة والنظارة والحزام، والاستظلال بالمظلة.'
                    )}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 5: PROPHETIC DUAS & COMMON MISTAKES */}
          {activeTab === 'duas' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <section className="lg:col-span-7 space-y-4">
                <h2 className={cn(titleTextClass, titleColorClass)}>
                  {t('p7h_ritual_duas_heading', 'الأذكار والأدعية المأثورة في المناسك')}
                </h2>
                {ritualDuas.map((dua) => (
                  <article
                    key={dua.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={cn(titleTextClass, titleColorClass)}>{dua.occasion}</h3>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(dua.id, dua.arabicText)}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label={t('p7h_copy_dhikr', 'نسخ الذكر')}
                        >
                          {copiedId === dua.id ? <Check size={16} /> : <Copy size={16} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => shareContent(dua.occasion, dua.arabicText)}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label={t('p7h_share_dhikr', 'مشاركة الذكر')}
                        >
                          <Share2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50">
                      <p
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
                        {dua.arabicText}
                      </p>
                    </div>

                    {hubSettings.showTips && (
                      <p className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}>
                        {dua.note}
                      </p>
                    )}
                  </article>
                ))}
              </section>

              <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <AlertCircle size={20} className="text-amber-600 dark:text-amber-400 shrink-0" />
                  <h2 className={cn(titleTextClass, titleColorClass)}>
                    {t('p7h_common_mistakes', 'أخطاء شائعة وتنبيهات مهمة')}
                  </h2>
                </div>
                <div className="space-y-4">
                  {commonRitualMistakes.map((item, idx) => (
                    <div
                      key={idx}
                      className="pb-4 border-b border-slate-100 dark:border-slate-800 last:border-b-0 last:pb-0 space-y-1.5"
                    >
                      <div className="text-sm sm:text-base font-black text-rose-700 dark:text-rose-400">
                        {t('p7h_mistake_label', 'الخطأ: {{text}}', { text: item.mistake })}
                      </div>
                      <div className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}>
                        <span className={cn('font-black', titleColorClass)}>
                          {t('p7h_correction_label', 'الصواب:')}{' '}
                        </span>
                        {item.correction}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 6: PACKING & SPIRITUAL READINESS CHECKLIST */}
          {activeTab === 'checklist' && (
            <div className="max-w-3xl mx-auto space-y-4">
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className={cn(titleTextClass, titleColorClass)}>
                      {t('p7h_packing_heading', 'حقيبة الاستعداد قبل السفر للمناسك')}
                    </h2>
                    <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {t('p7h_checklist_progress', 'أُنجز {{done}} من أصل {{total}} عنصر', {
                        done: completedChecklistCount,
                        total: allChecklistItems.length,
                      })}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setChecklistState((p) => ({ ...p, checkedIds: [] }))}
                    className="min-h-[38px] px-3 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    {t('p7h_checklist_reset', 'إعادة ضبط')}
                  </button>
                </div>

                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300 rounded-full"
                    style={{
                      width: `${
                        allChecklistItems.length > 0
                          ? Math.round((completedChecklistCount / allChecklistItems.length) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>

                <form onSubmit={handleAddChecklistItem} className="flex gap-2">
                  <input
                    type="text"
                    value={newChecklistInput}
                    onChange={(e) => setNewChecklistInput(e.target.value)}
                    placeholder={t('p7h_checklist_add_placeholder', 'أضف غرضاً أو تنبيهاً خاصاً لقائمتك...')}
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-bold outline-none focus:border-emerald-600"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <Plus size={16} />
                    <span>{t('p7h_add', 'إضافة')}</span>
                  </button>
                </form>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allChecklistItems.map((item) => {
                    const isChecked = checklistState.checkedIds.includes(item.id);
                    const isCustom = item.id.startsWith('custom-');
                    return (
                      <div key={item.id} className="py-3.5 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => toggleCheckItem(item.id)}
                          className="flex-1 flex items-center gap-3 text-start min-h-[38px]"
                        >
                          <span
                            className={cn(
                              'w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors',
                              isChecked
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                            )}
                          >
                            {isChecked && <Check size={14} />}
                          </span>
                          <span
                            className={cn(
                              bodySizeClass,
                              bodyWeightClass,
                              'transition-colors',
                              isChecked
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : explanationColorClass
                            )}
                          >
                            {item.label}
                          </span>
                        </button>

                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomItem(item.id)}
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 shrink-0"
                            aria-label={t('p7h_delete_item', 'حذف العنصر')}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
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
                          {t('p7h_modal_title', 'إعدادات مناسك الحج والعمرة')}
                        </h2>
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {t('p7h_modal_subtitle', 'تحكم في الخط والألوان وتنظيم عرض المناسك والعدّاد')}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowSettingsModal(false)}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label={t('p7h_close_settings', 'إغلاق الإعدادات')}
                    >
                      <X size={19} />
                    </button>
                  </div>

                  {/* Scrollable Settings Body */}
                  <div className="p-5 overflow-y-auto space-y-5 text-slate-900 dark:text-slate-100">
                    {/* Live Preview Box */}
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        {t('p7h_live_preview', 'معاينة مباشرة لشكل العنوان والشرح')}
                      </div>
                      <div className={cn(titleTextClass, titleColorClass)}>
                        {t('p7h_preview_title', 'الطواف بالكعبة المشرفة ({{total}} أشواط)', {
                          total: 7,
                        })}
                      </div>
                      <p className={cn(bodySizeClass, bodyWeightClass, explanationColorClass)}>
                        {t(
                          'p7h_preview_body',
                          'الدوران حول الكعبة سبعة أشواط على طهارة، تبدأ كل شوط من الحجر الأسود وتنتهي إليه.'
                        )}
                      </p>
                    </div>

                    {/* 1. Typography Weight & Size */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs font-black text-slate-800 dark:text-white">
                        <Type size={15} className="text-emerald-700 dark:text-emerald-400" />
                        <span>{t('p7h_text_weight_size', 'سمك وحجم النصوص')}</span>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                          {t('p7h_font_weight_label', 'سمك خط النصوص')}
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
                              {weightLabels[w]}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                          {t('p7h_reading_size_label', 'حجم خط القراءة')}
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
                              {sizeLabels[s]}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* 2. Title Color Theme */}
                    <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <label className="block text-xs font-black text-slate-800 dark:text-white">
                        {t('p7h_title_color_label', 'لون العناوين المميز (مفصول عن لون الشرح)')}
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
                              <span>{themeLabels[key]}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 3. Display & Ritual Preferences */}
                    <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div className="text-xs font-black text-slate-800 dark:text-white">
                        {t('p7h_display_section', 'عرض خطوات العمرة والمحتوى')}
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'first_open' as ExpandMode, label: t('p7h_expand_first_open', 'الأولى مفتوحة') },
                          { id: 'all_open' as ExpandMode, label: t('p7h_expand_all_open', 'فتح جميع الخطوات') },
                          { id: 'all_collapsed' as ExpandMode, label: t('p7h_expand_all_collapsed', 'طي جميع الخطوات') },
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
                            {mode.label}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-2">
                        {[
                          {
                            key: 'showDuas' as const,
                            label: t('p7h_toggle_show_duas', 'إظهار صناديق الأدعية والأذكار داخل خطوات العمرة'),
                            value: hubSettings.showDuas,
                          },
                          {
                            key: 'showTips' as const,
                            label: t('p7h_toggle_show_tips', 'إظهار التنبيهات والملاحظات الفقهية المهمة'),
                            value: hubSettings.showTips,
                          },
                          {
                            key: 'showUmrahPillarsCard' as const,
                            label: t('p7h_toggle_show_pillars', 'إظهار بطاقة أركان وواجبات العمرة'),
                            value: hubSettings.showUmrahPillarsCard,
                          },
                          {
                            key: 'showCounterGuidance' as const,
                            label: t('p7h_toggle_show_guidance', 'إظهار الإرشادات التفاعلية داخل عدّاد الطواف والسعي'),
                            value: hubSettings.showCounterGuidance,
                          },
                        ].map((toggle) => (
                          <label
                            key={toggle.key}
                            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer"
                          >
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                              {toggle.label}
                            </span>
                            <input
                              type="checkbox"
                              checked={toggle.value}
                              onChange={(e) =>
                                updateSettings({
                                  [toggle.key]: e.target.checked,
                                } as Partial<HajjHubSettings>)
                              }
                              className="w-4 h-4 accent-emerald-700 rounded shrink-0"
                            />
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* 4. Maintenance & Reset */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      {(counter.tawafLap > 0 || counter.saiLap > 0) && !confirmResetCounter && (
                        <button
                          type="button"
                          onClick={() => setConfirmResetCounter(true)}
                          className="min-h-[40px] px-3 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-400 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                        >
                          <Trash2 size={14} />
                          <span>{t('p7h_reset_tawaf_sai', 'تصفير الطواف والسعي')}</span>
                        </button>
                      )}

                      {confirmResetCounter && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setCounter((p) => ({ ...p, tawafLap: 0, saiLap: 0 }));
                              setConfirmResetCounter(false);
                            }}
                            className="min-h-[38px] px-3 rounded-xl bg-rose-600 text-white text-xs font-bold"
                          >
                            {t('p7h_confirm_reset', 'تأكيد التصفير')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmResetCounter(false)}
                            className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                          >
                            {t('p7h_cancel', 'إلغاء')}
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleResetSettings}
                        className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ms-auto"
                      >
                        <RotateCcw size={14} />
                        <span>{t('p7h_restore_defaults', 'استعادة الافتراضي')}</span>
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
                      {t('p7h_save_apply_settings', 'حفظ وتطبيق الإعدادات')}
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

export default HajjUmrahHub;
