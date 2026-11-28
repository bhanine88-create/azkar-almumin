import cards from "../data/randomDhikrCards.json";
import { completeDhikrList } from "../lib/dhikrText";
import type { AppSettings } from "../types";

export const RANDOM_DHIKR_TEXTS = cards.map((card) => card.text);

/** v2: the client's replacement catalog. v3: texts cut short are completed. */
export const RANDOM_DHIKR_CATALOG_VERSION = 3;

/**
 * Applies the client's replacement catalog once, then completes cut-short
 * texts in the saved list (v2 catalog entries and user additions) in place,
 * keeping the user's own additions, removals and order.
 */
export function migrateRandomDhikrCatalog(settings: AppSettings): AppSettings {
  const version = settings.randomDhikrCatalogVersion || 0;
  if (version >= RANDOM_DHIKR_CATALOG_VERSION) return settings;
  return {
    ...settings,
    customRandomAdhkar: version >= 2
      ? completeDhikrList(settings.customRandomAdhkar || [])
      : [...RANDOM_DHIKR_TEXTS],
    randomDhikrCatalogVersion: RANDOM_DHIKR_CATALOG_VERSION,
  };
}
