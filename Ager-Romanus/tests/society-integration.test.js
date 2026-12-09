import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,stateHash} from '../src/sim.js';
import {createSociety,advanceSociety,validateSociety,executeSocietyCommand,readSociety} from '../src/society.js';
const stock=w=>w.grain+w.estates.reduce((n,e)=>n+e.grain,0)+w.neighbors.reduce((n,e)=>n+e.grain,0)+w.cohorts.reduce((n,c)=>n+c.inventory,0)+w.shipments.filter(s=>s.status==='transit').reduce((n,s)=>n+s.quantity,0);
const act=(w,name,fields)=>executeSocietyCommand(w,{type:'society.'+name,...fields});

test('ritual work absence reduces actual harvest labour rather than merely changing a religious counter',()=>{
 const a=createWorld(240),b=createWorld(240);a.society=createSociety(a);b.society=createSociety(b);
 advance(a,239);advanceSociety(a);advance(b,239);advanceSociety(b);
 assert.equal(act(a,'ritual',{network:'sanctuary',source:'owned'}).ok,true);
 assert.ok(a.labor<b.labor);
 advance(a,1);advanceSociety(a);advance(b,1);advanceSociety(b);
 assert.ok(a.stats.harvest<b.stats.harvest,'absence changes estate production');
});

test('manual core-hook campaign conserves grain through two years of actual household economy, rituals, trade and tenure',()=>{
 for(const seed of [1,91,240]){
  const w=createWorld(seed);w.society=createSociety(w);const initial=stock(w),journal=w.journal.length;
  assert.equal(act(w,'split',{group:'g1',count:40,name:'Sanctuary tenants'}).ok,true);
  assert.equal(act(w,'lease',{estate:3,tenant:'g1',rent:20,days:360}).ok,true);
  assert.equal(act(w,'charity',{source:'owned',group:'g0',quantity:120}).ok,true);
  assert.equal(act(w,'calendar',{network:'civic',enabled:true,source:'public'}).ok,true);
  assert.equal(act(w,'enquire',{neighbor:0,source:'merchant',subject:'grain'}).ok,true);
  assert.equal(w.journal.length,journal,'module leaves single journaling to core');
  for(let day=1;day<=720;day++){
   advance(w,1);advanceSociety(w);
   assert.equal(validateSociety(w),true,'day '+day);
   const ledger=w.stats.grainLedger;
   assert.equal(w.grain,ledger.initial+ledger.harvest+ledger.imports-ledger.releases-ledger.rations-ledger.festivals-ledger.aid-ledger.losses);
   assert.equal(stock(w),initial+w.stats.produced+w.stats.regionalProduced-w.stats.consumed-w.stats.regionalConsumed-w.stats.losses-w.stats.grainExported,'physical grain, seed '+seed+', day '+day);
   for(const c of w.cohorts)for(const key of ['count','wealth','debt','inventory'])assert.equal(w.society.groups.filter(g=>g.cohort===c.id).reduce((n,g)=>n+g[key],0),c[key]);
  }
  assert.ok(w.stats.consumed>0);assert.ok(w.stats.produced>0);
  assert.ok(w.society.ledger.ritualFood>0);assert.ok(w.society.ledger.rent>0);
  const restored=JSON.parse(JSON.stringify(w));assert.equal(stateHash(w),stateHash(restored));
  advance(w,30);advanceSociety(w);advance(restored,30);advanceSociety(restored);assert.equal(stateHash(w),stateHash(restored));
  assert.ok(readSociety(w,{strict:true}).observations.some(o=>o.subject==='grain'));
 }
});
