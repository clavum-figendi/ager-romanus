import test from 'node:test';import assert from 'node:assert/strict';
import {createWorld,advance,command,saveWorld,loadWorld,validateWorld,stateHash} from '../src/sim.js';
import {resolveContent} from '../src/content.js';import {canonicalHash} from '../src/kernel.js';
import {changeGroupWealth,reconcileSociety,allocate} from '../src/society.js';
import {commodityBalance} from '../src/logistics.js';
const rehash=(w,fn)=>{const e=JSON.parse(saveWorld(w));fn(e.state);e.checksum=canonicalHash(e.state);return JSON.stringify(e);};
test('private housing checks additional definition inputs atomically and consumes affordable inputs exactly once',()=>{
 const db=materials=>{const d=structuredClone(resolveContent());d.buildings.housing.materials=materials;const {hash,...payload}=d;d.hash=canonicalHash(payload);return d;};
 // Authored validated content can add optional inputs; guarded patches cannot add fields.
 for(const [materials,builds] of [[{timber:1000000},false],[{tools:2},true]]){
  const w=createWorld(240,{content:db(materials)});advance(w,30);assert.equal(w.map.tiles.some(t=>t.building?.private),builds);
  assert.ok(w.timber>=0&&w.cohorts[3].wealth>=0);if(builds)assert.equal(w.logistics.ledger.tools.consumed,2);
  for(const x of Object.values(commodityBalance(w)))assert.equal(x.error,0);assert.equal(validateWorld(w),true);
 }
});
test('targeted owner payments reconcile pending wages without erasing split differences or double counting',()=>{
 const w=createWorld();assert.ok(command(w,{type:'society.split',group:'g2',count:20,name:'Distinct artisans'}).ok);
 const a=w.society.groups.find(g=>g.id==='g2'),b=w.society.groups.find(g=>g.id==='g4');
 changeGroupWealth(w,'g2',-100);changeGroupWealth(w,'g4',100);
 const before=[a.wealth,b.wealth],shares=allocate(101,[a.count,b.count]);w.cohorts[2].wealth+=101;
 changeGroupWealth(w,'g4',73);assert.deepEqual([a.wealth,b.wealth],[before[0]+shares[0],before[1]+shares[1]+73]);
 const h=stateHash(w);reconcileSociety(w);assert.equal(stateHash(w),h);assert.equal(validateWorld(w),true);
});
test('grain revenue reaches the exact split title holder with unrelated detail left distinct',()=>{
 const w=createWorld();assert.ok(command(w,{type:'society.split',group:'g2',count:25,name:'New estate owners'}).ok);
 for(const e of w.estates)e.grain=0;w.estates[0].grain=10000;w.stats.initialGrain=w.grain+10000+w.neighbors.reduce((n,x)=>n+x.grain,0);
 assert.ok(command(w,{type:'society.landSale',estate:0,buyer:'g4',offer:600}).ok);
 const before=w.society.groups.find(g=>g.id==='g4').wealth-w.society.groups.find(g=>g.id==='g2').wealth;advance(w,30);
 assert.ok(w.society.groups.find(g=>g.id==='g4').wealth-w.society.groups.find(g=>g.id==='g2').wealth>before+100);
 assert.equal(validateWorld(w),true);
});
test('every grain shipment carries its route metadata',()=>{
 const w=createWorld();assert.ok(command(w,{type:'import',neighbor:1,quantity:100}).ok);assert.equal(validateWorld(w),true);
 assert.throws(()=>loadWorld(rehash(w,s=>{delete s.logistics.legacy['0'];})),/route metadata/);
 assert.throws(()=>loadWorld(JSON.stringify({...JSON.parse(saveWorld(w)),version:2})),/unsupported save version/);
});
test('estate operations pay real craft-service costs from the exact current title holder',()=>{
 const a=createWorld(),b=createWorld();for(const e of b.estates)e.labor=0;
 advance(a,30);advance(b,30);assert.ok(a.society.ledger.fees>b.society.ledger.fees);
 assert.ok(a.cohorts[2].wealth>b.cohorts[2].wealth);assert.equal(validateWorld(a),true);
});
test('private grain merchants contract delivery to a real estate owned by their paying family',()=>{
 const w=createWorld(240,{climate:'dry'});advance(w,1440);
 const cargo=w.shipments.filter(s=>s.to==='market');assert.ok(cargo.length);
 for(const s of cargo){assert.ok(Number.isSafeInteger(s.estate));assert.equal(w.estates[s.estate].owner,3);}
 assert.equal(validateWorld(w),true);
});
test('hostile stores, estate nodes, wildlife and event references are rejected before gameplay',()=>{
 const w=createWorld();advance(w,90);
 for(const mutate of [s=>s.logistics.stores.pop(),s=>s.logistics.productStores.pop(),s=>s.logistics.products[1].wool++,s=>s.logistics.grazing[0].estate=99,s=>s.logistics.wildlife[0].population++,s=>{s.logistics.wildlife[0].unexpected=true;},s=>{delete s.map.tiles.find(t=>t.estateId===0).estateId;},s=>{const e=s.queue.find(e=>e.type==='decisionExpire');e.day+=99999;}])assert.throws(()=>loadWorld(rehash(w,mutate)));
});
