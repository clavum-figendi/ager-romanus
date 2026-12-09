import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,BUILDINGS,stateHash} from '../src/sim.js';
const free=(w,type)=>w.map.tiles.find(t=>t.owner==='public'&&!t.building&&!t.road&&(type==='quarry'||type==='mine'?t.terrain==='hill':type==='forester'?t.terrain==='forest':t.terrain==='grass'));

test('roads stimulate autonomous private homes using real materials and labour',()=>{
 const w=createWorld(); const before=w.map.tiles.filter(t=>t.building?.type==='housing').length;
 const t=w.map.tiles[13*28+18]; t.road=false;
 assert.equal(command(w,{type:'build',building:'road',tile:t.id}).ok,true);
 advance(w,90);assert.ok(w.stats.privateBuildings>0);assert.ok(w.map.tiles.filter(t=>t.building?.type==='housing').length>before);
 assert.ok(w.stats.constructionLabor>BUILDINGS.road.days*6);assert.ok(w.housing>504);
});

test('finite quarry and mining, smithing and renewable forestry form working resource chains',()=>{
 const w=createWorld();
 // Spatial extraction requires real haul access from hill works to civic streets.
 for(let y=4;y<=13;y++)w.map.tiles[y*28+5].road=true;
 for(let x=4;x<=7;x++)w.map.tiles[4*28+x].road=true;
 for(const type of ['quarry','mine','smithy','forester','pasture']) {
  assert.equal(command(w,{type:'build',building:type,tile:free(w,type).id}).ok,true,type);
 }
 const d={...w.deposits};advance(w,390);
 assert.ok(w.stats.resourceProduced.stone>0);assert.ok(w.deposits.stone<d.stone);
 assert.ok(w.stats.resourceProduced.iron>0);assert.ok(w.deposits.iron<d.iron);
 assert.ok(w.stats.resourceProduced.tools>0);assert.ok(w.stats.resourceProduced.timber>0);
 assert.ok(w.herds[1].count>=60);assert.ok(w.herds.every(h=>h.pasture>=0&&h.pasture<=100));
 const exhausted=createWorld();exhausted.deposits.stone=2;for(const d of exhausted.logistics.deposits.filter(d=>d.commodity==='stone'))d.remaining=0;exhausted.logistics.deposits.find(d=>d.commodity==='stone').remaining=2;
 command(exhausted,{type:'build',building:'quarry',tile:free(exhausted,'quarry').id});advance(exhausted,90);
 assert.equal(exhausted.deposits.stone,0);assert.equal(exhausted.stats.resourceProduced.stone,2);
});

test('external obligations remove labour, overlap harvest and offer meaningful petitions',()=>{
 const w=createWorld(240);advance(w,540);
 assert.ok(w.decisions.some(d=>d.kind==='levy'));assert.ok(w.routes.some(r=>r.closedUntil>w.day));
 const h=stateHash(w);assert.equal(command(w,{type:'decide',id:'missing',choice:'comply'}).ok,false);assert.equal(stateHash(w),h);
 assert.equal(command(w,{type:'levy',accept:true}).ok,true);assert.ok(w.activeLevy>0);assert.ok(w.labor<w.baseLabor);
 advance(w,60);assert.ok(w.stats.harvestHistory.at(-1).labor<100);
 advance(w,150);assert.equal(w.activeLevy,0);assert.ok(w.stats.levied>0);
});

test('petitions expose state-based consequences; festival moves food and interrupts work without piety meter',()=>{
 const w=createWorld(22,{climate:'dry'});advance(w,360);
 assert.ok(w.decisions.length>0);
 const d=w.decisions.find(d=>d.kind==='debt')??w.decisions[0];
 assert.equal(command(w,{type:'decide',id:d.id,choice:d.choices[0].id}).ok,true);assert.ok(!w.decisions.some(x=>x.id===d.id));
 const g=w.grain,coin=w.treasury,support=w.factions[2].support;
 assert.equal(command(w,{type:'festival'}).ok,true);assert.equal(w.grain,g-120);assert.equal(w.treasury,coin-100);assert.ok(w.factions[2].support>=support);assert.ok(w.festivalUntil>w.day);
 assert.equal(Object.hasOwn(w,'piety'),false);
});

test('maintenance costs real coin; missing funds and water expose persistent health and physical hazards',()=>{
 const w=createWorld(15);const before=w.treasury;advance(w,30);assert.ok(w.stats.maintenancePaid>0);assert.ok(w.stats.taxCollected>0);
 assert.equal(w.treasury,before+w.stats.taxCollected-w.stats.maintenancePaid+w.stats.privateMaterialSales);
 const poor=createWorld(15);poor.treasury=0;poor.taxRate=0;
 for(const t of poor.map.tiles) if(t.building?.type==='well') t.building=null;
 advance(poor,720);assert.ok(poor.health<w.health);assert.ok(poor.map.tiles.some(t=>t.building&&t.building.condition<100));assert.ok(poor.stats.hazards>0);
});
