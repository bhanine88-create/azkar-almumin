/**
 * QuranEnc.com translations of the meanings of the Quran (IslamHouse partnership).
 *
 * Publication rules of the source, which this module is written around:
 *  - the translation text and its footnotes are stored and returned exactly as
 *    published: nothing is trimmed, reordered, normalised or corrected;
 *  - every translation keeps the version it was downloaded at, and the screen
 *    shows it next to the source name;
 *  - a copy is replaced when the source publishes a newer version.
 *
 * Sources: `/translations/list` (catalogue with versions) and
 * `/translation/sura/{key}/{n}` (one surah: used while reading and, 114 times,
 * for the offline download).
 */
const API = 'https://quranenc.com/api/v1';
const CATALOG_KEY = 'believer_quranenc_catalog_v1';
const DB_NAME = 'believer-quranenc-v1';

export interface QuranEncTranslation {
  key: string;
  language_iso_code: string;
  direction: 'ltr' | 'rtl';
  version: string;
  title: string;
  description: string;
  last_update: number;
}

export interface QuranEncAyah {
  aya: number;
  arabic: string;
  translation: string;
  footnotes: string;
}

export interface QuranEncSurah {
  key: string;
  sura: number;
  version: string;
  ayahs: QuranEncAyah[];
}

export interface QuranEncCatalog {
  items: QuranEncTranslation[];
  fetchedAt: number;
  fromCache: boolean;
}

export const QURANENC_HOME = 'https://quranenc.com';
export const quranEncPageUrl = (key: string) => `${QURANENC_HOME}/en/browse/${key}`;

async function fetchJson<T>(url: string, timeoutMs = 15000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`QuranEnc ${response.status}`);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/** The catalogue of translations with their current versions; the last good copy is used offline. */
export async function loadCatalog(): Promise<QuranEncCatalog> {
  try {
    const data = await fetchJson<{ translations: QuranEncTranslation[] }>(`${API}/translations/list`);
    const items = (data.translations || []).filter((t) => t.key && t.version && t.language_iso_code);
    const catalog = { items, fetchedAt: Date.now() };
    try { localStorage.setItem(CATALOG_KEY, JSON.stringify(catalog)); } catch { /* storage full: the next start refetches */ }
    return { ...catalog, fromCache: false };
  } catch (error) {
    try {
      const cached = JSON.parse(localStorage.getItem(CATALOG_KEY) || 'null');
      if (cached && Array.isArray(cached.items) && cached.items.length) return { ...cached, fromCache: true };
    } catch { /* fall through */ }
    throw error;
  }
}

/** The catalogue copy kept from the last successful fetch, for instant first paint. */
export function cachedCatalog(): QuranEncCatalog | null {
  try {
    const cached = JSON.parse(localStorage.getItem(CATALOG_KEY) || 'null');
    return cached && Array.isArray(cached.items) && cached.items.length ? { ...cached, fromCache: true } : null;
  } catch {
    return null;
  }
}

// ── IndexedDB: surahs by `${key}:${sura}`, translations by key ──
let dbPromise: Promise<IDBDatabase> | null = null;
function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('surahs');
        request.result.createObjectStore('translations');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    dbPromise.catch(() => { dbPromise = null; });
  }
  return dbPromise;
}
async function dbGet<T>(store: string, key: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(store).objectStore(store).get(key);
    request.onsuccess = () => resolve(request.result as T | undefined);
    request.onerror = () => reject(request.error);
  });
}
async function dbPutMany(store: string, entries: [string, unknown][]): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const os = tx.objectStore(store);
    for (const [key, value] of entries) os.put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
async function dbDeleteWhere(store: string, predicate: (key: string) => boolean): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const os = tx.objectStore(store);
    const cursorRequest = os.openKeyCursor();
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (!cursor) return;
      if (predicate(String(cursor.key))) os.delete(cursor.key);
      cursor.continue();
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export interface StoredTranslation {
  key: string;
  version: string;
  /** True once the whole translation (all 114 surahs) is on the device. */
  complete: boolean;
  downloadedAt: number;
}

export async function getStoredTranslation(key: string): Promise<StoredTranslation | undefined> {
  try { return await dbGet<StoredTranslation>('translations', key); } catch { return undefined; }
}

/**
 * One surah, from the device when its stored copy is at the catalogue's
 * version, otherwise from QuranEnc (and stored).
 */
export async function getSurah(translation: QuranEncTranslation, sura: number): Promise<QuranEncSurah> {
  const id = `${translation.key}:${sura}`;
  let stored: QuranEncSurah | undefined;
  try { stored = await dbGet<QuranEncSurah>('surahs', id); } catch { /* IndexedDB unavailable: fetch below */ }
  if (stored && stored.version === translation.version) return stored;
  try {
    const data = await fetchJson<{ result: { aya: string; arabic_text: string; translation: string; footnotes: string }[] }>(
      `${API}/translation/sura/${translation.key}/${sura}`
    );
    const surah: QuranEncSurah = {
      key: translation.key,
      sura,
      version: translation.version,
      ayahs: data.result.map((row) => ({
        aya: Number(row.aya),
        arabic: row.arabic_text,
        translation: row.translation,
        footnotes: row.footnotes ?? '',
      })),
    };
    try { await dbPutMany('surahs', [[id, surah]]); } catch { /* reading still works without the copy */ }
    return surah;
  } catch (error) {
    // Offline with an older stored copy: show it with ITS version, never the newer one.
    if (stored) return stored;
    throw error;
  }
}

/**
 * Downloads a whole translation for offline use: the 114 surah responses, four
 * at a time, each stored exactly as `getSurah` stores it (with its Arabic text).
 * A surah that fails keeps the download from being marked complete.
 */
export async function downloadWholeTranslation(translation: QuranEncTranslation, onProgress?: (done: number, total: number) => void): Promise<void> {
  const total = 114;
  let next = 1;
  let done = 0;
  let failed = 0;
  const worker = async () => {
    while (next <= total) {
      const sura = next++;
      try {
        // A stored copy at the current version is skipped by getSurah itself.
        await getSurah(translation, sura);
      } catch {
        failed++;
      }
      onProgress?.(++done, total);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (failed) throw new Error(`${failed} surahs could not be downloaded`);
  await dbPutMany('translations', [[translation.key, { key: translation.key, version: translation.version, complete: true, downloadedAt: Date.now() } satisfies StoredTranslation]]);
}

export async function deleteTranslation(key: string): Promise<void> {
  await dbDeleteWhere('surahs', (k) => k.startsWith(`${key}:`));
  await dbDeleteWhere('translations', (k) => k === key);
}

/** Translations whose stored copy is older than the catalogue's version. */
export async function outdatedTranslations(items: QuranEncTranslation[]): Promise<QuranEncTranslation[]> {
  const out: QuranEncTranslation[] = [];
  for (const item of items) {
    const stored = await getStoredTranslation(item.key);
    if (stored && stored.version !== item.version) out.push(item);
  }
  return out;
}
