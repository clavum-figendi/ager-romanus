// Compare complete settlement surveys, including assigning properties to tiles.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {prepareGround} from '../src/settlement-geography.js';
const prior=await import(pathToFileURL(resolve(process.argv[2],'src/settlement-geography.js')));
const engines=[prior.prepareGround,prepareGround];
let state=240;
const next=n=>((state=(Math.imul(state,1664525)+1013904223)>>>0)>>>8)%n;
function world(width,height,pooled,coast){
 const tiles=Array.from({length:width*height},(_,id)=>{
  const x=id%width,y=Math.floor(id/width);
  const terrain=x<coast||next(10)<2?'water':['grass','hill','forest','grass','field','grass'][next(6)];
  return {id,x,y,terrain,owner:next(4)?'public':'private',road:next(20)===0,
   building:id===width*Math.floor(height/2)+Math.floor(width/2)?{type:'forum'}:null,
   estateId:next(25)===0?1:undefined};
 });
 return {map:{width,height,tiles},seed:state,content:{scenarios:{town:{initial:{townSupply:+pooled}}}},options:{scenario:'town'}};
}
function check(w){
 const other=structuredClone(w);
 engines[0](w);engines[1](other);
 assert.deepEqual(other,w);
}
for(let i=0;i<100;i++)check(world(1+next(51),1+next(45),i%2,next(14)));
const cpu=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000;};
for(const size of [96,128]){
 const w=world(size,size,true,size/4),samples=[[],[]];
 check(structuredClone(w));
 for(let round=0;round<14;round++)for(const i of round%2?[1,0]:[0,1]){
  const batch=i?12:1,inputs=Array.from({length:batch},()=>structuredClone(w)),t=cpu();
  for(const input of inputs)engines[i](input);
  const ms=(cpu()-t)/batch;
  if(round>=3)samples[i].push(ms);
 }
 console.log(size,'square survey median CPU ms previous/current',...samples.map(a=>a.sort((x,y)=>x-y)[5].toFixed(3)));
}
console.log('102 complete maps matched');
