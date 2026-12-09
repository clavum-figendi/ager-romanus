import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,saveWorld,loadWorld,validateWorld,stateHash} from '../src/sim.js';
const stock=w=>w.grain+w.estates.reduce((a,e)=>a+e.grain,0)+w.neighbors.reduce((a,e)=>a+e.grain,0)+w.cohorts.reduce((a,e)=>a+e.inventory,0)+w.shipments.filter(s=>s.status==='transit').reduce((a,e)=>a+e.quantity,0);

test('all explicit regional grain is conserved through harvest, aid, levy, transport, household meals and loss',()=>{
 const w=createWorld(240),initial=stock(w);command(w,{type:'diplomacy',neighbor:0,action:'aid'});command(w,{type:'festival'});command(w,{type:'ration',enabled:true});
 for(let month=0;month<120;month++) {
  if(w.levyDue>w.day&&w.grain>=200) command(w,{type:'levy',accept:true});
  if(w.grain<500) command(w,{type:'import',neighbor:1,quantity:300});
  advance(w,30);
  assert.equal(stock(w),initial+w.stats.produced+w.stats.regionalProduced-w.stats.consumed-w.stats.regionalConsumed-w.stats.losses-w.stats.grainExported,'month '+month);
  assert.equal(validateWorld(w),true);
 }
});

test('eight-year regression runs repeatably and remains playable with changed land use, debt and trade',()=>{
 const run=()=>{
  const w=createWorld(240,{climate:'dry'});command(w,{type:'build',building:'road',tile:11+12*28});command(w,{type:'diplomacy',neighbor:0,action:'road'});
  for(let i=0;i<96;i++) {
   if(w.levyDue>w.day&&w.grain>=200) command(w,{type:'levy',accept:true});
   if(w.cohorts[0].food<70&&w.grain>400) command(w,{type:'release',quantity:300});
   if(w.grain<800&&w.treasury>1200) command(w,{type:'import',neighbor:1,quantity:300});
   advance(w,30);
  }
  return w;
 };
 const w=run(),other=run();assert.equal(stateHash(w),stateHash(other));assert.equal(w.day,2880);
 assert.ok(w.stats.privateBuildings>0);assert.ok(w.stats.levied>0);assert.ok(w.stats.imported>0);assert.ok(w.cohorts[0].debt>0);assert.ok(w.population>300);
 assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
});

test('a century of unattended sandbox operation preserves integer invariant and bounded notifications',()=>{
 const w=createWorld(19);advance(w,36000);assert.equal(w.day,36000);assert.equal(validateWorld(w),true);assert.ok(w.events.length<=150);assert.ok(w.population>0);assert.ok(w.queue.length<100);
});
