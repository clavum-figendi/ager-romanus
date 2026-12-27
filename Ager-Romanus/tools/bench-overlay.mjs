// Compare the original exhaustive road-distance scan with the Rust overlay.
// Measure batches because a single map pass can be shorter than a CPU tick.
import assert from 'node:assert/strict';
import {startCampaign} from '../src/new-campaign.js';
import {isRoad} from '../src/scene-model.js';
import {layerClasses} from '../src/landscape-engine.js';

function scan(map){
 const roads=map.tiles.filter(isRoad);
 return Uint8Array.from(map.tiles,t=>{
  let d=30;
  for(const r of roads)d=Math.min(d,Math.abs(r.x-t.x)+Math.abs(r.y-t.y));
  return d<=1?0:d<=3?1:2;
 });
}
const cpu=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000;};
for(const town of ['cosa-218','tarraco-218']){
 const {map}=startCampaign(town,{seed:240});
 const kernels=[scan,m=>layerClasses(m,'access',false)];
 const expected=scan(map);
 const samples=[[],[]];
 for(let round=0;round<9;round++)for(const i of round%2?[1,0]:[0,1]){
  const run=kernels[i],batch=i?100:5;
  let result;
  const t=cpu();
  for(let j=0;j<batch;j++)result=run(map);
  const elapsed=(cpu()-t)/batch;
  assert.deepEqual(result,expected);
  if(round>=2)samples[i].push(elapsed);
 }
 console.log(town,map.tiles.length,'tiles',map.tiles.filter(isRoad).length,'roads, median CPU ms scan/Wasm',
   ...samples.map(a=>a.sort((x,y)=>x-y)[3].toFixed(3)));
}
