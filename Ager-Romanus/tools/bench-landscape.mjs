// node tools/bench-landscape.mjs /path/to/previous/Ager-Romanus
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {PLACE_LOOK} from '../src/place-look.js';
import {startCampaign} from '../src/new-campaign.js';
async function engine(path){
 const base=pathToFileURL(resolve(path,'src')+'/');
 return {...await import(new URL('scene-model.js',base)),...await import(new URL('natural-terrain.js',base))};
}
const engines=await Promise.all([engine(process.argv[2]),engine('.')]);
const world=startCampaign('cosa-218',{era:1,seed:240}),map=world.map;
function equal(a,b,what){
 assert.equal(a.length,b.length);
 for(let i=0;i<a.length;i++)assert.equal(a[i],b[i],what+' at '+i);
}
for(const placeId of [undefined,...Object.keys(PLACE_LOOK)]){
 const [a,b]=engines.map(e=>e.terrainHeights(map,{placeId}));
 equal(a,b,placeId);
}
console.log('matched',Object.keys(PLACE_LOOK).length+1,'relief profiles',map.width,map.height);
const heights=engines[0].terrainHeights(map,world.geography);
const ground=(x,z)=>engines[0].heightAt(x,z,map,heights);
function mesh(e,compact){return e.naturalGroundMesh(map,world.geography,ground,{compact});}
function dispose(m){m.geometry.dispose();m.material.dispose();}
for(const compact of [false,true]){
 const [a,b]=engines.map(e=>mesh(e,compact));
 for(const name of ['position','color'])equal(a.geometry.attributes[name].array,b.geometry.attributes[name].array,name);
 console.log('matched',compact?'compact':'full',a.geometry.attributes.position.count,'vertices');
 dispose(a);dispose(b);
}
const cpu=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000;};
for(const [label,run] of Object.entries({terrain:e=>e.terrainHeights(map,world.geography),full:e=>mesh(e,false),compact:e=>mesh(e,true)})){
 const samples=[[],[]];
 for(let round=0;round<14;round++)for(const i of round%2?[0,1]:[1,0]){
  const t=cpu(),result=run(engines[i]),elapsed=cpu()-t;
  if(round>=3)samples[i].push(elapsed);
  if(result.geometry)dispose(result);
 }
 console.log(label,'median CPU ms previous/current',...samples.map(a=>a.sort((x,y)=>x-y)[5]));
}
