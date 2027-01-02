import {buildLandscape} from '../src/scene-architecture.js';
import {createGeometries} from '../src/scene-materials.js';
import {terrainHeights} from '../src/scene-model.js';
import {createWorld} from '../src/sim.js';

test('built-in gameplay uses imported shells without mutating world',async()=>{
 const {createArtResources}=await import('../src/scene-art.js');const art=createArtResources('economy',{loadTextures:false}),geometries=createGeometries();
 const world=createWorld(240),before=JSON.stringify(world);const landscape=buildLandscape(world,null,terrainHeights(world.map,world.geography),geometries,art.materials,'low',art);
 assert.ok(Object.values(landscape.artCounts).reduce((a,b)=>a+b,0)>0,'actual built-in map imports domestic / farm / storehouse shells');
 assert.ok(landscape.group.children.some(o=>o.name.startsWith('roman_house_')));assert.equal(JSON.stringify(world),before);
 landscape.dispose();art.dispose();for(const g of Object.values(geometries))g.dispose();
});

import test from 'node:test';

test('late images after disposal cannot mutate owned textures or dirty a renderer',async()=>{
 const {createArtResources}=await import('../src/scene-art.js');const callbacks=[];let dirty=0;const art=createArtResources('economy',{loader:{load(_url,ok,_progress,error){callbacks.push({ok,error});}},onChange:()=>dirty++});
 assert.equal(art.diagnostics().pending,19);const texture=art.maps.atlas,initialVersion=texture.version;art.dispose();for(const c of callbacks)c.ok({width:1024,height:1024});assert.equal(await art.ready,false);assert.equal(dirty,0);assert.equal(texture.version,initialVersion);assert.equal(art.diagnostics().loaded,0);
});
test('failed image loads settle readiness honestly and leave other resources owned',async()=>{
 const {createArtResources}=await import('../src/scene-art.js');let dirty=0;const art=createArtResources('economy',{loader:{load(_url,_ok,_progress,error){error();}},onChange:()=>dirty++});assert.equal(await art.ready,false);assert.equal(art.diagnostics().errors.length,19);assert.equal(art.diagnostics().pending,0);assert.equal(dirty,19);art.dispose();
});
import assert from 'node:assert/strict';
import {Renderer as CanvasRenderer} from '../src/renderer.js';
import {Renderer as SceneRenderer} from '../src/scene-renderer.js';
import {Rig} from '../src/camera-rig.js';

test('both view adapters return detached context and bounded independent plan cells',()=>{
 for(const C of [CanvasRenderer,SceneRenderer]){
  assert.equal(typeof C.prototype.getViewContext,'function');
  assert.equal(typeof C.prototype.setPlanPreview,'function');
  const r=Object.create(C.prototype);r.world={map:{width:28,height:28,tiles:[]}};r.width=900;r.height=600;r.camera={x:450,y:0,zoom:1};r.target={x:14,z:15};r.rig=new Rig();if(C===SceneRenderer)r.span=22;r.yaw=Math.PI/4;r.updatePlanPreview=()=>{};
  const v=r.getViewContext();assert.equal(v.mapWidth,28);assert.ok(Number.isFinite(v.span));assert.ok(Math.abs(Math.hypot(v.right.x,v.right.z)-1)<1e-10);v.right.x=999;assert.notEqual(r.getViewContext().right.x,999);v.center.x=999;assert.notEqual(r.getViewContext().center.x,999);
  r.customOverlay=[{id:3,color:'#abcdef'}];const input=[{id:2,valid:false}];r.setPlanPreview(input);input[0].id=5;assert.equal(r.planPreview[0].id,2);assert.equal(r.customOverlay[0].id,3);
  assert.throws(()=>r.setPlanPreview([{id:NaN,valid:true}]));assert.throws(()=>r.setPlanPreview([{id:2,valid:1}]));assert.throws(()=>r.setPlanPreview(Array(257).fill({id:0,valid:true})));
  r.setPlanPreview(null);assert.equal(r.planPreview,null);
 }
});

test('imported static shells preserve UV0 / AO UV1 and bounded honest role selection',async()=>{
 const {createArtResources,artModelFor}=await import('../src/scene-art.js');
 assert.equal(artModelFor('housing',0),'roman_house_a');assert.equal(artModelFor('housing',1),'roman_house_b');assert.equal(artModelFor('housing',2),'roman_house_c');assert.equal(artModelFor('housing',3),'roman_house_d');
 assert.equal(artModelFor('farm',0),'rome_fc');assert.equal(artModelFor('workshop',0),'rome_workshop');assert.equal(artModelFor('granary',0),null,'the Roman granary is no builder’s yard');assert.equal(artModelFor('granary',0,'punic'),'kart_storehouse');assert.equal(artModelFor('custom-unmapped',0),null);
 const art=createArtResources('economy',{loadTextures:false});assert.equal(art.geometries.roman_house_a.attributes.uv1.count,art.geometries.roman_house_a.attributes.uv.count);
 for(const [,g] of Object.entries(art.geometries).filter(([key])=>/^(roman_|rome_)/.test(key))){g.computeBoundingBox();const b=g.boundingBox;assert.ok(b.max.x-b.min.x<=.881);assert.ok(b.max.z-b.min.z<=.881);assert.ok(b.min.y<=1e-5);assert.ok(b.max.y>.25&&b.max.y<1.3);assert.notDeepEqual([...g.attributes.uv.array],[...g.attributes.uv1.array]);}
 assert.equal(art.materials.roman_house_a.transparent,false);assert.equal(art.materials.roman_house_a.uniforms.aoMap.value,art.aoTextures.rome_house_a);art.dispose();assert.equal(art.diagnostics().disposed,true);
});

test('standard hardware materials use UV1 AO and fixed roughness, never a specular roughness map',async()=>{
 const {createArtResources}=await import('../src/scene-art.js');const art=createArtResources('high',{loadTextures:false});for(const [,m]of Object.entries(art.materials).filter(([n])=>/^(rome_|roman_)/.test(n))){assert.equal(m.isMeshStandardMaterial,true);assert.equal(m.aoMap.channel,1);assert.equal(m.roughness,.94);assert.equal(m.roughnessMap,null);assert.equal(m.metalness,0);assert.equal(m.transparent,false);}art.dispose();
});

test('authored actor ground origin buries the house foundation instead of exposing a blank basement',async()=>{
 // Close-render inspection exposed incorrect min-bounds grounding: upstream
 // foundations belong below actor Y=0, not as an extra above-ground storey.
 const {createArtResources}=await import('../src/scene-art.js');const art=createArtResources('economy',{loadTextures:false});const b=art.geometries.roman_house_a.boundingBox;
 assert.ok(b.min.y<-.3);assert.ok(b.max.y<.6);art.dispose();
});
