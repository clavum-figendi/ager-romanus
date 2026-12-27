// Time a Cosa year through the same command journal and Wasm clock as
// normal local play. Storage is in memory. Rendering and initial save excluded.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
async function driver(path){
 const load=name=>import(pathToFileURL(resolve(path,'src',name+'.js')));
 const {startCampaign}=await load('new-campaign');
 const {stateHash}=await load('sim');
 const {LocalRecovery,useRustCore}=await load('local-recovery');
 const {loadCivicCore}=await load('wasm-core');
 const {withOwnedParcels}=await load('built');
 useRustCore(await loadCivicCore());
 const start=startCampaign('cosa-218',{seed:240,era:1});
 return {path,samples:[],run(){
  const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const journal=new LocalRecovery(storage,'town'),w=structuredClone(start);
  journal.joining=true;
  journal.checkpoint(w);
  const step=()=>journal.execute(w,{kind:'advance',days:1});
  const at=process.threadCpuUsage();
  for(let day=0;day<360;day++){
   const result=withOwnedParcels?withOwnedParcels(w,step):step();
   assert.ok(result.ok);
  }
  const {user,system}=process.threadCpuUsage(at);
  const hash=stateHash(w);
  assert.equal(w.day,360);
  assert.equal(stateHash(new LocalRecovery(storage,'town').recover().world),hash);
  return {ms:(user+system)/1000,hash};
 }};
}
const drivers=[];
for(const path of [...process.argv.slice(2),'.'])drivers.push(await driver(path));
let expected;
for(let round=0;round<7;round++){
 for(const d of drivers){
  const {ms,hash}=d.run();
  expected??=hash;
  assert.equal(hash,expected);
  if(round>=2)d.samples.push(ms);
 }
 drivers.push(drivers.shift());
}
for(const {path,samples} of drivers)console.log(path,expected,'median CPU ms',samples.sort((a,b)=>a-b)[2]);
