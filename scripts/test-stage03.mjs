import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const dir=path.resolve('.ai_temp_scripts/stage03');mkdirSync(dir,{recursive:true});const out=path.join(dir,'appLinks.mjs');
await build({entryPoints:['src/lib/appLinks.ts'],outfile:out,bundle:true,format:'esm',platform:'node'});
const {prepareAppShare,GOOGLE_PLAY_URL,APP_PACKAGE_ID}=await import(pathToFileURL(out));
assert.equal(APP_PACKAGE_ID,'com.azkar.almumin');assert.equal(GOOGLE_PLAY_URL,'https://play.google.com/store/apps/details?id=com.azkar.almumin');
for(const text of ['ذكر مبارك','https://azkaralmumin.netlify.app',`المشاركة ${GOOGLE_PLAY_URL}`,'https://azkaralmumin.netlify.app/#/quran/1']){
 const payload=prepareAppShare('Title',text);assert.equal(payload.url,GOOGLE_PLAY_URL);assert(payload.clipboardText.includes(GOOGLE_PLAY_URL));
 assert(!payload.text.includes('netlify.app'));assert.equal((`${payload.text}\n${payload.url}`.match(/play\.google\.com/g)||[]).length,1);
}
for(const file of ['AppInfoModal.tsx','RateAndShareModal.tsx','SadaqahJariyah.tsx','Settings.tsx']){
 assert(!readFileSync('src/components/'+file,'utf8').includes('https://azkaralmumin.netlify.app'),file);
}
console.log('PASS stage03: official identity, one Play link per share payload, clipboard link, legacy URL replacement and component routing');
