// Exercise the Fregellae audit and inbound carrier path independently.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {startCampaign} from '../src/new-campaign.js';
import {advance,stateHash} from '../src/sim.js';
import * as current from '../src/logistics.js';
const w=startCampaign('fregellae-209',{seed:240});
advance(w,90);
const before=stateHash(w),engines=[];
for(const path of process.argv.slice(2))engines.push(await import(pathToFileURL(resolve(path,'src/logistics.js'))));
engines.push(current);
const cpu=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000;};
console.log('Project order',...process.argv.slice(2),'current');
for(const [label,batch,fn] of [
 ['balance',100,x=>x.commodityBalance(w)],
 ['regional plan',16,(x,i)=>x.regionalPlan(w,i%w.neighbors.length,1+i)]
]){
 const order=engines.map((_,i)=>i),samples=order.map(()=>[]);
 const reference=Array.from({length:batch},(_,i)=>fn(engines[0],i));
 for(let round=0;round<9;round++){
  for(const i of order){
   const x=engines[i],results=new Array(batch);
   const start=cpu();
   for(let j=0;j<batch;j++)results[j]=fn(x,j);
   const elapsed=cpu()-start;
   assert.deepEqual(results,reference);
   if(round>=2)samples[i].push(elapsed);
  }
  order.push(order.shift());
 }
 console.log(label,batch,'operations, median CPU ms',...samples.map(a=>a.sort((x,y)=>x-y)[3].toFixed(2)));
}
assert.equal(stateHash(w),before);
