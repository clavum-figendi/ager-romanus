// node --expose-gc tools/measure-simulation.mjs [project directory] [--daily | --owned]
// Count every retained Wasm linear memory, including the lazy battle instance.
if (!global.gc) throw Error('Use node --expose-gc');
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const base=process.argv[2]?pathToFileURL(resolve(process.argv[2],'src')+'/'):new URL('../src/',import.meta.url);
const load=name=>import(new URL(name+'.js',base));
const memories=[];
const Original=WebAssembly.Instance;
WebAssembly.Instance=new Proxy(Original,{
 construct(target,args){
  const instance=new target(...args), x=instance.exports;
  const name=x.prepare_ground?'landscape':x.market_price?'economy':x.census?'households':x.snapshot?'combat':x.route?'routing':x.grain_work?'labor':x.begin_pack?'checkpoint':'civic';
  memories.push([name,new WeakRef(x.memory)]);
  return instance;
 }
});
try {
 const {startCampaign}=await load('new-campaign');
 const {advance,stateHash}=await load('sim');
 const {pack}=await load('pack-text');
 const owned=process.argv.includes('--owned');
 const {withOwnedParcels}=owned?await load('built'):{};
 const w=startCampaign('cosa-218',{seed:240,era:1});
 for(const stop of [0,30,180,360]){
   if(owned){
     while(w.day<stop)withOwnedParcels(w,()=>advance(w,1));
   }else if(process.argv.includes('--daily')){
     while(w.day<stop)advance(w,1);
   }else if(stop>w.day)advance(w,stop-w.day);
   await new Promise(resolve=>setImmediate(resolve));
   global.gc();
   // The JS heap includes host records and loaded modules. Report it
   // separately from Wasm pages and from resident process memory.
   const {heapUsed}=process.memoryUsage();
   const retained={};
   for(const [name,ref] of memories){
     const memory=ref.deref();
     if(memory)retained[name]=(retained[name]??0)+memory.buffer.byteLength;
   }
   console.log(stop,stateHash(w),'heap',heapUsed,'linear',Object.values(retained).reduce((a,b)=>a+b,0),retained);
 }
 pack("checkpoint");
 console.log("Additional codec bytes",memories.find(([name])=>name==="checkpoint")?.[1].deref()?.buffer.byteLength??0);
}finally{WebAssembly.Instance=Original;}
