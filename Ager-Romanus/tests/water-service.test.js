import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,validateWorld,stateHash,saveWorld,loadWorld,exportReplay,playReplay} from '../src/sim.js';
import {surveyedContent,SURVEYED} from '../src/surveyed-towns.js';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
import {enlargedContent} from '../src/enlarged-content.js';

const catalog = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', chronicleRevision: 'local-v1', hazardRevision: 'spatial-v1', contractRevision: 'contracts-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
import {command} from '../src/sim.js';
import {waterPlan} from '../src/water-plan.js';
import {serviceSites,houseOutlook} from '../src/settlement.js';
import {rounds} from '../src/water-service.js';
const make=(scenario='colony')=>createWorld(240,{...RULES,scenario,content:catalog});
const surveyed=scenario=>createWorld(240,{...RULES,scenario,content:surveyedContent(catalog,make(scenario))});
test('Every surveyed colony has a reachable street and a permanent water project',()=>{
 const missing=[];
 for(const scenario of SURVEYED){
  const w=surveyed(scenario),hash=stateHash(w),plan=waterPlan(w),well=waterPlan(w,'well');
  const q=plan.ranked[0];
  if(!q||q.issue||!well.ranked.some(a=>!a.issue)){missing.push([scenario,q?.issue??'no route',well.ranked[0]?.issue]);continue;}
  assert.equal(stateHash(w),hash);
  assert.ok(plan.sites.water.includes(q.path[0]));
  assert.equal(q.path.at(-1).id,q.tile);
  assert.ok(command(w,q.cmd).ok);
  const s=serviceSites(w);
  for(const id of q.homes){
   assert.ok(s.carried.has(id));
   assert.ok(!houseOutlook(w,w.map.tiles[id],s).lacking?.startsWith('water'));
  }
  validateWorld(w);
 }
 assert.deepEqual(missing,[]);
});
test('rounds reallocate, charge once, persist and expire on schedule',()=>{
 const w=surveyed('colony'),q=waterPlan(w).ranked[0],cash=w.treasury;
 for(const bad of [{...q.cmd,tile:-1},{...q.cmd,fee:0},{...q.cmd,tile:2.5}])assert.equal(command(w,bad).ok,false);
 assert.ok(command(w,q.cmd).ok);assert.equal(cash-w.treasury,q.fee);
 assert.equal(command(w,q.cmd).ok,false);
 const broken=structuredClone(w);rounds(broken)[0].day++;assert.throws(()=>validateWorld(broken));
 const dry=structuredClone(w);for(const t of serviceSites(dry).water)t.building.condition=0;
 assert.equal(serviceSites(dry).carried.size,0);
 const copy=loadWorld(saveWorld(w));
 for(const game of [w,copy]){
  advance(game,89);assert.equal(rounds(game).length,1);
  advance(game,1);assert.equal(rounds(game).length,0);validateWorld(game);
 }
 assert.equal(stateHash(w),stateHash(copy));assert.equal(stateHash(w),stateHash(playReplay(exportReplay(w))));
});
test('two teams do not double count and public orders require spending authority',()=>{
 const w=surveyed('placentia-218'),a=waterPlan(w).ranked[0];
 w.authority.spend=false;
 assert.equal(command(w,a.cmd).ok,false);
 assert.equal(command(w,{type:'fair',slot:0,supply:false}).ok,false);
 w.authority.spend=true;
 assert.ok(command(w,a.cmd).ok);
 const b=waterPlan(w).ranked[0];assert.ok(command(w,b.cmd).ok);
 const p=waterPlan(w);assert.equal(p.carried.size,a.homes.length+b.homes.length);
 assert.ok(p.ranked[0]);assert.equal(command(w,p.ranked[0].cmd).ok,false);
});
test('a recommended permanent well is built by the normal construction system',()=>{
 const w=surveyed('colony'),q=waterPlan(w,'well').ranked[0];
 assert.ok(command(w,q.cmd).ok);advance(w,30);
 assert.equal(w.map.tiles[q.tile].building.progress,100);
 for(const id of q.homes)assert.ok(waterPlan(w).served.has(id));
 validateWorld(w);
});
