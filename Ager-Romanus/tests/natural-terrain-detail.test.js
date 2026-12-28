import test from 'node:test';
import assert from 'node:assert/strict';
const detail=await import('../src/natural-terrain.js').catch(()=>({}));
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
const map={width:4,height:2,tiles:Array.from({length:8},(_,id)=>({id,x:id%4,y:Math.floor(id/4),terrain:['grass','forest','hill','water','field','grass','grass','grass'][id],owner:'public',...(id===5?{road:true}:id===6?{building:{type:'housing'}}:{})}))};
test('natural ground patches are deterministic, bounded and exclude worked land',()=>{
 assert.equal(typeof detail.naturalPatches,'function','missing shared natural terrain detail');
 const before=JSON.stringify(map),a=detail.naturalPatches(map,{});
 assert.deepEqual(a,detail.naturalPatches(map,{}));
 assert.ok(a.length>=3&&a.length<=map.tiles.length*2);
 for(const p of a){assert.ok([0,1,2,7].includes(p.tile));assert.equal(p.points.length,8);assert.match(p.color,/^#[0-9a-f]{6}$/i);for(const [x,z]of p.points){const t=map.tiles[p.tile];assert.ok(x>=t.x&&x<=t.x+1&&z>=t.y&&z<=t.y+1);}}
 assert.equal(JSON.stringify(map),before);
});
test('3D ground detail follows relief in one disposable mesh and is wired into landscape',()=>{
 assert.equal(typeof detail.naturalGroundMesh,'function','missing batched terrain detail');
 const mesh=detail.naturalGroundMesh(map,{},(x,z)=>x*.1+z*.2);
 assert.ok(mesh.isMesh);assert.equal(mesh.name,'natural-ground');
 const positions=mesh.geometry.attributes.position;
 assert.equal(positions.count,detail.naturalPatches(map,{}).length*18);
 for(let i=0;i<positions.count;i++)assert.ok(Math.abs(positions.getY(i)-(positions.getX(i)*.1+positions.getZ(i)*.2+.008))<1e-6);
 assert.equal(mesh.material.depthWrite,false);assert.equal(mesh.material.vertexColors,true);
 assert.ok(positions.count<=map.tiles.length*36);
 const compact=detail.naturalGroundMesh(map,{},()=>0,{compact:true});
 assert.ok(compact.geometry.attributes.position.count<positions.count,'software detail has a reduced geometry budget');
 compact.geometry.dispose();compact.material.dispose();
 assert.match(readFileSync(new URL('../src/scene-architecture.js',import.meta.url),'utf8'),/cityArt\|\|art\?\.forge\?\.value\?null:naturalGroundMesh\(/);
 mesh.geometry.dispose();mesh.material.dispose();
});
test('painted plan uses identical natural patch outlines and restores canvas state',()=>{
 assert.equal(typeof detail.paintNaturalGround,'function','missing painted terrain detail');
 const paths=[];let current=[],saved=0;
 const ctx={save(){saved++;},restore(){saved--;},beginPath(){current=[];},moveTo(x,y){current.push([x,y]);},lineTo(x,y){current.push([x,y]);},closePath(){},fill(){paths.push(current);}};
 detail.paintNaturalGround(ctx,map,{},(x,z)=>({x:x*2,y:z*3}),t=>t.id===2);
 const expected=detail.naturalPatches(map,{}).filter(p=>p.tile===2).map(p=>p.points.map(([x,z])=>[x*2,z*3]));
 assert.deepEqual(paths,expected);assert.equal(saved,0);
 assert.match(readFileSync(new URL('../src/renderer.js',import.meta.url),'utf8'),/paintNaturalGround\(ctx,map/);
});
