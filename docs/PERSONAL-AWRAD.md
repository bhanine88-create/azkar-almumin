# Personal Awrad — client phase 2

Release 1.1.15 (Android version code 27) extends the complete phase 1 baseline `client-phase-01-r02-20261114`. The supplied `personal-awrad-clean.zip` was integrated selectively; existing notification, app-link, settings and prayer-time code was preserved.

The section lives at `/personal-awrad`, with `/my-awrad` redirecting there. Its entry points are Home, the Adhkar hub and the drawer. It is intentionally excluded from Library. Existing saved Home layouts receive the new widget immediately after Prayer Times, while subsequent custom ordering remains respected.

## Data and daily counts

`usePersonalAwrad` exposes the local mutation API through AppContext. Its authoritative store is `personal_awrad_items_v1`, containing items, the current local calendar day, and a daily totals ledger. Individual counters roll over at local midnight, checked on focus/visibility and every 15 seconds. Resetting or deleting a card does not erase the day's earned total. Successful recitation also updates existing app points and daily statistics.

The store is separate from existing cloud progress. Personal awrad, local category names and their contents remain on the device unless the user exports or shares them. Exported JSON includes items, daily totals, categories and appearance preferences. Import validates the entire file before mutation, deduplicates by text, remaps per-card colors to restored IDs and rolls back all affected storage keys if a write fails. The editor limits imported files to 2 MB and the parser to 2,000 records. Preferences are restricted to known Personal Awrad keys and valid values.

## Content and sharing

`personalAwradSafety.ts` is scoped to this feature. It checks every editable field at the UI and persistence boundaries, including category names and backups. Existing unsafe records remain available for correction or deletion, with counting, automatic pace, copying and sharing disabled. Braces alone never exempt text from checks. Exact shipped devotional texts are trusted after syntax/link checks. The rules are deterministic local checks; they do not guarantee detection of every possible harmful phrase in every language.

Text sharing uses the existing central Google Play link helper. PNG cards are rendered with `html-to-image`. Native JSON and PNG export writes to Capacitor Cache and invokes Android's share sheet; the recipient or destination is chosen by the user. Browser exports download files locally. No external destination is selected by automated QA.

Focus mode defaults to silent. Ambient audio and automatic counting stop on leaving focus or unmounting; counting is suppressed while hidden. Haptics respect the existing user setting. Delayed sound cleanup captures the old audio nodes, so it cannot stop a newly selected sound.

## Localization and validation

`personalAwradTextKeys.json` maps Arabic UI labels to stable locale keys. `awradText` resolves the active language; a translation hook refreshes the component on language changes. All twelve existing locales include the feature's 509 UI keys. User-entered devotional texts and Arabic Quran/hadith content are preserved. English UI text was reviewed; other languages use local machine translation with reviewed core navigation labels. Functional and layout checks do not constitute a native-language editorial review.

Run with Node 22 and Java 21:

```powershell
npm run lint
node scripts/test-personal-awrad.mjs
node scripts/test-personal-awrad-locales.mjs
node scripts/test-phase01-review.mjs
node scripts/test-stage02.mjs
node scripts/test-stage04.mjs
node scripts/test-random-dhikr.mjs
npm run build:web
node scripts/sync-android.mjs
.\android\gradlew.bat -p android :app:assembleRelease :app:bundleRelease
```

Archived browser and emulator evidence is kept with the owner delivery, outside the source tree. Signing material stays local and is excluded from source archives. Each client revision receives a new commit/tag and archive; do not move earlier tags or overwrite earlier delivery files. Always increment the Android version code when issuing a later client revision, even when revising an older phase.
