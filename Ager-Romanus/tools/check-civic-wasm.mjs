import {withOwnedParcels} from '../src/built.js';
// Differential audit of every constitutional opening, including generated towns.
// Optionally pass an earlier Ager-Romanus directory to check the original JS too.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {OPENINGS,IMAGINED,open} from './check-position.mjs';
import {advanceCivic as advance,stateHash} from '../src/sim.js';
import {loadRustCore,rustAdvance} from '../src/wasm-core.js';

const core=await loadRustCore(readFileSync(new URL('../src/wasm/ager_core.wasm',import.meta.url)));
const original=process.argv[2] && process.argv[2]!=='--owned' && await import(pathToFileURL(resolve(process.argv[2],'src/sim.js')));
const previous=original&&await import(pathToFileURL(resolve(process.argv[2],'src/new-campaign.js')));
const openings=[...OPENINGS,...IMAGINED];
let passed=0;
for(const opening of openings){
 try{
  const w=open(opening,240),js=structuredClone(w),old=previous?.startCampaign(opening.scenario,{seed:240,era:opening.era??0,charter:opening.charter??'citizen'});
  if(old)assert.equal(original.stateHash(old),stateHash(w),'initial households');
  assert.ok(w.constitution && w.options.civicRevision==='civic-v7');
  for(const stop of [1,30,180,360]){
   const days=stop-w.day;
   advance(js,days);
   if(process.argv.includes('--owned')){
    for(let i=0;i<days;i++)withOwnedParcels(w,()=>rustAdvance(core,w,1));
   }else rustAdvance(core,w,days);
   const hash=stateHash(js);
   assert.equal(stateHash(w),hash,'Wasm on day '+stop);
   if(old){original.advance(old,days);assert.equal(original.stateHash(old),hash,'previous release on day '+stop);}
  }
  console.log('PASS',opening.id,stateHash(w));passed++;
 }catch(error){console.error('FAIL',opening.id,error);process.exitCode=1;}
}
console.log(passed,'of',openings.length,'campaigns passed');
