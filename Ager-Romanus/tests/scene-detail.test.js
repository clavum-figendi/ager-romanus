import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {TREE} from '../src/city-sprites.js';
import {streamFlora} from '../src/scene-flora.js';
import {createActivity} from '../src/scene-activity.js';
import {createGeometries} from '../src/scene-materials.js';
import {terrainHeights} from '../src/scene-model.js';
import {createWorld,getBuildings} from '../src/sim.js';

test('near vegetation replaces the atlas, releases buffers and regenerates the same geometry',()=>{
 const group=new THREE.Group(),atlas=new THREE.Group(),material=new THREE.MeshBasicMaterial();
 atlas.name='painted grove';
 group.add(atlas);
 const trees=Object.values(TREE).map((species,i)=>({x:i+.5,z:3,height:1,species,seed:i/7}));
 const map={tiles:[{id:1,x:2,y:4,terrain:'field'}]};
 const update=streamFlora(group,trees,map,()=>0,material,new Map(),false);
 const camera=new THREE.OrthographicCamera(-6,6,6,-6,.1,100);
 camera.position.set(4,10,10);
 camera.lookAt(4,0,3);
 camera.updateMatrixWorld();
 update(camera);
 assert.equal(atlas.visible,false);
 const geometry=group.children[1].geometry;
 const {position,dye,growth}=geometry.attributes;
 assert.equal(position.count,dye.count);
 assert.equal(position.count,growth.count);
 assert.ok(position.array.every(Number.isFinite));
 assert.ok(geometry.index.array.every(i=>i<position.count));
 let released=0;
 geometry.addEventListener('dispose',()=>released++);
 update(camera);
 assert.equal(group.children.length,2);
 camera.top=24;
 update(camera);
 assert.equal(released,1);
 assert.equal(atlas.visible,true);
 camera.top=6;
 update(camera);
 assert.deepEqual(group.children[1].geometry.attributes.position.array,position.array);
 camera.top=24;
 update(camera);
 material.dispose();
});

test('culling detailed figures preserves actor identities and animation on reentry',()=>{
 const w=createWorld(240),before=JSON.stringify(w),geometries=createGeometries('economy');
 const basic=new THREE.MeshBasicMaterial(),materials=new Proxy({},{get:()=>basic});
 const activity=createActivity(w,getBuildings(w),terrainHeights(w.map),geometries,materials,'low',null,true);
 const camera=new THREE.OrthographicCamera(-30,30,30,-30,.1,500);
 const sample=x=>{
  camera.position.set(x,24,14);
  camera.updateMatrixWorld();
  activity.update(4,camera);
  return activity.group.children.map(mesh=>mesh.count);
 };
 const initial=sample(14);
 assert.ok(initial.some(n=>n>0));
 const cow=activity.actors.find(a=>a.kind==='cattle');
 assert.ok(cow.parts.some(p=>p.graze));
 assert.ok(sample(300).every(n=>n===0));
 assert.deepEqual(sample(14),initial);
 assert.ok(activity.actors.includes(cow));
 assert.equal(JSON.stringify(w),before);
 activity.dispose();
 for(const g of Object.values(geometries))g.dispose();
 basic.dispose();
});

import {solarDirection,actorScale,ADULT_HEIGHT,pixelDensity} from '../src/scene-scale.js';
import {doricTemple} from '../src/scene-civic.js';
import {doricShaft} from '../src/scene-masonry.js';

test('town lighting follows latitude and the March-based calendar',()=>{
 const sun=(placeId,day)=>solarDirection({geography:{placeId},day});
 const summer=sun('lugdunum',110),winter=sun('lugdunum',290);
 assert.ok(summer[1]>winter[1]&&winter[1]>0);
 assert.ok(sun('carthage',290)[1]>winter[1]);
 assert.ok(Math.abs(Math.hypot(...summer)-1)<1e-8);
 assert.ok(Math.abs(sun('lugdunum',470)[1]-summer[1])<1e-8);
});

test('supersampling respects pixel budgets and maximum texture dimensions',()=>{
 const density=mode=>pixelDensity(1440,900,1,mode);
 assert.ok(density('near')>1&&density('high')>density('near')&&density('near')>density('plain')&&density('plain')>=density('lean')&&density('lean')>density('spare'));
 assert.ok(density('ultra')>density('high'));
 assert.ok(pixelDensity(6400,3600,3,'ultra')**2*6400*3600<=9600001);
 assert.ok(pixelDensity(4096,256,3,'map',2048)<=.5);
});

test('people and carts share scale and Doric colonnades fit their plots',()=>{
 assert.equal(actorScale({kind:'cart'}),actorScale({human:true}));
 // A mule standing by itself among people is no bigger than one that is led.
 assert.equal(actorScale({kind:'delegate',beasts:[{kind:'mule'}]}),actorScale({human:true}));
 const shaft=doricShaft();
 shaft.computeBoundingBox();
 assert.equal(shaft.boundingBox.min.y,0);
 assert.equal(shaft.boundingBox.max.y,1);
 shaft.dispose();
 for(const [columns,rows] of [[9,18],[6,14],[6,13],[6,15]]){
  const parts=[];
  doricTemple((...args)=>parts.push(args),0,0,0,columns,rows);
  const shafts=parts.filter(([shape])=>shape==='doric');
  assert.equal(shafts.length,2*(columns+rows)-4);
  for(const [,,x,,z,r,h,d] of shafts){
   assert.equal(r,d);
   assert.ok(Math.abs(x)+r<.5&&Math.abs(z)+r<.5&&h>ADULT_HEIGHT);
  }
 }
});
