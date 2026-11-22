import assert from 'node:assert/strict';
import { Coordinates, CalculationMethod, PrayerTimes } from 'adhan';
import { calculatePrayerTimesForDate } from '../../src/services/prayerSchedule';

const saved = new Map<string, string>();
Object.assign(globalThis, { localStorage: {
  getItem: (key: string) => saved.get(key) ?? null,
  setItem: (key: string, value: string) => saved.set(key, value),
  removeItem: (key: string) => saved.delete(key),
}});
const store = await import('../../src/utils/storiesStorage');
const { isObsoleteCoreStorageKey } = await import('../../src/utils/storage');
const { getGregorianDate } = await import('../../src/lib/utils');
const displayed = getGregorianDate(new Date(2026, 10, 22, 12), 'ar').replace(/[٠-٩]/g, char => String('٠١٢٣٤٥٦٧٨٩'.indexOf(char)));
assert(displayed.includes('2026') && displayed.includes('نوفمبر'), displayed);
for (const key of ['believer_stories_preferences_v1', 'believer_story_daily_log_v1', 'believer_notif_sync_v1', 'believer_stage2_presentation_v1', 'believer_adhkar_defaults_v5_active', 'believer_settings_v31']) assert.equal(isObsoleteCoreStorageKey(key), false, key);
for (const key of ['believer_settings_v3', 'believer_backup_v3_2', 'believer_progress_v18']) assert.equal(isObsoleteCoreStorageKey(key), true, key);
for (const raw of ['null', '[]', '{broken', '{"fontSize":1000,"dailyGoal":100,"theme":"missing"}']) {
  saved.set('believer_stories_preferences_v1', raw);
  assert.deepEqual(store.getStoriesPreferences(), store.DEFAULT_STORIES_PREFS);
}
saved.set('believer_stories_preferences_v1', JSON.stringify({ theme: 'dark', fontFamily: 'qadasi', fontSize: 28, lineSpacing: 'relaxed', dailyGoal: 3, focusMode: true }));
assert.equal(store.getStoriesPreferences().theme, 'dark');
assert.equal(store.getStoriesPreferences().fontSize, 28);
assert.equal(store.getStoriesPreferences().dailyGoal, 3);
for (const raw of ['null', '{}', '{broken']) {
  saved.set('believer_read_stories', raw);
  assert.deepEqual(store.getReadStoryIds(), []);
}
assert.equal(store.recordStoryRead('first'), true);
assert.equal(store.recordStoryRead('first'), false);
assert.deepEqual(store.getReadStoryIds(), ['first']);
saved.set('believer_story_daily_log_v1', '{broken');
store.recordDailyStoryCompletion('first');
store.recordDailyStoryCompletion('first');
assert.equal(store.getTodayCompletedStoriesCount(), 1);
saved.set('believer_story_daily_log_v1', JSON.stringify({date: '1999-01-01', ids: ['old']}));
assert.equal(store.getTodayCompletedStoriesCount(), 0);
store.recordDailyStoryCompletion('second');
assert.deepEqual(store.getTodayCompletedStoryIds(), ['second']);

// The supplied card mapped method 1 to Egypt and 12 to Turkey. Regress against
// the Aladhan method IDs already used by notifications, including France at 12°.
const date = new Date(2026, 10, 22, 12);
const coords = new Coordinates(31.95, 35.93);
const karachi = new PrayerTimes(coords, date, CalculationMethod.Karachi());
assert.equal(+calculatePrayerTimesForDate(date, coords.latitude, coords.longitude, '1', '0').Fajr, +karachi.fajr);
const french = CalculationMethod.Other(); french.fajrAngle = french.ishaAngle = 12;
assert.equal(+calculatePrayerTimesForDate(date, coords.latitude, coords.longitude, '12', '0').Isha, +new PrayerTimes(coords, date, french).isha);
const original = calculatePrayerTimesForDate(date, 31.95, 35.93, '4', '0');
const adjusted = calculatePrayerTimesForDate(date, 31.95, 35.93, '4', '0', { Fajr: 7 }, true);
assert.equal(+adjusted.Fajr - +original.Fajr, 67 * 60_000);
console.log('PASS damaged story preferences, repeat-safe awards, local daily rollover and shared prayer methods/offsets');
