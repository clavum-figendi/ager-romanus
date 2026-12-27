// node tools/bench-town.mjs — CPU-only construction, geometry buffers and map picking.
import {Raycaster,Vector3} from 'three';
import {createHash} from 'node:crypto';
import {startCampaign} from './start-campaign.mjs';
import {buildLandscape} from '../src/scene-architecture.js';
import {createArtResources} from '../src/scene-art.js';
import {createGeometries} from '../src/scene-materials.js';
import {terrainHeights,sceneSignature} from '../src/scene-model.js';

// Isolate the simulation thread from concurrent compilers and other test workers.
const now=()=>{
 if(!process.threadCpuUsage)return performance.now();
 const {user,system}=process.threadCpuUsage();
 return (user+system)/1000;
};
console.log(process.threadCpuUsage?'Main thread CPU milliseconds':'Wall milliseconds');
for(const town of ['cosa-218','tarraco-218']){
 const w=startCampaign(town,{seed:240}), art=createArtResources('economy',{loadTextures:false}), shapes=createGeometries('economy');
 const times=[],hash=createHash('sha256');
 let bytes=0,total=0,pickMs;
 for(let i=0;i<9;i++){
  const start=now();
  const scene=buildLandscape(w,null,terrainHeights(w.map,w.geography),shapes,art.materials,'high',art,{softwareBatching:true});
  times.push(now()-start);
  if(!i)for(const mesh of scene.group.children){
   const g=mesh.geometry;
   const size=[...new Set(Object.values(g.attributes))].reduce((n,a)=>n+a.array.byteLength,g.index?.array.byteLength??0);
   total+=size;
   if(!mesh.name.startsWith('terrain/'))continue;
   bytes+=size;
   // Hash in draw order so changing the indexing cannot hide a change of shape or shading.
   const expanded=g.index?g.toNonIndexed():g;
   for(const key of Object.keys(expanded.attributes).sort())hash.update(expanded.attributes[key].array);
   if(g.index)expanded.dispose();
  }
  if(i===8){
   const terrain=scene.group.children.filter(m=>m.name.startsWith('terrain/'));
   const ray=new Raycaster(),direction=new Vector3(.3,-1,.2).normalize();
   const pick=j=>{
    ray.set(new Vector3((j*37)%w.map.width,8,(j*17)%w.map.height),direction);
    return ray.intersectObjects(terrain,false)[0];
   };
   for(let j=0;j<20;j++)pick(j);
   const begin=now();
   for(let j=0;j<250;j++)pick(j);
   pickMs=(now()-begin)/250;
  }
  scene.dispose();
 }
 const start=now();
 for(let i=0;i<500;i++)sceneSignature(w,null);
 console.log({town,pickMs,medianMs:times.sort((a,b)=>a-b)[4],signatureMs:(now()-start)/500,bytes,total,hash:hash.digest('hex')});
 art.dispose();
 for(const g of Object.values(shapes))g.dispose();
}
