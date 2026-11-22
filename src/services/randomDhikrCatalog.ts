import cards from "../data/randomDhikrCards.json";
import type { AppSettings } from "../types";

export const RANDOM_DHIKR_TEXTS = cards.map((card) => card.text);

/** Apply the client's replacement catalog once, keeping subsequent edits. */
export function migrateRandomDhikrCatalog(settings: AppSettings): AppSettings {
  if ((settings.randomDhikrCatalogVersion || 0) >= 2) return settings;
  return {
    ...settings,
    customRandomAdhkar: [...RANDOM_DHIKR_TEXTS],
    randomDhikrCatalogVersion: 2,
  };
}
