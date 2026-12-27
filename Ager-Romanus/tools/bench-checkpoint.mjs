// node tools/bench-checkpoint.mjs /path/to/release/Ager-Romanus
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {startCampaign} from '../src/new-campaign.js';
import {advance,saveWorld,stateHash} from '../src/sim.js';

const w=startCampaign('cosa-218',{seed:240,era:1});
advance(w,30);
const text=saveWorld(w).replace(/[^\x00-\xff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
const engines=[];
for(const dir of [process.argv[2],new URL('../src/',import.meta.url)]){
 const src=typeof dir==='string'?pathToFileURL(resolve(dir,'src')+'/'):dir;
 const codec=await import(new URL('pack-text.js',src));
 const {LocalRecovery}=await import(new URL('local-recovery.js',src));
 const {shelf}=await import(new URL('save-shelf.js',src));
 const store=new Map(),key='bench.v1';
 const storage=shelf({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},key);
 const session=new LocalRecovery(storage,key);
 session.checkpoint(w);
 const packed=codec.pack(text);
 assert.ok(codec.unpack(packed)===text);
 assert.ok(!engines.length||packed===engines[0].packed);
 engines.push({packed,pack:()=>codec.pack(text),unpack:()=>codec.unpack(packed),checkpoint:()=>session.checkpoint(w),recover:()=>new LocalRecovery(storage,key).recover().world});
}
const cpu=()=>{const {user,system}=process.threadCpuUsage();return (user+system)/1000;};
console.log(process.version,'characters',text.length,'packed',engines[0].packed.length);
const hash=stateHash(w);
for(const task of ['pack','unpack','checkpoint','recover']){
 const ms=[[],[]];
 for(let r=0;r<=5;r++)for(const i of (r%2?[1,0]:[0,1])){
  const start=cpu(),result=engines[i][task](),elapsed=cpu()-start;
  if(task==='recover')assert.equal(stateHash(result),hash);
  if(r)ms[i].push(elapsed);
 }
 console.log(task,'release / current (CPU ms)',...ms.map(row=>row.sort((a,b)=>a-b)[2].toFixed(2)));
}
