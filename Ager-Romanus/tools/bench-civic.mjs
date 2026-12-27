// node tools/bench-civic.mjs [release directory] [prior port directory] [last port directory]
// Each engine receives a fresh clone of the same town. Exclude loading and
// hashing, include all per-day boundary work, alternate order to limit JIT bias.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {startCampaign} from '../src/new-campaign.js';
import {advanceCivic as advance,stateHash} from '../src/sim.js';
import {loadCivicCore,rustAdvance} from '../src/wasm-core.js';
const core=await loadCivicCore();
const engines={};
if(process.argv[2])engines.original=(await import(pathToFileURL(resolve(process.argv[2],'src/sim.js')))).advance;
if(!process.argv[3])engines.jsClock=advance;
for(const [i,path] of process.argv.slice(3).entries()){
 const dir=resolve(path,'src');
 const old=await import(pathToFileURL(resolve(dir,'wasm-core.js')));
 const previous=await old.loadCivicCore();
 engines[i?'previous'+(i+1):'previous']=(w,n)=>old.rustAdvance(previous,w,n);
}
engines.wasm=(w,n)=>rustAdvance(core,w,n);
const clock=()=>{
 if(!process.threadCpuUsage)return performance.now();
 const {user,system}=process.threadCpuUsage();return (user+system)/1000;
};
console.log(process.version,process.threadCpuUsage?'Main thread CPU ms':'Wall ms');
for(const [town,era] of [['cosa-218',1],['tarraco-218',0],['fregellae-209',0]]){
 const initial=startCampaign(town,{seed:240,era});
 assert.ok(initial.constitution);
 const samples={}, order=Object.keys(engines);
 let expected;
 for(let round=0;round<=5;round++){
  for(const name of order){
   const w=structuredClone(initial),run=engines[name],start=clock();
   for(let day=0;day<360;day++)run(w,1);
   const elapsed=clock()-start,hash=stateHash(w);
   expected??=hash;
   assert.equal(hash,expected,town+' '+name);
   if(round)(samples[name]??=[]).push(elapsed);
  }
  order.push(order.shift());
 }
 const ms=Object.fromEntries(order.map(name=>[name,Number(samples[name].sort((a,b)=>a-b)[2].toFixed(2))]));
 console.log(town,expected,ms);
}

// Compare linear memory sizes independently of timings. The browser
// loads only the small version for a new local civic campaign.
const {readFileSync}=await import('node:fs');
const {loadRustCore}=await import('../src/wasm-core.js');
const combined=await loadRustCore(readFileSync(new URL('../src/wasm/ager_core.wasm',import.meta.url)));
const small=await loadCivicCore();
for(const [name,engine] of Object.entries({small,combined})){
 const w=startCampaign('cosa-218',{seed:240,era:1});
 const bytes=()=>engine.civic.rules.memory.buffer.byteLength;
 const beforeYear=bytes();
 rustAdvance(engine,w,360);
 console.log(name,'linear memory bytes',{beforeYear,day360:bytes()});
}
