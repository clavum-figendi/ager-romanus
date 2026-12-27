// node tools/check-labor.mjs /path/to/release/Ager-Romanus
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {startCampaign} from '../src/new-campaign.js';
import {constructionAllocation} from '../src/construction-labor.js';
import * as farm from '../src/agriculture-work.js';
const release=pathToFileURL(resolve(process.argv[2],'src')+'/');
const old=await import(new URL('agriculture-work.js',release));
const crews=await import(new URL('construction-labor.js',release));
let seed=240;
function below(limit){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 return Math.floor(seed*limit/2**32);
}
const w=startCampaign('cosa-218',{seed:240,era:1});
const a={crop:'grain',estate:0};
for(let n=0;n<10000;n++){
 w.day=below(3600);
 a.work=farm.createStapleWork(w,a);
 assert.deepEqual(a.work,old.createStapleWork(w,a));
 const e=w.estates[0];
 e.grain=below(500);e.seed=below(600);e.labor=below(100);
 const ratio=below(101),until=w.day+below(120);
 assert.equal(farm.workOutlook(w,a,ratio,until),old.workOutlook(w,a,ratio,until));
}
for(let n=0;n<500;n++){
 w.map.tiles=Array.from({length:below(600)},(_,id)=>({id,building:{
  progress:below(101),priority:below(10),crew:below(30),work:below(100),required:100
 }}));
 w.festivalUntil=w.day+below(2);
 w.baseLabor=below(2000);
 assert.deepEqual(constructionAllocation(w),crews.constructionAllocation(w));
}
console.log('Matched 10,000 seasonal forecasts and 500 construction queues');
