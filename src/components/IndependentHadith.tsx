import { useTranslation } from '../i18n';
import { BackButton } from './ui/BackButton';
import { AppIcon } from './ui/AppIcon';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useAppContext } from '../AppContext';
import {
  ChevronRight,
  ChevronLeft,
  BookOpen,
  ChevronDown,
  Download,
  Share2,
  Check,
  Settings2,
  Plus,
  Minus,
  Loader2,
  Sparkles,
  Star,
  Eye,
  EyeOff,
  Type,
  AlignJustify,
  SlidersHorizontal,
  Layers,
  Square,
  LayoutGrid,
  Magnet,
  X
} from 'lucide-react';
import { useParams } from 'react-router-dom';
import { hadithCollections } from '../data/hadithCollection';
import { DEFAULT_WISDOM_HADITHS, WisdomHadith } from './hadithWisdomData';
import { cn, shareContent, triggerHaptic } from '../lib/utils';
import { GOOGLE_PLAY_URL } from '../lib/appLinks';
import { useChallengeTracker } from '../hooks/useChallengeTracker';
import { useSmartNavigation } from "../lib/navigation";
import { toPng } from 'html-to-image';
import { safeLocalStorageGetItem, safeLocalStorageSetItem, safeLocalStorageRemoveItem } from "../utils/storage";
import { useAndroidBackClose } from '../hooks/useAndroidBackClose';


const themeStyles: Record<string, { bg: string; text: string; textDark: string; border: string; gradient: string; accent: string; }> = {
  emerald: {
    bg: "bg-emerald-600",
    text: "text-emerald-600 dark:text-emerald-400",
    textDark: "text-emerald-800 dark:text-emerald-400",
    border: "border-emerald-500/20",
    gradient: "from-emerald-600 to-teal-600",
    accent: "bg-emerald-500",
  },
  rose: {
    bg: "bg-rose-600",
    text: "text-rose-600 dark:text-rose-400",
    textDark: "text-rose-800 dark:text-rose-400",
    border: "border-rose-500/20",
    gradient: "from-rose-600 to-pink-600",
    accent: "bg-rose-500",
  },
  pink: {
    bg: "bg-pink-500",
    text: "text-pink-600 dark:text-pink-400",
    textDark: "text-pink-800 dark:text-pink-400",
    border: "border-pink-500/20",
    gradient: "from-pink-500 to-rose-500",
    accent: "bg-pink-400",
  },
  purple: {
    bg: "bg-purple-600",
    text: "text-purple-600 dark:text-purple-400",
    textDark: "text-purple-800 dark:text-purple-400",
    border: "border-purple-500/20",
    gradient: "from-purple-600 to-indigo-600",
    accent: "bg-purple-500",
  },
  amber: {
    bg: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    textDark: "text-amber-800 dark:text-amber-400",
    border: "border-amber-500/20",
    gradient: "from-amber-500 to-orange-500",
    accent: "bg-amber-400",
  },
  blue: {
    bg: "bg-blue-600",
    text: "text-blue-600 dark:text-blue-400",
    textDark: "text-blue-800 dark:text-blue-400",
    border: "border-blue-500/20",
    gradient: "from-blue-600 to-sky-600",
    accent: "bg-blue-500",
  },
  indigo: {
    bg: "bg-indigo-600",
    text: "text-indigo-600 dark:text-indigo-400",
    textDark: "text-indigo-800 dark:text-indigo-400",
    border: "border-indigo-500/20",
    gradient: "from-indigo-600 to-blue-700",
    accent: "bg-indigo-500",
  },
  cyan: {
    bg: "bg-cyan-600",
    text: "text-cyan-600 dark:text-cyan-400",
    textDark: "text-cyan-800 dark:text-cyan-400",
    border: "border-cyan-500/20",
    gradient: "from-cyan-600 to-teal-500",
    accent: "bg-cyan-500",
  }
};

const watermarkColors: Record<string, string> = {
  emerald: "text-amber-200 drop-shadow-[0_1.5px_3.5px_rgba(0,0,0,0.75)] font-black",
  rose: "text-yellow-200 drop-shadow-[0_1.5px_3.5px_rgba(0,0,0,0.75)] font-black",
  pink: "text-white drop-shadow-[0_1.5px_3.5px_rgba(0,0,0,0.75)] font-black",
  purple: "text-amber-200 drop-shadow-[0_1.5px_3.5px_rgba(0,0,0,0.75)] font-black",
  amber: "text-amber-950 drop-shadow-[0_0.5px_1px_rgba(255,255,255,0.45)] font-black",
  blue: "text-yellow-200 drop-shadow-[0_1.5px_3.5px_rgba(0,0,0,0.75)] font-black",
  indigo: "text-amber-200 drop-shadow-[0_1.5px_3.5px_rgba(0,0,0,0.75)] font-black",
  cyan: "text-white drop-shadow-[0_1.5px_3.5px_rgba(0,0,0,0.7)] font-black",
};

const AVAILABLE_FONTS = [
  { id: 'Scheherazade New', name: 'خط النسخ (شهرزاد)' },
  { id: 'Amiri', name: 'خط المنبر (أميري)' },
  { id: 'Cairo', name: 'خط القاهرة الحديث' },
  { id: 'Tajawal', name: 'خط تجوال المبسط' },
  { id: 'Zain', name: 'خط زين الدائري' },
  { id: 'Alexandria', name: 'خط الإسكندرية الممتد' },
  { id: 'Noto Kufi Arabic', name: 'خط الكوفي الهندسي' },
  { id: 'Reem Kufi', name: 'خط ريم كوفي المطور' },
  { id: 'El Messiri', name: 'خط الرسائل والزخرفة' },
  { id: 'Lateef', name: 'خط لطيف النسخي' },
  { id: 'Aref Ruqaa', name: 'خط الرقعة الفني' },
  { id: 'Noto Naskh Arabic', name: 'خط النسخ (نوتو)' },
  { id: 'Markazi Text', name: 'الخط المركزي' },
  { id: 'Mirza', name: 'خط ميرزا' },
  { id: 'Katibeh', name: 'خط كتيبة' },
  { id: 'Beiruti', name: 'خط بيروتي الفاخر' },
  { id: 'Lalezar', name: 'خط لاليزار العريض' },
  { id: 'Marhey', name: 'خط مرحي الإبداعي' },
  { id: 'Rakkas', name: 'خط رقاص المزخرف' }
];


const getHadithFontFamily = (font: string) => {
  return `"${font}", 'Amiri', 'Scheherazade New', 'Tajawal', 'Cairo', 'Noto Sans Arabic', system-ui, -apple-system, sans-serif`;
};

type LineSpacing = 'tight' | 'normal' | 'relaxed' | 'loose';
const LINE_SPACING_VALUES: Record<LineSpacing, number> = { tight: 1.6, normal: 1.95, relaxed: 2.25, loose: 2.55 };

type WisdomFilter = 'all' | 'tongue' | 'patience';

const isWisdomHadithList = (value: unknown): value is WisdomHadith[] =>
  Array.isArray(value) && value.length > 0 &&
  value.every((h: any) => h && typeof h.text === 'string' && typeof h.title === 'string' && (h.category === 'tongue' || h.category === 'patience'));

export const IndependentHadith: React.FC = () => {
  const { settings, updateSettings } = useAppContext();
  const { t, isRtl } = useTranslation(settings?.appLanguage);
  const { navigate, goBack } = useSmartNavigation();
  const { categoryId: rawCategoryId } = useParams();
  const categoryId = rawCategoryId || 'daily';
  const { updateSpecificChallenge } = useChallengeTracker();
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showEmpty, setShowEmpty] = useState(false);
  const [bgLoaded, setBgLoaded] = useState(true);

  const [activeTab, setActiveTab] = useState<string>(() => {
    if (categoryId && hadithCollections[categoryId]?.subCategories) {
      return Object.keys(hadithCollections[categoryId].subCategories)[0] || '';
    }
    return '';
  });

  // Modern font customization states
  const [hadithFontSize, setHadithFontSize] = useState<number>(() => {
    const saved = safeLocalStorageGetItem('hadith-font-size');
    return saved ? parseInt(saved, 10) : 22;
  });
  
  const hadithFont = settings.hadithFontFamily || 'Scheherazade New';
  
  const handleUpdateHadithFont = (font: string) => {
    updateSettings({ hadithFontFamily: font });
  };
  
  const [userTheme, setUserTheme] = useState<string>(() => {
    return safeLocalStorageGetItem('hadith-user-theme') || '';
  });

  const handleUpdateTheme = (theme: string) => {
    setUserTheme(theme);
    if (theme) {
      safeLocalStorageSetItem('hadith-user-theme', theme);
    } else {
      safeLocalStorageRemoveItem('hadith-user-theme');
    }
  };

  const [hadithCopiedId, setHadithCopiedId] = useState<number | string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [isFontDropdownOpen, setIsFontDropdownOpen] = useState(false);
  useAndroidBackClose(showSettings, () => setShowSettings(false));

  // Line spacing of the hadith text (replaces the old recitation speed setting).
  const [lineSpacing, setLineSpacing] = useState<LineSpacing>(() => {
    const saved = safeLocalStorageGetItem('hadith-line-height');
    return saved === 'tight' || saved === 'normal' || saved === 'relaxed' || saved === 'loose' ? saved : 'normal';
  });

  const handleUpdateLineSpacing = (spacing: LineSpacing) => {
    triggerHaptic('light');
    setLineSpacing(spacing);
    safeLocalStorageSetItem('hadith-line-height', spacing);
  };

  const lineSpacingValue = LINE_SPACING_VALUES[lineSpacing];

  // Settings modal closes on Escape.
  useEffect(() => {
    if (!showSettings) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSettings(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSettings]);

  const [slideDirection, setSlideDirection] = useState<'forward' | 'backward'>('forward');

  const [showExplanation, setShowExplanation] = useState<boolean>(() => {
    const saved = safeLocalStorageGetItem('hadith-show-explanation');
    return saved !== 'false';
  });

  const [readingMode, setReadingMode] = useState<'grid' | 'scroll' | 'focus'>(() => {
    const saved = safeLocalStorageGetItem('hadith-reading-mode');
    if (saved === 'grid' || saved === 'scroll' || saved === 'focus') return saved as any;
    if (categoryId === 'daily') return 'scroll';
    if (settings.hadithViewMode === 'single') return 'focus';
    if (settings.hadithViewMode === 'list') return 'scroll';
    return 'scroll';
  });

  const [snapScrolling, setSnapScrolling] = useState<boolean>(() => {
    const saved = safeLocalStorageGetItem('hadith-snap-scroll');
    return saved !== 'false';
  });

  const [focusIndex, setFocusIndex] = useState<number>(0);

  const [fontWeight, setFontWeight] = useState<'normal' | 'semibold' | 'bold' | 'extrabold'>(() => {
    return (safeLocalStorageGetItem('hadith-font-weight') as any) || 'extrabold';
  });

  const handleToggleExplanation = () => {
    setShowExplanation(prev => {
      const newVal = !prev;
      safeLocalStorageSetItem('hadith-show-explanation', String(newVal));
      return newVal;
    });
  };

  const handleUpdateReadingMode = (mode: 'grid' | 'scroll' | 'focus') => {
    setReadingMode(mode);
    if (categoryId === 'daily') {
      safeLocalStorageSetItem('hadith-reading-mode-daily', mode);
    }
    safeLocalStorageSetItem('hadith-reading-mode', mode);
    updateSettings({ hadithViewMode: mode === 'focus' ? 'single' : 'list' });
    setFocusIndex(0); // Reset index
  };

  const handleUpdateFontWeight = (weight: 'normal' | 'semibold' | 'bold' | 'extrabold') => {
    setFontWeight(weight);
    safeLocalStorageSetItem('hadith-font-weight', weight);
  };

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = safeLocalStorageGetItem('hadith-favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // «رياض الحكمة» (tongue evils & patience) is a tab of fadael. Built-in/cached data shows
  // instantly; the web API only refreshes it when reachable.
  const [apiHadiths, setApiHadiths] = useState<WisdomHadith[]>(() => {
    try {
      const cached = safeLocalStorageGetItem('hadith_fadael_wisdom_cache');
      const parsed = cached ? JSON.parse(cached) : null;
      if (isWisdomHadithList(parsed)) return parsed;
    } catch {
      // fall back to the built-in set
    }
    return DEFAULT_WISDOM_HADITHS;
  });
  const [filterCategory, setFilterCategory] = useState<WisdomFilter>('all');

  useEffect(() => {
    if (categoryId !== 'fadael') return;
    let cancelled = false;
    fetch('/api/hadiths/tongue-and-patience')
      .then(res => {
        if (!res.ok) throw new Error('failed');
        return res.json();
      })
      .then(res => {
        if (cancelled || res?.status !== 'success' || !isWisdomHadithList(res.data)) return;
        setApiHadiths(res.data);
        safeLocalStorageSetItem('hadith_fadael_wisdom_cache', JSON.stringify(res.data));
      })
      .catch(() => {
        // Offline / inside the app: keep the built-in or cached set.
      });
    return () => { cancelled = true; };
  }, [categoryId]);

  const handleCategoryFilter = (cat: WisdomFilter) => {
    triggerHaptic('light');
    setFilterCategory(cat);
    setExpandedId(null);
    setFocusIndex(0);
  };

  const toggleFavorite = (uniqueId: string) => {
    setFavorites(prev => {
      let newFavs;
      if (prev.includes(uniqueId)) {
        newFavs = prev.filter(f => f !== uniqueId);
      } else {
        newFavs = [...prev, uniqueId];
      }
      safeLocalStorageSetItem('hadith-favorites', JSON.stringify(newFavs));
      return newFavs;
    });
  };

  const handleUpdateHadithFontSize = (dir: 'inc' | 'dec') => {
    setHadithFontSize(prev => {
      const newVal = dir === 'inc' ? Math.min(prev + 2, 40) : Math.max(prev - 2, 14);
      safeLocalStorageSetItem('hadith-font-size', String(newVal));
      return newVal;
    });
  };

  const handleDownload = async (elementId: string, filename: string) => {
    const el = document.getElementById(elementId);
    if (!el) return;
    setDownloadingId(elementId);
    try {
      await new Promise(resolve => setTimeout(resolve, 120));
      const dataUrl = await toPng(el, {
        cacheBust: true,
        style: {
          transform: 'scale(1)',
          borderRadius: '24px'
        },
        pixelRatio: 2,
        filter: (node) => {
          if (node.nodeType === 1) {
            return !(node as Element).hasAttribute('data-html2canvas-ignore');
          }
          return true;
        }
      });
      const link = document.createElement('a');
      link.download = `${filename}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to export image:', err);
    } finally {
      setDownloadingId(null);
    }
  };

  const staticData = categoryId && hadithCollections[categoryId] ? hadithCollections[categoryId] : null;
  
  // Use localStorage cache to guarantee instant offline loading
  const data = React.useMemo(() => {
    if (staticData) return staticData;
    if (!categoryId) return null;
    try {
      const cached = safeLocalStorageGetItem(`hadith_cache_${categoryId}`);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  }, [categoryId, staticData]);

  React.useEffect(() => {
    if (categoryId && staticData) {
      safeLocalStorageSetItem(`hadith_cache_${categoryId}`, JSON.stringify(staticData));
    }
  }, [categoryId, staticData]);

  // Track daily hadith challenge
  const hasTrackedDailyRef = React.useRef(false);
  React.useEffect(() => {
    if (categoryId === 'daily' && !hasTrackedDailyRef.current) {
      hasTrackedDailyRef.current = true;
      updateSpecificChallenge('daily_hadith', 1);
    }
  }, [categoryId, updateSpecificChallenge]);

  const wisdomCounts = React.useMemo(() => ({
    all: apiHadiths.length,
    tongue: apiHadiths.filter(h => h.category === 'tongue').length,
    patience: apiHadiths.filter(h => h.category === 'patience').length,
  }), [apiHadiths]);

  // Sub-category tabs; on fadael the «رياض الحكمة» set is merged in as one more tab.
  const subCategoriesMap = React.useMemo<Record<string, any> | null>(() => {
    if (!data?.subCategories) return null;
    if (categoryId !== 'fadael') return data.subCategories;

    const wisdomItems = apiHadiths
      .filter(h => filterCategory === 'all' || h.category === filterCategory)
      .map(h => ({
        id: `wisdom_${h.id}`,
        displayNumber: h.id,
        // Keeps favourites saved from the former standalone wisdom slider.
        favoriteId: `fadael_api_${h.id}`,
        title: h.title,
        subtitle: `${h.category === 'tongue' ? t('tongue_evils', h.categoryLabel) : t('degrees_of_patience', h.categoryLabel)}${h.source ? ` · ${h.source}` : ''}`,
        text: h.text,
        explanation: h.explanation,
      }));

    return {
      ...data.subCategories,
      wisdom: {
        title: t('p5h_wisdom_tab', 'رياض الحكمة'),
        totalCount: apiHadiths.length,
        items: wisdomItems,
      },
    };
  }, [data, categoryId, apiHadiths, filterCategory, t]);

  const isGrouped = Boolean(subCategoriesMap);

  // Synchronously compute the valid active tab to prevent empty state flashes
  const currentTab = subCategoriesMap
    ? (activeTab && subCategoriesMap[activeTab] ? activeTab : Object.keys(subCategoriesMap)[0])
    : '';

  // Still update the state if it's out of sync
  React.useEffect(() => {
    if (isGrouped && activeTab !== currentTab) {
      setActiveTab(currentTab);
    }
  }, [isGrouped, activeTab, currentTab]);

  const activeData = subCategoriesMap ? subCategoriesMap[currentTab] : data;
  const items: any[] = activeData?.items || [];
  
  // Safely clamp focusIndex
  React.useEffect(() => {
    if (focusIndex >= items.length && items.length > 0) {
      setFocusIndex(items.length - 1);
    } else if (items.length === 0 && focusIndex !== 0) {
      setFocusIndex(0);
    }
  }, [items.length, focusIndex]);

  // Keyboard navigation for single card mode
  React.useEffect(() => {
    if (readingMode !== 'focus') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['input', 'textarea'].includes((document.activeElement?.tagName || '').toLowerCase())) return;
      if (e.key === 'ArrowLeft') {
        if (isRtl) {
          if (focusIndex < items.length - 1) {
            setSlideDirection('forward');
            setFocusIndex(prev => prev + 1);
            triggerHaptic('light');
          }
        } else {
          if (focusIndex > 0) {
            setSlideDirection('backward');
            setFocusIndex(prev => prev - 1);
            triggerHaptic('light');
          }
        }
      } else if (e.key === 'ArrowRight') {
        if (isRtl) {
          if (focusIndex > 0) {
            setSlideDirection('backward');
            setFocusIndex(prev => prev - 1);
            triggerHaptic('light');
          }
        } else {
          if (focusIndex < items.length - 1) {
            setSlideDirection('forward');
            setFocusIndex(prev => prev + 1);
            triggerHaptic('light');
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [readingMode, focusIndex, items.length, isRtl]);
  
  React.useEffect(() => {
    let timeout: any;
    if (items.length === 0) {
      timeout = setTimeout(() => setShowEmpty(true), 300);
    } else {
      setShowEmpty(false);
    }
    return () => clearTimeout(timeout);
  }, [items.length]);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const stickyHeaderRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const main = containerRef.current?.closest('main');
    if (!main) return;
    const previous = main.style.scrollSnapType;
    const previousPadding = main.style.scrollPaddingTop;
    // Settings now open in a fixed portal modal, so the snap setup no longer depends on them.
    const enabled = snapScrolling && readingMode !== 'focus';
    main.style.scrollSnapType = enabled ? 'y proximity' : '';
    const measure = () => { if (enabled) main.style.scrollPaddingTop = `${(stickyHeaderRef.current?.getBoundingClientRect().height || 0) + 8}px`; };
    measure();
    const observer = new ResizeObserver(measure);
    if (enabled && stickyHeaderRef.current) observer.observe(stickyHeaderRef.current);
    return () => { observer.disconnect(); main.style.scrollSnapType = previous; main.style.scrollPaddingTop = previousPadding; };
    // `data` is a dependency because the guard below renders no container until it exists.
  }, [snapScrolling, readingMode, data]);

  // Every hook is above this guard (hooks order must not change between renders).
  if (!data) return <div className="text-center mt-10">{t('section_not_available', 'القسم غير متوفر حالياً')}</div>;

  const activeThemeKey = userTheme || data.theme;
  const currentTheme = themeStyles[activeThemeKey] || themeStyles['blue'];

  return (
    <div ref={containerRef} data-testid="hadith-section" className="relative min-h-full pb-8 sm:pb-12 touch-pan-y">
      {/* Background Tint - Fixed across entire page */}
      <div className={cn(
        "fixed inset-0 -z-30 transition-colors duration-1000 opacity-[0.03] dark:opacity-[0.07]",
        currentTheme.bg
      )} />

      {/* Ambient Background Effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className={cn(
          "absolute -top-[10%] -right-[10%] w-[50%] h-[50%] rounded-full opacity-[0.08] dark:opacity-[0.12] blur-[120px] transition-colors duration-1000",
          currentTheme.accent
        )} />
        <div className={cn(
          "absolute top-[40%] -left-[10%] w-[40%] h-[40%] rounded-full opacity-[0.05] dark:opacity-[0.1] blur-[100px] transition-colors duration-1000",
          currentTheme.accent
        )} />
      </div>

      {/* Phones: header and cards share one hairline, even 3px margin to the screen edges. */}
      <div className="relative z-10 space-y-4 px-[3px] sm:px-5 md:px-6 max-w-5xl mx-auto">
        {/* Sticky Header Container - Title and Category Tabs remain fixed when scrolling */}
        <div ref={stickyHeaderRef} className="sticky top-0 z-40 pt-1 sm:pt-2 pb-1 bg-white/85 dark:bg-slate-900/90 backdrop-blur-xl transition-all duration-300">
          <div 
            className={cn(
              "relative overflow-hidden rounded-2xl p-3.5 sm:p-4 shadow-xl transition-all duration-300 border border-white/20 flex flex-col gap-2.5",
              "bg-gradient-to-br", currentTheme.gradient
            )}
          >
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: "url('/images/arabesque.png')" }} />
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-black/10 rounded-full blur-2xl" />
            
            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 sm:gap-4">
                <BackButton fallbackPath="/library" />
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm border border-white/30 hidden sm:flex">
                    <BookOpen className="text-white drop-shadow-md" size={20} />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight drop-shadow-md">{t(`ih_title_${categoryId}`, data.title)}</h2>
                    <p className="text-[10px] sm:text-xs font-bold text-white/80 uppercase tracking-widest mt-0.5">{t(`ih_subtitle_${categoryId}`, data.subtitle)} · {items.length} {t('hadith_count_suffix', 'حديث شريف')}</p>
                  </div>
                </div>
              </div>

              <button
                data-testid="hadith-settings" onClick={() => setShowSettings(!showSettings)}
                className={cn(
                  "p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center",
                  showSettings 
                    ? "bg-white/20 border-white/30 text-white" 
                    : "bg-white/10 border-white/10 text-white/90 hover:bg-white/20"
                )}
                title={t('customize_hadith_font', 'تخصيص شكل وحجم الخط الشريف')}
              >
                <Settings2 size={16} className={cn("transition-transform duration-300", showSettings && "rotate-45")} /><span className="ms-1.5 text-xs font-black">{t('settings')}</span>
              </button>
            </div>

            {/* Sticky Main Collection Switcher Tabs */}
            <div className="relative z-10 flex items-center gap-1.5 overflow-x-auto hide-scrollbar pt-1 border-t border-white/15">
              {[
                { id: 'daily', title: t('ih_tab_daily', 'حديث اليوم') },
                { id: 'fadael', title: t('ih_tab_fadael', 'فضائل الأعمال') },
                { id: 'konooz', title: t('ih_tab_konooz', 'موسوعة الأدعية') },
                { id: 'quran_duas', title: t('ih_tab_quran_duas', 'جوامع الدعاء') },
                { id: 'seerah', title: t('ih_tab_seerah', 'مقتطفات السيرة') },
              ].map((sec) => {
                const isSecActive = categoryId === sec.id;
                return (
                  <button
                    key={sec.id}
                    onClick={() => {
                      if (categoryId !== sec.id) {
                        triggerHaptic('light');
                        navigate(`/sunnah-hadith/${sec.id}`);
                        setExpandedId(null);
                        setFocusIndex(0);
                      }
                    }}
                    className={cn(
                      "px-3 py-1.5 text-xs font-black rounded-xl transition-all duration-200 shrink-0 border whitespace-nowrap cursor-pointer",
                      isSecActive
                        ? "bg-white text-slate-900 border-white shadow-md font-black scale-102"
                        : "bg-white/15 text-white/90 border-white/10 hover:bg-white/25 hover:text-white"
                    )}
                  >
                    {sec.title}
                  </button>
                );
              })}
            </div>

            {/* Sticky Sub-categories Tabs if grouped («رياض الحكمة» is one of the fadael tabs) */}
            {subCategoriesMap && (
              <div className="relative z-10 space-y-1.5 pt-1.5 border-t border-white/10">
                <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
                  {Object.keys(subCategoriesMap).map((key) => {
                    const isActive = currentTab === key;
                    const subCat = subCategoriesMap[key];
                    const subItemCount = typeof subCat?.totalCount === 'number'
                      ? subCat.totalCount
                      : (subCat?.items?.length || 0);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setActiveTab(key);
                          if (key === 'wisdom') setFilterCategory('all');
                          setExpandedId(null);
                          setFocusIndex(0);
                        }}
                        className={cn(
                          "px-3 py-1 rounded-xl text-[11px] sm:text-xs font-black transition-all duration-200 shrink-0 border whitespace-nowrap cursor-pointer flex items-center gap-1.5",
                          isActive
                            ? "bg-amber-400 text-slate-950 border-amber-300 font-black shadow-sm"
                            : "bg-black/20 text-white/85 border-white/10 hover:bg-black/35 hover:text-white"
                        )}
                      >
                        {isActive && <Sparkles size={12} className="text-slate-950 fill-slate-950" />}
                        <span>{t(`ih_sub_${categoryId}_${key}`, subCat.title)}</span>
                        <span className={cn(
                          "px-1.5 py-0.2 rounded-full text-[9px] font-mono tabular-nums font-bold",
                          isActive ? "bg-slate-950/20 text-slate-950" : "bg-white/15 text-white/80"
                        )}>
                          {subItemCount}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {categoryId === 'fadael' && currentTab === 'wisdom' && (
                  <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pt-1 border-t border-white/10">
                    {([
                      { key: 'all', label: t('all', 'الكل') },
                      { key: 'tongue', label: t('tongue_evils', 'آفات اللسان') },
                      { key: 'patience', label: t('degrees_of_patience', 'درجات الصبر') },
                    ] as const).map((sub) => {
                      const isSubActive = filterCategory === sub.key;
                      return (
                        <button
                          key={sub.key}
                          type="button"
                          onClick={() => handleCategoryFilter(sub.key)}
                          aria-pressed={isSubActive}
                          className={cn(
                            "px-2.5 py-0.5 rounded-lg text-[10.5px] font-black transition-all shrink-0 border whitespace-nowrap cursor-pointer flex items-center gap-1",
                            isSubActive
                              ? "bg-white text-slate-900 border-white shadow-xs"
                              : "bg-white/10 text-white/85 border-white/10 hover:bg-white/20"
                          )}
                        >
                          <span>{sub.label}</span>
                          <span className={cn("text-[9px] font-mono tabular-nums", isSubActive ? "text-slate-600" : "text-white/65")}>
                            ({wisdomCounts[sub.key]})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
        </div>
      </div>

        {/* Render Hadith Card Helper */}
        {(() => {
          const renderHadithCard = (hadith: any, index: number, isFocus: boolean = false) => {
            const uniqueId = hadith.favoriteId || `${categoryId}_${isGrouped ? currentTab : 'main'}_${hadith.id || index + 1}`;
            const isFavorite = favorites.includes(uniqueId);
            const cardId = `hadith-card-export-${hadith.id || index + 1}`;
            const isCopied = hadithCopiedId === (hadith.id || index + 1);
            const isDownloading = downloadingId === cardId;
            // Hadith of the day: everything centred (client request).
            const centered = categoryId === 'daily';

            return (
              <div
                key={hadith.id || index}
                id={cardId}
                className={cn(
                  "w-full",
                  !isFocus && snapScrolling && "hadith-snap-card snap-start scroll-mt-2",
                  isFocus ? "w-full mx-auto" : "h-full flex flex-col w-full mx-auto"
                )}
                style={!isFocus && snapScrolling ? { scrollSnapAlign: 'start' } : undefined}
              >
                <div className={cn(
                  "relative rounded-2xl border-2 shadow-[0_10px_28px_rgba(0,0,0,0.06)] hover:shadow-[0_16px_38px_rgba(0,0,0,0.13)] transition-shadow duration-200 w-full overflow-hidden text-white flex-1 flex flex-col justify-between p-3.5 sm:p-5",
                  "bg-gradient-to-br", currentTheme.gradient, currentTheme.border
                )}>
                  {/* Artistic Islamic background pattern watermark */}
                  {bgLoaded && (
                    <div 
                      className="absolute inset-0 opacity-[0.04] dark:opacity-[0.07] pointer-events-none" 
                      style={{ backgroundImage: "url('/images/arabesque.png')" }} 
                    />
                  )}
                  <div className="absolute -top-12 -left-12 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
                  <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-black/15 rounded-full blur-2xl pointer-events-none" />

                  <div className="relative z-10 w-full flex-1 flex flex-col justify-between">
                    {/* Header of the Card */}
                    <div>
                      <div className={cn(
                        "flex gap-3 mb-2.5",
                        centered ? "flex-col-reverse items-center" : "justify-between items-start"
                      )}>
                        <div className={cn(
                          "flex gap-1 min-w-0",
                          centered ? "flex-row flex-wrap items-center justify-center gap-x-2 text-center w-full" : "flex-col text-right flex-1"
                        )}>
                          <div className={cn("flex items-center gap-1.5 flex-wrap", centered && "justify-center")}>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-400 text-slate-950 shadow-sm border border-amber-300/40 flex items-center gap-1 shrink-0">
                              <BookOpen size={12} className="shrink-0" />
                              <span>{t('ih_hadith_n', 'الحديث #{{n}}', { n: hadith.displayNumber ?? (hadith.id || index + 1) })}</span>
                            </span>
                            {hadith.subtitle && (
                              <span className="text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded-full border shadow-sm transition-colors bg-white/15 text-white/95 border-white/20 shrink-0">
                                {hadith.subtitle}
                              </span>
                            )}
                          </div>
                          <h3 className={cn("text-base sm:text-lg font-black leading-snug text-white drop-shadow-sm line-clamp-2", centered ? "text-center" : "mt-1")}>
                            {hadith.title}
                          </h3>
                        </div>

                        {/* Action Buttons Toolbar */}
                        <div className={cn("flex items-center gap-1 sm:gap-1.5 shrink-0 z-20", centered && "justify-center gap-2")} data-html2canvas-ignore>
                          {/* Favorite */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(uniqueId);
                            }}
                            className={cn(
                              "w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl transition-all duration-200 active:scale-90 shadow-sm border flex items-center justify-center cursor-pointer",
                              isFavorite
                                ? "bg-amber-400 border-amber-300 text-amber-950 hover:bg-amber-300 hover:shadow-md"
                                : "bg-white/10 hover:bg-white/20 border-white/20 text-white"
                            )}
                            title={isFavorite ? t('remove_from_favorites', 'إزالة من المفضلة') : t('add_to_favorites', 'إضافة للمفضلة')}
                          >
                            <Star size={14} strokeWidth={isFavorite ? 0 : 2.5} className={isFavorite ? "fill-amber-950" : ""} />
                          </button>

                          {/* Share */}
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              const textToShare = `✨ *${hadith.title}* ✨\n\n"${hadith.text}"\n\n📖 ${t('ih_source', 'المصدر')}: ${hadith.subtitle || t('ih_default_source', 'السنة المطهرة')}\n—\n${t('ih_shared_from', 'تمت المشاركة من تطبيق أذكار المؤمن')}\n${t('ih_visit_app', 'زيارة التطبيق')}: ${GOOGLE_PLAY_URL}`;
                              await shareContent(hadith.title, textToShare, window.location.href);
                              setHadithCopiedId(hadith.id || index + 1);
                              setTimeout(() => setHadithCopiedId(null), 2000);
                            }}
                            className={cn(
                              "w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl transition-all duration-200 active:scale-90 shadow-sm border flex items-center justify-center cursor-pointer",
                              isCopied
                                ? "bg-emerald-400 border-emerald-300 text-emerald-950"
                                : "bg-white/10 hover:bg-white/20 border-white/20 text-white"
                            )}
                            title={t('share', 'مشاركة')}
                          >
                            {isCopied ? <Check size={14} strokeWidth={3} /> : <Share2 size={14} strokeWidth={2.5} />}
                          </button>

                          {/* Download as Card/Sticker */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDownload(cardId, `hadith-${hadith.id || index + 1}`);
                            }}
                            className={cn(
                              "w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl transition-all duration-200 active:scale-90 border shadow-sm flex items-center justify-center bg-black/25 border-white/20 text-white hover:bg-black/35 cursor-pointer",
                              isDownloading ? "opacity-50 cursor-not-allowed" : ""
                            )}
                            title={t('download_card_or_sticker', 'تحميل كبطاقة أو ستيكر')}
                            disabled={isDownloading}
                          >
                            {isDownloading ? (
                              <Loader2 size={13} className="animate-spin text-white" />
                            ) : (
                              <Download size={14} strokeWidth={2.5} />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Hadith Matn (Text) with decorative quotation mark */}
                      <div className="w-full my-2.5 sm:my-3 relative">
                        {!centered && <span className="absolute -top-5 -right-2 text-6xl sm:text-7xl font-serif select-none pointer-events-none opacity-[0.14] leading-none text-white">«</span>}
                        <p
                          className={cn(
                            "whitespace-pre-line w-full transition-[font-size,line-height] duration-200 text-white px-1 relative z-10",
                            centered ? "text-center" : "text-right",
                            fontWeight === 'normal' ? 'font-normal' :
                            fontWeight === 'semibold' ? 'font-semibold' :
                            fontWeight === 'bold' ? 'font-bold' : 'font-extrabold'
                          )}
                          style={{ 
                            fontFamily: getHadithFontFamily(hadithFont), 
                            fontSize: `${isFocus ? hadithFontSize : Math.max(16, hadithFontSize - 2)}px`,
                            lineHeight: lineSpacingValue
                          }}
                        >
                          {hadith.text}
                        </p>
                      </div>
                    </div>

                    {/* Bottom Area: Explanation Callout & Signature */}
                    <div className="mt-3">
                      {hadith.explanation && showExplanation && (
                        <div className="mb-3 p-3 sm:p-3.5 rounded-2xl border border-white/15 bg-white/10 dark:bg-black/25 backdrop-blur-sm shadow-inner relative overflow-hidden">
                          <div className={cn("flex gap-2.5", centered ? "flex-col items-center" : "items-start")}>
                            {!centered && (
                            <div className="mt-0.5 shrink-0 p-1.5 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-300/30">
                              <Sparkles size={13} className="animate-pulse" />
                            </div>
                            )}
                            <div className={cn("flex-1 min-w-0", centered ? "text-center w-full" : "text-right")}>
                              <h4 className={cn("text-[10px] font-black text-amber-200 mb-0.5 select-none flex items-center gap-1", centered && "justify-center")}>
                                {centered && <Sparkles size={12} className="text-amber-300 shrink-0" />}
                                <span>{t('hadith_practical_benefit', 'الفائدة والتوجيه العملي:')}</span>
                              </h4>
                              <p className="text-xs sm:text-[13px] leading-relaxed font-bold text-white/95">
                                {hadith.explanation}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Card Signature Footer */}
                      <div className="pt-2.5 border-t border-white/15 flex items-center justify-between text-xs text-white/70">
                        <span 
                          className="font-rubik font-black italic text-[13px] sm:text-[15px] tracking-wider bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-200 bg-clip-text text-transparent select-none" 
                          style={{ filter: "drop-shadow(1px 1px 0px #047857) drop-shadow(2px 2px 0px #064e3b)" }}
                        >
                          {t('app_name', 'أذكار المؤمن')}
                        </span>
                        <span className="text-[11px] font-black text-white/85 select-none flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                          {t('hadith_tab', 'حديث نبوي شريف')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          };

          return (
            <>
              <div>
              {items.length === 0 ? (
                  showEmpty ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center bg-white/40 dark:bg-slate-800/25 rounded-2xl border-2 border-dashed border-slate-200/65 dark:border-slate-700/50">
                      <BookOpen size={40} className="mb-4 text-slate-400 dark:text-slate-500 animate-pulse" />
                      <p className="font-black text-lg text-slate-700 dark:text-slate-300">{t('ih_section_empty')}</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 font-bold max-w-sm leading-relaxed">
                        {t('ih_section_empty_hint')}
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-12 h-40" />
                  )
                ) : readingMode === 'focus' ? (
                  /* Focus Mode (Single Card) */
                  <div className="w-full flex flex-col items-center">
                    {/* Crisp slide: clipped wrapper + popLayout, fully opaque, no scale/blur */}
                    <div className="w-full max-w-5xl mx-auto relative overflow-hidden">
                    <AnimatePresence mode="popLayout" initial={false} custom={slideDirection}>
                      {items[focusIndex] && (
                        <motion.div
                          key={items[focusIndex].id || focusIndex}
                          custom={slideDirection}
                          variants={{
                            enter: (dir: 'forward' | 'backward') => ({
                              x: dir === 'forward' ? (isRtl ? '-100%' : '100%') : (isRtl ? '100%' : '-100%'),
                              opacity: 1,
                            }),
                            center: { x: 0, opacity: 1 },
                            exit: (dir: 'forward' | 'backward') => ({
                              x: dir === 'forward' ? (isRtl ? '100%' : '-100%') : (isRtl ? '-100%' : '100%'),
                              opacity: 1,
                            }),
                          }}
                          initial="enter"
                          animate="center"
                          exit="exit"
                          transition={{ x: { duration: 0.22, ease: [0.22, 1, 0.36, 1] } }}
                          drag="x"
                          dragConstraints={{ left: 0, right: 0 }}
                          dragElastic={0.14}
                          onDragEnd={(_, info) => {
                            const threshold = 40;
                            if (info.offset.x < -threshold) {
                              // Swiped left
                              if (isRtl) {
                                if (focusIndex > 0) {
                                  setSlideDirection('backward');
                                  setFocusIndex(prev => prev - 1);
                                  triggerHaptic('light');
                                }
                              } else {
                                if (focusIndex < items.length - 1) {
                                  setSlideDirection('forward');
                                  setFocusIndex(prev => prev + 1);
                                  triggerHaptic('light');
                                }
                              }
                            } else if (info.offset.x > threshold) {
                              // Swiped right
                              if (isRtl) {
                                if (focusIndex < items.length - 1) {
                                  setSlideDirection('forward');
                                  setFocusIndex(prev => prev + 1);
                                  triggerHaptic('light');
                                }
                              } else {
                                if (focusIndex > 0) {
                                  setSlideDirection('backward');
                                  setFocusIndex(prev => prev - 1);
                                  triggerHaptic('light');
                                }
                              }
                            }
                          }}
                          className="w-full cursor-grab active:cursor-grabbing touch-pan-y select-none"
                        >
                          {renderHadithCard(items[focusIndex], focusIndex, true)}
                        </motion.div>
                      )}
                    </AnimatePresence>
                    </div>

                    {/* Focus Mode Navigation & Quick Jump */}
                    <div className="w-full flex flex-col items-center gap-3 mt-4" data-html2canvas-ignore>
                      <div className="flex items-center justify-between w-full max-w-5xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-3 rounded-2xl border border-slate-200/70 dark:border-slate-800 shadow-md">
                        {/* Previous button */}
                        <button
                          type="button"
                          onClick={() => {
                            if (focusIndex > 0) {
                              setSlideDirection('backward');
                              setFocusIndex(prev => prev - 1);
                              triggerHaptic('light');
                            }
                          }}
                          disabled={focusIndex === 0}
                          className={cn(
                            "px-4 py-2.5 rounded-xl border flex items-center gap-1.5 transition-all duration-200 cursor-pointer shadow-sm text-xs font-black select-none",
                            focusIndex === 0
                              ? "bg-slate-100 dark:bg-slate-800/50 text-slate-400 dark:text-slate-600 border-transparent cursor-not-allowed shadow-none"
                              : "bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 border-teal-500/30 hover:border-teal-500 hover:scale-[1.03] active:scale-95"
                          )}
                        >
                          <ChevronRight size={16} strokeWidth={3} />
                          <span>{t('previous', 'السابق')}</span>
                        </button>

                        {/* Center Counter Badge */}
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                            {t('hadith_num_of_total', 'الحديث {{current}} من {{total}}', { current: focusIndex + 1, total: items.length })}
                          </span>
                          {/* Mini Progress Bar */}
                          <div className="w-24 sm:w-32 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-amber-400 to-teal-500 transition-all duration-300 rounded-full"
                              style={{ width: `${((focusIndex + 1) / items.length) * 100}%` }}
                            />
                          </div>
                        </div>

                        {/* Next button */}
                        <button
                          type="button"
                          onClick={() => {
                            if (focusIndex < items.length - 1) {
                              setSlideDirection('forward');
                              setFocusIndex(prev => prev + 1);
                              triggerHaptic('light');
                            }
                          }}
                          disabled={focusIndex === items.length - 1}
                          className={cn(
                            "px-4 py-2.5 rounded-xl border flex items-center gap-1.5 transition-all duration-200 cursor-pointer shadow-sm text-xs font-black select-none",
                            focusIndex === items.length - 1
                              ? "bg-slate-100 dark:bg-slate-800/50 text-slate-400 dark:text-slate-600 border-transparent cursor-not-allowed shadow-none"
                              : "bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 border-teal-500/30 hover:border-teal-500 hover:scale-[1.03] active:scale-95"
                          )}
                        >
                          <span>{t('next', 'التالي')}</span>
                          <ChevronLeft size={16} strokeWidth={3} />
                        </button>
                      </div>

                      {/* View all in grid button */}
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          handleUpdateReadingMode('grid');
                        }}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-500/20 text-xs font-black transition-all cursor-pointer shadow-sm active:scale-95"
                      >
                        <LayoutGrid size={14} />
                        <span>{t('view_all_cards', 'عرض جميع البطاقات في شبكة')}</span>
                      </button>

                      {/* Dot indicators (up to 60 items) */}
                      {items.length <= 60 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full px-4 py-1.5 hide-scrollbar">
                          {items.map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => {
                                setSlideDirection(i > focusIndex ? 'forward' : 'backward');
                                setFocusIndex(i);
                                triggerHaptic('light');
                              }}
                              className={cn(
                                "h-2 rounded-full transition-all duration-300 shrink-0 cursor-pointer",
                                focusIndex === i 
                                  ? "w-6 bg-amber-400 shadow-sm" 
                                  : "w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-600"
                              )}
                              title={t('ih_goto_hadith', 'الذهاب للحديث {{n}}', { n: i + 1 })}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : readingMode === 'grid' ? (
                  /* Grid Mode: 1 Column on Hadith Al-Yawm to match top card width, 2 columns on other sections */
                  <div 
                    className={cn(
                      categoryId === 'daily'
                        ? "grid grid-cols-1 gap-3.5 sm:gap-5 items-stretch transition-all duration-300 max-w-5xl mx-auto w-full"
                        : "grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5 items-stretch transition-all duration-300 max-w-5xl mx-auto w-full",
                      snapScrolling && "hadith-snap-container py-2 scroll-pt-3 sm:scroll-pt-4 touch-pan-y"
                    )}

                  >
                    {items.map((hadith: any, index: number) => renderHadithCard(hadith, index, false))}
                  </div>
                ) : (
                  /* Continuous List Mode with CSS snap-points: full width matching top fixed card */
                  <div 
                    className={cn(
                      "flex flex-col gap-3.5 sm:gap-5 max-w-5xl mx-auto w-full transition-all duration-300",
                      snapScrolling && "hadith-snap-container py-2 scroll-pt-3 sm:scroll-pt-4 touch-pan-y"
                    )}

                  >
                    {items.map((hadith: any, index: number) => renderHadithCard(hadith, index, false))}
                  </div>
                )}
              </div>
            </>
          );
        })()}
      </div>

      {/* Display & font settings: a fixed, centred modal (portal) that stays put at any scroll position */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {showSettings && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setShowSettings(false)}
              className="fixed inset-0 z-[100] bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 touch-none"
            >
              <motion.section
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 10 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                dir={isRtl ? 'rtl' : 'ltr'}
                role="dialog"
                aria-modal="true"
                aria-label={t('p5h_settings_title', 'تخصيص القراءة والمظهر')}
                data-testid="hadith-view-settings"
                className="w-full max-w-lg max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-2xl p-3.5 sm:p-4 space-y-3 text-slate-900 dark:text-slate-100 text-start"
              >
                {/* Panel header */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={cn("w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0", currentTheme.bg)}>
                      <SlidersHorizontal size={14} />
                    </span>
                    <h3 className="text-xs sm:text-sm font-black truncate">
                      {t('p5h_settings_title', 'تخصيص القراءة والمظهر')}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSettings(false)}
                    className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    aria-label={t('close', 'إغلاق')}
                    title={t('close', 'إغلاق')}
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Row 1: display mode */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    <span className="shrink-0">{t('p5h_display_mode', 'طريقة العرض')}</span>
                    <span className={cn("font-black truncate min-w-0", currentTheme.text)}>
                      {t(readingMode === 'grid' ? 'grid_cards_desc' : readingMode === 'scroll' ? 'continuous_list_desc' : 'single_card_desc')}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
                    {([
                      { id: 'grid', label: t('cards_grid', 'شبكة'), icon: LayoutGrid },
                      { id: 'scroll', label: t('continuous_list', 'متتالية'), icon: Layers },
                      { id: 'focus', label: t('single_card', 'منفردة'), icon: Square },
                    ] as const).map((mode) => {
                      const Icon = mode.icon;
                      const active = readingMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          data-reading-mode={mode.id}
                          aria-pressed={active}
                          onClick={() => {
                            triggerHaptic('light');
                            handleUpdateReadingMode(mode.id);
                          }}
                          className={cn(
                            "min-h-[40px] px-1.5 rounded-lg text-[11px] sm:text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 min-w-0",
                            active
                              ? "bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-sm"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                          )}
                        >
                          <Icon size={14} className={cn("shrink-0", active ? currentTheme.text : "opacity-75")} />
                          <span className="truncate">{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 2: font family + font size */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsFontDropdownOpen(!isFontDropdownOpen)}
                      className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200/70 dark:bg-slate-800/80 dark:hover:bg-slate-800 border border-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      aria-expanded={isFontDropdownOpen}
                      aria-label={t('font_type_label', 'نوع الخط الشريف:')}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Type size={15} className={cn("shrink-0", currentTheme.text)} />
                        <span
                          className="text-xs sm:text-sm font-bold truncate"
                          style={{ fontFamily: getHadithFontFamily(hadithFont) }}
                        >
                          {AVAILABLE_FONTS.find(f => f.id === hadithFont)?.name || hadithFont}
                        </span>
                      </span>
                      <ChevronDown size={15} className={cn("shrink-0 text-slate-400 transition-transform duration-200", isFontDropdownOpen && "rotate-180")} />
                    </button>

                    <div className="shrink-0 flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl h-[44px]">
                      <button
                        type="button"
                        onClick={() => handleUpdateHadithFontSize('dec')}
                        disabled={hadithFontSize <= 14}
                        className="w-9 h-9 rounded-lg bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-800 dark:text-white flex items-center justify-center transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shadow-xs"
                        aria-label={t('decrease_font', 'تصغير الخط')}
                        title={t('decrease_font', 'تصغير الخط')}
                      >
                        <Minus size={14} strokeWidth={2.5} />
                      </button>
                      <span className="font-mono tabular-nums text-xs font-black w-11 text-center select-none text-slate-800 dark:text-slate-100" dir="ltr">
                        {hadithFontSize}px
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpdateHadithFontSize('inc')}
                        disabled={hadithFontSize >= 40}
                        className="w-9 h-9 rounded-lg bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 text-slate-800 dark:text-white flex items-center justify-center transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shadow-xs"
                        aria-label={t('increase_font', 'تكبير الخط')}
                        title={t('increase_font', 'تكبير الخط')}
                      >
                        <Plus size={14} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {isFontDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800"
                      >
                        {AVAILABLE_FONTS.map((f) => {
                          const isSelected = hadithFont === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => {
                                handleUpdateHadithFont(f.id);
                                setIsFontDropdownOpen(false);
                              }}
                              className={cn(
                                "min-h-[38px] px-2.5 py-1.5 text-xs rounded-xl transition cursor-pointer font-bold truncate text-center flex items-center justify-center gap-1 border",
                                isSelected
                                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-sm"
                                  : "bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200/70 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800"
                              )}
                              style={{ fontFamily: getHadithFontFamily(f.id) }}
                            >
                              {isSelected && <Check size={12} className="shrink-0" />}
                              <span className="truncate">{f.name}</span>
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Row 3: font weight + line spacing */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                      {t('p5h_font_weight', 'سُمك الخط')}
                    </span>
                    <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl h-10 items-center">
                      {([
                        { key: 'normal', label: t('weight_normal', 'عادي') },
                        { key: 'semibold', label: t('weight_medium', 'متوسط') },
                        { key: 'bold', label: t('weight_bold', 'عريض') },
                        { key: 'extrabold', label: t('weight_featured', 'مميّز') }
                      ] as const).map((w) => {
                        const isSelected = fontWeight === w.key;
                        return (
                          <button
                            key={w.key}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => handleUpdateFontWeight(w.key)}
                            className={cn(
                              "h-full min-w-0 px-0.5 rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center justify-center",
                              isSelected
                                ? "bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-xs"
                                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                            )}
                          >
                            <span className="truncate">{w.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <AlignJustify size={12} className="opacity-75" />
                      <span>{t('p5h_line_spacing', 'تباعد الأسطر')}</span>
                    </span>
                    <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl h-10 items-center">
                      {([
                        { key: 'tight', label: t('p5h_spacing_compact', 'مضغوط') },
                        { key: 'normal', label: t('p5h_spacing_balanced', 'متوازن') },
                        { key: 'relaxed', label: t('spacing_relaxed', 'مريح') },
                        { key: 'loose', label: t('spacing_loose', 'واسع') }
                      ] as const).map((opt) => {
                        const isSelected = lineSpacing === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => handleUpdateLineSpacing(opt.key)}
                            className={cn(
                              "h-full min-w-0 px-0.5 rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center justify-center",
                              isSelected
                                ? "bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-xs"
                                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                            )}
                          >
                            <span className="truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Row 4: hadith benefits + pin cards */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={showExplanation}
                    onClick={() => {
                      triggerHaptic('light');
                      handleToggleExplanation();
                    }}
                    className={cn(
                      "min-h-[44px] px-2.5 py-2 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2",
                      showExplanation
                        ? "bg-amber-50/80 dark:bg-amber-950/25 border-amber-300/70 dark:border-amber-700/50 text-slate-900 dark:text-slate-100"
                        : "bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/70 text-slate-600 dark:text-slate-400"
                    )}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      {showExplanation ? <Eye size={14} className="text-amber-600 dark:text-amber-400 shrink-0" /> : <EyeOff size={14} className="shrink-0 opacity-70" />}
                      <span className="text-[11px] sm:text-xs font-black truncate">{t('p5h_benefits', 'فوائد الحديث')}</span>
                    </span>
                    <span
                      className={cn(
                        "w-8 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0",
                        showExplanation ? "bg-amber-500 justify-end" : "bg-slate-300 dark:bg-slate-600 justify-start"
                      )}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                    </span>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={snapScrolling}
                    onClick={() => {
                      triggerHaptic('light');
                      setSnapScrolling(prev => {
                        const next = !prev;
                        safeLocalStorageSetItem('hadith-snap-scroll', String(next));
                        return next;
                      });
                    }}
                    className={cn(
                      "min-h-[44px] px-2.5 py-2 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2",
                      snapScrolling
                        ? "bg-emerald-50/80 dark:bg-emerald-950/25 border-emerald-300/70 dark:border-emerald-700/50 text-slate-900 dark:text-slate-100"
                        : "bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/70 text-slate-600 dark:text-slate-400"
                    )}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Magnet size={14} className={cn("shrink-0", snapScrolling ? "text-emerald-600 dark:text-emerald-400" : "opacity-70")} />
                      <span className="text-[11px] sm:text-xs font-black truncate">{t('p5h_snap_cards', 'تثبيت البطاقات')}</span>
                    </span>
                    <span
                      className={cn(
                        "w-8 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0",
                        snapScrolling ? "bg-emerald-500 justify-end" : "bg-slate-300 dark:bg-slate-600 justify-start"
                      )}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                    </span>
                  </button>
                </div>

                {/* Row 5: halo colour */}
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                    {t('p5h_halo_color', 'لون الهالة')}
                  </span>
                  <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar py-1 px-1">
                    {Object.entries(themeStyles).map(([key, themeSettings]) => {
                      const isSelected = activeThemeKey === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleUpdateTheme(key)}
                          aria-pressed={isSelected}
                          className={cn(
                            "w-7 h-7 rounded-full cursor-pointer transition-transform duration-150 outline-none flex items-center justify-center shrink-0 active:scale-95",
                            themeSettings.bg,
                            isSelected
                              ? "ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-105"
                              : "opacity-70 hover:opacity-100 hover:scale-105"
                          )}
                          aria-label={key}
                          title={key}
                        >
                          {isSelected && <Check size={13} className="text-white drop-shadow-sm" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.section>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};
