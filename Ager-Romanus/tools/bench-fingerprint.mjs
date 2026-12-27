// Compare the full live world, including the content catalogue and map.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {startCampaign} from '../src/new-campaign.js';
import {canonicalHash} from '../src/kernel.js';
const previous=(await import(pathToFileURL(resolve(process.argv[2],'src/kernel.js')))).canonicalHash;
const cpu=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000;};
for(const town of ['cosa-218','tarraco-218','fregellae-209']){
 const world=startCampaign(town,{seed:240,era:town==='cosa-218'?1:0});
 const expected=previous(world), order=[previous,canonicalHash], times=new Map(order.map(f=>[f,[]]));
 for(let i=0;i<18;i++){
  for(const f of order){
   const start=cpu(),actual=f(world),elapsed=cpu()-start;
   assert.equal(actual,expected);
   if(i>=3)times.get(f).push(elapsed);
  }
  order.reverse();
 }
 console.log(town,expected,...[...times.values()].map(v=>v.sort((a,b)=>a-b)[7].toFixed(3)));
}
