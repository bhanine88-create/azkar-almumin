/** Fields that hold Quran, hadith or supplication text: shown exactly as published. */
export const UNTRANSLATED_FIELDS = new Set(['evidence', 'source', 'arabicText', 'duaText']);
const HAS_ARABIC = /[\u0600-\u06FF]/;

/** Every Arabic string of `value` with its translation key (used by tests and the extractor). */
export function collectContentKeys(name: string, value: unknown, out: Record<string, string> = {}): Record<string, string> {
  const visit = (node: unknown, path: string, field: string) => {
    if (typeof node === 'string') {
      if (HAS_ARABIC.test(node) && !UNTRANSLATED_FIELDS.has(field)) out[path] = node;
    } else if (Array.isArray(node)) {
      node.forEach((child, index) => {
        const id = child && typeof child === 'object' && typeof (child as { id?: unknown }).id === 'string' ? (child as { id: string }).id : String(index);
        visit(child, `${path}.${id}`, field);
      });
    } else if (node && typeof node === 'object') {
      for (const [key, child] of Object.entries(node)) visit(child, `${path}.${key}`, key);
    }
  };
  visit(value, name, '');
  return out;
}
