import bytes from './wasm/labor.js';
let engine, field;
function core(){
 if(!engine){
  const data=Uint8Array.fromBase64?Uint8Array.fromBase64(bytes):Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
  engine=new WebAssembly.Instance(new WebAssembly.Module(data)).exports;
 }
 return engine;
}
function scratch(x){
 if(field?.buffer!==x.memory.buffer)field=new Float64Array(x.memory.buffer,x.field(),10);
 return field;
}
export function season(after,harvest,end){
 const x=core();
 x.season(after,harvest,end);
 const [harvestDay,sowStart,sowEnd]=scratch(x);
 return {harvestDay,sowStart,sowEnd,sow:0,tend:0,harvest:0,seedSpent:0,lastWorkDay:after};
}
export function cropQuantity(e,crop,forecast,labor,traction,tools,variation,grain,worked){
 return core().crop_quantity(e.area,crop.yield,e.soil,forecast,labor,traction,tools,variation,grain,worked);
}
export function allocate(tiles,available,festival){
 const x=core(),ptr=x.projects(tiles.length),allocations={};
 if(!tiles.length)return {allocations,remaining:x.reserve(available,festival)};
 const data=new Float64Array(x.memory.buffer,ptr,tiles.length*4);
 let i=0;
 for(const {id,building:b} of tiles){
  data[i++]=id;data[i++]=b.priority||0;data[i++]=b.crew??6;data[i++]=b.required-b.work;
 }
 const remaining=x.reserve(available,festival);
 for(i=0;i<data.length;i+=4)allocations[data[i]]=data[i+2];
 return {allocations,remaining};
}
// Forecasts operate on scratch data only. Only a real work day commits it.
export function grain(e,r,start,end,ratio,until,commit=false){
 const x=core(),field=scratch(x);
 field[0]=e.labor;field[1]=e.seed;field[2]=e.grain;
 field[3]=r.sowStart;field[4]=r.sowEnd;field[5]=r.harvestDay;
 field[6]=r.sow;field[7]=r.tend;field[8]=r.harvest;field[9]=r.seedSpent;
 const factor=x.grain_work(start,end,ratio,until);
 if(commit){
  e.grain=field[2];r.sow=field[6];r.tend=field[7];r.harvest=field[8];r.seedSpent=field[9];
 }
 return factor;
}
