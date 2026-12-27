import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,validateWorld,saveWorld,loadWorld,stateHash,exportReplay,playReplay} from '../src/sim.js';
import {advanceAgriculturalWork} from '../src/agriculture-work.js';
import {harvestCrops,commodityBalance} from '../src/logistics.js';
const options={rules:'living',evidenceProfile:'mediterranean-v1',contractRevision:'contracts-v1'};
test('baseline staple estates debit physical seed while sowing and persist incomplete work',()=>{
 const w=createWorld(73,options),before=w.stats.consumed;
 advance(w,1);
 const a=w.logistics.crops[0];assert.ok(a.work?.sow>0,'actual baseline grain estate accumulates sowing work');
 assert.ok(a.work.seedSpent>0);assert.ok(w.stats.consumed>before);
 const resumed=loadWorld(saveWorld(w));advance(w,119);advance(resumed,119);
 assert.equal(stateHash(w),stateHash(resumed));assert.ok(w.stats.lastHarvest>0);
 assert.equal(validateWorld(w),true);assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('late crop switches cannot replace a worked staple with instantaneous output',()=>{
 const w=createWorld(73,options);advance(w,89);
 const actor=w.society.actors.find(a=>a.id===w.society.player),estate=w.society.tenures.find(t=>t.owner===actor.group).estate;
 const other=Object.keys(w.content.crops).find(k=>k!=='grain');
 const before=stateHash(w),result=command(w,{type:'logistics.crop',estate,crop:other});
 assert.equal(result.ok,false);assert.equal(stateHash(w),before);
});

const localGrain=w=>w.grain+w.estates.reduce((n,e)=>n+e.grain,0);
test('equal levy absence during sowing versus idle has different later staple yields',()=>{
 const runs=[];
 for(const start of [211,151]){
  const w=createWorld(73,options),initial=localGrain(w);
  for(let day=1;day<=480;day++){
   w.day=day;w.activeLevy=day>=start&&day<start+20?Math.floor(w.baseLabor/2):0;
   advanceAgriculturalWork(w);if(day===120||day===480)harvestCrops(w);
  }
  assert.equal(localGrain(w)+w.stats.consumed-w.stats.produced,initial);
  assert.ok(w.logistics.crops.every(a=>a.work.tend>0&&a.work.harvest>0));
  assert.ok(Object.values(commodityBalance(w)).every(b=>b.error===0));
  runs.push(w);
 }
 assert.ok(runs[0].stats.lastHarvest<runs[1].stats.lastHarvest);
 assert.ok(runs[0].logistics.crops[0].work.sow<runs[1].logistics.crops[0].work.sow);
});
test('seed shortage cannot conjure grain or a fully sown field',()=>{
 const w=createWorld(73,options);for(const e of w.estates)e.grain=0;
 for(let day=1;day<=120;day++){w.day=day;advanceAgriculturalWork(w);}
 const before=w.stats.consumed;assert.equal(harvestCrops(w).total,0);
 assert.equal(w.stats.consumed,before);assert.ok(w.logistics.crops.every(a=>a.work.seedSpent===0&&a.work.sow===0));
 assert.ok(w.estates.every(e=>e.grain===0));
});
test('daily and accelerated real levy runs save and replay incomplete sowing, tending and harvest',()=>{
 for(const evidenceProfile of ['mediterranean-v1','legacy-v1']){
  const a=createWorld(73,{...options,evidenceProfile}),b=createWorld(73,{...options,evidenceProfile});
  for(let day=0;day<540;day++)advance(a,1);advance(b,540);
  for(const w of [a,b])assert.equal(command(w,{type:'levy',accept:true}).ok,true);
  for(const target of [590,695,790,835,840]){
   while(a.day<target)advance(a,1);advance(b,target-b.day);
   assert.equal(stateHash(a),stateHash(b));assert.equal(validateWorld(a),true);
   const saved=loadWorld(saveWorld(b));advance(saved,7);const ahead=loadWorld(saveWorld(b));for(let i=0;i<7;i++)advance(ahead,1);
   assert.equal(stateHash(saved),stateHash(ahead));
   assert.equal(stateHash(playReplay(exportReplay(b))),stateHash(b));
  }
 }
});
test('work records reject missing, unbounded or future work on import',()=>{
 const w=createWorld(73,options);advance(w,10);
 for(const change of [a=>delete a.work,a=>a.work.sow=1e9,a=>a.work.lastWorkDay=w.day+1,a=>a.work.extra=0,a=>a.work.harvest=1,a=>a.work.sow=10000]){
  const copy=structuredClone(w);change(copy.logistics.crops[0]);assert.throws(()=>validateWorld(copy),/agricultural|logistics/);
 }
});

test('a player can choose a lawful autumn crop at the start of establishment',()=>{
 const w=createWorld(73,options);advance(w,211);
 const actor=w.society.actors.find(a=>a.id===w.society.player),estate=w.society.tenures.find(t=>t.owner===actor.group).estate;
 const before=w.estates[estate].grain;
 assert.equal(command(w,{type:'logistics.crop',estate,crop:'barley'}).ok,true);
 assert.equal(w.estates[estate].grain,before-20);assert.equal(w.logistics.crops[estate].work,null);
 assert.equal(validateWorld(w),true);assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('physical seed debit equals the recorded expense and accumulated tending and reaping affect yield',()=>{
 const w=createWorld(73,options),before=w.estates.map(e=>e.grain),consumed=w.stats.consumed;
 w.day=1;advanceAgriculturalWork(w);
 const spent=w.logistics.crops.reduce((n,a,i)=>{assert.equal(before[i]-w.estates[i].grain,a.work.seedSpent);return n+a.work.seedSpent;},0);
 assert.equal(w.stats.consumed-consumed,spent);
 const quantities=[];
 for(const [start,length] of [[151,15],[301,15],[466,15]]){
  const run=createWorld(73,options);
  for(let day=1;day<=480;day++){
   run.day=day;run.activeLevy=day>=start&&day<start+length?Math.floor(run.baseLabor/2):0;
   advanceAgriculturalWork(run);if(day===120||day===480)harvestCrops(run);
  }
  quantities.push(run.stats.lastHarvest);
 }
 assert.ok(quantities[1]<quantities[0]);assert.ok(quantities[2]<quantities[0]);
});

test('contracts-v1 staple cycles conserve full regional grain and commodity stocks',()=>{
 const food=w=>w.grain+w.estates.reduce((n,e)=>n+e.grain,0)+w.cohorts.reduce((n,c)=>n+c.inventory,0)+w.neighbors.reduce((n,c)=>n+c.grain,0)+w.shipments.filter(s=>s.status==='transit').reduce((n,s)=>n+s.quantity,0);
 const w=createWorld(19,options),initial=food(w);
 for(let month=0;month<36;month++){
  if(w.levyDue>w.day&&w.grain>=200)assert.equal(command(w,{type:'levy',accept:true}).ok,true);
  advance(w,30);assert.equal(validateWorld(w),true);
  assert.equal(food(w),initial+w.stats.produced+w.stats.regionalProduced-w.stats.consumed-w.stats.regionalConsumed-w.stats.losses-w.stats.grainExported);
  assert.ok(Object.values(commodityBalance(w)).every(b=>b.error===0));
 }
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('crew reservations spill to larger maps and return to a small queue without stale records', async()=>{
 const {allocate,season}=await import('../src/labor-engine.js');
 const sites=Array.from({length:4096},(_,id)=>({id,building:{priority:id%2,crew:6,required:10,work:6}})).reverse();
 const before=season(0,120,-1);
 const {allocations,remaining}=allocate(sites,7,false);
 assert.equal(remaining,0);
 assert.deepEqual([allocations[0],allocations[1],allocations[3],allocations[5]],[0,4,3,0]);
 assert.deepEqual(allocate(sites.slice(-1),20,true),{allocations:{0:0},remaining:8});
 assert.deepEqual(allocate([],20,false),{allocations:{},remaining:20});
 assert.deepEqual(season(0,120,-1),before);
});
