import assert from 'node:assert/strict';
import fs from 'node:fs';

// Storage needs a browser-shaped object only when these modules are imported.
const saved = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  },
});
const { RANDOM_DHIKR_TEXTS, migrateRandomDhikrCatalog } = await import('../../src/services/randomDhikrCatalog');
const { emptyLittleMuslimProgress, normalizeLittleMuslimProgress, littleMuslimStars, readLittleMuslimProgress } = await import('../../src/services/littleMuslimProgress');
const input = JSON.parse(fs.readFileSync('src/data/randomDhikrCards.json', 'utf8'));
assert.equal(RANDOM_DHIKR_TEXTS.length, 60);
assert.deepEqual(RANDOM_DHIKR_TEXTS, input.map((item: { text: string }) => item.text));
assert.equal(new Set(RANDOM_DHIKR_TEXTS).size, 60);
const old = { customRandomAdhkar: ['legacy'], theme: 'dark', appLanguage: 'fr', notificationsEnabled: false } as any;
const migrated = migrateRandomDhikrCatalog(old);
assert.deepEqual(migrated.customRandomAdhkar, RANDOM_DHIKR_TEXTS);
assert.equal(migrated.theme, 'dark');
assert.equal(migrated.appLanguage, 'fr');
assert.equal(migrated.notificationsEnabled, false);
const customized = { ...migrated, customRandomAdhkar: ['custom after upgrade'] };
assert.strictEqual(migrateRandomDhikrCatalog(customized), customized);
assert.strictEqual(migrateRandomDhikrCatalog({ ...migrated, customRandomAdhkar: [] }).customRandomAdhkar?.length, 0);
assert.deepEqual(readLittleMuslimProgress(), emptyLittleMuslimProgress());
saved.set('little_muslim_progress_v1', '{broken');
assert.deepEqual(readLittleMuslimProgress(), emptyLittleMuslimProgress());
for (const value of [null, [], 10, 'bad']) assert.deepEqual(normalizeLittleMuslimProgress(value), emptyLittleMuslimProgress());
const progress = normalizeLittleMuslimProgress({
  masteredDhikrIds: ['d1', 'd1', null], memorizedSurahIds: ['s1'],
  prayersByDate: { '2026-11-22': ['fajr','dhuhr','asr','maghrib','isha'], invalid: [1] },
  dhikrCounts: { negative: -2, nan: NaN, infinite: Infinity, fraction: 2.9 }, bonusStars: 15,
});
assert.deepEqual(progress.masteredDhikrIds, ['d1']);
assert.deepEqual(progress.prayerBonusDates, ['2026-11-22']);
assert.deepEqual(progress.dhikrCounts, { negative: 0, nan: 0, infinite: 0, fraction: 2 });
assert.equal(littleMuslimStars(progress), 70);
console.log('PASS phase 3 catalog replacement, idempotent migration, damaged/legacy local progress and star totals');
