import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,command,advance,saveWorld,loadWorld,playReplay,stateHash,exportReplay,validateWorld} from '../src/sim.js';
import {ruralGeography} from '../src/hinterland-geo.js';
import {measuredRelief} from '../src/colony-relief.js';
import {FRONTIER_REGIONS} from '../src/frontier-region.js';
import {sightline} from '../src/lookout.js';
import {charterPlan,logisticsGraph} from '../src/logistics.js';
import {retained,retainerTerms} from '../src/retainer.js';

test('every named centre is dry, with measured elevations covering its survey and region',()=>{
 for(const id of ['ostia',...Object.keys(FRONTIER_REGIONS)]){
  const geo=ruralGeography({options:{},geography:{placeId:id}});
  assert.equal(geo?.cells.length,20,id);
  const {lon,lat}=geo.place;
  assert.ok(geo.onLand(lon,lat),id);
  const sheet=measuredRelief(id);
  assert.ok(sheet.min>=0&&sheet.max<5000&&sheet.min<sheet.max,id);
  const [w,s,e,n]=geo.bounds;
  for(const x of [w,e])for(const y of [s,n])assert.ok(Number.isFinite(sheet.sample(x,y)),id);
  if(id!=='ostia')assert.ok(Number.isFinite(measuredRelief(id,true).sample(lon,lat)),id);
  if(id==='alba-fucens')assert.ok(geo.town.elevation>850);
  if(id==='cosa')assert.ok(geo.town.elevation>70);
  if(id==='ostia')assert.ok(geo.town.elevation<10);
 }
 const north=sightline({lon:12,lat:40},[12,41]);
 assert.equal(north.bearing,0);assert.ok(Math.abs(north.km-111.2)<.1);
});

const rules={rules:'living',contractRevision:'contracts-v1'};
const hire={type:'retainer',route:0};
test('retainer changes first-leg freight and time, expires without disturbing cargo, replays and saves',()=>{
 const w=createWorld(240,rules),start=w.treasury,normal=charterPlan(w,0,100);
 const {advance:fee,rebate,saved}=retainerTerms(w.routes[0]);
 assert.ok(command(w,hire).ok);
 assert.equal(start-w.treasury,fee);
 const plan=charterPlan(w,0,100);
 assert.equal(normal.cost-plan.cost,rebate);
 assert.equal(normal.days-plan.days,saved);
 const copy=loadWorld(saveWorld(w));
 for(const game of [w,copy]){
  advance(game,29);
  assert.ok(command(game,{type:'convoy',r0:100,r1:0,r2:0,r3:0,r4:0,r5:0,r6:0,r7:0,limit:0}).ok);
  const due=game.logistics.legacy[0].due;
  advance(game,1);
  assert.equal(retained(game),undefined);
  assert.equal(game.logistics.legacy[0].due,due);
  assert.equal(logisticsGraph(game).edges.find(r=>r.id==='r0:a').cost,9);
  advance(game,9);
  assert.equal(game.stats.grainLedger.imports,100);
 }
 assert.equal(stateHash(w),stateHash(copy));
 assert.equal(stateHash(w),stateHash(playReplay(exportReplay(w))));
});
test('retainers reject invalid orders and corrupted contracts',()=>{
 const w=createWorld(240,rules);
 assert.equal(command(createWorld(),hire).ok,false);
 for(const route of [8,-1,'1'])assert.equal(command(w,{...hire,route}).ok,false);
 w.authority.trade=false;assert.equal(command(w,hire).ok,false);
 w.authority.trade=true;
 assert.ok(command(w,hire).ok);assert.equal(command(w,{...hire,route:1}).ok,false);
 retained(w).day++;assert.throws(()=>validateWorld(w));
});
