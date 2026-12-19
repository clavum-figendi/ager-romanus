import {produceCommodity} from '../src/logistics.js';
import {waterNames} from '../src/watch-waters.js';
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
import {commission,districts,offers,quote} from '../src/market-day.js';
const order=(slot=0,supply=false)=>({type:'fair',slot,supply});
const make=(scenario='colony')=>createWorld(240,{...RULES,scenario,content:catalog});
test('all surveyed starts support local lots and actual cart paths',()=>{
 const seen=new Set();
 for(const scenario of SURVEYED){
  const w=createWorld(240,{...RULES,scenario,content:surveyedContent(catalog,make(scenario))});
  const id=w.geography.placeId,hash=stateHash(w);
  seen.add(id);assert.ok(districts[id],id);
  assert.equal(new Set(offers(w)).size,4);
  const q=quote(w,0,false),path=q.route.path;
  for(let i=1;i<path.length;i++){
   assert.equal(Math.abs(path[i].x-path[i-1].x)+Math.abs(path[i].y-path[i-1].y),1);
   if(i<path.length-1)assert.ok(path[i].road);
  }
  assert.equal(stateHash(w),hash);
  const paid=w.treasury;
  assert.ok(command(w,order()).ok,scenario);assert.equal(paid-w.treasury,q.fee);
  advance(w,8);validateWorld(w);assert.ok(!commission(w));assert.ok((q.good==='tools'?w.stats.resourceProduced.tools:w.stats.commodityProduced[q.good])>=q.qty);
 }
 assert.equal(seen.size,18);
});
test('orders lock quantities, transfer coin, consume materials once and survive save and replay',()=>{
 const w=make(),timber=w.timber,g=w.society.groups.find(g=>g.cohort===2),before=g.wealth;
 const q=quote(w,0,true);
 for(const c of [order(-1),order(4),order(2,1),{...order(),fee:0}])assert.equal(command(w,c).ok,false);
 assert.ok(command(w,order(0,true)).ok);assert.equal(w.timber,timber-q.units);
 assert.equal(g.wealth,before+q.fee);assert.equal(command(w,order()).ok,false);
 const copy=loadWorld(saveWorld(w));
 const bad=structuredClone(w);commission(bad).day++;assert.throws(()=>validateWorld(bad));
 for(const game of [w,copy]){
  advance(game,7);assert.ok(commission(game));advance(game,1);assert.equal(game.inventory.salt,q.qty);
  assert.ok(command(game,order(2)).ok);advance(game,8);validateWorld(game);
 }
 assert.equal(stateHash(w),stateHash(copy));assert.equal(stateHash(w),stateHash(playReplay(exportReplay(w))));
});
test('all rotating goods and materials settle against the public ledgers',()=>{
 const seen=new Set();
 for(let seed=0;seed<7;seed++)for(let slot=1;slot<4;slot++){
  const w=createWorld(seed,{...RULES,content:catalog}),q=quote(w,slot,true);
  if(seen.has(q.good))continue;
  seen.add(q.good);
  const key=q.input;
  if(Object.hasOwn(w.inventory,key)){
   assert.equal(command(w,order(slot,true)).ok,false);
   w.inventory[key]+=q.units;produceCommodity(w,key,q.units);
  }
  const before=w.logistics.ledger[key].consumed;
  assert.ok(command(w,order(slot,true)).ok,q.good);
  assert.equal(w.logistics.ledger[key].consumed,before+q.units);
  advance(w,8);validateWorld(w);
  assert.ok(w.logistics.ledger[q.good].produced>=q.qty);
 }
 assert.equal(seen.size,7);
});
