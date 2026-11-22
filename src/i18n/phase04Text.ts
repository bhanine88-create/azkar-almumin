import i18next from 'i18next';
import keys from './phase04TextKeys.json';

/** Localize supplied UI labels; sacred recitation text stays in its original Arabic. */
export function phase04Text(text: string, values: Record<string, unknown> = {}): string {
  const key = (keys as Record<string, string>)[text];
  if (key && i18next.isInitialized) return String(i18next.t(key, { defaultValue: text, ...values }));
  return text.replace(/\{\{(\w+)\}\}/g, (_, name) => String(values[name] ?? ''));
}
