// أضف هذا الجزء الجديد فقط داخل src/utils/storiesStorage.ts
// (خاص بإعدادات الثيمات، الخطوط، التباعد، حماية العين، والهدف اليومي)
import { safeLocalStorageGetItem, safeLocalStorageSetItem } from './storage';

const READER_THEME_KEY = 'believer_story_reader_theme_v1';
const STORIES_PREFS_KEY = 'believer_stories_preferences_v1';
const DAILY_STORY_LOG_KEY = 'believer_story_daily_log_v1';

export type StoryThemeId = 'parchment' | 'light' | 'emerald' | 'sepia' | 'dark';
export type StoryFontId = 'amiri' | 'scheherazade' | 'tajawal' | 'cairo' | 'qadasi';
export type StoryLineSpacingId = 'compact' | 'balanced' | 'relaxed';

export interface StoriesPreferences {
  theme: StoryThemeId;
  fontFamily: StoryFontId;
  fontSize: number;
  lineSpacing: StoryLineSpacingId;
  dailyGoal: number;
  warmEyeCare: boolean;
  highlightVerses: boolean;
  showCardSummary: boolean;
  showQuiz: boolean;
  focusMode: boolean;
}

export const DEFAULT_STORIES_PREFS: StoriesPreferences = {
  theme: 'parchment',
  fontFamily: 'amiri',
  fontSize: 20,
  lineSpacing: 'balanced',
  dailyGoal: 1,
  warmEyeCare: false,
  highlightVerses: true,
  showCardSummary: true,
  showQuiz: true,
  focusMode: false,
};

const VALID_THEMES: StoryThemeId[] = ['parchment', 'light', 'emerald', 'sepia', 'dark'];
const VALID_FONTS: StoryFontId[] = ['amiri', 'scheherazade', 'tajawal', 'cairo', 'qadasi'];
const VALID_SPACING: StoryLineSpacingId[] = ['compact', 'balanced', 'relaxed'];

export function getStoriesPreferences(): StoriesPreferences {
  try {
    const raw = safeLocalStorageGetItem(STORIES_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoriesPreferences>;
      return {
        theme: VALID_THEMES.includes(parsed.theme as StoryThemeId)
          ? (parsed.theme as StoryThemeId)
          : DEFAULT_STORIES_PREFS.theme,
        fontFamily: VALID_FONTS.includes(parsed.fontFamily as StoryFontId)
          ? (parsed.fontFamily as StoryFontId)
          : DEFAULT_STORIES_PREFS.fontFamily,
        fontSize:
          typeof parsed.fontSize === 'number' && parsed.fontSize >= 16 && parsed.fontSize <= 28
            ? Math.round(parsed.fontSize)
            : DEFAULT_STORIES_PREFS.fontSize,
        lineSpacing: VALID_SPACING.includes(parsed.lineSpacing as StoryLineSpacingId)
          ? (parsed.lineSpacing as StoryLineSpacingId)
          : DEFAULT_STORIES_PREFS.lineSpacing,
        dailyGoal:
          typeof parsed.dailyGoal === 'number' && parsed.dailyGoal >= 1 && parsed.dailyGoal <= 3
            ? Math.round(parsed.dailyGoal)
            : DEFAULT_STORIES_PREFS.dailyGoal,
        warmEyeCare:
          typeof parsed.warmEyeCare === 'boolean'
            ? parsed.warmEyeCare
            : DEFAULT_STORIES_PREFS.warmEyeCare,
        highlightVerses:
          typeof parsed.highlightVerses === 'boolean'
            ? parsed.highlightVerses
            : DEFAULT_STORIES_PREFS.highlightVerses,
        showCardSummary:
          typeof parsed.showCardSummary === 'boolean'
            ? parsed.showCardSummary
            : DEFAULT_STORIES_PREFS.showCardSummary,
        showQuiz:
          typeof parsed.showQuiz === 'boolean'
            ? parsed.showQuiz
            : DEFAULT_STORIES_PREFS.showQuiz,
        focusMode:
          typeof parsed.focusMode === 'boolean'
            ? parsed.focusMode
            : DEFAULT_STORIES_PREFS.focusMode,
      };
    }
  } catch {
    // fallback
  }

  const legacyTheme = safeLocalStorageGetItem(READER_THEME_KEY);
  if (legacyTheme && VALID_THEMES.includes(legacyTheme as StoryThemeId)) {
    return { ...DEFAULT_STORIES_PREFS, theme: legacyTheme as StoryThemeId };
  }
  return { ...DEFAULT_STORIES_PREFS };
}

export function saveStoriesPreferences(prefs: StoriesPreferences): void {
  try {
    safeLocalStorageSetItem(STORIES_PREFS_KEY, JSON.stringify(prefs));
    safeLocalStorageSetItem(READER_THEME_KEY, prefs.theme);
  } catch {
    // ignore storage quota errors
  }
}

export function resetStoriesPreferences(): StoriesPreferences {
  const next = { ...DEFAULT_STORIES_PREFS };
  saveStoriesPreferences(next);
  return next;
}

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function stringIds(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length < 150))] : [];
}

export function getReadStoryIds(): string[] {
  try { return stringIds(JSON.parse(safeLocalStorageGetItem('believer_read_stories') || '[]')); } catch { return []; }
}

export function getTodayCompletedStoryIds(): string[] {
  try {
    const parsed = JSON.parse(safeLocalStorageGetItem(DAILY_STORY_LOG_KEY) || '{}');
    return parsed?.date === getTodayDateKey() ? stringIds(parsed.ids) : [];
  } catch { return []; }
}

export function recordDailyStoryCompletion(storyId: string): void {
  if (!storyId) return;
  const ids = getTodayCompletedStoryIds();
  if (!ids.includes(storyId)) safeLocalStorageSetItem(DAILY_STORY_LOG_KEY, JSON.stringify({ date: getTodayDateKey(), ids: [...ids, storyId] }));
}

/** Returns false on re-reading, so repeated taps never award duplicate points. */
export function recordStoryRead(storyId: string): boolean {
  const ids = getReadStoryIds();
  if (ids.includes(storyId)) return false;
  return safeLocalStorageSetItem('believer_read_stories', JSON.stringify([...ids, storyId]));
}

export function getTodayCompletedStoriesCount(): number { return getTodayCompletedStoryIds().length; }
