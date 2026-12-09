import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,command,advance,saveWorld,loadWorld,stateHash,validateWorld,exportReplay,playReplay} from '../src/sim.js';
import {advanceLogistics,executeLogisticsCommand} from '../src/logistics.js';
import {provincialContent,provincialDuty} from '../src/provincial-scenario.js';

const aid = await import('../src/regional-aid.js').catch(e=>{
 if(e.code==='ERR_MODULE_NOT_FOUND')return {};
 throw e;
});
function world(){return createWorld(73,{contractRevision:'contracts-v1'});}

test('regional aid debits actual freight and grain, credits only its recipient on arrival once',()=>{
 assert.equal(typeof aid.dispatchRegionalAid,'function','regional aid dispatch must be implemented');
 const w=world(),n=w.neighbors[0],grain=w.grain,coins=w.treasury,stock=n.grain,trust=n.trust,memories=n.memories.length,others=w.neighbors.slice(1).map(n=>n.grain);
 assert.equal(aid.regionalAidIssue(w,0),null);
 assert.deepEqual(aid.dispatchRegionalAid(w,0),{ok:true});
 const cargo=w.logistics.shipments[0];
 assert.equal(w.grain,grain-200);assert.equal(w.stats.grainLedger.aid,200);
 assert.ok(w.logistics.freight>0);assert.equal(w.treasury,coins-w.logistics.freight);
 assert.equal(cargo.quantity,200);assert.equal(cargo.to,'n0');assert.equal(cargo.purpose,'aid');
 assert.equal(n.grain,stock);assert.equal(n.trust,trust);assert.equal(n.memories.length,memories);
 for(let day=1;day<=40;day++){w.day=day;advanceLogistics(w);}
 assert.equal(cargo.status,'arrived');assert.equal(n.grain,stock+200);
 assert.equal(n.trust,Math.min(100,trust+15));assert.equal(n.memories.length,memories+1);
 assert.equal(w.society.relations[0].trust,n.trust);
 assert.deepEqual(w.neighbors.slice(1).map(n=>n.grain),others);
 const before=stateHash(w);advanceLogistics(w);assert.equal(stateHash(w),before);
});


test('in-transit aid survives actual save/load and deterministic core continuation',()=>{
 const w=world();assert.deepEqual(aid.dispatchRegionalAid(w,2),{ok:true});
 assert.equal(validateWorld(w),true);
 const resumed=loadWorld(saveWorld(w));assert.equal(stateHash(resumed),stateHash(w));
 advance(w,40);advance(resumed,40);
 assert.equal(w.logistics.shipments[0].status,'arrived');
 assert.equal(stateHash(resumed),stateHash(w));assert.equal(validateWorld(w),true);
});

function rejectUnchanged(w,neighbor,code){
 const before=stateHash(w);
 assert.equal(aid.regionalAidIssue(w,neighbor).code,code);assert.equal(stateHash(w),before);
 assert.equal(aid.dispatchRegionalAid(w,neighbor).code,code);assert.equal(stateHash(w),before);
}
test('aid rejects invalid recipients, missing authority, stock, funds and closed departure without mutation',()=>{
 for(const neighbor of [-1,4,0.5,'0',null,{},NaN])rejectUnchanged(world(),neighbor,'NEIGHBOR');
 for(const capability of ['spend','trade']){const w=world();w.authority[capability]=false;rejectUnchanged(w,0,'AUTHORITY');}
 const empty=world();empty.grain=199;rejectUnchanged(empty,0,'GRAIN');
 const poor=world();poor.treasury=0;rejectUnchanged(poor,0,'FUNDS');
 const closed=world();closed.routes.forEach(r=>r.open=false);rejectUnchanged(closed,0,'ROUTE');
 for(const w of [closed,poor,empty]){
  const before=stateHash(w);assert.equal(command(w,{type:'diplomacy',neighbor:0,action:'aid'}).ok,false);
  assert.equal(stateHash(w),before,'command rejection must not journal or mutate');
 }
 rejectUnchanged(createWorld(73),0,'UNAVAILABLE');
});

test('aid competes for real active-leg capacity and rejects a full route without mutation',()=>{
 const w=world();w.routes.forEach(r=>{r.open=r.id===0;r.capacity=200;r.condition=100;});
 assert.deepEqual(aid.dispatchRegionalAid(w,0),{ok:true});
 rejectUnchanged(w,0,'ROUTE');
});

test('closure after departure holds cargo at its actual node and save/load resumes once',()=>{
 const w=world(),n=w.neighbors[0],trust=n.trust,memories=n.memories.length;
 assert.deepEqual(aid.dispatchRegionalAid(w,0),{ok:true});
 const cargo=w.logistics.shipments[0],firstDue=cargo.due;
 w.routes.forEach(r=>r.open=false);
 advance(w,firstDue);
 assert.equal(cargo.status,'held');assert.notEqual(cargo.node,'city');assert.equal(cargo.edge,null);
 assert.equal(n.memories.length,memories);assert.equal(n.trust,trust);
 assert.equal(validateWorld(w),true);
 const resumed=loadWorld(saveWorld(w));
 for(const candidate of [w,resumed]){candidate.routes.forEach(r=>r.open=true);advance(candidate,40);}
 assert.equal(cargo.status,'arrived');assert.equal(n.memories.filter(m=>m.action==='aid').length,1);
 assert.equal(stateHash(w),stateHash(resumed));assert.equal(validateWorld(w),true);
});

test('aid cargo save validation rejects altered purpose, recipient, quantity and position',()=>{
 const w=world();aid.dispatchRegionalAid(w,0);
 for(const change of [s=>s.purpose='remit',s=>s.to='city',s=>s.to='n4',s=>s.quantity=201,s=>s.commodity='timber',s=>s.status='held',s=>s.path.reverse(),s=>s.edge=null]){
  const candidate=structuredClone(w);change(candidate.logistics.shipments[0]);
  assert.throws(()=>validateWorld(candidate),/Invalid|Disconnected|Wrong/);
 }
 const legacy=structuredClone(w);delete legacy.options.contractRevision;
 assert.throws(()=>validateWorld(legacy),/Invalid/);
 const duplicated=structuredClone(w),extra=structuredClone(duplicated.logistics.shipments[0]);
 extra.id=duplicated.logistics.nextShipment++;duplicated.logistics.shipments.push(extra);
 assert.throws(()=>validateWorld(duplicated),/aid.*debit|aid.*ledger/i);
});

test('rerouted aid pays only additional actual freight or holds when that money is absent',()=>{
 const w=world();w.map.tiles.find(t=>!t.building).building={type:'landing',progress:100,condition:100};
 const stock=w.neighbors[0].grain;
 aid.dispatchRegionalAid(w,0);const cargo=w.logistics.shipments[0],paid=w.logistics.freight;
 assert.equal(cargo.edge,'r4:up-a');
 w.routes[4].open=false;w.treasury=0;w.day=cargo.due;advanceLogistics(w);
 assert.equal(cargo.node,'port0');assert.equal(cargo.status,'held');assert.equal(w.logistics.freight,paid);
 assert.equal(w.neighbors[0].grain,stock);
 w.treasury=4;w.day++;advanceLogistics(w);
 assert.equal(cargo.edge,'r0:up-b');assert.equal(cargo.reroutes,1);
 assert.equal(w.treasury,0);assert.equal(w.logistics.freight,paid+4);
 w.day=cargo.due;advanceLogistics(w);
 assert.equal(cargo.status,'arrived');assert.equal(w.neighbors[0].grain,stock+200);
});

test('real command dispatch journals routed aid and save/replay resumes equal-hash',()=>{
 const w=world(),stock=w.neighbors[0].grain,trust=w.neighbors[0].trust;
 assert.deepEqual(command(w,{type:'diplomacy',neighbor:0,action:'aid'}),{ok:true});
 assert.equal(w.logistics.shipments.length,1);
 assert.equal(w.neighbors[0].grain,stock);assert.equal(w.neighbors[0].trust,trust);
 const resumed=loadWorld(saveWorld(w));advance(w,40);advance(resumed,40);
 assert.equal(w.logistics.shipments[0].status,'arrived');
 assert.equal(w.neighbors[0].memories.filter(m=>m.action==='aid').length,1);
 assert.equal(stateHash(w),stateHash(resumed));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('absent revision retains immediate legacy aid without freight or cargo',()=>{
 const w=createWorld(73),stock=w.neighbors[0].grain,grain=w.grain,coins=w.treasury,trust=w.neighbors[0].trust;
 assert.deepEqual(command(w,{type:'diplomacy',neighbor:0,action:'aid'}),{ok:true});
 assert.equal(w.grain,grain-200);assert.equal(w.neighbors[0].grain,stock+200);
 assert.equal(w.neighbors[0].trust,Math.min(100,trust+15));
 assert.equal(w.treasury,coins);assert.equal(w.logistics.shipments.length,0);
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('aid shares remittance route capacity without satisfying the Syracuse tithe mandate',()=>{
 const w=createWorld(73,{content:provincialContent(),scenario:'sicily-agyrium',contractRevision:'contracts-v1'});
 w.routes.forEach(r=>{r.open=r.id===3;r.capacity=200;r.condition=100;});
 assert.deepEqual(aid.dispatchRegionalAid(w,3),{ok:true});
 assert.equal(provincialDuty(w).remaining,200);
 const before=stateHash(w);
 assert.equal(executeLogisticsCommand(w,{type:'logistics.remit',quantity:200}).code,'ROUTE');
 assert.equal(stateHash(w),before);
 advance(w,40);assert.equal(provincialDuty(w).remaining,200);
 assert.deepEqual(executeLogisticsCommand(w,{type:'logistics.remit',quantity:200}),{ok:true});
 assert.equal(provincialDuty(w).remaining,0);
 assert.equal(w.logistics.shipments[1].purpose,undefined);
});

const physicalGrain=w=>w.grain+w.estates.reduce((n,e)=>n+e.grain,0)+w.cohorts.reduce((n,c)=>n+c.inventory,0)+w.neighbors.reduce((n,c)=>n+c.grain,0)+w.shipments.filter(s=>s.status==='transit').reduce((n,s)=>n+s.quantity,0)+w.logistics.shipments.filter(s=>s.commodity==='grain'&&s.status!=='arrived').reduce((n,s)=>n+s.quantity,0);
test('all four destinations conserve physical grain and treasury plus freight through travel and delivery',()=>{
 const w=world(),initial=physicalGrain(w),money=w.treasury+w.logistics.freight;
 for(let neighbor=0;neighbor<4;neighbor++){
  assert.deepEqual(aid.dispatchRegionalAid(w,neighbor),{ok:true});
  assert.equal(physicalGrain(w),initial);assert.equal(w.treasury+w.logistics.freight,money);
 }
 const daily=structuredClone(w);
 for(let day=1;day<=90;day++){
  advance(w,1);
  const expected=initial+w.stats.produced+w.stats.regionalProduced-w.stats.consumed-w.stats.regionalConsumed-w.stats.losses-w.stats.grainExported;
  assert.equal(physicalGrain(w),expected,'grain conservation on day '+day);
  assert.equal(validateWorld(w),true);
 }
 advance(daily,90);assert.equal(stateHash(w),stateHash(daily));
 assert.equal(w.logistics.shipments.filter(s=>s.purpose==='aid'&&s.status==='arrived').length,4);
});
