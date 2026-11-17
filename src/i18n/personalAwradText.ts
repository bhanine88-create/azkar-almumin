import i18next from 'i18next';
import keys from './personalAwradTextKeys.json';

/** Resolve shipped UI labels at render time, including theme metadata. */
export function awradText(text: unknown, values: Record<string, unknown> = {}): string {
  if (typeof text !== 'string' || !text) return '';
  const key = (keys as Record<string, string>)[text];
  if (!key || !i18next.isInitialized) return text.replace(/\{\{(\w+)\}\}/g, (_, name) => String(values[name] ?? ''));
  return String(i18next.t(key, { defaultValue: text, ...values }));
}
