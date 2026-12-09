import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,validateWorld,saveWorld,loadWorld,stateHash,exportReplay,playReplay} from '../src/sim.js';
import {immersiveContent} from '../src/immersive-campaign.js';
import {canonicalHash} from '../src/kernel.js';
import {connectedRoads,hasRoadAccess} from '../src/transport-graph.js';
import {commodityBalance} from '../src/logistics.js';
import {resolveContent} from '../src/content.js';

const scenarios=['colony','harbor','wartime-218'];
const vacant=w=>w.map.tiles.filter(t=>t.owner==='private'&&t.terrain==='grass'&&!t.building&&!t.road);
const city=scenario=>createWorld(240,{content:immersiveContent(),scenario});
const persistent=w=>{
 assert.equal(validateWorld(w),true);
 for(const b of Object.values(commodityBalance(w)))assert.equal(b.error,0);
 assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
};

for(const scenario of scenarios)test(`expanded ${scenario} has bounded serviced private lots without changing existing civic or rural geometry`,()=>{
 const w=city(scenario),free=vacant(w),reached=connectedRoads(w.map);
 assert.ok(free.length>=4&&free.length<=16,'leave enough vacant private plots for housing and a workshop');
 for(const t of free){
  assert.equal(hasRoadAccess(w.map,t.id,reached),true);
  assert.ok(t.x>=40&&t.x<=48&&t.y>=26&&t.y<=29,'private lots stay on the eastern urban approach, outside the civic learning space');
  assert.equal(t.estateId,undefined);
 }
 // Revert only new ownership to bind every other tile property to the reviewed map.
 const original=structuredClone(w.map);for(const t of free)original.tiles[t.id].owner='public';
 assert.equal(canonicalHash(original),scenario==='harbor'?'db2af53974399669':'55987a069db168f6');
 assert.equal(w.map.tiles[4095].owner,'public');
 assert.equal(command(w,{type:'build',building:'well',tile:4095}).ok,true);
});

const food=w=>w.grain+w.estates.reduce((n,e)=>n+e.grain,0)+w.cohorts.reduce((n,c)=>n+c.inventory,0)+w.neighbors.reduce((n,c)=>n+c.grain,0)+w.shipments.filter(s=>s.status==='transit').reduce((n,s)=>n+s.quantity,0);
const conserved=(w,initial)=>{
 assert.equal(food(w),initial+w.stats.produced+w.stats.regionalProduced-w.stats.consumed-w.stats.regionalConsumed-w.stats.losses-w.stats.grainExported);
 for(const b of Object.values(commodityBalance(w)))assert.equal(b.error,0);
};
const ok=(w,c)=>assert.equal(command(w,c).ok,true,JSON.stringify(c));

for(const scenario of scenarios)test(`expanded ${scenario} autonomously funds housing on day 30 and completes it across native save/replay`,()=>{
 const w=city(scenario),initial=food(w),d=w.content.buildings.housing;
 advance(w,30);
 const lot=w.map.tiles.find(t=>t.building?.private&&t.building.type==='housing');
 assert.ok(lot,'the real monthly review must start housing without commands');
 assert.equal(lot.building.started,30);assert.equal(lot.building.progress,0);
 assert.equal(w.stats.privateMaterialSales,d.cost);
 assert.ok(w.logistics.ledger.timber.consumed>=d.timber);assert.ok(w.logistics.ledger.stone.consumed>=d.stone);
 conserved(w,initial);persistent(w);
 const restored=loadWorld(saveWorld(w));advance(w,35);advance(restored,35);
 assert.equal(stateHash(restored),stateHash(w));assert.equal(lot.building.progress,100);assert.ok(w.housing>=532);
 conserved(w,initial);persistent(w);
 console.log(JSON.stringify({probe:'fixed-autonomous-housing',scenario,day:65,tile:lot.id,started:lot.building.started,progress:lot.building.progress,housing:w.housing,materialSales:w.stats.privateMaterialSales,hash:stateHash(w)}));
});

for(const scenario of scenarios)test(`expanded ${scenario} crowding credit triggers material-backed investment, not only a treasury debit`,()=>{
 const w=city(scenario),initial=food(w);
 // A normal public road completion invokes the existing investment review.
 // In wartime it shifts slower construction off the monthly boundary, so
 // credit can be tested with no unfinished building blocking the review.
 if(scenario==='wartime-218')ok(w,{type:'build',building:'road',tile:31*64+36});
 advance(w,30);
 while(w.map.tiles.some(t=>t.building?.private&&t.building.progress<100)&&w.day<90)advance(w,1);
 assert.ok(w.day<90);const decision=w.decisions.find(d=>d.kind==='crowding');assert.ok(decision);
 const control=loadWorld(saveWorld(w)),treasury=w.treasury,wealth=w.cohorts[3].wealth,timber=w.timber,stone=w.stone,sales=w.stats.privateMaterialSales,d=w.content.buildings.housing;
 ok(control,{type:'decide',id:decision.id,choice:'wait'});
 assert.equal(control.map.tiles.some(t=>t.building?.private&&t.building.progress<100),false);
 ok(w,{type:'decide',id:decision.id,choice:'credit'});
 const lot=w.map.tiles.find(t=>t.building?.private&&t.building.progress===0);assert.ok(lot,'credit must immediately commission a real new private building');
 assert.equal(lot.building.started,w.day);assert.equal(lot.building.type,'housing');
 assert.equal(w.treasury,treasury-120+d.cost);assert.equal(w.cohorts[3].wealth,wealth+120-d.cost);
 assert.equal(w.timber,timber-d.timber);assert.equal(w.stone,stone-d.stone);assert.equal(w.stats.privateMaterialSales,sales+d.cost);
 conserved(w,initial);persistent(w);persistent(control);
 const started=w.day,restored=loadWorld(saveWorld(w));advance(w,35);advance(restored,35);
 assert.equal(stateHash(w),stateHash(restored));assert.equal(lot.building.progress,100);conserved(w,initial);persistent(w);
 console.log(JSON.stringify({probe:'fixed-crowding-credit',scenario,started,tile:lot.id,grant:120,purchasedMaterials:d.cost,netTreasurySpent:120-d.cost,progress:lot.building.progress,hash:stateHash(w)}));
});

const workshopContent=immersiveContent(resolveContent([{manifest:{id:'test.immersive-workshop',version:'1.0.0',dependencies:{}},content:{commodities:{pottery:{name:'Pottery',unit:'jar',initial:0}},buildings:{kiln:{name:'Private kiln',cost:20,timber:2,stone:1,days:2,description:'A craft shop',history:'Gameplay assumption',placeable:true,role:'producer',visual:'smithy',production:{inputs:{timber:1},outputs:{pottery:3},labor:2}}}}}]));
for(const scenario of scenarios)test(`expanded ${scenario} commissions a valid mod workshop and conserves actual inputs/output through save/replay`,()=>{
 const w=createWorld(240,{content:workshopContent,scenario}),initial=food(w),target=vacant(w)[0];assert.ok(target);
 const before=stateHash(w);assert.equal(command(w,{type:'build',building:'kiln',tile:target.id}).ok,false);assert.equal(stateHash(w),before);
 let pending=null,restored=null;
 for(let month=1;month<=10;month++){
  advance(w,30);conserved(w,initial);assert.equal(validateWorld(w),true);
  const kiln=w.map.tiles.find(t=>t.building?.type==='kiln');
  if(kiln&&kiln.building.progress<100&&!pending){pending=kiln.id;restored=loadWorld(saveWorld(w));persistent(w);}
  else if(restored)advance(restored,30);
 }
 assert.notEqual(pending,null,'real private commissioning must be reachable');
 const kiln=w.map.tiles[pending];assert.equal(kiln.owner,'private');assert.equal(kiln.building.private,true);assert.equal(kiln.building.progress,100);
 assert.ok(w.stats.commodityProduced.pottery>0);assert.ok(w.inventory.pottery>0,'public purchases transfer actual private output');
 assert.ok(w.logistics.ledger.timber.consumed>3*w.content.buildings.housing.timber+2,'workshop consumes timber beyond construction');
 assert.equal(stateHash(restored),stateHash(w));persistent(w);
 console.log(JSON.stringify({probe:'fixed-private-workshop',scenario,day:w.day,tile:kiln.id,started:kiln.building.started,progress:kiln.building.progress,potteryProduced:w.stats.commodityProduced.pottery,publicPottery:w.inventory.pottery,hash:stateHash(w)}));
});
