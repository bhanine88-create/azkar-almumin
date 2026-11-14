import type { AppSettings } from '../types';

/** One-time migration of the previous shipped defaults; named custom themes survive. */
export function migrateAdhkarPresentation(settings: AppSettings): AppSettings {
  const themes = { ...settings.adhkarCategoryThemes };
  if (!themes.morning || themes.morning === 'classicGold') themes.morning = 'offWhite';
  if (!themes.evening || themes.evening === 'emerald') themes.evening = 'offWhite';
  return {
    ...settings,
    adhkarTheme: !settings.adhkarTheme || settings.adhkarTheme === 'emerald' ? 'offWhite' : settings.adhkarTheme,
    adhkarCategoryThemes: themes,
    adhkarHideCompleted: false,
  };
}
