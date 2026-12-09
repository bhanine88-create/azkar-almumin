import { useEffect, useMemo, useState } from 'react';
import { UNTRANSLATED_FIELDS } from './contentKeys';

export { collectContentKeys } from './contentKeys';

/**
 * Translations of long-form educational content (fasting fiqh, Hajj and Umrah),
 * kept out of the main locale files: each language is its own small JSON file
 * (`content/<namespace>.<lang>.json`) that loads on demand. Arabic is the
 * source text in the data modules, so it needs no file.
 *
 * Keys follow the data's own shape: `ARRAY_NAME.<id or index>.<field>`, with a
 * further `.<index>` for string lists. Quran and hadith text (`evidence`,
 * `source`) and the Arabic supplications are never translated, and anything
 * missing from a translation file simply stays in Arabic.
 */
export type ContentNamespace = 'fasting' | 'hajj';

const loaders = import.meta.glob('./content/*.json', { import: 'default' }) as Record<string, () => Promise<Record<string, string>>>;
const cache = new Map<string, Record<string, string>>();


async function loadContent(ns: ContentNamespace, lang: string): Promise<Record<string, string> | null> {
  if (lang === 'ar') return null;
  const id = `${ns}.${lang}`;
  const hit = cache.get(id);
  if (hit) return hit;
  const loader = loaders[`./content/${id}.json`];
  if (!loader) return null;
  try {
    const data = await loader();
    cache.set(id, data);
    return data;
  } catch {
    return null;
  }
}

function applyTranslations<T>(name: string, value: T, table: Record<string, string>): T {
  const visit = (node: unknown, path: string, field: string): unknown => {
    if (typeof node === 'string') return !UNTRANSLATED_FIELDS.has(field) && table[path] ? table[path] : node;
    if (Array.isArray(node)) {
      return node.map((child, index) => {
        const id = child && typeof child === 'object' && typeof (child as { id?: unknown }).id === 'string' ? (child as { id: string }).id : String(index);
        return visit(child, `${path}.${id}`, field);
      });
    }
    if (node && typeof node === 'object') {
      return Object.fromEntries(Object.entries(node).map(([key, child]) => [key, visit(child, `${path}.${key}`, key)]));
    }
    return node;
  };
  return visit(value, name, '') as T;
}

/**
 * `data` (the Arabic source constant `name`) in the app's language. Arabic and
 * languages without a file return `data` itself, so nothing re-renders for them.
 */
export function useLocalizedContent<T>(ns: ContentNamespace, name: string, data: T, lang: string): T {
  const [table, setTable] = useState<Record<string, string> | null>(() => cache.get(`${ns}.${lang}`) ?? null);
  useEffect(() => {
    let alive = true;
    if (lang === 'ar') { setTable(null); return; }
    loadContent(ns, lang).then((loaded) => { if (alive) setTable(loaded); });
    return () => { alive = false; };
  }, [ns, lang]);
  return useMemo(() => (table && lang !== 'ar' ? applyTranslations(name, data, table) : data), [table, lang, name, data]);
}
