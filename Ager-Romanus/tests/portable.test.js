import test from 'node:test';import assert from 'node:assert/strict';
import {createWorld,stateHash} from '../src/sim.js';
import {canonicalHash} from '../src/kernel.js';
const m=await import('../src/portable.js').catch(()=>({}));
test('portable public-work blueprint strips runtime state and places through normal authority',()=>{
 assert.equal(typeof m.exportObject,'function');
 const w=createWorld(240),id=w.map.tiles.find(t=>t.building?.type==='well').id;
 const text=m.exportObject(w,[id],'Public well');assert.ok(!text.includes('treasury'));assert.ok(!text.includes('progress'));
 const object=m.loadObject(text),hash=stateHash(w);const bad=m.placeObject(w,object,w.map.tiles.find(t=>t.owner==='sacred').id);assert.equal(bad.ok,false);assert.equal(stateHash(w),hash);
 const q=w.grain,coin=w.treasury,result=m.placeObject(w,object,11+11*28);assert.equal(result.ok,true);assert.ok(w.treasury<coin);assert.equal(w.grain,q);assert.equal(w.map.tiles[11+11*28].building.progress,0);
});
test('world packages require closed scenario metadata before initializing a campaign',()=>{
 const original=JSON.parse(m.exportWorld(createWorld(240)));
 for(const mutate of [p=>delete p.data.seed,p=>delete p.data.options,p=>p.data.options.extra=true,p=>p.extra=true,p=>p.data.extra=true]){
  const p=structuredClone(original);mutate(p);p.hash=canonicalHash(p.data);
  assert.throws(()=>m.loadWorldPackage(JSON.stringify(p)),/Invalid|metadata|schema/);
 }
 const restored=m.loadWorldPackage(JSON.stringify(original));assert.equal(restored.day,0);assert.equal(restored.seed,240);
});
test('multi-work blueprint rolls back all spending if a later parcel is occupied',()=>{
 const w=createWorld(240),obj=m.loadObject(m.exportObject(w,[w.map.tiles.find(t=>t.building?.type==='well').id]));
 obj.items.push({dx:1,dy:0,type:'well'});const original=stateHash(w);
 // 13,14 is a free road; 14,14 contains the existing public well.
 const result=m.placeObject(w,obj,13+14*28);assert.equal(result.ok,false);assert.equal(stateHash(w),original);
});
