// Compare civil dates, daily weather, river conditions and field moisture
// against a separate 4.8 checkout. Run from the Ager-Romanus directory.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {civil} from '../src/civil-calendar.js';
import {climates,localDay} from '../src/local-weather.js';
import {waterState} from '../src/river.js';
import {moisture} from '../src/furrows.js';

const prior=file=>import(pathToFileURL(resolve(process.argv[2],'src',file+'.js')));
const dates=await prior('civil-calendar'),weather=await prior('local-weather');
const river=await prior('river'),fields=await prior('furrows');
let days=0,skies=0;
for(const even of [false,true]){
 for(const start of [240,214,190,168,146,64,47,46,45,1,0]){
  // Sample intercalations, both extra months and the Julian transition.
  const last=360*(Math.max(0,start-45)+3);
  for(let day=0;day<=last;day+=day>=last-1900?1:31){
   assert.deepEqual(civil(day,start,even),dates.civil(day,start,even));
   days++;
  }
 }
}
for(const placeId of [...Object.keys(climates),'unlisted']){
 for(const outlook of ['fair','dry','rain','storm']){
  const world={seed:0xfedcba98,geography:{placeId},weather:outlook,constitution:true};
  for(let day=0;day<=720;day++){
   world.day=day;
   assert.deepEqual(localDay(world),weather.localDay(world));
   assert.equal(waterState(world),river.waterState(world));
   const band=day%10;
   assert.equal(moisture(world,band),fields.moisture(world,band));
   skies++;
  }
 }
}
console.log(days,'civil dates and',skies,'daily weather, water and moisture records matched');
