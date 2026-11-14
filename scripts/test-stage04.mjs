import assert from 'node:assert/strict';
import { build } from 'esbuild';import { mkdirSync } from 'node:fs';import path from 'node:path';import {pathToFileURL}from'node:url';
const dir=path.resolve('.ai_temp_scripts/stage04');mkdirSync(dir,{recursive:true});const out=path.join(dir,'timeline.mjs');
await build({entryPoints:['src/services/prayerTimeline.ts'],outfile:out,bundle:true,format:'esm',platform:'node'});const {prayerTimeline:timeline}=await import(pathToFileURL(out));
const times={Fajr:'05:00',Dhuhr:'12:00',Asr:'15:30',Maghrib:'18:00',Isha:'19:30'};
const at=(h,m,s=0)=>new Date(2026,10,14,h,m,s);
for(const [h,m,current,next]of[[4,59,null,'Fajr'],[5,0,'Fajr','Dhuhr'],[5,19,'Fajr','Dhuhr'],[5,20,null,'Dhuhr'],[12,0,'Dhuhr','Asr'],[19,49,'Isha','Fajr'],[19,50,null,'Fajr'],[23,0,null,'Fajr'],[0,5,null,'Fajr']]){
 const state=timeline(times,at(h,m));assert.equal(state.currentPrayerKey,current);assert.equal(state.nextPrayerKey,next);assert(state.remainingMs>0);assert(state.progress>=0&&state.progress<=100);
}
assert.equal(timeline(times,at(23,0)).remainingMs,6*3600000);
assert.equal(timeline(times,at(5,19,59)).currentPrayerKey,'Fajr');assert.equal(timeline(times,at(5,20)).currentPrayerKey,null);
assert.equal(timeline({},at(23,0)),null);assert.equal(timeline({...times,Isha:'07:30 PM'},at(19,40)).currentPrayerKey,'Isha');
console.log('PASS stage04: twenty-minute boundary, next Fajr across midnight, exact adhan, countdown alignment and invalid times');
