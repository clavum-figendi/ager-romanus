import test from 'node:test';import assert from 'node:assert/strict';
import {createWorld,advance,command,validateWorld,stateHash,saveWorld,loadWorld,exportReplay,playReplay} from '../src/sim.js';
import {resolveContent} from '../src/content.js';import {commodityBalance,logisticsGraph} from '../src/logistics.js';
import {canonicalHash} from '../src/kernel.js';
const food=w=>w.grain+w.estates.reduce((n,e)=>n+e.grain,0)+w.cohorts.reduce((n,c)=>n+c.inventory,0)+w.neighbors.reduce((n,c)=>n+c.grain,0)+w.shipments.filter(s=>s.status==='transit').reduce((n,s)=>n+s.quantity,0);
test('monthly grain and all commodity balances conserve real production, cargo and consumption for ten years',()=>{
 const w=createWorld(19),initial=food(w);
 for(let y=4;y<=13;y++)w.map.tiles[y*28+5].road=true;
 for(let x=4;x<=7;x++)w.map.tiles[4*28+x].road=true;
 for(const type of ['quarry','mine','smithy']){const t=w.map.tiles.find(t=>t.owner==='public'&&!t.building&&(type==='smithy'?t.terrain==='grass':t.terrain==='hill'));assert.ok(command(w,{type:'build',building:type,tile:t.id}).ok);}
 for(let month=0;month<120;month++){
  if(w.levyDue>w.day&&w.grain>=200)command(w,{type:'levy',accept:true});
  advance(w,30);assert.equal(validateWorld(w),true);
  assert.equal(food(w),initial+w.stats.produced+w.stats.regionalProduced-w.stats.consumed-w.stats.regionalConsumed-w.stats.losses-w.stats.grainExported);
  for(const b of Object.values(commodityBalance(w)))assert.equal(b.error,0);
 }
 assert.ok(w.stats.resourceProduced.iron>0);assert.ok(w.logistics.shipments.some(s=>s.status==='arrived'));
 assert.equal(w.logistics.monthAudits.length,120);
});
test('private workshops use connected land, existing capital and actual inputs, never public placement on private ground',()=>{
 const db=resolveContent([{manifest:{id:'test.workshops',version:'1.0.0',dependencies:{}},content:{commodities:{pottery:{name:'Pottery',unit:'jar',initial:0}},buildings:{kiln:{name:'Private kiln',cost:20,timber:2,stone:1,days:2,description:'A craft shop',history:'Gameplay assumption',placeable:true,role:'producer',visual:'smithy',production:{inputs:{timber:1},outputs:{pottery:3},labor:2}}}}}]);
 const w=createWorld(240,{content:db});const t=w.map.tiles.find(t=>t.owner==='private'&&t.terrain==='grass'&&!t.building&&!t.road),h=stateHash(w);
 assert.equal(command(w,{type:'build',building:'kiln',tile:t.id}).ok,false);assert.equal(stateHash(w),h);
 advance(w,300);assert.ok(w.map.tiles.some(t=>t.owner==='private'&&t.building?.type==='kiln'));
 assert.ok(w.stats.commodityProduced.pottery>0);assert.ok(w.inventory.pottery>0,'public purchases debit treasury and transfer privately produced pottery');assert.ok(w.logistics.landValues.some(v=>v.value>150));
 assert.equal(commodityBalance(w).pottery.error,0);assert.equal(validateWorld(w),true);
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});
test('chronology changes strategic security, actual freight prices and military labour demand without imposing famine',()=>{
 const w=createWorld(240,{scenario:'wartime-218',historyMode:'chronology'}),control=createWorld(240,{scenario:'wartime-218',historyMode:'counterfactual'});
 advance(w,210);advance(control,210);assert.ok(w.logistics.strategic.applied.includes('world.hannibal-italy'));assert.equal(food(w),food(control));
 assert.ok(logisticsGraph(w).edges.find(e=>e.id==='r0:a').cost>logisticsGraph(control).edges.find(e=>e.id==='r0:a').cost);
 advance(w,330);advance(control,330);assert.ok(command(w,{type:'levy',accept:true}).ok);assert.ok(command(control,{type:'levy',accept:true}).ok);assert.ok(w.activeLevy>Math.floor(w.baseLabor/5));
 assert.equal(validateWorld(w),true);
});
test('hostile logistics commands and rehashed saves cannot forge stock, paths, ownership or nested schemas',()=>{
 const w=createWorld(),h=stateHash(w);let calls=0;const getter={};Object.defineProperty(getter,'type',{enumerable:true,get(){calls++;return 'logistics.trade';}});
 for(const c of [getter,{type:'logistics.constructor'},{type:'logistics.__proto__'},{type:'logistics.extract',tile:0,workers:0},{type:'logistics.crop',estate:3,crop:'__proto__'},{type:'logistics.trade',commodity:'tools',quantity:1,direction:'buy',free:true}]){assert.equal(command(w,c).ok,false);assert.equal(stateHash(w),h);}assert.equal(calls,0);
 const text=saveWorld(w);
 for(const change of [s=>{s.logistics.stores[0].goods.grain=1;},s=>{s.logistics.stores[0].goods.tools=1;},s=>{s.logistics.crops[0].crop='missing';},s=>{s.logistics.deposits.push(s.logistics.deposits[0]);},s=>{s.logistics.market.hidden={};},s=>{s.deposits.stone++;}]){const e=JSON.parse(text);change(e.state);e.checksum=canonicalHash(e.state);assert.throws(()=>loadWorld(JSON.stringify(e)));}
});
test('canonical ten-year daily and fast runs, save continuation and authored journal replay are identical',()=>{
 const a=createWorld(91),b=createWorld(91);command(a,{type:'society.calendar',network:'domestic',enabled:true,source:'owned'});command(b,{type:'society.calendar',network:'domestic',enabled:true,source:'owned'});
 advance(a,3600);for(let d=0;d<3600;d++)advance(b,1);assert.equal(stateHash(a),stateHash(b));
 assert.equal(stateHash(playReplay(exportReplay(a))),stateHash(a));const restored=loadWorld(saveWorld(a));advance(a,60);advance(restored,60);assert.equal(stateHash(a),stateHash(restored));
});
