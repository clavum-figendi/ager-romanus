// node --expose-gc tools/measure-simulation.mjs
// Count every retained Wasm linear memory, including the lazy battle instance.
import {startCampaign} from '../src/new-campaign.js';
import {advance,stateHash} from '../src/sim.js';
if (!global.gc) throw Error('Use node --expose-gc');
const memories=[];
const Original=WebAssembly.Instance;
WebAssembly.Instance=new Proxy(Original,{
 construct(target,args){
  const instance=new target(...args), x=instance.exports;
  const name=x.census?'households':x.snapshot?'combat':x.route?'routing':'civic';
  memories.push([name,new WeakRef(x.memory)]);
  return instance;
 }
});
try {
 const w=startCampaign('cosa-218',{seed:240,era:1});
 for(const stop of [0,30,180,360]){
   if(stop>w.day)advance(w,stop-w.day);
   await new Promise(resolve=>setImmediate(resolve));
   global.gc();
   const retained={};
   for(const [name,ref] of memories){
     const memory=ref.deref();
     if(memory)retained[name]=(retained[name]??0)+memory.buffer.byteLength;
   }
   console.log(stop,stateHash(w),retained);
 }
}finally{WebAssembly.Instance=Original;}
