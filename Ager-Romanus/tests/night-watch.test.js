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
import {watchModel} from '../src/watch-model.js';
import {localBrief} from '../src/watch-ui.js';
import {beat,crews,protectedSites} from '../src/quarter.js';
import {fireRisk,dailyFire,ignite} from '../src/fire.js';
import {feverReview,groundMonth,floodSite} from '../src/settlement-geography.js';
import {getBuildings} from '../src/content.js';
import {roll} from '../src/kernel.js';

const make=(scenario='colony')=>createWorld(240,{...RULES,scenario,content:catalog});
const order=(tile,duty='fire')=>({type:'quarter',tile,duty});
test('all surveyed starts support local briefings and dry stations, read-only even when no sites are exposed',()=>{
 const seen=new Set();
 for(const scenario of SURVEYED){
  const w=createWorld(240,{...RULES,scenario,content:surveyedContent(catalog,make(scenario))});
  const id=w.geography.placeId,hash=stateHash(w);
  seen.add(id);assert.ok(localBrief[id],id);assert.ok(waterNames(w).length,id);
  for(const duty of ['fire','flood','fever']){
   const m=watchModel(w,duty);
   if(duty==='fire')assert.ok(m.hot.length,scenario);
   if(m.hot.length){
    assert.notEqual(m.best,null,scenario+' '+duty);
    const plan=m.preview(m.best);
    assert.ok(plan.count>0);
    assert.ok([...plan.reach.keys()].every(k=>w.map.tiles[k].terrain!=='water'||w.map.tiles[k].road));
   }
  }
  assert.equal(stateHash(w),hash);
 }
 assert.equal(seen.size,18);
});
test('a bridge opens the beat, a climb costs an extra step and the path never wraps rows',()=>{
 const tiles=Array.from({length:18},(_,id)=>({id,x:id%9,y:Math.floor(id/9),terrain:id%9===4?'water':'grass',elevation:0,road:id<9&&id!==4}));
 const map={width:9,height:2,tiles};
 assert.ok(!beat(map,0).has(8));
 tiles[4].road=true;assert.equal(beat(map,0).get(8),8);
 tiles[5].elevation=1;assert.ok(!beat(map,0).has(8));
});
test('contracts cost once, survive a save, protect 60 days and replay without silent renewal',()=>{
 const w=make(),cash=w.treasury,id=watchModel(w,'fire').best;
 assert.ok(command(w,order(id)).ok);assert.equal(cash-w.treasury,48);
 for(const bad of [order(id),order(-1),order(id,'bad'),{...order(id),fee:1}])assert.equal(command(w,bad).ok,false);
 assert.ok(command(w,order(id,'fever')).ok);
 assert.equal(command(w,order(id,'flood')).ok,false);
 const bad=structuredClone(w);crews(bad)[0].day++;assert.throws(()=>validateWorld(bad));
 advance(w,32);
 const copy=loadWorld(saveWorld(w));
 for(const game of [w,copy]){
  advance(game,28);assert.ok(protectedSites(game,'fire').has(id));
  advance(game,1);assert.equal(crews(game).length,0);
 }
 assert.equal(stateHash(w),stateHash(copy));
 assert.equal(stateHash(w),stateHash(playReplay(exportReplay(w))));
});
test('a lamp patrol limits real fire damage without stacking',()=>{
 const w=make(),id=watchModel(w,'fire').hot[0],t=w.map.tiles[id];
 const role=k=>getBuildings(w)[k].role;
 const before=fireRisk(w,t,role),condition=t.building.condition;
 assert.ok(command(w,order(id)).ok);
 assert.equal(fireRisk(w,t,role),Math.max(0,before-10));
 ignite(w,id);dailyFire(w,role);
 assert.equal(t.building.condition,condition-3);
});
test('guarded banks avoid a storm hit and care reduces seasonal health losses',()=>{
 const w=make('cosa-218'),t=w.map.tiles.find(t=>floodSite(w.map,t));
 assert.ok(t);
 w.weather='storm';
 for(w.day=1;w.day<200;w.day++){
  const r=roll(w,'flood',w.day*4096+t.id,100);
  if(r>=10&&r<40)break;
 }
 const next=structuredClone(w);
 assert.ok(command(w,order(t.id,'flood')).ok);
 for(const game of [w,next])groundMonth(game,{},()=>{},[],()=>{});
 assert.equal(t.building.condition-next.map.tiles[t.id].building.condition,6);
 const home=w.map.tiles.find(t=>t.building?.type==='housing');
 home.elevation=1;w.day=240;
 const loss=feverReview(w,[home],w.day).loss;
 assert.ok(command(w,order(home.id,'fever')).ok);
 assert.ok(feverReview(w,[home],w.day).loss<loss);
});
