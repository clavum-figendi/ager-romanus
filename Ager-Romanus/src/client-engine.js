// Compile on the first connection. A session has its own epoch and phase.
// A view may also be validated independently, before a session exists.
import bytes from './wasm/client.js';
let compiled,previous;
export function newClient(){
 if(!compiled){
  const data=Uint8Array.fromBase64?Uint8Array.fromBase64(bytes):Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
  compiled=new WebAssembly.Module(data);
 }
 const x=new WebAssembly.Instance(compiled).exports;
 previous=new WeakRef(x);
 return x;
}
export const validationRules=()=>previous?.deref()??newClient();
export function validRegion(slot,r){
 const x=validationRules();
 return typeof slot==='number'&&typeof r.day==='number'&&typeof r.speed==='number'&&typeof r.host==='number'
   &&Array.isArray(r.administrations)&&Array.isArray(r.routes)&&Array.isArray(r.contracts)
   &&x.region_header(slot,r.day,r.speed,r.host,r.administrations.length,r.routes.length,r.contracts.length);
}
