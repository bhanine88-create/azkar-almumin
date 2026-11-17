import type {
  PersonalWirdItem,
  PersonalWirdCategory,
  PersonalWirdTimeSlot,
} from "../types";
import { validateFieldsSafety } from "./personalAwradSafety";

export const PERSONAL_AWRAD_KEY = "personal_awrad_items_v1";
const CATEGORIES = new Set([
  "dhikr",
  "prophetic_dua",
  "quranic_dua",
  "salawat",
  "istighfar",
  "other",
]);
const SLOTS = new Set([
  "anytime",
  "daily",
  "emergency",
  "before_sleep",
  "morning",
  "evening",
  "after_prayer",
  "sleeping",
]);

export const newPersonalWirdId = () =>
  `pw_${
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now().toString(36)}_${Array.from(
      globalThis.crypto.getRandomValues(new Uint32Array(3)),
      (value) => value.toString(36)
    ).join("")}`
  }`;

const PAPER_IDS = [
  "auto",
  "amber",
  "mint",
  "sky",
  "lavender",
  "rose",
  "warm",
  "midnight_slate",
  "charcoal_obsidian",
  "forest_night",
  "deep_indigo",
  "royal_plum",
  "burgundy_wine",
  "espresso_dark",
];

function validPreference(key: string, value: string): boolean {
  const suffix = key.replace("personal_awrad_", "");
  const choices: Record<string, string[]> = {
    theme_v2: [
      "ruby",
      "emerald",
      "sapphire",
      "amber",
      "amethyst",
      "obsidian",
      "midnight_indigo",
      "deep_emerald_night",
      "dark_oud",
      "crimson_velvet",
    ],
    card_style_v1: [
      "lined_journal",
      "sticky_pastel",
      "bullet_grid",
      "botanical_parchment",
      "minimal_checklist",
      "glass_modern",
    ],
    default_paper_v1: PAPER_IDS,
    font_family_v1: ["Amiri", "Scheherazade New", "Tajawal", "Cairo"],
    layout_v1: ["auto", "single"],
    sort_v1: ["custom", "pinned_newest", "pending_first", "most_recited"],
    grouped_v1: ["true", "false"],
    hero_collapsed_v2: ["true", "false"],
  };
  if (choices[suffix]) return choices[suffix].includes(value);
  if (["font_size_v1", "line_height_v1", "grand_goal"].includes(suffix)) {
    const number = Number(value);
    return (
      value.trim() !== "" &&
      Number.isFinite(number) &&
      (suffix === "font_size_v1"
        ? Number.isInteger(number) && number >= 14 && number <= 38
        : suffix === "line_height_v1"
        ? number >= 1.6 && number <= 2.5
        : Number.isInteger(number) && number >= 10 && number <= 1000000)
    );
  }
  if (suffix === "custom_categories_v1") return true; // Validated below.
  const parsed = JSON.parse(value);
  if (suffix === "collapsed_cats_v1")
    return (
      parsed &&
      !Array.isArray(parsed) &&
      typeof parsed === "object" &&
      Object.entries(parsed).every(
        ([id, collapsed]) =>
          /^[\w-]{1,100}$/.test(id) && typeof collapsed === "boolean"
      )
    );
  if (suffix === "card_colors_v1")
    return (
      parsed &&
      !Array.isArray(parsed) &&
      typeof parsed === "object" &&
      Object.entries(parsed).every(
        ([id, color]) =>
          /^[\w-]{1,100}$/.test(id) &&
          typeof color === "string" &&
          PAPER_IDS.includes(color)
      )
    );
  if (suffix === "streak_v1")
    return (
      parsed &&
      Number.isSafeInteger(parsed.streakDays) &&
      parsed.streakDays >= 0 &&
      Number.isSafeInteger(parsed.bestStreak) &&
      parsed.bestStreak >= 0 &&
      typeof parsed.lastActiveDate === "string" &&
      (parsed.lastActiveDate === "" ||
        /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastActiveDate)) &&
      Array.isArray(parsed.activeDates) &&
      parsed.activeDates.every(
        (day: unknown) =>
          typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)
      )
    );
  return false;
}

export interface PersonalAwradStore {
  items: PersonalWirdItem[];
  day: string;
  dailyTotals: Record<string, number>;
}

export function personalDayKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

export function normalizePersonalWird(
  raw: unknown,
  validateContent = true
): PersonalWirdItem {
  if (!raw || typeof raw !== "object")
    throw new Error("بيانات الورد غير صالحة");
  const item = raw as Record<string, unknown>;
  if (item.sourceOrNote !== undefined && typeof item.sourceOrNote !== "string")
    throw new Error("بيانات الورد غير صالحة");
  if (
    typeof item.text !== "string" ||
    !item.text.trim() ||
    typeof item.title !== "string"
  ) {
    throw new Error("يرجى كتابة عنوان ونص صالحين للورد");
  }
  const sourceOrNote =
    typeof item.sourceOrNote === "string"
      ? item.sourceOrNote.trim()
      : undefined;
  if (validateContent) {
    const safety = validateFieldsSafety([item.title, item.text, sourceOrNote]);
    if (!safety.isSafe) throw new Error(safety.reasonAr);
  }
  const target = Number(item.targetCount);
  if (!Number.isInteger(target) || target < 1 || target > 10000)
    throw new Error("الهدف يجب أن يكون عدداً صحيحاً بين 1 و10000");
  const safeCount = (value: unknown) =>
    typeof value === "number" && Number.isSafeInteger(value) && value >= 0
      ? value
      : 0;
  const now = new Date().toISOString();
  const validDate = (value: unknown) =>
    typeof value === "string" && Number.isFinite(Date.parse(value))
      ? value
      : now;
  return {
    id:
      typeof item.id === "string" && /^[\w-]{1,100}$/.test(item.id)
        ? item.id
        : newPersonalWirdId(),
    title: item.title.trim(),
    text: item.text.trim(),
    sourceOrNote,
    category: (CATEGORIES.has(String(item.category))
      ? item.category
      : "other") as PersonalWirdCategory,
    timeSlot: (SLOTS.has(String(item.timeSlot))
      ? item.timeSlot
      : "anytime") as PersonalWirdTimeSlot,
    customCategoryId:
      typeof item.customCategoryId === "string" &&
      /^[\w-]{1,100}$/.test(item.customCategoryId)
        ? item.customCategoryId
        : undefined,
    targetCount: target,
    currentCount: safeCount(item.currentCount),
    totalRecitations: safeCount(item.totalRecitations),
    lastRecitedDate:
      typeof item.lastRecitedDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.lastRecitedDate)
        ? item.lastRecitedDate
        : undefined,
    isPinned: item.isPinned === true,
    createdAt: validDate(item.createdAt),
    updatedAt: validDate(item.updatedAt),
  };
}

export function rollPersonalDay(
  store: PersonalAwradStore,
  day = personalDayKey()
): PersonalAwradStore {
  if (store.day === day) return store;
  return {
    ...store,
    day,
    items: store.items.map((item) => ({
      ...item,
      currentCount: item.lastRecitedDate === day ? item.currentCount : 0,
    })),
  };
}

export function loadPersonalAwrad(
  legacy: PersonalWirdItem[] = []
): PersonalAwradStore {
  let raw: Partial<PersonalAwradStore> = { items: legacy };
  try {
    raw = JSON.parse(localStorage.getItem(PERSONAL_AWRAD_KEY) || "null") || raw;
  } catch {
    /* Keep legacy progress readable. */
  }
  const items: PersonalWirdItem[] = [];
  const ids = new Set<string>();
  for (const item of Array.isArray(raw.items) ? raw.items : []) {
    try {
      const normalized = normalizePersonalWird(item, false);
      if (ids.has(normalized.id)) normalized.id = newPersonalWirdId();
      ids.add(normalized.id);
      items.push(normalized);
    } catch {
      /* Malformed records cannot be rendered. */
    }
  }
  const dailyTotals = Object.fromEntries(
    Object.entries(raw.dailyTotals || {}).filter(
      ([date, count]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        Number.isSafeInteger(count) &&
        count >= 0
    )
  );
  const today = personalDayKey();
  if (!(today in dailyTotals))
    dailyTotals[today] = items.reduce(
      (total, item) =>
        item.lastRecitedDate === today
          ? Math.min(Number.MAX_SAFE_INTEGER, total + item.currentCount)
          : total,
      0
    );
  return rollPersonalDay({ items, day: raw.day || "", dailyTotals });
}

export interface PersonalAwradBackup {
  items: PersonalWirdItem[];
  preferences?: Record<string, string>;
  dailyTotals?: Record<string, number>;
}

export function parsePersonalAwradBackup(value: unknown): PersonalAwradBackup {
  const payload = value as {
    items?: unknown;
    preferences?: unknown;
    dailyTotals?: unknown;
  };
  const rawItems = Array.isArray(value) ? value : payload?.items;
  if (!Array.isArray(rawItems) || rawItems.length > 2000)
    throw new Error("ملف الأوراد غير صالح");
  const items = rawItems.map((item) => normalizePersonalWird(item));
  const preferences: Record<string, string> = {};
  if (
    payload?.preferences !== undefined &&
    (!payload.preferences ||
      typeof payload.preferences !== "object" ||
      Array.isArray(payload.preferences))
  )
    throw new Error("إعدادات النسخة المستوردة غير صالحة");
  if (payload?.preferences && typeof payload.preferences === "object") {
    for (const [key, value] of Object.entries(payload.preferences)) {
      if (
        !/^personal_awrad_[a-z0-9_]+$/.test(key) ||
        key === PERSONAL_AWRAD_KEY ||
        typeof value !== "string" ||
        value.length > 100000
      ) {
        throw new Error("إعدادات النسخة المستوردة غير صالحة");
      }
      try {
        if (!validPreference(key, value)) throw new Error();
      } catch {
        throw new Error("إعدادات النسخة المستوردة غير صالحة");
      }
      if (key === "personal_awrad_custom_categories_v1") {
        const categories = JSON.parse(value);
        if (
          !Array.isArray(categories) ||
          categories.length === 0 ||
          categories.length > 200
        )
          throw new Error("التصنيفات المستوردة غير صالحة");
        for (const category of categories) {
          if (
            typeof category?.id !== "string" ||
            !/^[\w-]{1,100}$/.test(category.id) ||
            ![
              "sun",
              "moon",
              "prayer",
              "sleep",
              "sparkles",
              "heart",
              "book",
              "star",
              "bookmark",
              "compass",
            ].includes(category.iconId) ||
            !["amber", "indigo", "emerald", "sky", "rose", "violet"].includes(
              category.colorId
            )
          )
            throw new Error("التصنيفات المستوردة غير صالحة");
          if (
            !category ||
            typeof category.name !== "string" ||
            !category.name.trim() ||
            !validateFieldsSafety([category.name]).isSafe
          )
            throw new Error("اسم التصنيف غير مناسب");
        }
        if (
          new Set(categories.map((category) => category.id)).size !==
          categories.length
        )
          throw new Error("التصنيفات المستوردة غير صالحة");
      }
      preferences[key] = value;
    }
  }
  const dailyTotals: Record<string, number> = {};
  if (
    payload?.dailyTotals !== undefined &&
    (!payload.dailyTotals ||
      typeof payload.dailyTotals !== "object" ||
      Array.isArray(payload.dailyTotals))
  )
    throw new Error("بيانات الورد غير صالحة");
  if (payload?.dailyTotals && typeof payload.dailyTotals === "object") {
    for (const [day, count] of Object.entries(payload.dailyTotals)) {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
        typeof count !== "number" ||
        !Number.isSafeInteger(count) ||
        count < 0
      )
        throw new Error("بيانات الورد غير صالحة");
      dailyTotals[day] = count;
    }
  }
  return { items, preferences, dailyTotals };
}

/** Roll back all keys if any write fails so imports cannot be half applied. */
export function persistPersonalAwrad(
  store: PersonalAwradStore,
  preferences: Record<string, string> = {}
): void {
  const values = {
    ...preferences,
    [PERSONAL_AWRAD_KEY]: JSON.stringify(store),
  };
  const previous = Object.fromEntries(
    Object.keys(values).map((key) => [key, localStorage.getItem(key)])
  );
  try {
    for (const [key, value] of Object.entries(values))
      localStorage.setItem(key, value);
  } catch {
    for (const [key, value] of Object.entries(previous)) {
      try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } catch {
        /* Storage remains unavailable. */
      }
    }
    throw new Error(
      "تعذر حفظ الأوراد على الجهاز. يرجى توفير مساحة تخزين ثم المحاولة مجدداً."
    );
  }
}

export function exportPersonalAwrad(
  items: PersonalWirdItem[]
): PersonalAwradBackup {
  const preferences: Record<string, string> = {};
  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index);
    if (key?.startsWith("personal_awrad_") && key !== PERSONAL_AWRAD_KEY)
      preferences[key] = localStorage.getItem(key) || "";
  }
  const stored = loadPersonalAwrad();
  return parsePersonalAwradBackup({
    items,
    preferences,
    dailyTotals: stored.dailyTotals,
  });
}
