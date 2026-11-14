import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = path.resolve('.ai_temp_scripts/revision-1.0.15');
mkdirSync(dir, { recursive: true });
const output = path.join(dir, 'appLinks-review.mjs');
await build({ entryPoints: ['src/lib/appLinks.ts'], outfile: output, bundle: true, format: 'esm', platform: 'node' });
const { prepareAppShare, GOOGLE_PLAY_URL } = await import(pathToFileURL(output));
const internalLinks = [
  'https://localhost/#/adhkar/morning',
  'https://localhost',
  'http://localhost:5173/#/duas/quranic',
  'http://127.0.0.1:3000/#/sayings',
  'https://[::1]:8080/#/quran',
  'https://azkaralmumin.netlify.app/#/adhkar/evening',
  'https://play.google.com/store/apps/details?id=com.azkaralmumin.app',
];
for (const oldLink of internalLinks) {
  const source = `ذكر مبارك\nزيارة التطبيق: ${oldLink}`;
  const payload = prepareAppShare('مشاركة', source);
  assert.equal(payload.url, GOOGLE_PLAY_URL);
  assert(!payload.clipboardText.includes(oldLink), oldLink);
  assert.equal(payload.clipboardText.split(GOOGLE_PLAY_URL).length - 1, 1);
  assert.equal(`${payload.text}\n${payload.url}`.split(GOOGLE_PLAY_URL).length - 1, 1);
}
const repeated = prepareAppShare('', `${internalLinks[0]}\n${GOOGLE_PLAY_URL}\n${internalLinks[5]}`);
assert.equal(repeated.clipboardText.split(GOOGLE_PLAY_URL).length - 1, 1);
const reference = 'https://example.org/source?id=42';
assert(prepareAppShare('', `المصدر: ${reference}`).clipboardText.includes(reference));
assert(prepareAppShare('', 'https://localhost.example.org/reference').text.includes('https://localhost.example.org/reference'));
console.log('PASS client phase 1 review: no WebView/local/legacy app links, single Play link in text/copy/native payload, external references preserved');
