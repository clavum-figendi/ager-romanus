import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildLandscape} from '../src/scene-architecture.js';
import {createActivity} from '../src/scene-activity.js';
import {createArtResources} from '../src/scene-art.js';
import {createGeometries} from '../src/scene-materials.js';
import {terrainHeights} from '../src/scene-model.js';

// Same mixed 64² city as the archived synchronized-GPU failure, without a GL context.
function performanceWorld(){
 const w=64,world={seed:240,day:50,weather:'rain',herds:[{species:'sheep',count:60},{species:'cattle',count:24}],cohorts:[{count:480,food:86}]};
 world.map={width:w,height:w,tiles:Array.from({length:w*w},(_,id)=>{const x=id%w,y=Math.floor(id/w);return {id,x,y,terrain:x>46&&x<51?'water':x<7?'forest':y>44&&x<44?'field':x<18&&y<14?'hill':'grass',owner:'public',road:x===30||y===30,building:null};})};
 for(let y=21;y<40;y+=2)for(let x=23;x<42;x+=2)world.map.tiles[y*w+x].building={type:['housing','temple','market','granary','well'][(x+y)%5],progress:100};
 return world;
}
function triangles(group){let n=0;group.traverse(m=>{if(m.isMesh)n+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);});return n;}

test('economy scatter keeps the crown envelope while high primitives retain full roundness',()=>{
 const economy=createGeometries('economy'),high=createGeometries('high');
 try{
  const faces=g=>(g.index?.count??g.attributes.position.count)/3;
  assert.equal(faces(economy.foliage),12);assert.equal(faces(high.sphere),180);
  assert.equal(faces(high.cylinder),80);assert.equal(faces(high.pot),240);assert.equal(faces(high.ring),80);
  assert.equal(faces(economy.pot),16);
  economy.pot.computeBoundingBox();high.pot.computeBoundingBox();
  assert.ok(economy.pot.boundingBox.equals(high.pot.boundingBox));
  economy.sphere.computeBoundingBox();economy.foliage.computeBoundingBox();
  for(const axis of ['x','y','z'])for(const edge of ['min','max'])assert.ok(Math.abs(economy.sphere.boundingBox[edge][axis]-economy.foliage.boundingBox[edge][axis])<1e-6);
  const world={day:50,map:{width:1,height:1,tiles:[{id:0,x:0,y:0,terrain:'forest'}]}},basic=new THREE.MeshBasicMaterial(),materials=new Proxy({}, {get:()=>basic}),heights=terrainHeights(world.map);
  const landscape=buildLandscape(world,null,heights,high,materials,'high');
  assert.ok(landscape.group.children.every(m=>!m.name.startsWith('foliage/')),'hardware high keeps original multilobed foliage');
  assert.ok(landscape.group.children.some(m=>m.name==='bush/leafLight'));
  // Each finished shape has a plain twin for the distance, and each place is drawn by one of them.
  const fine=landscape.group.children.find(m=>m.name==='bush/leafLight'),plain=landscape.group.children.find(m=>m.name==='bush/leafLight/plain');
  assert.ok(faces(fine.geometry)>faces(plain.geometry)*8);assert.equal(fine.count,0);assert.ok(plain.count>0);
  landscape.dispose();basic.dispose();
 }finally{for(const g of [...Object.values(economy),...Object.values(high)])g.dispose();}
});

test('software 64² city stays below 150k submitted triangles including moving actors without removing authored shells',()=>{
 const world=performanceWorld(),before=JSON.stringify(world),heights=terrainHeights(world.map),art=createArtResources('economy',{loadTextures:false}),geometries=createGeometries('economy');
 const basic=new THREE.MeshBasicMaterial(),materials=new Proxy({}, {get:()=>basic});
 const landscape=buildLandscape(world,null,heights,geometries,materials,'high',art,{softwareBatching:true});
 const activity=createActivity(world,null,heights,geometries,materials,'low');activity.update(0);
 try{
  const count=triangles(landscape.group)+triangles(activity.group);console.log({softwareSubmittedTriangles:count,batches:landscape.group.children.map(m=>[m.name,triangles(m)]).sort((a,b)=>b[1]-a[1]).slice(0,15)});
  assert.ok(count<150000,`${count} submitted triangles exceeds software budget`);
  assert.deepEqual(landscape.artCounts,{rome_storehouse:20,roman_house_a:6,roman_house_b:6,roman_house_c:4,roman_house_d:4});
  assert.equal(landscape.visualCounts.temple,20);assert.equal(landscape.visualCounts.market,20);assert.equal(landscape.visualCounts.well,20);
  // Shells of every weathering stage (name~stage materials) share the model's geometry.
  for(const [name,count]of Object.entries(landscape.artCounts)){const g=art.geometries[name],meshes=landscape.group.children.filter(m=>m.name.startsWith(`${name}/`));assert.equal(meshes.reduce((n,m)=>n+m.geometry.index.count,0),g.index.count*count);}
  assert.equal(JSON.stringify(world),before);
 }finally{activity.dispose();landscape.dispose();art.dispose();for(const g of Object.values(geometries))g.dispose();basic.dispose();}
});
