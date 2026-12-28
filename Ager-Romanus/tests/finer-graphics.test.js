// The finer models of 2.1: every house, public work, tree and map figure is a sound solid; near and far twins agree;
// and the relief behind the maps is the shape of the real world.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {SURFACES} from '../src/forge.js';
import {houseShape,hasDesign} from '../src/domus.js';
import {workShape} from '../src/works.js';
import {treeShapes} from '../src/greenery.js';
import {Tiers} from '../src/tiers.js';
import {createGeometries} from '../src/scene-materials.js';
import {worldHeight} from '../src/map-painter.js';
import {artModelFor} from '../src/scene-art.js';
const faces=g=>(g.index?.count??g.attributes.position.count)/3;
const sound=(g,name)=>{
 for(const key of ['position','normal']){const {array}=g.attributes[key];assert.ok(array.length,name);for(const v of array)if(!Number.isFinite(v))assert.fail(`${name}: ${key}`);}
 g.computeBoundingBox();const s=g.boundingBox.getSize(new THREE.Vector3());assert.ok(s.x>0&&s.y>0&&s.z>0,name);return s;
};
test('every house the town deals out has a design with a plain twin of its size',()=>{
 const names=new Set();
 for(const culture of ['italic','greek','punic','gallic','iberian'])for(const visual of ['housing','granary','workshop','farm'])for(let i=0;i<24;i++){const n=artModelFor(visual,i,culture);if(n&&hasDesign(n))names.add(n);}
 assert.ok(names.size>=8,[...names].join());
 const layers=Object.keys(SURFACES).length;
 for(const name of names){
  const g=houseShape(name),s=sound(g,name),plain=g.userData.plain;assert.ok(faces(g)>200,name);assert.ok(plain&&faces(plain)<faces(g),name);
  const p=sound(plain,name);for(const k of ['x','y','z'])assert.ok(Math.abs(p[k]-s[k])<s[k]*.25,`${name} ${k}`);
  for(let i=0;i<g.attributes.skin.count;i++)assert.ok(g.attributes.skin.getX(i)<layers,name);
 }
});
test('public works and ships are sound',()=>{for(const name of ['temple','hall','curtain','bastion','gatehouse','stack','well','drystone','tent','bridge','merchantman','galley','wagon'])sound(workShape(name),name);});
test('trees and scatter are sound, and finer near the eye than far off',()=>{
 for(const fine of [true,false,9])for(const [name,g] of Object.entries(treeShapes(fine))){
  sound(g,name);const uv=g.attributes.uv;assert.equal(!!uv,fine===9,`${name}: only a tree one stands beside shows sprays`);
  if(uv){assert.equal(uv.count,g.attributes.position.count);assert.ok(uv.array.every(v=>v>=0&&v<=1));}
 }
 const high=createGeometries('high');
 for(const name of ['bush','boulder','tuft']){sound(high[name],name);assert.ok(faces(high[name])>faces(high[name].userData.plain),name);}
});
test('each thing is drawn once, by the finished shape near the eye and its twin beyond',()=>{
 const tiers=new Tiers(),fine=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),10),m=new THREE.Matrix4();
 for(let i=0;i<10;i++)fine.setMatrixAt(i,m.makeTranslation(i,0,0));
 const far=tiers.add(fine,new THREE.PlaneGeometry());assert.deepEqual([fine.count,far.count],[0,10]);
 for(const [x,reach,near] of [[0,3.5,4],[9,3.5,4],[0,100,10],[0,0,0]]){tiers.sort(x,0,reach);assert.deepEqual([fine.count,far.count],[near,10-near]);}
});
test('the relief behind the maps is that of the real world',()=>{
 assert.ok(worldHeight(7,46)>1200);assert.ok(worldHeight(14.99,37.75)>1000);assert.ok(worldHeight(12,45)<100);
 for(const [lon,lat] of [[5,40],[18,35],[-20,40]])assert.ok(worldHeight(lon,lat)<=0,`${lon},${lat}`);
});
