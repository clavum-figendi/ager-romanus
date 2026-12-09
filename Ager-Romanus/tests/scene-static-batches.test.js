import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {bakeStaticBatches,buildLandscape} from '../src/scene-architecture.js';
import {createArtResources} from '../src/scene-art.js';
import {createGeometries} from '../src/scene-materials.js';
import {terrainHeights} from '../src/scene-model.js';

test('software static batches preserve every indexed triangle, normal and UV0/AO1 of all seven authored models',()=>{
 const art=createArtResources('economy',{loadTextures:false}),group=new THREE.Group(),expected=[];
 for(const [name,g]of Object.entries(art.geometries).filter(([n])=>/^(rome_|roman_)/.test(n))){
  const mesh=new THREE.InstancedMesh(g,art.materials[name],2);mesh.name=name;
  for(let i=0;i<2;i++){const matrix=new THREE.Matrix4().compose(new THREE.Vector3(3+i,2,5),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),i*Math.PI/2),new THREE.Vector3(1,2,3));mesh.setMatrixAt(i,matrix);expected.push({name,i,g,transformed:g.clone().applyMatrix4(matrix)});}
  group.add(mesh);
 }
 const before=Object.fromEntries(Object.entries(art.geometries).map(([n,g])=>[n,[...g.attributes.position.array]]));
 const ownedMaterials=bakeStaticBatches(group);
 assert.equal(group.children.length,7);assert.equal(ownedMaterials.length,0,'authored shader/material is retained');
 for(const {name,i,g,transformed}of expected){const m=group.children.find(m=>m.name===name),count=g.attributes.position.count;assert.equal(m.isInstancedMesh,undefined);assert.equal(m.material,art.materials[name]);assert.equal(m.geometry.index.count,g.index.count*2);
  for(const key of ['position','normal','uv','uv1'])assert.deepEqual([...m.geometry.attributes[key].array.slice(i*count*g.attributes[key].itemSize,(i+1)*count*g.attributes[key].itemSize)],[...transformed.attributes[key].array],`${name}/${key}/${i}`);
  assert.deepEqual([...m.geometry.index.array.slice(i*g.index.count,(i+1)*g.index.count)].map(v=>v-i*count),[...g.index.array]);transformed.dispose();
 }
 for(const [n,g]of Object.entries(art.geometries))assert.deepEqual([...g.attributes.position.array],before[n]);
 for(const m of group.children)m.geometry.dispose();art.dispose();
});

test('software batching preserves local-space wind under rotated nonuniform instance scale',()=>{
 const g=new THREE.ConeGeometry(1,1,5,1,true),material=new THREE.ShaderMaterial({vertexShader:'void main(){vec3 p=position;float e=1.;else if(e>.5)p.x+=sin(presentationTime*1.2+p.y*3.)*.018*max(p.y,0.);}',uniforms:{effect:{value:1}}});
 const mesh=new THREE.InstancedMesh(g,material,1),matrix=new THREE.Matrix4().makeRotationY(Math.PI/2).scale(new THREE.Vector3(2,3,4));mesh.setMatrixAt(0,matrix);const group=new THREE.Group();group.add(mesh);const owned=bakeStaticBatches(group),baked=group.children[0];
 assert.equal(owned.length,1);assert.notEqual(baked.material,material);assert.match(baked.material.vertexShader,/attribute vec4 batchWind/);assert.match(baked.material.vertexShader,/batchWind.xyz/);
 const wind=baked.geometry.attributes.batchWind;for(let i=0;i<wind.count;i++){const y=g.attributes.position.getY(i),v=new THREE.Vector3(.018*Math.max(y,0),0,0).applyMatrix3(new THREE.Matrix3().setFromMatrix4(matrix));assert.ok(Math.abs(wind.getX(i)-v.x)<1e-8);assert.ok(Math.abs(wind.getZ(i)-v.z)<1e-8);assert.equal(wind.getW(i),y*3);}
 baked.geometry.dispose();for(const m of owned)m.dispose();g.dispose();material.dispose();
});

test('landscape opts into software batching without world mutation; owns only its generated resources',()=>{
 const art=createArtResources('economy',{loadTextures:false}),geometries=createGeometries();const world={map:{width:2,height:2,tiles:Array.from({length:4},(_,id)=>({id,x:id%2,y:Math.floor(id/2),terrain:'grass',building:{type:'housing',progress:100}}))}};
 const before=JSON.stringify(world),heights=terrainHeights(world.map),hardware=buildLandscape(world,null,heights,geometries,art.materials,'high',art),software=buildLandscape(world,null,heights,geometries,art.materials,'high',art,{softwareBatching:true});
 assert.ok(hardware.group.children.some(m=>m.isInstancedMesh));assert.ok(software.group.children.every(m=>!m.isInstancedMesh));assert.deepEqual(software.artCounts,hardware.artCounts);assert.equal(JSON.stringify(world),before);
 let generatedDisposed=0,sourceDisposed=0;for(const m of software.group.children)m.geometry.addEventListener('dispose',()=>generatedDisposed++);art.geometries.roman_house_a.addEventListener('dispose',()=>sourceDisposed++);software.dispose();assert.equal(generatedDisposed,software.group.children.length);assert.equal(sourceDisposed,0);hardware.dispose();art.dispose();for(const g of Object.values(geometries))g.dispose();
});
