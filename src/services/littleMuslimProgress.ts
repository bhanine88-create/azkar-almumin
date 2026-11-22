import { safeLocalStorageGetItem } from "../utils/storage";

export const LITTLE_MUSLIM_PROGRESS_KEY = "little_muslim_progress_v1";

export interface LittleMuslimProgress {
  masteredDhikrIds: string[];
  dhikrCounts: Record<string, number>;
  favoriteDhikrIds: string[];
  memorizedSurahIds: string[];
  surahCounts: Record<string, number>;
  checkedWuduStepIds: string[];
  checkedSalahStepIds: string[];
  learnedSeerahIds: string[];
  learnedAqeedahIds: string[];
  practicedMannerIds: string[];
  answeredQuizIds: string[];
  prayersByDate: Record<string, string[]>;
  sunnahsByDate: Record<string, string[]>;
  dailyWirdByDate: Record<string, string[]>;
  wirdBonusDates: string[];
  prayerBonusDates: string[];
  salahStepsBonusAwarded: boolean;
  dailyChallengeDates: string[];
  completedStoryIds: string[];
  learnedNameIds: string[];
  completedGameRounds: number;
  kidTasbihTotal: number;
  bonusStars: number;
  studentName: string;
  avatarId: string;
}

export function emptyLittleMuslimProgress(): LittleMuslimProgress {
  return {
    masteredDhikrIds: [],
    dhikrCounts: {},
    favoriteDhikrIds: [],
    memorizedSurahIds: [],
    surahCounts: {},
    checkedWuduStepIds: [],
    checkedSalahStepIds: [],
    learnedSeerahIds: [],
    learnedAqeedahIds: [],
    practicedMannerIds: [],
    answeredQuizIds: [],
    prayersByDate: {},
    sunnahsByDate: {},
    dailyWirdByDate: {},
    wirdBonusDates: [],
    prayerBonusDates: [],
    salahStepsBonusAwarded: false,
    dailyChallengeDates: [],
    completedStoryIds: [],
    learnedNameIds: [],
    completedGameRounds: 0,
    kidTasbihTotal: 0,
    bonusStars: 0,
    studentName: "",
    avatarId: "scholar",
  };
}

function stringIds(value: unknown): string[] {
  return Array.isArray(value)
    ? [
        ...new Set(
          value.filter((item) => typeof item === "string" && item.length < 100)
        ),
      ]
    : [];
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : 0;
}

/** Older or damaged local records never prevent the section from opening. */
export function normalizeLittleMuslimProgress(
  value: unknown
): LittleMuslimProgress {
  const result = emptyLittleMuslimProgress();
  if (!value || typeof value !== "object" || Array.isArray(value))
    return result;
  const saved = value as Record<string, unknown>;
  for (const key of Object.keys(result) as (keyof LittleMuslimProgress)[]) {
    const initial = result[key];
    if (Array.isArray(initial))
      Object.assign(result, { [key]: stringIds(saved[key]) });
  }
  for (const key of ["dhikrCounts", "surahCounts"] as const) {
    const map = saved[key];
    if (map && typeof map === "object" && !Array.isArray(map)) {
      result[key] = Object.fromEntries(
        Object.entries(map).map(([id, value]) => [id, count(value)])
      );
    }
  }
  for (const key of [
    "prayersByDate",
    "sunnahsByDate",
    "dailyWirdByDate",
  ] as const) {
    const map = saved[key];
    if (map && typeof map === "object" && !Array.isArray(map)) {
      result[key] = Object.fromEntries(
        Object.entries(map)
          .filter(([day]) => /^\d{4}-\d{2}-\d{2}$/.test(day))
          .map(([day, ids]) => [day, stringIds(ids)])
      );
    }
  }
  result.completedGameRounds = count(saved.completedGameRounds);
  result.kidTasbihTotal = count(saved.kidTasbihTotal);
  result.bonusStars = count(saved.bonusStars);
  result.studentName =
    typeof saved.studentName === "string" ? saved.studentName.slice(0, 80) : "";
  result.avatarId =
    typeof saved.avatarId === "string" ? saved.avatarId : "scholar";
  result.prayerBonusDates = stringIds(
    saved.prayerBonusDates ??
      Object.entries(result.prayersByDate)
        .filter(([, ids]) => ids.length >= 5)
        .map(([day]) => day)
  );
  result.salahStepsBonusAwarded =
    saved.salahStepsBonusAwarded === true ||
    result.checkedSalahStepIds.length >= 10;
  return result;
}

export function readLittleMuslimProgress(): LittleMuslimProgress {
  try {
    return normalizeLittleMuslimProgress(
      JSON.parse(safeLocalStorageGetItem(LITTLE_MUSLIM_PROGRESS_KEY) || "null")
    );
  } catch {
    return emptyLittleMuslimProgress();
  }
}

export function littleMuslimStars(progress: LittleMuslimProgress): number {
  const dailyCount = (days: Record<string, string[]>) =>
    Object.values(days).reduce((total, ids) => total + ids.length, 0);
  return (
    progress.masteredDhikrIds.length * 10 +
    progress.memorizedSurahIds.length * 20 +
    (progress.checkedWuduStepIds.length +
      progress.checkedSalahStepIds.length +
      progress.learnedSeerahIds.length +
      progress.learnedNameIds.length) *
      5 +
    (progress.learnedAqeedahIds.length + progress.practicedMannerIds.length) *
      10 +
    (progress.answeredQuizIds.length +
      progress.completedStoryIds.length +
      progress.dailyChallengeDates.length) *
      15 +
    (dailyCount(progress.prayersByDate) +
      dailyCount(progress.sunnahsByDate) +
      dailyCount(progress.dailyWirdByDate)) *
      5 +
    progress.wirdBonusDates.length * 25 +
    progress.bonusStars
  );
}
