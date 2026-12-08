import {
  clampQuranPage,
  getJuzForPage,
  getSurahForPage,
  JUZ_META,
  TOTAL_QURAN_PAGES,
} from '../data/quranMetadata';
import { safeJsonParse, safeLocalStorageGetItem, safeLocalStorageSetItem } from '../utils/storage';

export type KhatmaGoalMode = 'duration' | 'daily_amount';
export type KhatmaCategory = 'reading' | 'review' | 'tadabbur';

export interface KhatmaHistoryEntry {
  id: string;
  date: string; // YYYY-MM-DD
  fromPage: number;
  toPage: number;
  pagesCount: number;
  note?: string;
}

export interface KhatmaPlan {
  id: string;
  name: string;
  mode: KhatmaGoalMode;
  category: KhatmaCategory;
  days: number;
  dailyPagesTarget: number;
  startDate: string; // ISO string
  startPage: number; // 1..604
  currentPage: number; // Next/current page to read (1..604)
  totalPages: number; // 604
  completedPages: number[]; // Exact unique page numbers completed (1..604)
  autoSyncMushaf: boolean;
  reminderEnabled: boolean;
  reminderTime: string; // HH:mm
  isCompleted: boolean;
  completedAt?: string;
  lastReadAt?: string;
  history: KhatmaHistoryEntry[];
}

export interface KhatmaStore {
  activePlanId: string | null;
  plans: KhatmaPlan[];
  completedCount: number;
}

export interface QuranLastReadSnapshot {
  surahNumber: number;
  surahName: string;
  englishName?: string;
  pageNumber: number;
  ayahNumber?: number;
  timestamp: number;
}

export const KHATMA_STORAGE_KEY = 'believer_khatma_v3';
const LEGACY_KHATMA_KEY = 'believer_khatma_v2';
export const KHATMA_UPDATED_EVENT = 'believer_khatma_updated';
export const LAST_READ_STORAGE_KEY = 'believer_quran_last_read';

function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeCompletedPages(pages: unknown, fallbackUpToPage?: number): number[] {
  const set = new Set<number>();
  if (Array.isArray(pages)) {
    for (const p of pages) {
      const n = Number(p);
      if (Number.isInteger(n) && n >= 1 && n <= TOTAL_QURAN_PAGES) {
        set.add(n);
      }
    }
  }
  if (set.size === 0 && typeof fallbackUpToPage === 'number' && fallbackUpToPage > 1) {
    const cap = clampQuranPage(fallbackUpToPage - 1);
    for (let p = 1; p <= cap; p++) {
      set.add(p);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function normalizeKhatmaPlan(raw: any): KhatmaPlan {
  const totalPages = TOTAL_QURAN_PAGES;
  const days = Math.max(1, Math.min(730, Number(raw?.days) || 30));
  const startPage = clampQuranPage(Number(raw?.startPage) || 1);
  const currentPage = clampQuranPage(Number(raw?.currentPage) || startPage);
  const completedPages = normalizeCompletedPages(raw?.completedPages, currentPage);
  const isCompleted =
    Boolean(raw?.isCompleted) || completedPages.length >= totalPages;
  const remainingCount = Math.max(1, totalPages - completedPages.length);
  const defaultDaily = Math.max(1, Math.ceil(totalPages / days));
  const dailyPagesTarget = Math.max(
    1,
    Math.min(totalPages, Number(raw?.dailyPagesTarget) || defaultDaily)
  );

  return {
    id: String(raw?.id || Date.now().toString()),
    name: String(raw?.name || 'ختمة القرآن الكريم').trim() || 'ختمة القرآن الكريم',
    mode: raw?.mode === 'daily_amount' ? 'daily_amount' : 'duration',
    category:
      raw?.category === 'review' || raw?.category === 'tadabbur'
        ? raw.category
        : 'reading',
    days:
      raw?.mode === 'daily_amount'
        ? Math.max(1, Math.ceil(remainingCount / dailyPagesTarget))
        : days,
    dailyPagesTarget,
    startDate:
      typeof raw?.startDate === 'string' && !isNaN(Date.parse(raw.startDate))
        ? raw.startDate
        : new Date().toISOString(),
    startPage,
    currentPage,
    totalPages,
    completedPages,
    autoSyncMushaf: raw?.autoSyncMushaf !== false,
    reminderEnabled: Boolean(raw?.reminderEnabled),
    reminderTime:
      typeof raw?.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(raw.reminderTime)
        ? raw.reminderTime
        : '20:00',
    isCompleted,
    completedAt: typeof raw?.completedAt === 'string' ? raw.completedAt : undefined,
    lastReadAt: typeof raw?.lastReadAt === 'string' ? raw.lastReadAt : undefined,
    history: Array.isArray(raw?.history) ? raw.history.slice(0, 60) : [],
  };
}

export function loadKhatmaStore(): KhatmaStore {
  const v3Raw = safeLocalStorageGetItem(KHATMA_STORAGE_KEY);
  const parsedV3 = safeJsonParse<any>(v3Raw, null);

  if (parsedV3 && Array.isArray(parsedV3.plans)) {
    const plans = parsedV3.plans.map(normalizeKhatmaPlan);
    const activePlanId =
      parsedV3.activePlanId && plans.some((p: KhatmaPlan) => p.id === parsedV3.activePlanId)
        ? parsedV3.activePlanId
        : plans[0]?.id || null;
    return {
      activePlanId,
      plans,
      completedCount: Math.max(
        Number(parsedV3.completedCount) || 0,
        plans.filter((p: KhatmaPlan) => p.isCompleted).length
      ),
    };
  }

  // Migrate legacy believer_khatma_v2 array seamlessly without losing data
  const v2Raw = safeLocalStorageGetItem(LEGACY_KHATMA_KEY);
  const parsedV2 = safeJsonParse<any>(v2Raw, null);
  if (Array.isArray(parsedV2) && parsedV2.length > 0) {
    const migratedPlans = parsedV2.map((oldGoal) =>
      normalizeKhatmaPlan({
        ...oldGoal,
        mode: 'duration',
        category: 'reading',
        autoSyncMushaf: true,
      })
    );
    const migratedStore: KhatmaStore = {
      activePlanId: migratedPlans[0]?.id || null,
      plans: migratedPlans,
      completedCount: migratedPlans.filter((p) => p.isCompleted).length,
    };
    saveKhatmaStore(migratedStore, false);
    return migratedStore;
  }

  return {
    activePlanId: null,
    plans: [],
    completedCount: 0,
  };
}

export function saveKhatmaStore(store: KhatmaStore, emitEvent = true): void {
  const normalizedPlans = store.plans.map(normalizeKhatmaPlan);
  const payload: KhatmaStore = {
    activePlanId:
      store.activePlanId && normalizedPlans.some((p) => p.id === store.activePlanId)
        ? store.activePlanId
        : normalizedPlans[0]?.id || null,
    plans: normalizedPlans,
    completedCount: Math.max(
      store.completedCount || 0,
      normalizedPlans.filter((p) => p.isCompleted).length
    ),
  };

  safeLocalStorageSetItem(KHATMA_STORAGE_KEY, JSON.stringify(payload));
  // Keep legacy key mirrored so older diagnostics/exports still see currentPage
  const legacyMirror = payload.plans.map((p) => ({
    id: p.id,
    name: p.name,
    days: p.days,
    startDate: p.startDate,
    currentPage: p.currentPage,
    totalPages: p.totalPages,
  }));
  safeLocalStorageSetItem(LEGACY_KHATMA_KEY, JSON.stringify(legacyMirror));

  if (emitEvent && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(KHATMA_UPDATED_EVENT, { detail: payload }));
  }
}

export function getLastReadSnapshot(): QuranLastReadSnapshot | null {
  const raw = safeLocalStorageGetItem(LAST_READ_STORAGE_KEY);
  const parsed = safeJsonParse<any>(raw, null);
  if (!parsed || typeof parsed.pageNumber !== 'number') return null;
  const pageNumber = clampQuranPage(parsed.pageNumber);
  const fallbackSurah = getSurahForPage(pageNumber);
  return {
    surahNumber: Number(parsed.surahNumber) || fallbackSurah.number,
    surahName: String(parsed.surahName || fallbackSurah.name),
    englishName: parsed.englishName,
    pageNumber,
    ayahNumber: Number(parsed.ayahNumber) || 1,
    timestamp: Number(parsed.timestamp) || Date.now(),
  };
}

/**
 * Finds the next unread page starting from a given cursor (wraps around if earlier pages are unread).
 */
export function findNextUnreadPage(completedPages: number[], cursorPage: number): number {
  const set = new Set(completedPages);
  const start = clampQuranPage(cursorPage);
  for (let p = start; p <= TOTAL_QURAN_PAGES; p++) {
    if (!set.has(p)) return p;
  }
  for (let p = 1; p < start; p++) {
    if (!set.has(p)) return p;
  }
  return TOTAL_QURAN_PAGES;
}

/**
 * Computes today's recommended Wird, pace delta, and remaining schedule for a plan.
 */
export function computeKhatmaAnalytics(plan: KhatmaPlan) {
  const completedCount = plan.completedPages.length;
  const remainingPages = Math.max(0, TOTAL_QURAN_PAGES - completedCount);
  const progressPercent = Math.min(100, Math.round((completedCount / TOTAL_QURAN_PAGES) * 100));

  const startMs = Date.parse(plan.startDate) || Date.now();
  const nowMs = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const elapsedDays = Math.max(1, Math.floor((nowMs - startMs) / dayMs) + 1);
  const totalDays =
    plan.mode === 'daily_amount'
      ? Math.max(1, Math.ceil(TOTAL_QURAN_PAGES / Math.max(1, plan.dailyPagesTarget)))
      : Math.max(1, plan.days);

  const remainingDays = Math.max(1, totalDays - elapsedDays + 1);
  const recommendedDaily =
    plan.mode === 'daily_amount'
      ? Math.max(1, plan.dailyPagesTarget)
      : remainingPages === 0
        ? 0
        : Math.max(1, Math.ceil(remainingPages / remainingDays));

  // Pages read today from history
  const todayKey = toLocalDateKey();
  const readTodayPages = plan.history
    .filter((h) => h.date === todayKey)
    .reduce((sum, h) => sum + (h.pagesCount || 0), 0);

  const remainingToday = Math.max(0, recommendedDaily - readTodayPages);
  const wirdSpan = remainingToday > 0 ? remainingToday : recommendedDaily;

  const wirdStartPage = clampQuranPage(plan.currentPage);
  const wirdEndPage =
    remainingPages === 0
      ? TOTAL_QURAN_PAGES
      : clampQuranPage(wirdStartPage + Math.max(1, wirdSpan) - 1);

  const expectedByToday = Math.min(
    TOTAL_QURAN_PAGES,
    Math.round((elapsedDays / totalDays) * TOTAL_QURAN_PAGES)
  );
  const paceDelta = completedCount - expectedByToday; // + ahead, - behind

  const estimatedDaysToFinish =
    remainingPages === 0
      ? 0
      : Math.max(1, Math.ceil(remainingPages / Math.max(1, recommendedDaily)));
  const estimatedFinishDate = new Date(nowMs + Math.max(0, estimatedDaysToFinish - 1) * dayMs);

  const currentSurah = getSurahForPage(plan.currentPage);
  const currentJuz = getJuzForPage(plan.currentPage);
  const endSurah = getSurahForPage(wirdEndPage);

  return {
    completedCount,
    remainingPages,
    progressPercent,
    elapsedDays,
    totalDays,
    remainingDays,
    recommendedDaily,
    readTodayPages,
    remainingToday,
    wirdStartPage,
    wirdEndPage,
    paceDelta,
    estimatedDaysToFinish,
    estimatedFinishDate,
    currentSurah,
    currentJuz,
    endSurah,
  };
}

/**
 * Records a range of pages [fromPage..toPage] or a single page as completed on a plan.
 * Returns { updatedStore, justCompleted }.
 */
export function recordPagesCompletedOnPlan(
  planId: string | null,
  fromPage: number,
  toPage: number,
  note?: string
): { store: KhatmaStore; updatedPlan: KhatmaPlan | null; justCompleted: boolean; newlyAddedCount: number } {
  const store = loadKhatmaStore();
  if (store.plans.length === 0) {
    return { store, updatedPlan: null, justCompleted: false, newlyAddedCount: 0 };
  }

  const targetId = planId || store.activePlanId || store.plans[0].id;
  const start = clampQuranPage(Math.min(fromPage, toPage));
  const end = clampQuranPage(Math.max(fromPage, toPage));
  const todayKey = toLocalDateKey();

  let updatedPlan: KhatmaPlan | null = null;
  let justCompleted = false;
  let newlyAddedCount = 0;

  const nextPlans = store.plans.map((plan) => {
    if (plan.id !== targetId) return plan;

    const pageSet = new Set<number>(plan.completedPages);
    for (let p = start; p <= end; p++) {
      if (!pageSet.has(p)) {
        pageSet.add(p);
        newlyAddedCount++;
      }
    }

    const completedPages = Array.from(pageSet).sort((a, b) => a - b);
    const isNowComplete = completedPages.length >= TOTAL_QURAN_PAGES;
    if (isNowComplete && !plan.isCompleted) {
      justCompleted = true;
    }

    const nextCursor = isNowComplete
      ? TOTAL_QURAN_PAGES
      : findNextUnreadPage(completedPages, end >= TOTAL_QURAN_PAGES ? 1 : end + 1);

    const entry: KhatmaHistoryEntry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      date: todayKey,
      fromPage: start,
      toPage: end,
      pagesCount: end - start + 1,
      note,
    };

    updatedPlan = {
      ...plan,
      completedPages,
      currentPage: nextCursor,
      isCompleted: isNowComplete,
      completedAt: isNowComplete ? plan.completedAt || new Date().toISOString() : undefined,
      lastReadAt: new Date().toISOString(),
      history: [entry, ...(plan.history || [])].slice(0, 60),
    };
    return updatedPlan;
  });

  const nextStore: KhatmaStore = {
    activePlanId: store.activePlanId,
    plans: nextPlans,
    completedCount: store.completedCount + (justCompleted ? 1 : 0),
  };

  saveKhatmaStore(nextStore);
  return { store: nextStore, updatedPlan, justCompleted, newlyAddedCount };
}

/**
 * Synchronizes a live page viewed in the Mushaf (SurahDetail) into the target or active Khatma plan.
 * Saves both the exact last-visited page (currentPage) and marks the previous/viewed page(s) seamlessly
 * so returning from reading NEVER loses the user's progress!
 */
export function syncMushafReadingPosition(
  viewedPage: number,
  options?: { khatmaId?: string | null; markPageRead?: boolean }
): { updated: boolean; plan: KhatmaPlan | null; justCompleted: boolean } {
  const safePage = clampQuranPage(viewedPage);
  const store = loadKhatmaStore();
  if (store.plans.length === 0) {
    return { updated: false, plan: null, justCompleted: false };
  }

  const targetId = options?.khatmaId || store.activePlanId || store.plans[0].id;
  const targetPlan = store.plans.find((p) => p.id === targetId);
  if (!targetPlan) return { updated: false, plan: null, justCompleted: false };

  // If called from general Mushaf navigation (no explicit ?khatma=), only auto-sync if autoSyncMushaf is on
  if (!options?.khatmaId && !targetPlan.autoSyncMushaf) {
    return { updated: false, plan: null, justCompleted: false };
  }

  const shouldMarkRead = options?.markPageRead !== false;
  const pageSet = new Set<number>(targetPlan.completedPages);
  let newlyAdded = false;

  if (shouldMarkRead) {
    // If user jumped forward smoothly from currentPage within <= 25 pages (e.g. reading pages 42 -> 48),
    // also mark intermediate pages read so every page they flipped through is preserved!
    if (safePage > targetPlan.currentPage && safePage - targetPlan.currentPage <= 25) {
      for (let p = targetPlan.currentPage; p <= safePage; p++) {
        if (!pageSet.has(p)) {
          pageSet.add(p);
          newlyAdded = true;
        }
      }
    } else if (!pageSet.has(safePage)) {
      pageSet.add(safePage);
      newlyAdded = true;
    }
  }

  const completedPages = Array.from(pageSet).sort((a, b) => a - b);
  const isNowComplete = completedPages.length >= TOTAL_QURAN_PAGES;
  const justCompleted = isNowComplete && !targetPlan.isCompleted;

  // Preserve exact page user was on as resume anchor unless nothing changed
  const nextCurrentPage = safePage;

  if (
    targetPlan.currentPage === nextCurrentPage &&
    !newlyAdded &&
    targetPlan.isCompleted === isNowComplete
  ) {
    return { updated: false, plan: targetPlan, justCompleted: false };
  }

  const todayKey = toLocalDateKey();
  const updatedHistory = [...(targetPlan.history || [])];
  if (newlyAdded) {
    const latest = updatedHistory[0];
    if (
      latest &&
      latest.date === todayKey &&
      latest.note === 'قراءة من المصحف' &&
      Math.abs(safePage - latest.toPage) <= 30
    ) {
      const fromP = Math.min(latest.fromPage, safePage);
      const toP = Math.max(latest.toPage, safePage);
      updatedHistory[0] = {
        ...latest,
        fromPage: fromP,
        toPage: toP,
        pagesCount: toP - fromP + 1,
      };
    } else {
      updatedHistory.unshift({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: todayKey,
        fromPage: safePage,
        toPage: safePage,
        pagesCount: 1,
        note: 'قراءة من المصحف',
      });
    }
  }

  const updatedPlan: KhatmaPlan = {
    ...targetPlan,
    currentPage: nextCurrentPage,
    completedPages,
    isCompleted: isNowComplete,
    completedAt: isNowComplete ? targetPlan.completedAt || new Date().toISOString() : undefined,
    lastReadAt: new Date().toISOString(),
    history: updatedHistory.slice(0, 60),
  };

  const nextStore: KhatmaStore = {
    activePlanId: store.activePlanId,
    plans: store.plans.map((p) => (p.id === updatedPlan.id ? updatedPlan : p)),
    completedCount: store.completedCount + (justCompleted ? 1 : 0),
  };

  saveKhatmaStore(nextStore);
  return { updated: true, plan: updatedPlan, justCompleted };
}

/**
 * Toggles an entire Juz (all pages startPage..endPage) as read or unread on a plan.
 */
export function toggleJuzOnPlan(planId: string, juzNumber: number): KhatmaStore {
  const store = loadKhatmaStore();
  const juz = JUZ_META.find((j) => j.number === juzNumber);
  if (!juz) return store;

  const todayKey = toLocalDateKey();
  let completedDelta = 0;

  const nextPlans = store.plans.map((plan) => {
    if (plan.id !== planId) return plan;

    const pageSet = new Set<number>(plan.completedPages);
    let allRead = true;
    for (let p = juz.startPage; p <= juz.endPage; p++) {
      if (!pageSet.has(p)) {
        allRead = false;
        break;
      }
    }

    const updatedHistory = [...(plan.history || [])];
    if (allRead) {
      for (let p = juz.startPage; p <= juz.endPage; p++) {
        pageSet.delete(p);
      }
    } else {
      for (let p = juz.startPage; p <= juz.endPage; p++) {
        pageSet.add(p);
      }
      updatedHistory.unshift({
        id: `${Date.now()}_${juzNumber}`,
        date: todayKey,
        fromPage: juz.startPage,
        toPage: juz.endPage,
        pagesCount: juz.endPage - juz.startPage + 1,
        note: `إتمام ${juz.name}`,
      });
    }

    const completedPages = Array.from(pageSet).sort((a, b) => a - b);
    const isNowComplete = completedPages.length >= TOTAL_QURAN_PAGES;
    if (isNowComplete && !plan.isCompleted) completedDelta = 1;

    const nextCursor = isNowComplete
      ? TOTAL_QURAN_PAGES
      : allRead
        ? juz.startPage
        : findNextUnreadPage(completedPages, juz.endPage >= TOTAL_QURAN_PAGES ? 1 : juz.endPage + 1);

    return {
      ...plan,
      completedPages,
      currentPage: nextCursor,
      isCompleted: isNowComplete,
      completedAt: isNowComplete ? plan.completedAt || new Date().toISOString() : undefined,
      lastReadAt: new Date().toISOString(),
      history: updatedHistory.slice(0, 60),
    };
  });

  const nextStore: KhatmaStore = {
    activePlanId: store.activePlanId,
    plans: nextPlans,
    completedCount: store.completedCount + completedDelta,
  };
  saveKhatmaStore(nextStore);
  return nextStore;
}
