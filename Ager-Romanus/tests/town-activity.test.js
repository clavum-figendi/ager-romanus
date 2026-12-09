import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createWorld,getBuildings,stateHash,command,advance} from '../src/sim.js';
import {immersiveContent} from '../src/immersive-campaign.js';
import {createActivity} from '../src/scene-activity.js';
import {terrainHeights} from '../src/scene-model.js';
import {localCargo} from '../src/town-journeys.js';

test('real instanced activity follows multi-edge town journeys, rests limbs, and never writes authority',()=>{
 const w=createWorld(240,{content:immersiveContent()}),before=stateHash(w),geometry=new THREE.BoxGeometry(),material=new THREE.MeshBasicMaterial(),geometries=new Proxy({},{get:()=>geometry}),materials=new Proxy({},{get:()=>material});
 const a=createActivity(w,getBuildings(w),terrainHeights(w.map),geometries,materials,'low');
 try{const traveller=a.actors.find(x=>x.journey);assert.ok(traveller,'street actors use town journeys');assert.ok(traveller.journey.path.length>=3);a.update(8);for(const mesh of a.group.children)assert.ok([...mesh.instanceMatrix.array].every(Number.isFinite));assert.equal(typeof a.setWorld,'function');a.setWorld(w);assert.equal(stateHash(w),before);}finally{a.dispose();geometry.dispose();material.dispose();}
});
test('local cargo is tied to an actual extracted and dispatched load, never an idle decorative cart',()=>{
 const w=createWorld(240,{content:immersiveContent()}),defs=getBuildings(w),tile=48*64+55;
 assert.deepEqual(localCargo(w,defs),[]);assert.ok(command(w,{type:'build',building:'quarry',tile}).ok);advance(w,20);assert.ok(command(w,{type:'logistics.extract',tile,workers:12}).ok);advance(w,12);
 const before=stateHash(w),cargo=localCargo(w,defs);assert.ok(cargo.length>0);
 for(const c of cargo){const s=w.logistics.shipments.find(s=>s.id===c.id);assert.equal(s.status,'transit');assert.equal(c.quantity,s.quantity);assert.equal(c.commodity,s.commodity);assert.ok(c.path.length>3);assert.ok(c.progress>=0&&c.progress<=1);assert.ok(Number.isFinite(c.x)&&Number.isFinite(c.z));}
 assert.equal(stateHash(w),before);
 const geometry=new THREE.BoxGeometry(),material=new THREE.MeshBasicMaterial(),a=createActivity(w,defs,terrainHeights(w.map),new Proxy({},{get:()=>geometry}),new Proxy({},{get:()=>material}),'low');
 try{assert.equal(a.counts.cargo,Math.min(cargo.length,4));a.update(4);assert.ok(a.actors.filter(x=>x.kind==='cargo'&&x.visible).every(x=>x.cargo.quantity>0));assert.equal(stateHash(w),before);advance(w,15);a.setWorld(w);a.update(5);assert.equal(a.counts.cargo,0);assert.deepEqual(localCargo(w,defs),[]);}finally{a.dispose();geometry.dispose();material.dispose();}
});
