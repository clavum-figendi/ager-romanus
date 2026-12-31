// Server only. Tokens stay on the host. The Wasm clock calls into the current
// authority synchronously, including during a replay on a different server.
import {moduleOf} from './engine.js';
import bytes from './wasm/region.js';
const module=moduleOf(bytes,'region');
let active;
const region={};
for(const {name} of WebAssembly.Module.imports(module))region[name]=(...args)=>active[name](...args);
export const authority=new WebAssembly.Instance(module,{region}).exports;
export function runRegion(s,days,host){
 const previous=active;
 active=host;
 try{
  const count=s.administrations.reduce((n,a)=>n+!!a.tokenHash,0);
  return authority.run_region(s.day,days,s.administrations.length,count,s.journal.length);
 }finally{active=previous;}
}
let path;
const methods=[null,'hello','view','save','exportReplay','join','reconnect','heartbeat','disconnect','routine','routePolicy','command','propose','accept','cancel','advance','clock','load'];
export function endpoint(method,pathname){
 if(path?.buffer!==authority.memory.buffer)path=new Uint8Array(authority.memory.buffer,authority.path_buffer(),32);
 if((method!=='GET'&&method!=='POST')||pathname.length>path.length)return null;
 for(let i=0;i<pathname.length;i++){
  const code=pathname.charCodeAt(i);
  if(code>127)return null;
  path[i]=code;
 }
 const route=authority.dispatch(method==='POST',pathname.length);
 if(!route)return null;
 return {method:methods[route&255],authenticated:!!(route&256),host:!!(route&512),limit:route&1024?20000000:16384};
}
