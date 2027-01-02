import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {localPlan} from '../src/house-plans.js';
import {waysOf,dwelling,premises,temple} from '../src/building-ways.js';
import {compactHouse,houseOf} from '../src/domus.js';
import {compactWork,workShape} from '../src/works.js';
import {createArtResources} from '../src/scene-art.js';
import {bakeStaticBatches} from '../src/scene-architecture.js';
import {SURFACES} from '../src/forge.js';

const town=(placeId,startYearBCE)=>waysOf({placeId},{startYearBCE});
const rows=(place,year)=>Array.from({length:240},(_,id)=>dwelling(town(place,year),id,1+id%3));
const kinds=(place,year)=>new Set(rows(place,year).map(d=>d.kind));

test('starts have stable, distinct local repertoires and respect destruction at Carthage',()=>{
  assert.ok(kinds('puteoli',105).has('tenement'));
  for(const [place,year] of [['puteoli',194],['cosa',218],['alba-fucens',303]])assert.ok(!kinds(place,year).has('tenement'));
  assert.ok(!kinds('tarraco',218).has('strip'));
  assert.ok(kinds('tarraco',197).has('strip'));
  assert.ok(kinds('narbo',118).has('posthouse'));
  assert.ok(kinds('narbo',45).has('strip'));
  assert.ok(!kinds('carteia',171).has('towerhouse'));
  for(const year of [122,44]){
    assert.ok(!kinds('carthage',year).has('towerhouse'));
    assert.ok(kinds('carthage',year).has('piercourt'));
    assert.equal(kinds('carthage',year).has('atrium'),year===44);
  }
  const geography={placeId:'narbo'},initial=waysOf(geography,{startYearBCE:118,day:0});
  const later=waysOf(geography,{startYearBCE:118,day:4000});
  assert.deepEqual(dwelling(initial,73,2),dwelling(later,73,2));
  assert.notEqual(premises(initial,'workshop',2).key,premises(town('corinth',44),'workshop',2).key);
});

function checkMesh(mesh,compact=false){
  for(const key of ['normal','position','color']){
    const a=mesh.attributes[key];
    assert.equal(a.count,mesh.attributes.position.count);
    assert.ok(a.array.every(Number.isFinite));
    if(compact)assert.equal(a.itemSize,3);
  }
  mesh.computeBoundingBox();
  const {min,max}=mesh.boundingBox;
  assert.ok(Math.max(-min.x,-min.z,max.x,max.z)<.52);
  assert.ok(max.y>.25&&min.y<=.02);
  if(compact){
    assert.ok(mesh.attributes.normal.array instanceof Float32Array);
    assert.ok(mesh.attributes.color.normalized);
    const {position,workUV}=mesh.attributes;
    assert.ok(workUV.array instanceof Int16Array);
    assert.equal(workUV.count,position.count);
    const layers=new Set(Object.values(SURFACES).map(surface=>surface.layer+1));
    for(let i=0;i<workUV.count;i+=3){
      assert.ok(layers.has(workUV.getZ(i)));
      assert.equal(workUV.getZ(i),workUV.getZ(i+1));
      assert.equal(workUV.getZ(i),workUV.getZ(i+2));
    }
    assert.ok(!mesh.attributes.skin&&!mesh.userData.plain);
    assert.ok(mesh.attributes.position.count/3<2200);
  }
}
test('new lots have a detailed, distant and software form within the parcel',()=>{
  for(const [place,year,kind] of [['corinth',44,'prostas'],['carteia',171,'piercourt'],['tarraco',218,'adobeCourt'],['lugdunum',43,'posthouse'],['cosa',218,'strip'],['fregellae',125,'tetrastyle']]){
    const id=rows(place,year).findIndex(d=>d.kind===kind);
    assert.notEqual(id,-1);
    assert.equal(localPlan(place,year,id,1+id%3),kind);
    const made=dwelling(town(place,year),id,1+id%3);
    const fine=houseOf(kind,made.style,made.seed);
    checkMesh(fine);
    checkMesh(fine.userData.plain);
    checkMesh(compactHouse(made),true);
    assert.ok(fine.attributes.position.count>fine.userData.plain.attributes.position.count);
  }
});

test('shopfronts keep their shade and stock on the software walk',()=>{
  const style={shops:true},kind='atrium',seed=6;
  const compact=compactHouse({kind,style,seed}),fine=houseOf(kind,style,seed);
  checkMesh(compact,true);
  const count=(g,surface)=>{
    const {skin,workUV}=g.attributes;
    let n=0;
    for(let i=0;i<g.attributes.position.count;i+=3){
      const layer=skin?skin.getX(i):workUV.getZ(i)-1;
      if(layer===SURFACES[surface].layer)n++;
    }
    return n;
  };
  assert.ok(count(compact,'linen')>0);
  assert.ok(count(fine,'linen')>count(compact,'linen'));
  assert.ok(count(compact,'gravel')>0);
  assert.equal(count(fine.userData.plain,'gravel'),0);
});

test('temple orders keep their distinct profiles across detail levels',()=>{
  const profiles=new Set();
  for(const order of ['ionic','doric','tuscan']){
    const style={order},fine=workShape('temple',style);
    const plain=fine.userData.plain,compact=compactWork({name:'temple',style});
    for(const shape of [fine,plain,compact]){
      const {position,normal}=shape.attributes;
      assert.equal(position.count,normal.count);
      assert.ok(position.array.every(Number.isFinite));
      assert.ok(normal.array.every(Number.isFinite));
    }
    profiles.add(compact.attributes.position.count);
    assert.ok(compact.attributes.position.count/3<2200);
    assert.ok(fine.attributes.position.count>compact.attributes.position.count);
    assert.ok(compact.attributes.position.count>plain.attributes.position.count);
  }
  assert.equal(profiles.size,3);
});

test('Gallic precincts have timber screens and a low cell, grain bins stand clear of the ground',()=>{
  const ways=town('lugdunum',43);
  const draw=Array.from({length:30},(_,id)=>temple(ways,'gallic',id));
  assert.deepEqual([...new Set(draw.map(d=>d.name))].sort(),['precinct','temple']);
  const made=draw.find(t=>t.name==='precinct');
  const detailed=workShape(made.name,made.style);
  checkMesh(detailed);
  checkMesh(compactWork(made),true);
  assert.ok(detailed.boundingBox.max.y<.47);
  const layers=new Set();
  for(let i=0;i<detailed.attributes.skin.count;i++)layers.add(detailed.attributes.skin.getX(i));
  for(const name of ['wood','daub','shingle'])assert.ok(layers.has(SURFACES[name].layer));
  assert.equal(premises(ways,'granary',5).kind,'raisedStore');
  assert.equal(premises(town('corinth',44),'granary',5).kind,'storehouse');
  assert.equal(premises(ways,'smithy',5).kind,'smithy');
  for(const type of ['smithy','granary','farm','workshop']){
    const d=premises(ways,type,5);
    checkMesh(houseOf(d.kind,d.style,d.seed));
    checkMesh(compactHouse(d),true);
  }
});

test('software walk batches reuse lots and preserve dyes and rotated normals',()=>{
  const ways=town('lugdunum',43),art=createArtResources('economy',{loadTextures:false,culture:'gallic'});
  const d=premises(ways,'granary',4),shape=art.compactHouse(d),group=new THREE.Group();
  assert.equal(art.compactHouse(d),shape);
  const sanctuary=temple(ways,'gallic',7);
  assert.equal(art.compactWork(sanctuary),art.compactWork(sanctuary));
  const matrix=new THREE.Matrix4().makeRotationY(.81).scale(new THREE.Vector3(.9,1.17,.88));
  const normalMatrix=new THREE.Matrix3().getNormalMatrix(matrix);
  const mesh=new THREE.InstancedMesh(shape,art.materials.edifice,1);
  mesh.setMatrixAt(0,matrix);group.add(mesh);
  const owned=bakeStaticBatches(group),baked=group.children[0].geometry;
  assert.deepEqual(baked.attributes.color.array,shape.attributes.color.array);
  assert.deepEqual(baked.attributes.workUV.array,shape.attributes.workUV.array);
  for(let i=0;i<shape.attributes.normal.count;i+=3){
    const expected=new THREE.Vector3().fromBufferAttribute(shape.attributes.normal,i).applyNormalMatrix(normalMatrix);
    const actual=new THREE.Vector3().fromBufferAttribute(baked.attributes.normal,i);
    assert.ok(actual.distanceTo(expected)<1e-5);
  }
  baked.dispose();
  for(const material of owned)material.dispose();
  art.dispose();
});
