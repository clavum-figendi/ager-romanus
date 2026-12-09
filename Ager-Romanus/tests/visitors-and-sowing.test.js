import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,command,advance,constructionAllocation,validateWorld,saveWorld,loadWorld,stateHash,exportReplay,playReplay} from '../src/sim.js';

test('religious visitors contract finite regional grain through actual private transport, never instantaneous inventory',()=>{
 const w=createWorld(73,{contractRevision:'contracts-v1'}),actor=w.society.actors.find(a=>a.id===w.society.player),buyer=w.society.groups.find(g=>g.id===actor.group);
 const inventory=buyer.inventory,neighbors=w.neighbors.reduce((n,x)=>n+x.grain,0),privateStock=w.estates.reduce((n,x)=>n+x.grain,0);
 assert.equal(command(w,{type:'society.ritual',network:'sanctuary',source:'public'}).ok,true);
 assert.equal(buyer.inventory,inventory,'foreign grain cannot teleport into household inventory');
 const cargo=w.shipments.find(s=>s.to==='market');assert.ok(cargo,'existing private grain convoy carries the purchase');
 assert.equal(w.neighbors.reduce((n,x)=>n+x.grain,0),neighbors-cargo.quantity);
 assert.equal(w.estates.reduce((n,x)=>n+x.grain,0),privateStock);
 assert.equal(w.society.tenures.find(t=>t.estate===cargo.estate).owner,buyer.id);
 assert.ok(w.society.ledger.visitorGrain>0);assert.equal(validateWorld(w),true);
 const restored=loadWorld(saveWorld(w));
 const physical=x=>x.grain+x.estates.reduce((n,e)=>n+e.grain,0)+x.cohorts.reduce((n,c)=>n+c.inventory,0)+x.neighbors.reduce((n,c)=>n+c.grain,0)+x.shipments.filter(s=>s.status==='transit').reduce((n,s)=>n+s.quantity,0)+x.logistics.shipments.filter(s=>s.commodity==='grain'&&s.status!=='arrived').reduce((n,s)=>n+s.quantity,0);
 const initial=physical(w)-w.stats.produced-w.stats.regionalProduced+w.stats.consumed+w.stats.regionalConsumed+w.stats.losses+w.stats.grainExported;
 for(let i=0;i<20;i++){advance(w,1);assert.equal(physical(w),initial+w.stats.produced+w.stats.regionalProduced-w.stats.consumed-w.stats.regionalConsumed-w.stats.losses-w.stats.grainExported);}
 advance(restored,20);
 assert.equal(w.shipments.find(s=>s.id===cargo.id).status,'arrived');
 assert.equal(stateHash(restored),stateHash(w));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
 const closed=createWorld(73,{contractRevision:'contracts-v1'});for(const r of closed.routes)r.open=false;
 const before=closed.neighbors.map(n=>n.grain);
 assert.equal(command(closed,{type:'society.ritual',network:'sanctuary',source:'public'}).ok,true);
 assert.deepEqual(closed.neighbors.map(n=>n.grain),before);assert.equal(closed.shipments.length,0);assert.equal(closed.society.ledger.visitorGrain,0);
});
const options={rules:'living',evidenceProfile:'mediterranean-v1',contractRevision:'contracts-v1'};

test('staple sowing uses the actual shared construction allocation, including paused and enlarged crews',()=>{
 for(const crew of [0,24]){
  const w=createWorld(73,options);
  assert.equal(command(w,{type:'build',building:'well',tile:319}).ok,true);
  assert.equal(command(w,{type:'construction.set',tile:319,priority:10,crew}).ok,true);
  const initial=w.logistics.crops.map(a=>a.work.sow);
  const {allocations,remaining}=constructionAllocation(w);
  const ratio=Math.min(100,Math.floor(remaining*100/Math.max(1,w.baseLabor,w.estates.reduce((n,e)=>n+e.labor,0))));
  advance(w,1);
  assert.equal(w.stats.constructionLabor,allocations[319]);
  for(const [i,a] of w.logistics.crops.entries())assert.equal(a.work.sow-initial[i],w.estates[a.estate].labor*ratio,'sowing respects actual '+crew+'-worker request');
  assert.equal(validateWorld(w),true);
  const restored=loadWorld(saveWorld(w));advance(w,119);for(let i=0;i<119;i++)advance(restored,1);
  assert.equal(stateHash(restored),stateHash(w));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
 }
});

test('visitor import holds on later closure, pays a finite owner and delivers once after save/load',()=>{
 const w=createWorld(73,{contractRevision:'contracts-v1'});
 const buyer=w.society.groups.find(g=>g.id==='g3'),cash=buyer.wealth,foreignCash=w.neighbors.reduce((n,x)=>n+x.wealth,0);
 assert.equal(command(w,{type:'society.ritual',network:'sanctuary',source:'public'}).ok,true);
 const cargo=w.shipments[0];assert.ok(cargo);const paid=w.society.ledger.visitorMoney;
 assert.equal(buyer.wealth,cash-paid);assert.equal(w.neighbors.reduce((n,x)=>n+x.wealth,0),foreignCash+paid);
 for(const r of w.routes)r.open=false;
 advance(w,10);assert.equal(cargo.status,'transit');assert.equal(w.logistics.legacy[cargo.id].status,'held');assert.equal(w.stats.imported,0);
 const restored=loadWorld(saveWorld(w));for(const world of [w,restored]){for(const r of world.routes)r.open=true;advance(world,10);assert.equal(world.stats.imported,cargo.quantity);assert.equal(validateWorld(world),true);advance(world,1);assert.equal(world.stats.imported,cargo.quantity);}
 assert.equal(stateHash(w),stateHash(restored));
 for(const kind of ['no-estate','no-money']){
  const blocked=createWorld(73,{contractRevision:'contracts-v1'}),g=blocked.society.groups.find(g=>g.id==='g3');
  if(kind==='no-estate'){for(const t of blocked.society.tenures)if(t.owner===g.id){t.owner='g2';blocked.estates[t.estate].owner=2;}}
  else{g.wealth=0;blocked.cohorts[3].wealth=0;blocked.society.aggregate[3].wealth=0;}
  const grain=blocked.neighbors.map(n=>n.grain);
  assert.equal(command(blocked,{type:'society.ritual',network:'sanctuary',source:'public'}).ok,true);
  assert.deepEqual(blocked.neighbors.map(n=>n.grain),grain);assert.equal(blocked.shipments.length,0);assert.equal(blocked.society.ledger.visitorMoney,0);
 }
});

test('recurring funded sanctuary uses the same routed import and replays its pending convoy',()=>{
 const w=createWorld(73,{contractRevision:'contracts-v1'});
 assert.equal(command(w,{type:'society.calendar',network:'sanctuary',source:'public',enabled:true}).ok,true);
 advance(w,180);assert.ok(w.shipments.some(s=>s.depart===180&&s.to==='market'&&s.status==='transit'));
 assert.equal(validateWorld(w),true);assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});
