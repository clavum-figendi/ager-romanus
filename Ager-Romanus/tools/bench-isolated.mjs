// node tools/bench-isolated.mjs <release> <earlier port> <last port>
// Include --owned to measure the current private game loop alongside public advance().
// Keep each V8 heap, module graph and inline cache independent. Check the
// opening and closing hashes in each version's own serialization code.
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const args=process.argv.slice(2);
if(args[0]==='--measure'){
 const owned=args[1]==='--owned';
 const load=name=>import(pathToFileURL(resolve(owned?'.':args[1],'src',name+'.js')));
 const {startCampaign}=await load('new-campaign');
 const {advance,stateHash}=await load('sim');
 const {withOwnedParcels}=owned?await load('built'):{};
 const cpu=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000;};
 const results=[];
 for(const [town,era] of [['cosa-218',1],['tarraco-218',0],['fregellae-209',0]]){
  const w=startCampaign(town,{seed:240,era}),opening=stateHash(w),samples=[];
  let closing;
  for(let i=0;i<8;i++){
   const copy=structuredClone(w);
   const at=cpu();
   if(owned){
    for(let day=0;day<360;day++)withOwnedParcels(copy,()=>advance(copy,1));
   }else for(let day=0;day<360;day++)advance(copy,1);
   const time=cpu()-at;
   const hash=stateHash(copy);
   closing??=hash;
   assert.equal(hash,closing);
   if(i>=3)samples.push(time);
  }
  results.push({town,opening,closing,samples});
 }
 console.log(JSON.stringify(results));
}else{
 const order=[...args,'.'],totals=new Map(order.map(key=>[key,[[],[],[]]]));
 let expected;
 for(let round=0;round<3;round++){
  for(const path of order){
   const rows=JSON.parse(execFileSync(process.execPath,[fileURLToPath(import.meta.url),'--measure',path]));
   const hashes=rows.map(({town,opening,closing})=>[town,opening,closing]);
   expected??=hashes;
   assert.deepEqual(hashes,expected);
   rows.forEach(({samples},i)=>totals.get(path)[i].push(...samples));
   console.log(round,path,rows.map(r=>r.samples.map(Math.round)));
  }
  order.push(order.shift());
 }
 console.log(expected);
 for(const [path,times] of totals){
  const medians=times.map(a=>a.sort((x,y)=>x-y)[7]);
  console.log(path,medians,medians.reduce((a,b)=>a+b,0));
 }
}
