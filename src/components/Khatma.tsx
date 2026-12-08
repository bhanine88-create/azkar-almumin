import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Edit3,
  History,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, increment, serverTimestamp, updateDoc } from 'firebase/firestore';
import { BackButton } from './ui/BackButton';
import { cn, getLocaleCode } from '../lib/utils';
import { useAppContext } from '../AppContext';
import { useTranslation } from '../i18n';
import { useSmartNavigation } from '../lib/navigation';
import { auth, db } from '../firebase';
import { useAppStability } from '../services/stabilityManager';
import { useAndroidBackClose } from '../hooks/useAndroidBackClose';
import { useQuranSettings } from '../context/QuranSettingsContext';
import { getNativeMushafState, openNativeMushaf, opensInNativeMushaf } from '../services/mushafNative';
import { KHATMA_MUSHAF_NOTE, trackNativeKhatmaSession } from '../services/khatmaMushafBridge';
import { safeLocalStorageSetItem } from '../utils/storage';
import {
  clampQuranPage,
  getHizbForPage,
  getJuzForPage,
  getSurahForPage,
  JUZ_META,
  SURAH_META,
  TOTAL_QURAN_PAGES,
} from '../data/quranMetadata';
import {
  computeKhatmaAnalytics,
  findNextUnreadPage,
  getLastReadSnapshot,
  KHATMA_UPDATED_EVENT,
  KhatmaCategory,
  KhatmaGoalMode,
  KhatmaPlan,
  KhatmaStore,
  LAST_READ_STORAGE_KEY,
  loadKhatmaStore,
  normalizeKhatmaPlan,
  recordPagesCompletedOnPlan,
  saveKhatmaStore,
  toggleJuzOnPlan,
} from '../services/khatmaService';

type WorkspaceTab = 'overview' | 'juz_map' | 'history';
type StartAnchorType = 'beginning' | 'last_read' | 'juz' | 'surah';

// History notes are stored in Arabic (saved data depends on these exact
// values); the history list translates them at display time (displayNote).
const KHATMA_NOTES = {
  dailyWird: 'إتمام الورد اليومي',
  onePage: 'قراءة صفحة واحدة',
  quarterHizb: 'قراءة ربع حزب',
  fullHizb: 'قراءة حزب كامل',
  fullJuz: 'قراءة جزء كامل',
} as const;
const KHATMA_NOTE_N_PAGES = /^قراءة (\d+) صفحات$/;
const KHATMA_NOTE_JUZ_PREFIX = 'إتمام ';

const KHATMA_DUA_PARAGRAPHS = [
  'اللَّهُمَّ ارْحَمْنِي بِالْقُرْآنِ وَاجْعَلْهُ لِي إِمَامًا وَنُورًا وَهُدًى وَرَحْمَةً، اللَّهُمَّ ذَكِّرْنِي مِنْهُ مَا نَسِيتُ وَعَلِّمْنِي مِنْهُ مَا جَهِلْتُ وَارْزُقْنِي تِلَاوَتَهُ آنَاءَ اللَّيْلِ وَأَطْرَافَ النَّهَارِ وَاجْعَلْهُ لِي حُجَّةً يَا رَبَّ الْعَالَمِينَ.',
  'اللَّهُمَّ أَصْلِحْ لِي دِينِي الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي، وَأَصْلِحْ لِي آخِرَتِي الَّتِي فِيهَا مَعَادِي، وَاجْعَلِ الْحَيَاةَ زِيَادَةً لِي فِي كُلِّ خَيْرٍ، وَاجْعَلِ الْمَوْتَ رَاحَةً لِي مِنْ كُلِّ شَرٍّ.',
  'اللَّهُمَّ اجْعَلْ خَيْرَ عُمْرِي آخِرَهُ، وَخَيْرَ عَمَلِي خَوَاتِمَهُ، وَخَيْرَ أَيَّامِي يَوْمَ أَلْقَاكَ فِيهِ. اللَّهُمَّ إِنِّي أَسْأَلُكَ عِيشَةً هَنِيَّةً وَمِيتَةً سَوِيَّةً وَمَرَدًّا غَيْرَ مُخْزٍ وَلَا فَاضِحٍ.',
  'اللَّهُمَّ اقْسِمْ لَنَا مِنْ خَشْيَتِكَ مَا تَحُولُ بِهِ بَيْنَنَا وَبَيْنَ مَعْصِيَتِكَ، وَمِنْ طَاعَتِكَ مَا تُبَلِّغُنَا بِهِ جَنَّتَكَ، وَمِنَ الْيَقِينِ مَا تُهَوِّنُ بِهِ عَلَيْنَا مَصَائِبَ الدُّنْيَا، وَمَتِّعْنَا بِأَسْمَاعِنَا وَأَبْصَارِنَا وَقُوَّتِنَا مَا أَحْيَيْتَنَا.',
  'اللَّهُمَّ لَا تَدَعْ لَنَا ذَنْبًا إِلَّا غَفَرْتَهُ، وَلَا هَمًّا إِلَّا فَرَّجْتَهُ، وَلَا دَيْنًا إِلَّا قَضَيْتَهُ، وَلَا حَاجَةً مِنْ حَوَائِجِ الدُّنْيَا وَالْآخِرَةِ إِلَّا قَضَيْتَهَا يَا أَرْحَمَ الرَّاحِمِينَ. رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ، وَصَلَّى اللَّهُ عَلَى نَبِيِّنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ.',
];

function khatmaDateLocaleOptions(lang: string): Intl.DateTimeFormatOptions {
  return {
    calendar: 'gregory',
    ...(lang === 'ar' || lang === 'ur' ? { numberingSystem: 'latn' } : {}),
  };
}

function formatArabicDate(date: Date, lang: string = 'ar'): string {
  try {
    return new Intl.DateTimeFormat(getLocaleCode(lang), {
      ...khatmaDateLocaleOptions(lang),
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

function formatArabicShortDay(isoOrDateKey: string, lang: string = 'ar'): string {
  try {
    const parsed = new Date(isoOrDateKey.includes('T') ? isoOrDateKey : `${isoOrDateKey}T12:00:00`);
    if (isNaN(parsed.getTime())) return isoOrDateKey;
    return new Intl.DateTimeFormat(getLocaleCode(lang), {
      ...khatmaDateLocaleOptions(lang),
      day: 'numeric',
      month: 'short',
    }).format(parsed);
  } catch {
    return isoOrDateKey;
  }
}

export const Khatma: React.FC = () => {
  useAppStability({
    componentName: 'Khatma',
    autoRecycleOnUnmount: true,
  });

  const { navigate } = useSmartNavigation();
  const { settings, progress, addQuranLog, addPoints, updateLastRead } = useAppContext();
  const { t, isRtl } = useTranslation(settings.appLanguage);
  const { mushafEdition } = useQuranSettings();
  const lang = settings.appLanguage;

  const surahLabel = (surah: { number: number; name: string }) =>
    t(`ui_surah_${surah.number}`, surah.name);
  const surahLabelByName = (name: string) => {
    const meta = SURAH_META.find((s) => s.name === name);
    return meta ? surahLabel(meta) : name;
  };
  // Arabic keeps the traditional juz names (e.g. «الجزء الأول · الم»); other languages get "Juz N".
  const juzLabel = (n: number) =>
    lang === 'ar' ? JUZ_META.find((j) => j.number === n)?.name || t('p6m_juz_n', 'الجزء {{n}}', { n }) : t('p6m_juz_n', 'الجزء {{n}}', { n });
  const hizbLabel = (n: number) => t('p6m_hizb_n', 'الحزب {{n}}', { n });
  const categoryLabel = (category: KhatmaCategory) =>
    category === 'review'
      ? t('p6m_category_review', 'ختمة مراجعة')
      : category === 'tadabbur'
        ? t('p6m_category_tadabbur', 'ختمة تدبّر')
        : t('p6m_category_reading', 'ختمة تلاوة');

  const durationPresets = [
    { days: 7, label: t('p6m_days_n_few', '{{n}} أيام', { n: 7 }), hint: t('p6m_hint_intensive', 'مكثفة') },
    { days: 15, label: t('p6m_days_n_many', '{{n}} يوماً', { n: 15 }), hint: t('p6m_hint_two_juz_daily', 'جزءان يومياً') },
    { days: 30, label: t('p6m_days_n_many', '{{n}} يوماً', { n: 30 }), hint: t('p6m_hint_one_juz_daily', 'جزء يومياً') },
    { days: 60, label: t('p6m_days_n_many', '{{n}} يوماً', { n: 60 }), hint: t('p6m_hint_hizb_daily', 'حزب يومياً') },
    { days: 180, label: t('p6m_months_n', '{{n}} أشهر', { n: 6 }), hint: t('p6m_hint_n_pages_daily', '{{n}} صفحات يومياً', { n: 3 }) },
    { days: 365, label: t('p6m_full_year', 'سنة كاملة'), hint: t('p6m_hint_two_pages_daily', 'صفحتان يومياً') },
  ];

  const dailyAmountPresets = [
    { pages: 5, label: t('p6m_pages_n_few', '{{n}} صفحات', { n: 5 }), hint: t('p6m_hint_page_after_each_prayer', 'صفحة بعد كل صلاة') },
    { pages: 10, label: t('p6m_pages_n_few', '{{n}} صفحات', { n: 10 }), hint: t('p6m_hint_one_hizb_daily', 'حزب واحد يومياً') },
    { pages: 20, label: t('p6m_pages_n', '{{n}} صفحة', { n: 20 }), hint: t('p6m_hint_full_juz_daily', 'جزء كامل يومياً') },
    { pages: 40, label: t('p6m_pages_n', '{{n}} صفحة', { n: 40 }), hint: t('p6m_hint_two_juz_daily', 'جزءان يومياً') },
  ];

  const displayNote = (note?: string): string => {
    if (!note) return t('p6m_note_default_session', 'جلسة تلاوة');
    if (note === KHATMA_NOTES.dailyWird) return t('p6m_note_daily_wird', 'إتمام الورد اليومي');
    if (note === KHATMA_NOTES.onePage) return t('p6m_note_one_page', 'قراءة صفحة واحدة');
    if (note === KHATMA_NOTES.quarterHizb) return t('p6m_note_quarter_hizb', 'قراءة ربع حزب');
    if (note === KHATMA_NOTES.fullHizb) return t('p6m_note_full_hizb', 'قراءة حزب كامل');
    if (note === KHATMA_NOTES.fullJuz) return t('p6m_note_full_juz', 'قراءة جزء كامل');
    if (note === KHATMA_MUSHAF_NOTE) return t('p6m_note_mushaf_reading', 'قراءة من المصحف');
    const nPages = KHATMA_NOTE_N_PAGES.exec(note);
    if (nPages) return t('p6m_note_n_pages', 'قراءة {{n}} صفحات', { n: Number(nPages[1]) });
    if (note.startsWith(KHATMA_NOTE_JUZ_PREFIX)) {
      const juzName = note.slice(KHATMA_NOTE_JUZ_PREFIX.length);
      const juz = JUZ_META.find((j) => j.name === juzName);
      if (juz) return t('p6m_note_juz_completed', 'إتمام {{juz}}', { juz: juzLabel(juz.number) });
    }
    return note;
  };

  const [store, setStore] = useState<KhatmaStore>(() => loadKhatmaStore());
  const [lastReadSnap, setLastReadSnap] = useState(() => getLastReadSnapshot());
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showDuaModal, setShowDuaModal] = useState(false);

  // Quick Jump state (Page / Surah / Juz)
  const [jumpType, setJumpType] = useState<'page' | 'surah' | 'juz'>('page');
  const [jumpPageInput, setJumpPageInput] = useState<string>('1');
  const [jumpSurahInput, setJumpSurahInput] = useState<number>(1);
  const [jumpJuzInput, setJumpJuzInput] = useState<number>(1);
  const [markPriorOnJump, setMarkPriorOnJump] = useState<boolean>(true);

  // Create / Edit modal state
  const [showPlanModal, setShowPlanModal] = useState(false);
  // Android Back closes the khatma's own overlays instead of leaving the page.
  useAndroidBackClose(showPlanModal, () => setShowPlanModal(false));
  useAndroidBackClose(showDuaModal && !showPlanModal, () => setShowDuaModal(false));
  useAndroidBackClose(!!confirmDeleteId && !showPlanModal && !showDuaModal, () => setConfirmDeleteId(null));
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [formName, setFormName] = useState(() => t('p6m_default_form_name', 'ختمة التلاوة المباركة'));
  const [formCategory, setFormCategory] = useState<KhatmaCategory>('reading');
  const [formMode, setFormMode] = useState<KhatmaGoalMode>('duration');
  const [formDays, setFormDays] = useState<number>(30);
  const [formDailyPages, setFormDailyPages] = useState<number>(20);
  const [formAutoSync, setFormAutoSync] = useState<boolean>(true);
  const [formStartAnchor, setFormStartAnchor] = useState<StartAnchorType>('beginning');
  const [formStartJuz, setFormStartJuz] = useState<number>(1);
  const [formStartSurah, setFormStartSurah] = useState<number>(1);

  const showToast = useCallback((msg: string) => {
    setFeedbackMsg(msg);
  }, []);

  useEffect(() => {
    if (!feedbackMsg) return;
    const timer = window.setTimeout(() => setFeedbackMsg(null), 3500);
    return () => window.clearTimeout(timer);
  }, [feedbackMsg]);

  // Reload whenever returning from SurahDetail, window focus, or KHATMA_UPDATED_EVENT
  const [nativeLastPage, setNativeLastPage] = useState(0);
  const refreshFromStorage = useCallback(() => {
    const fresh = loadKhatmaStore();
    setStore(fresh);
    setLastReadSnap(getLastReadSnapshot());
    getNativeMushafState().then((state) => {
      if (state && state.lastPage > 0) setNativeLastPage(state.lastPage);
    });
  }, []);

  useEffect(() => {
    refreshFromStorage();

    const onKhatmaEvent = (e: Event) => {
      const detail = (e as CustomEvent<KhatmaStore>).detail;
      if (detail && Array.isArray(detail.plans)) {
        setStore(detail);
      } else {
        refreshFromStorage();
      }
      setLastReadSnap(getLastReadSnapshot());
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshFromStorage();
      }
    };

    window.addEventListener(KHATMA_UPDATED_EVENT, onKhatmaEvent);
    window.addEventListener('focus', refreshFromStorage);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener(KHATMA_UPDATED_EVENT, onKhatmaEvent);
      window.removeEventListener('focus', refreshFromStorage);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refreshFromStorage]);

  const activePlan: KhatmaPlan | null = useMemo(() => {
    if (store.plans.length === 0) return null;
    return store.plans.find((p) => p.id === store.activePlanId) || store.plans[0];
  }, [store]);

  const analytics = useMemo(() => {
    if (!activePlan) return null;
    return computeKhatmaAnalytics(activePlan);
  }, [activePlan]);

  // Sync quick jump input defaults to current page
  useEffect(() => {
    if (activePlan) {
      setJumpPageInput(String(activePlan.currentPage));
      const surah = getSurahForPage(activePlan.currentPage);
      const juz = getJuzForPage(activePlan.currentPage);
      setJumpSurahInput(surah.number);
      setJumpJuzInput(juz.number);
    }
  }, [activePlan?.id, activePlan?.currentPage]);

  // Combined Mushaf last-read pointer (local snapshot or AppContext progress)
  const mushafLastRead = useMemo(() => {
    // Android reads Hafs in the native mushaf, which keeps its own last page.
    if (nativeLastPage > 0 && opensInNativeMushaf(mushafEdition)) {
      const page = clampQuranPage(nativeLastPage);
      const surah = getSurahForPage(page);
      return { page, surahNumber: surah.number, surahName: surah.name, timestamp: Date.now() };
    }
    const snapPage = lastReadSnap?.pageNumber;
    const ctxPage = progress.quranProgress?.lastRead?.page;
    if (snapPage) {
      const surah = getSurahForPage(snapPage);
      return {
        page: snapPage,
        surahNumber: lastReadSnap.surahNumber || surah.number,
        surahName: lastReadSnap.surahName || surah.name,
        timestamp: lastReadSnap.timestamp,
      };
    }
    if (ctxPage) {
      const clamped = clampQuranPage(ctxPage);
      const surah = getSurahForPage(clamped);
      return {
        page: clamped,
        surahNumber: progress.quranProgress?.lastRead?.surahNumber || surah.number,
        surahName: progress.quranProgress?.lastRead?.surah || surah.name,
        timestamp: Date.now(),
      };
    }
    return null;
  }, [lastReadSnap, progress.quranProgress?.lastRead, nativeLastPage, mushafEdition]);

  const notifyGlobalKhatmaCompleted = useCallback(() => {
    if (auth.currentUser) {
      updateDoc(doc(db, 'stats', 'global'), {
        totalKhatmas: increment(1),
        lastUpdated: serverTimestamp(),
      }).catch(() => {});
    }
  }, []);

  const syncLastReadPointers = useCallback(
    (page: number) => {
      const clamped = clampQuranPage(page);
      const surah = getSurahForPage(clamped);
      const payload = {
        surahNumber: surah.number,
        surahName: surah.name,
        pageNumber: clamped,
        ayahNumber: 1,
        timestamp: Date.now(),
      };
      safeLocalStorageSetItem(LAST_READ_STORAGE_KEY, JSON.stringify(payload));
      setLastReadSnap(payload);
      updateLastRead({
        surah: surah.name,
        surahNumber: surah.number,
        aya: 1,
        page: clamped,
      });
    },
    [updateLastRead]
  );

  const openCreateModal = useCallback(() => {
    setEditingPlanId(null);
    setFormName(t('p6m_default_plan_name', 'ختمة {{n}}', { n: store.plans.length + 1 }));
    setFormCategory('reading');
    setFormMode('duration');
    setFormDays(30);
    setFormDailyPages(20);
    setFormAutoSync(true);
    setFormStartAnchor(mushafLastRead && mushafLastRead.page > 1 ? 'last_read' : 'beginning');
    setFormStartJuz(1);
    setFormStartSurah(1);
    setShowPlanModal(true);
  }, [mushafLastRead, store.plans.length, t]);

  const openEditModal = useCallback((plan: KhatmaPlan) => {
    setEditingPlanId(plan.id);
    setFormName(plan.name);
    setFormCategory(plan.category);
    setFormMode(plan.mode);
    setFormDays(plan.days);
    setFormDailyPages(plan.dailyPagesTarget);
    setFormAutoSync(plan.autoSyncMushaf);
    setShowPlanModal(true);
  }, []);

  const resolveModalStartPage = (): number => {
    if (formStartAnchor === 'last_read' && mushafLastRead) {
      return clampQuranPage(mushafLastRead.page);
    }
    if (formStartAnchor === 'juz') {
      const juz = JUZ_META.find((j) => j.number === formStartJuz);
      return juz ? juz.startPage : 1;
    }
    if (formStartAnchor === 'surah') {
      const surah = SURAH_META.find((s) => s.number === formStartSurah);
      return surah ? surah.startPage : 1;
    }
    return 1;
  };

  const handleSavePlanModal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = formName.trim() || t('p6m_fallback_plan_name', 'ختمة القرآن الكريم');

    if (editingPlanId) {
      const updatedPlans = store.plans.map((p) => {
        if (p.id !== editingPlanId) return p;
        const remaining = Math.max(1, TOTAL_QURAN_PAGES - p.completedPages.length);
        const days =
          formMode === 'daily_amount'
            ? Math.max(1, Math.ceil(remaining / Math.max(1, formDailyPages)))
            : Math.max(1, formDays);
        const dailyPagesTarget =
          formMode === 'daily_amount'
            ? Math.max(1, formDailyPages)
            : Math.max(1, Math.ceil(remaining / Math.max(1, formDays)));
        return normalizeKhatmaPlan({
          ...p,
          name: trimmedName,
          category: formCategory,
          mode: formMode,
          days,
          dailyPagesTarget,
          autoSyncMushaf: formAutoSync,
        });
      });
      const nextStore = { ...store, plans: updatedPlans };
      saveKhatmaStore(nextStore);
      setStore(nextStore);
      setShowPlanModal(false);
      showToast(t('p6m_toast_plan_updated', 'تم تحديث إعدادات الختمة بنجاح'));
      return;
    }

    const startPage = resolveModalStartPage();
    const initialCompleted: number[] = [];
    for (let p = 1; p < startPage; p++) {
      initialCompleted.push(p);
    }
    const remaining = Math.max(1, TOTAL_QURAN_PAGES - initialCompleted.length);
    const computedDays =
      formMode === 'daily_amount'
        ? Math.max(1, Math.ceil(remaining / Math.max(1, formDailyPages)))
        : Math.max(1, formDays);
    const computedDaily =
      formMode === 'daily_amount'
        ? Math.max(1, formDailyPages)
        : Math.max(1, Math.ceil(remaining / Math.max(1, formDays)));

    const newPlan = normalizeKhatmaPlan({
      id: Date.now().toString(),
      name: trimmedName,
      category: formCategory,
      mode: formMode,
      days: computedDays,
      dailyPagesTarget: computedDaily,
      startDate: new Date().toISOString(),
      startPage,
      currentPage: startPage,
      totalPages: TOTAL_QURAN_PAGES,
      completedPages: initialCompleted,
      autoSyncMushaf: formAutoSync,
      isCompleted: false,
      history: [],
    });

    const nextStore: KhatmaStore = {
      ...store,
      activePlanId: newPlan.id,
      plans: [newPlan, ...store.plans],
    };
    saveKhatmaStore(nextStore);
    setStore(nextStore);
    setShowPlanModal(false);
    showToast(t('p6m_toast_plan_created', 'تم إنشاء "{{name}}" بنجاح', { name: trimmedName }));
  };

  const handleSelectPlan = (planId: string) => {
    const nextStore = { ...store, activePlanId: planId };
    saveKhatmaStore(nextStore);
    setStore(nextStore);
    setConfirmDeleteId(null);
  };

  const handleDeletePlan = (planId: string) => {
    const remaining = store.plans.filter((p) => p.id !== planId);
    const nextActive =
      store.activePlanId === planId ? remaining[0]?.id || null : store.activePlanId;
    const nextStore: KhatmaStore = {
      ...store,
      activePlanId: nextActive,
      plans: remaining,
    };
    saveKhatmaStore(nextStore);
    setStore(nextStore);
    setConfirmDeleteId(null);
    showToast(t('p6m_toast_plan_deleted', 'تم حذف الختمة'));
  };

  const handleOpenMushaf = (page: number, targetEnd?: number) => {
    if (!activePlan) return;
    const safePage = clampQuranPage(page);
    // Android (Hafs): straight into the native mushaf; the pages read there are
    // recorded on this plan when the reader closes (khatmaMushafBridge).
    if (opensInNativeMushaf(mushafEdition)) {
      trackNativeKhatmaSession(activePlan.id, safePage).finally(() => {
        openNativeMushaf(safePage, t, settings.appLanguage, isRtl).catch(() => {});
      });
      return;
    }
    const surah = getSurahForPage(safePage);
    const endParam = targetEnd ? `&targetEnd=${clampQuranPage(targetEnd)}` : '';
    navigate(`/quran/${surah.number}?page=${safePage}&khatma=${activePlan.id}${endParam}`);
  };

  const handleRecordRange = (fromPage: number, toPage: number, note: string) => {
    if (!activePlan) return;
    const start = clampQuranPage(Math.min(fromPage, toPage));
    const end = clampQuranPage(Math.max(fromPage, toPage));
    const result = recordPagesCompletedOnPlan(activePlan.id, start, end, note);
    setStore(result.store);

    if (result.updatedPlan) {
      syncLastReadPointers(result.updatedPlan.currentPage);
    }

    const pagesLogged = result.newlyAddedCount > 0 ? result.newlyAddedCount : end - start + 1;
    const startSurah = getSurahForPage(start);
    addQuranLog({
      amount: pagesLogged,
      unit: 'page',
      surah: startSurah.name,
    });

    if (result.justCompleted) {
      notifyGlobalKhatmaCompleted();
      addPoints(150);
      setShowDuaModal(true);
      showToast(t('p6m_toast_khatma_completed', 'ما شاء الله! أتممت ختمة القرآن الكريم بنجاح'));
    } else {
      showToast(t('p6m_pages_logged', 'تم تسجيل {{n}} صفحة في ختمتك', { n: pagesLogged }));
    }
  };

  const handleCompleteDailyWird = () => {
    if (!activePlan || !analytics || activePlan.isCompleted) return;
    handleRecordRange(
      analytics.wirdStartPage,
      analytics.wirdEndPage,
      KHATMA_NOTES.dailyWird
    );
  };

  const handleStepPages = (delta: number) => {
    if (!activePlan) return;
    if (delta > 0) {
      const start = activePlan.currentPage;
      const end = clampQuranPage(start + delta - 1);
      const note =
        delta === 1
          ? KHATMA_NOTES.onePage
          : delta === 3
            ? KHATMA_NOTES.quarterHizb
            : delta === 10
              ? KHATMA_NOTES.fullHizb
              : delta === 20
                ? KHATMA_NOTES.fullJuz
                : `قراءة ${delta} صفحات`;
      handleRecordRange(start, end, note);
    } else {
      // Undo last page(s) safely
      const current = activePlan.currentPage;
      const targetPage = clampQuranPage(current + delta);
      const filteredPages = activePlan.completedPages.filter((p) => p < targetPage);
      const nextPlans = store.plans.map((p) =>
        p.id === activePlan.id
          ? {
              ...p,
              currentPage: targetPage,
              completedPages: filteredPages,
              isCompleted: false,
            }
          : p
      );
      const nextStore = { ...store, plans: nextPlans };
      saveKhatmaStore(nextStore);
      setStore(nextStore);
      syncLastReadPointers(targetPage);
      showToast(t('p6m_toast_undo_to_page', 'تم التراجع إلى صفحة {{page}}', { page: targetPage }));
    }
  };

  const handleJumpUpdate = () => {
    if (!activePlan) return;
    let targetPage = 1;
    if (jumpType === 'page') {
      targetPage = clampQuranPage(Number(jumpPageInput) || 1);
    } else if (jumpType === 'surah') {
      const surah = SURAH_META.find((s) => s.number === jumpSurahInput);
      targetPage = surah ? surah.startPage : 1;
    } else {
      const juz = JUZ_META.find((j) => j.number === jumpJuzInput);
      targetPage = juz ? juz.startPage : 1;
    }

    if (markPriorOnJump && targetPage > 1) {
      // Mark pages 1..(targetPage - 1) as read and set cursor to targetPage cleanly
      const pageSet = new Set<number>(activePlan.completedPages);
      for (let p = 1; p < targetPage; p++) {
        pageSet.add(p);
      }
      const completedPages = Array.from(pageSet).sort((a, b) => a - b);
      const nextPlans = store.plans.map((p) =>
        p.id === activePlan.id
          ? {
              ...p,
              currentPage: targetPage,
              completedPages,
              lastReadAt: new Date().toISOString(),
            }
          : p
      );
      const nextStore = { ...store, plans: nextPlans };
      saveKhatmaStore(nextStore);
      setStore(nextStore);
    } else {
      const nextPlans = store.plans.map((p) =>
        p.id === activePlan.id
          ? {
              ...p,
              currentPage: targetPage,
              lastReadAt: new Date().toISOString(),
            }
          : p
      );
      const nextStore = { ...store, plans: nextPlans };
      saveKhatmaStore(nextStore);
      setStore(nextStore);
    }
    syncLastReadPointers(targetPage);
    const surahName = surahLabel(getSurahForPage(targetPage));
    showToast(
      t('p6m_toast_position_set', 'تم تثبيت موضع الختمة عند صفحة {{page}} ({{surah}})', { page: targetPage, surah: surahName })
    );
  };

  const handleToggleJuz = (juzNumber: number) => {
    if (!activePlan) return;
    const wasCompleted = activePlan.isCompleted;
    const nextStore = toggleJuzOnPlan(activePlan.id, juzNumber);
    setStore(nextStore);
    const updatedPlan = nextStore.plans.find((p) => p.id === activePlan.id);
    if (updatedPlan) {
      syncLastReadPointers(updatedPlan.currentPage);
      if (updatedPlan.isCompleted && !wasCompleted) {
        notifyGlobalKhatmaCompleted();
        addPoints(150);
        setShowDuaModal(true);
      }
    }
  };

  const handleSmartReschedule = () => {
    if (!activePlan || !analytics) return;
    const remaining = analytics.remainingPages;
    if (remaining <= 0) return;

    const remainingDays = Math.max(1, analytics.remainingDays);
    const newDaily = Math.max(1, Math.ceil(remaining / remainingDays));
    const nextPlans = store.plans.map((p) => {
      if (p.id !== activePlan.id) return p;
      return {
        ...p,
        dailyPagesTarget: newDaily,
        currentPage: findNextUnreadPage(p.completedPages, p.currentPage),
      };
    });
    const nextStore = { ...store, plans: nextPlans };
    saveKhatmaStore(nextStore);
    setStore(nextStore);
    showToast(
      t('p6m_toast_rescheduled', 'تمت إعادة جدولة المتبقي: {{daily}} صفحة/يوم على {{days}} يوم', { daily: newDaily, days: remainingDays })
    );
  };

  const handleApplyMushafPosition = () => {
    if (!activePlan || !mushafLastRead) return;
    const pageSet = new Set<number>(activePlan.completedPages);
    for (let p = 1; p < mushafLastRead.page; p++) {
      pageSet.add(p);
    }
    pageSet.add(mushafLastRead.page);
    const completedPages = Array.from(pageSet).sort((a, b) => a - b);
    const isNowComplete = completedPages.length >= TOTAL_QURAN_PAGES;
    const nextPlans = store.plans.map((p) =>
      p.id === activePlan.id
        ? {
            ...p,
            currentPage: mushafLastRead.page,
            completedPages,
            isCompleted: isNowComplete,
            lastReadAt: new Date().toISOString(),
          }
        : p
    );
    const nextStore = { ...store, plans: nextPlans };
    saveKhatmaStore(nextStore);
    setStore(nextStore);
    showToast(t('p6m_toast_mushaf_synced', 'تمت مزامنة موضع المصحف (صفحة {{page}})', { page: mushafLastRead.page }));
  };

  const handleRestartCompletedPlan = () => {
    if (!activePlan) return;
    const nextPlans = store.plans.map((p) =>
      p.id === activePlan.id
        ? normalizeKhatmaPlan({
            ...p,
            startDate: new Date().toISOString(),
            startPage: 1,
            currentPage: 1,
            completedPages: [],
            isCompleted: false,
            completedAt: undefined,
            history: [],
          })
        : p
    );
    const nextStore = { ...store, plans: nextPlans };
    saveKhatmaStore(nextStore);
    setStore(nextStore);
    syncLastReadPointers(1);
    showToast(t('p6m_toast_new_cycle', 'بدأت دورة ختمة جديدة من الصفحة {{n}}، بارك الله فيك', { n: 1 }));
  };

  const modalPreviewDaily = useMemo(() => {
    const startPage = editingPlanId ? 1 : resolveModalStartPage();
    const remaining = Math.max(1, TOTAL_QURAN_PAGES - Math.max(0, startPage - 1));
    if (formMode === 'duration') {
      const days = Math.max(1, formDays);
      const daily = Math.max(1, Math.ceil(remaining / days));
      return { days, daily, finishDate: new Date(Date.now() + (days - 1) * 86400000) };
    }
    const daily = Math.max(1, formDailyPages);
    const days = Math.max(1, Math.ceil(remaining / daily));
    return { days, daily, finishDate: new Date(Date.now() + (days - 1) * 86400000) };
  }, [
    editingPlanId,
    formDays,
    formDailyPages,
    formMode,
    formStartAnchor,
    formStartJuz,
    formStartSurah,
    mushafLastRead,
  ]);

  // SVG progress circle metrics
  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = analytics
    ? ringCircumference - (analytics.progressPercent / 100) * ringCircumference
    : ringCircumference;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-10"
    >
      {/* Sticky Compact Header */}
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BackButton forceFallback={true} />
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white truncate">
                {t('khatma', 'ختمة القرآن الكريم')}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {t('p6m_header_subtitle', 'تخطيط الورد اليومي · حفظ تلقائي مع المصحف')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowDuaModal(true)}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors hidden sm:inline-flex items-center gap-1.5"
            >
              <Sparkles size={15} className="text-amber-600 dark:text-amber-400" />
              <span>{t('p6m_khatm_dua_short', 'دعاء الختم')}</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Plus size={17} />
              <span>{t('p6m_new_khatma', 'ختمة جديدة')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Feedback Banner */}
        <AnimatePresence>
          {feedbackMsg && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="px-4 py-3 rounded-xl bg-emerald-900 text-white text-xs sm:text-sm font-bold flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-emerald-300 shrink-0" />
                <span>{feedbackMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackMsg(null)}
                className="p-1 text-emerald-200 hover:text-white"
                aria-label={t('p6m_close_notification', 'إغلاق الإشعار')}
              >
                <X size={16} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty State */}
        {!activePlan || !analytics ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 text-center max-w-xl mx-auto space-y-5">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
              <BookOpen size={30} />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                {t('p6m_empty_title', 'ابدأ ختمتك الذكية للقرآن الكريم')}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {t('p6m_empty_desc', 'حدّد مدة الختمة أو مقدار وردك اليومي، وسيتم حفظ صفحاتك وموضع قراءتك تلقائياً مع كل تصفح للمصحف دون فقدان أي صفحة.')}
              </p>
            </div>

            {mushafLastRead && (
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {t('p6m_empty_last_position', 'آخر موضع لك في المصحف: صفحة {{page}} · سورة {{surah}}', {
                  page: mushafLastRead.page,
                  surah: surahLabel({ number: mushafLastRead.surahNumber, name: mushafLastRead.surahName }),
                })}
              </p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              {[
                { days: 30, label: t('p6m_preset_monthly', 'ختمة شهرية'), sub: t('p6m_pages_per_day_n', '{{n}} صفحة/يوم', { n: 20 }) },
                { days: 60, label: t('p6m_preset_two_months', 'ختمة شهرين'), sub: t('p6m_pages_per_day_n_few', '{{n}} صفحات/يوم', { n: 10 }) },
                { days: 15, label: t('p6m_preset_half_month', 'نصف شهرية'), sub: t('p6m_two_juz_per_day', 'جزءان/يوم') },
                { days: 7, label: t('p6m_preset_weekly', 'ختمة أسبوعية'), sub: t('p6m_pages_per_day_n', '{{n}} صفحة/يوم', { n: 87 }) },
              ].map((preset) => (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() => {
                    setEditingPlanId(null);
                    setFormName(preset.label);
                    setFormCategory('reading');
                    setFormMode('duration');
                    setFormDays(preset.days);
                    setFormDailyPages(Math.ceil(TOTAL_QURAN_PAGES / preset.days));
                    setFormAutoSync(true);
                    setFormStartAnchor(
                      mushafLastRead && mushafLastRead.page > 1 ? 'last_read' : 'beginning'
                    );
                    setShowPlanModal(true);
                  }}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 bg-slate-50 dark:bg-slate-800/50 text-start transition-colors min-h-[68px]"
                >
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {preset.label}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {preset.sub}
                  </div>
                </button>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={openCreateModal}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm inline-flex items-center gap-2 transition-colors"
              >
                <Plus size={18} />
                <span>{t('p6m_customize_new_khatma', 'تخصيص ختمة جديدة')}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDuaModal(true)}
                className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {t('p6m_khatm_quran_dua', 'دعاء ختم القرآن')}
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Multi-Khatma Selector Bar */}
            {(store.plans.length > 1 || store.completedCount > 0) && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
                  {store.plans.map((p) => {
                    const isSelected = p.id === activePlan.id;
                    const pct = Math.round((p.completedPages.length / TOTAL_QURAN_PAGES) * 100);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectPlan(p.id)}
                        className={cn(
                          'min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 border transition-colors flex items-center gap-2',
                          isSelected
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-emerald-400'
                        )}
                      >
                        <span>{p.name}</span>
                        <span
                          className={cn(
                            'tabular-nums text-[11px]',
                            isSelected ? 'text-emerald-100' : 'text-slate-400'
                          )}
                        >
                          {pct}%
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  {t('p6m_completed_khatmas', 'الختمات المنجزة: {{n}}', { n: store.completedCount })}
                </div>
              </div>
            )}

            {/* Main Responsive Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Primary Left/Right Column: Active Wird & Progress Ring */}
              <div className="lg:col-span-5 space-y-4">
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
                  {/* Plan Title + Actions */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {categoryLabel(activePlan.category)} ·{' '}
                        {activePlan.autoSyncMushaf
                          ? t('p6m_auto_sync_on', 'مزامنة تلقائية مفعلة')
                          : t('p6m_manual_sync', 'مزامنة يدوية')}
                      </div>
                      <h2 className="text-lg font-black text-slate-900 dark:text-white mt-0.5 truncate">
                        {activePlan.name}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(activePlan)}
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:text-emerald-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        aria-label={t('p6m_edit_plan', 'تعديل الخطة')}
                      >
                        <Edit3 size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteId(
                            confirmDeleteId === activePlan.id ? null : activePlan.id
                          )
                        }
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        aria-label={t('p6m_delete_plan', 'حذف الخطة')}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>

                  {/* Inline Delete Confirmation (no window.confirm) */}
                  {confirmDeleteId === activePlan.id && (
                    <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 flex items-center justify-between gap-3">
                      <span className="text-xs font-bold text-red-800 dark:text-red-200">
                        {t('p6m_confirm_delete', 'حذف هذه الختمة نهائياً؟')}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800"
                        >
                          {t('p6m_cancel', 'تراجع')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePlan(activePlan.id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-600 text-white hover:bg-red-700"
                        >
                          {t('p6m_confirm_delete_yes', 'نعم، احذف')}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Progress Ring + Current Position */}
                  <div className="flex items-center gap-5">
                    <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                      <svg className="w-28 h-28 -rotate-90" viewBox="0 0 108 108">
                        <circle
                          cx="54"
                          cy="54"
                          r={ringRadius}
                          fill="none"
                          strokeWidth="8"
                          className="stroke-slate-100 dark:stroke-slate-800"
                        />
                        <circle
                          cx="54"
                          cy="54"
                          r={ringRadius}
                          fill="none"
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringOffset}
                          className={cn(
                            'transition-all duration-500',
                            activePlan.isCompleted
                              ? 'stroke-amber-500'
                              : 'stroke-emerald-600 dark:stroke-emerald-500'
                          )}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums leading-none">
                          {analytics.progressPercent}%
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums mt-1">
                          {analytics.completedCount} / {TOTAL_QURAN_PAGES}
                        </span>
                      </div>
                    </div>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {t('p6m_current_position', 'موضعك الحالي')}
                        </div>
                        <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white tabular-nums">
                          {t('p6m_page_surah', 'صفحة {{page}} · سورة {{surah}}', {
                            page: activePlan.currentPage,
                            surah: surahLabel(analytics.currentSurah),
                          })}
                        </div>
                      </div>

                      <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 tabular-nums">
                        <div>
                          {juzLabel(analytics.currentJuz.number)} ·{' '}
                          {hizbLabel(getHizbForPage(activePlan.currentPage))}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          {t('p6m_remaining_and_finish', 'المتبقي: {{n}} صفحة · الختم: {{date}}', {
                            n: analytics.remainingPages,
                            date: formatArabicDate(analytics.estimatedFinishDate, lang),
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Daily Wird Section OR Completed Celebration */}
                  {activePlan.isCompleted ? (
                    <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 space-y-3">
                      <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-black text-sm">
                        <Sparkles size={18} />
                        <span>{t('p6m_completed_title', 'تقبل الله منك! أتممت القرآن الكريم كاملاً')}</span>
                      </div>
                      <p className="text-xs text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
                        {t('p6m_completed_desc', 'نسأل الله أن يجعله شفيعاً لك ونوراً في قلبك. يمكنك قراءة دعاء ختم القرآن أو بدء دورة ختمة جديدة.')}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setShowDuaModal(true)}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors"
                        >
                          {t('p6m_khatm_quran_dua', 'دعاء ختم القرآن')}
                        </button>
                        <button
                          type="button"
                          onClick={handleRestartCompletedPlan}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <RotateCcw size={14} />
                          <span>{t('p6m_start_new_cycle', 'بدء دورة جديدة')}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          {t('p6m_recommended_daily', 'ورد اليوم الموصى به ({{n}} صفحة)', { n: analytics.recommendedDaily })}
                        </span>
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {t('p6m_read_today', 'قرأت اليوم: {{n}} ص', { n: analytics.readTodayPages })}
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/70 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-black text-emerald-950 dark:text-emerald-100 tabular-nums">
                            {t('p6m_wird_range', 'من ص {{from}} ({{fromSurah}}) إلى ص {{to}} ({{toSurah}})', {
                              from: analytics.wirdStartPage,
                              fromSurah: surahLabel(analytics.currentSurah),
                              to: analytics.wirdEndPage,
                              toSurah: surahLabel(analytics.endSurah),
                            })}
                          </div>
                          <div className="text-xs text-emerald-800/80 dark:text-emerald-300/80 mt-0.5 tabular-nums">
                            {analytics.remainingToday === 0
                              ? t('p6m_wird_done_today', 'أنجزت ورد اليوم بفضل الله — يمكنك متابعة القراءة الإضافية')
                              : t('p6m_wird_remaining_today', 'متبقي لورد اليوم {{n}} صفحة', { n: analytics.remainingToday })}
                          </div>
                        </div>
                      </div>

                      {/* Primary + Secondary CTAs */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenMushaf(activePlan.currentPage, analytics.wirdEndPage)
                          }
                          className="min-h-[48px] px-4 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
                        >
                          <Play size={16} fill="currentColor" />
                          <span>{t('p6m_continue_in_mushaf', 'تابع القراءة في المصحف')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleCompleteDailyWird}
                          className="min-h-[48px] px-4 py-3 rounded-xl border border-emerald-700 dark:border-emerald-600 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                        >
                          <Check size={17} />
                          <span>{t('p6m_complete_today_wird', 'إتمام ورد اليوم')}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </section>

                {/* Smart Pace & Mushaf Sync Strip */}
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                  {/* Pace Indicator */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {t('p6m_smart_progress_status', 'حالة التقدّم الذكية')}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 tabular-nums">
                        {analytics.paceDelta > 2
                          ? t('p6m_pace_ahead', 'متقدم بـ {{n}} صفحة عن الخطة', { n: analytics.paceDelta })
                          : analytics.paceDelta < -2
                            ? t('p6m_pace_behind', 'متأخر بـ {{n}} صفحة عن الجدول', { n: Math.abs(analytics.paceDelta) })
                            : t('p6m_pace_on_track', 'أنت على المسار الصحيح تماماً')}
                        {' · '}
                        {t('p6m_day_x_of_y', 'اليوم {{day}} من {{total}}', { day: analytics.elapsedDays, total: analytics.totalDays })}
                      </p>
                    </div>

                    {analytics.paceDelta < -2 && !activePlan.isCompleted && (
                      <button
                        type="button"
                        onClick={handleSmartReschedule}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900/70 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                      >
                        <RefreshCw size={13} />
                        <span>{t('p6m_reschedule', 'إعادة جدولة')}</span>
                      </button>
                    )}
                  </div>

                  {/* Mushaf Last-Read Sync Status */}
                  {mushafLastRead && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {t('p6m_last_mushaf_read', 'آخر قراءة في المصحف')}
                        </div>
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums mt-0.5 truncate">
                          {t('p6m_page_surah', 'صفحة {{page}} · سورة {{surah}}', {
                            page: mushafLastRead.page,
                            surah: surahLabel({ number: mushafLastRead.surahNumber, name: mushafLastRead.surahName }),
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {mushafLastRead.page !== activePlan.currentPage && (
                          <button
                            type="button"
                            onClick={handleApplyMushafPosition}
                            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold transition-colors"
                          >
                            {t('p6m_apply_position', 'اعتماد الموضع')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenMushaf(mushafLastRead.page)}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
                        >
                          {t('p6m_open', 'فتح')}
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              </div>

              {/* Secondary Right/Left Column: Segmented Workspace */}
              <div className="lg:col-span-7 space-y-4">
                {/* Segmented Tabs */}
                <div
                  role="tablist"
                  aria-label={t('p6m_tabs_aria', 'أقسام متابعة الختمة')}
                  className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  {[
                    { id: 'overview' as WorkspaceTab, label: t('p6m_tab_overview', 'المتابعة السريعة'), icon: Compass },
                    { id: 'juz_map' as WorkspaceTab, label: t('p6m_tab_juz_map', 'الأجزاء {{n}}', { n: 30 }), icon: Calendar },
                    { id: 'history' as WorkspaceTab, label: t('p6m_tab_history', 'السجل والدعاء'), icon: History },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        role="tab"
                        aria-selected={isActive}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                          'min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors',
                          isActive
                            ? 'bg-emerald-700 text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
                        )}
                      >
                        <Icon size={16} />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Tab 1: Quick Progress Steppers + Direct Page/Surah/Juz Jump */}
                {activeTab === 'overview' && (
                  <div className="space-y-4">
                    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-black text-slate-900 dark:text-white">
                            {t('p6m_quick_log_title', 'تسجيل سريع للقراءة')}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t('p6m_quick_log_desc', 'سجّل مقدار ما قرأته من المصحف الورقي أو الخارجي مباشرة')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleStepPages(-1)}
                          disabled={activePlan.currentPage <= 1}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center gap-1 transition-colors"
                        >
                          {isRtl ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
                          <span>{t('p6m_undo_page', 'تراجع صفحة')}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {[
                          { amount: 1, title: t('p6m_step_plus_pages', '+ {{n}} صفحة', { n: 1 }), sub: t('p6m_step_add_page', 'إضافة صفحة') },
                          { amount: 3, title: t('p6m_step_plus_quarter_hizb', '+ ربع حزب'), sub: t('p6m_pages_n_few', '{{n}} صفحات', { n: 3 }) },
                          { amount: 10, title: t('p6m_step_plus_hizb', '+ حزب'), sub: t('p6m_pages_n_few', '{{n}} صفحات', { n: 10 }) },
                          { amount: 20, title: t('p6m_step_plus_juz', '+ جزء'), sub: t('p6m_pages_n', '{{n}} صفحة', { n: 20 }) },
                        ].map((btn) => (
                          <button
                            key={btn.amount}
                            type="button"
                            disabled={activePlan.isCompleted}
                            onClick={() => handleStepPages(btn.amount)}
                            className="min-h-[60px] p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-start disabled:opacity-40 transition-colors"
                          >
                            <div className="text-sm font-black text-emerald-700 dark:text-emerald-400">
                              {btn.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                              {btn.sub}
                            </div>
                          </button>
                        ))}
                      </div>
                    </section>

                    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                      <div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white">
                          {t('p6m_jump_title', 'الانتقال أو تثبيت الموضع يدوياً')}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {t('p6m_jump_desc', 'اختر رقم الصفحة أو السورة أو الجزء لتحديث موضع الختمة والبدء منه')}
                        </p>
                      </div>

                      {/* Mode Selector */}
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'page' as const, label: t('p6m_jump_by_page', 'بالصفحة') },
                          { id: 'surah' as const, label: t('p6m_jump_by_surah', 'بالسورة') },
                          { id: 'juz' as const, label: t('p6m_jump_by_juz', 'بالجزء') },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setJumpType(opt.id)}
                            className={cn(
                              'min-h-[40px] rounded-xl text-xs font-bold border transition-colors',
                              jumpType === opt.id
                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {/* Target Selector */}
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        {jumpType === 'page' && (
                          <input
                            type="number"
                            min={1}
                            max={TOTAL_QURAN_PAGES}
                            value={jumpPageInput}
                            onChange={(e) => setJumpPageInput(e.target.value)}
                            className="flex-1 min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white tabular-nums outline-none focus:border-emerald-600"
                            placeholder={t('p6m_page_number_placeholder', 'رقم الصفحة ({{min}} - {{max}})', { min: 1, max: TOTAL_QURAN_PAGES })}
                          />
                        )}

                        {jumpType === 'surah' && (
                          <select
                            value={jumpSurahInput}
                            onChange={(e) => setJumpSurahInput(Number(e.target.value))}
                            className="flex-1 min-h-[46px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-600"
                          >
                            {SURAH_META.map((s) => (
                              <option key={s.number} value={s.number}>
                                {t('p6m_surah_option', '{{n}}. سورة {{surah}} (ص {{page}})', { n: s.number, surah: surahLabel(s), page: s.startPage })}
                              </option>
                            ))}
                          </select>
                        )}

                        {jumpType === 'juz' && (
                          <select
                            value={jumpJuzInput}
                            onChange={(e) => setJumpJuzInput(Number(e.target.value))}
                            className="flex-1 min-h-[46px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-600"
                          >
                            {JUZ_META.map((j) => (
                              <option key={j.number} value={j.number}>
                                {t('p6m_juz_option_range', '{{juz}} (ص {{from}}–{{to}})', { juz: juzLabel(j.number), from: j.startPage, to: j.endPage })}
                              </option>
                            ))}
                          </select>
                        )}

                        <button
                          type="button"
                          onClick={handleJumpUpdate}
                          className="min-h-[46px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold transition-colors shrink-0"
                        >
                          {t('p6m_save_position', 'حفظ الموضع')}
                        </button>
                      </div>

                      <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={markPriorOnJump}
                          onChange={(e) => setMarkPriorOnJump(e.target.checked)}
                          className="w-4 h-4 accent-emerald-700 rounded"
                        />
                        <span>{t('p6m_mark_prior_pages', 'احتساب الصفحات السابقة للموضع المحدد كمقروءة ضمن التقدم')}</span>
                      </label>
                    </section>
                  </div>
                )}

                {/* Tab 2: 30-Juz Visual Tracker */}
                {activeTab === 'juz_map' && (
                  <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white">
                          {t('p6m_juz_map_title', 'متابعة الأجزاء الثلاثين')}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {t('p6m_juz_map_desc', 'اضغط على الجزء لتحديد إتمامه أو افتحه مباشرة في المصحف')}
                        </p>
                      </div>
                      <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {t('p6m_completed_juz_count', 'الأجزاء المكتملة: {{done}} / {{total}}', {
                          done: JUZ_META.filter((j) => {
                            const readSet = new Set(activePlan.completedPages);
                            for (let p = j.startPage; p <= j.endPage; p++) {
                              if (!readSet.has(p)) return false;
                            }
                            return true;
                          }).length,
                          total: 30,
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {JUZ_META.map((juz) => {
                        const completedSet = new Set(activePlan.completedPages);
                        const totalInJuz = juz.endPage - juz.startPage + 1;
                        let readInJuz = 0;
                        for (let p = juz.startPage; p <= juz.endPage; p++) {
                          if (completedSet.has(p)) readInJuz++;
                        }
                        const isJuzDone = readInJuz === totalInJuz;
                        const isJuzPartial = readInJuz > 0 && !isJuzDone;
                        const pct = Math.round((readInJuz / totalInJuz) * 100);
                        const isCurrentJuz =
                          activePlan.currentPage >= juz.startPage &&
                          activePlan.currentPage <= juz.endPage;

                        return (
                          <div
                            key={juz.number}
                            className={cn(
                              'p-3.5 rounded-xl border transition-colors flex flex-col justify-between gap-2.5',
                              isJuzDone
                                ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800'
                                : isCurrentJuz
                                  ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800/70'
                                  : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                                  {juzLabel(juz.number)}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                                  {t('p6m_juz_card_meta', 'ص {{from}}–{{to}} · {{surah}} · {{read}}/{{total}}', {
                                    from: juz.startPage,
                                    to: juz.endPage,
                                    surah: surahLabelByName(juz.startSurah),
                                    read: readInJuz,
                                    total: totalInJuz,
                                  })}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleToggleJuz(juz.number)}
                                aria-label={
                                  isJuzDone
                                    ? t('p6m_unmark_juz_aria', 'إلغاء إتمام الجزء {{n}}', { n: juz.number })
                                    : t('p6m_mark_juz_aria', 'إتمام الجزء {{n}}', { n: juz.number })
                                }
                                className={cn(
                                  'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors',
                                  isJuzDone
                                    ? 'bg-emerald-700 border-emerald-700 text-white'
                                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-400 hover:border-emerald-600 hover:text-emerald-700'
                                )}
                              >
                                <Check size={15} />
                              </button>
                            </div>

                            {/* Juz Progress Bar & Read Link */}
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                <div
                                  className={cn(
                                    'h-full rounded-full transition-all',
                                    isJuzDone
                                      ? 'bg-emerald-600'
                                      : isJuzPartial
                                        ? 'bg-amber-500'
                                        : 'bg-transparent'
                                  )}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => handleOpenMushaf(juz.startPage, juz.endPage)}
                                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5 shrink-0"
                              >
                                <span>{t('p6m_read', 'قراءة')}</span>
                                {isRtl ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Tab 3: Reading History & Khatma Dua */}
                {activeTab === 'history' && (
                  <div className="space-y-4">
                    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black text-slate-900 dark:text-white">
                          {t('p6m_history_title', 'سجل جلسات القراءة المحفوظة')}
                        </h3>
                        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {t('p6m_sessions_count', '{{n}} جلسة', { n: activePlan.history.length })}
                        </span>
                      </div>

                      {activePlan.history.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                          {t('p6m_history_empty', 'ستظهر هنا كل جلسات قراءتك فور التصفح في المصحف أو تسجيل الورد اليومي.')}
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
                          {activePlan.history.map((entry) => (
                            <div
                              key={entry.id}
                              className="py-3 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 dark:text-white">
                                  {displayNote(entry.note)}
                                </div>
                                <div className="text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                                  {entry.fromPage === entry.toPage
                                    ? t('p6m_page_n', 'صفحة {{n}}', { n: entry.fromPage })
                                    : t('p6m_page_range', 'من ص {{from}} إلى ص {{to}}', { from: entry.fromPage, to: entry.toPage })}{' '}
                                  · {formatArabicShortDay(entry.date, lang)}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleOpenMushaf(entry.toPage)}
                                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold shrink-0 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors tabular-nums"
                              >
                                {t('p6m_plus_pages_short', '+{{n}} ص', { n: entry.pagesCount })}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black text-slate-900 dark:text-white">
                          {t('p6m_khatm_dua_title', 'دعاء ختم القرآن الكريم')}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowDuaModal(true)}
                          className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                        >
                          {t('p6m_read_fullscreen', 'قراءة بملء الشاشة')}
                        </button>
                      </div>
                      <p dir="rtl" className="text-sm leading-loose text-slate-700 dark:text-slate-300 font-serif">
                        {KHATMA_DUA_PARAGRAPHS[0]}
                      </p>
                    </section>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      {/* Create / Edit Khatma Modal */}
      <AnimatePresence>
        {showPlanModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              className="bg-white dark:bg-slate-900 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <form onSubmit={handleSavePlanModal} className="p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-black text-slate-900 dark:text-white">
                    {editingPlanId
                      ? t('p6m_modal_edit_title', 'تعديل خطة الختمة')
                      : t('p6m_modal_create_title', 'إعداد ختمة جديدة')}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowPlanModal(false)}
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label={t('p6m_close', 'إغلاق')}
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Plan Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t('p6m_plan_name_label', 'اسم الختمة')}
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-emerald-600"
                    placeholder={t('p6m_plan_name_placeholder', 'مثال: ختمة رمضان، ورد التلاوة اليومي')}
                  />
                </div>

                {/* Category */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t('p6m_plan_category_label', 'نوع الختمة')}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['reading', 'review', 'tadabbur'] as KhatmaCategory[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setFormCategory(cat)}
                        className={cn(
                          'min-h-[42px] rounded-xl text-xs font-bold border transition-colors',
                          formCategory === cat
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        )}
                      >
                        {categoryLabel(cat)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mode Switcher */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t('p6m_planning_mode_label', 'أسلوب التخطيط')}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormMode('duration')}
                      className={cn(
                        'min-h-[44px] px-3 rounded-xl text-xs font-bold border transition-colors',
                        formMode === 'duration'
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      )}
                    >
                      {t('p6m_mode_by_duration', 'حسب المدة بالأيام')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormMode('daily_amount')}
                      className={cn(
                        'min-h-[44px] px-3 rounded-xl text-xs font-bold border transition-colors',
                        formMode === 'daily_amount'
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      )}
                    >
                      {t('p6m_mode_by_daily', 'حسب الورد اليومي')}
                    </button>
                  </div>

                  {formMode === 'duration' ? (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-3 gap-2">
                        {durationPresets.map((preset) => (
                          <button
                            key={preset.days}
                            type="button"
                            onClick={() => setFormDays(preset.days)}
                            className={cn(
                              'p-2.5 rounded-xl border text-start transition-colors',
                              formDays === preset.days
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-emerald-900 dark:text-emerald-200'
                                : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                            )}
                          >
                            <div className="text-xs font-black tabular-nums">{preset.label}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {preset.hint}
                            </div>
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={3}
                          max={365}
                          value={formDays}
                          onChange={(e) => setFormDays(Number(e.target.value))}
                          className="flex-1 accent-emerald-700"
                        />
                        <span className="text-xs font-black tabular-nums w-16 text-end">
                          {t('p6m_days_n', '{{n}} يوم', { n: formDays })}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        {dailyAmountPresets.map((preset) => (
                          <button
                            key={preset.pages}
                            type="button"
                            onClick={() => setFormDailyPages(preset.pages)}
                            className={cn(
                              'p-2.5 rounded-xl border text-start transition-colors',
                              formDailyPages === preset.pages
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-emerald-900 dark:text-emerald-200'
                                : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                            )}
                          >
                            <div className="text-xs font-black tabular-nums">{preset.label}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {preset.hint}
                            </div>
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={1}
                          max={80}
                          value={formDailyPages}
                          onChange={(e) => setFormDailyPages(Number(e.target.value))}
                          className="flex-1 accent-emerald-700"
                        />
                        <span className="text-xs font-black tabular-nums w-20 text-end">
                          {t('p6m_pages_n', '{{n}} صفحة', { n: formDailyPages })}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Starting Point (only on create) */}
                {!editingPlanId && (
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {t('p6m_start_point_label', 'نقطة البدء')}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFormStartAnchor('beginning')}
                        className={cn(
                          'min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-colors text-start',
                          formStartAnchor === 'beginning'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-emerald-900 dark:text-emerald-200'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        )}
                      >
                        {t('p6m_start_from_beginning', 'من البداية (ص {{n}})', { n: 1 })}
                      </button>

                      {mushafLastRead && (
                        <button
                          type="button"
                          onClick={() => setFormStartAnchor('last_read')}
                          className={cn(
                            'min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-colors text-start truncate',
                            formStartAnchor === 'last_read'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-emerald-900 dark:text-emerald-200'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                          )}
                        >
                          {t('p6m_start_from_last_read', 'من آخر قراءة (ص {{page}})', { page: mushafLastRead.page })}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setFormStartAnchor('juz')}
                        className={cn(
                          'min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-colors text-start',
                          formStartAnchor === 'juz'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-emerald-900 dark:text-emerald-200'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        )}
                      >
                        {t('p6m_start_from_juz', 'من جزء محدد')}
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormStartAnchor('surah')}
                        className={cn(
                          'min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-colors text-start',
                          formStartAnchor === 'surah'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-emerald-900 dark:text-emerald-200'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        )}
                      >
                        {t('p6m_start_from_surah', 'من سورة محددة')}
                      </button>
                    </div>

                    {formStartAnchor === 'juz' && (
                      <select
                        value={formStartJuz}
                        onChange={(e) => setFormStartJuz(Number(e.target.value))}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                      >
                        {JUZ_META.map((j) => (
                          <option key={j.number} value={j.number}>
                            {t('p6m_juz_option_start', '{{juz}} (يبدأ ص {{page}})', { juz: juzLabel(j.number), page: j.startPage })}
                          </option>
                        ))}
                      </select>
                    )}

                    {formStartAnchor === 'surah' && (
                      <select
                        value={formStartSurah}
                        onChange={(e) => setFormStartSurah(Number(e.target.value))}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                      >
                        {SURAH_META.map((s) => (
                          <option key={s.number} value={s.number}>
                            {t('p6m_surah_option_start', '{{n}}. سورة {{surah}} (تبدأ ص {{page}})', { n: s.number, surah: surahLabel(s), page: s.startPage })}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {/* Auto Sync Toggle */}
                <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formAutoSync}
                    onChange={(e) => setFormAutoSync(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-emerald-700 rounded"
                  />
                  <div className="text-xs">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {t('p6m_auto_sync_label', 'حفظ تلقائي مع قراءة المصحف')}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                      {t('p6m_auto_sync_desc', 'كل صفحة تقرؤها في المصحف تُحفظ فوراً في تقدم هذه الختمة حتى عند المغادرة')}
                    </div>
                  </div>
                </label>

                {/* Live Summary */}
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-900 dark:text-emerald-200 tabular-nums space-y-1">
                  <div className="font-black">{t('p6m_plan_summary_title', 'ملخص الخطة الذكية')}</div>
                  <div>
                    {t('p6m_plan_summary_line', 'الورد اليومي: ~{{daily}} صفحة/يوم · المدة: {{days}} يوماً · الختم المتوقع: {{date}}', {
                      daily: modalPreviewDaily.daily,
                      days: modalPreviewDaily.days,
                      date: formatArabicDate(modalPreviewDaily.finishDate, lang),
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-sm transition-colors"
                >
                  {editingPlanId
                    ? t('p6m_save_changes', 'حفظ التعديلات')
                    : t('p6m_confirm_and_start', 'اعتماد وبدء الختمة')}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Khatma Dua Modal */}
      <AnimatePresence>
        {showDuaModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              className="bg-white dark:bg-slate-900 w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 max-h-[88vh] flex flex-col shadow-2xl"
            >
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-amber-600 dark:text-amber-400" />
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    {t('p6m_khatm_dua_title', 'دعاء ختم القرآن الكريم')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDuaModal(false)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label={t('p6m_close_dua', 'إغلاق الدعاء')}
                >
                  <X size={18} />
                </button>
              </div>

              <div dir="rtl" className="p-6 overflow-y-auto space-y-4 text-base sm:text-lg leading-loose text-slate-800 dark:text-slate-100 font-serif">
                {KHATMA_DUA_PARAGRAPHS.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowDuaModal(false)}
                  className="w-full min-h-[46px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm transition-colors"
                >
                  {t('p6m_dua_amen', 'آمين يا رب العالمين')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Khatma;
