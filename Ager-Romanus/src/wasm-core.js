import civicBytes from './wasm/civic.js';
import {civicHost} from './civic-engine.js';
import * as sim from './sim.js';
// Civic v7 towns use Rust over the live object graph. The original engine
// continues to keep older worlds in linear memory behind opaque handles.
const enc=new TextEncoder(),dec=new TextDecoder();
const EMBEDDED='ager-wasm-core';

/** Bytes of the bundled core: embedded bytes by the single-file build, else served beside index.html. */
async function instantiateCore(imports){
 const block=document.getElementById(EMBEDDED);
 if(block?.readCore)return WebAssembly.instantiate(block.readCore(),imports);
 if(block)return WebAssembly.instantiate(Uint8Array.from(atob(block.textContent.trim()),c=>c.charCodeAt(0)),imports);
 const response=await fetch(new URL(document.documentElement.dataset.core??'src/wasm/ager_core.wasm',document.baseURI));
 if(!response.ok)throw new Error(`Rust core unavailable (${response.status})`);
 // Compile as the module arrives. Generic file servers may send an octet stream.
 if(WebAssembly.instantiateStreaming&&response.headers.get('Content-Type')==='application/wasm')
  return WebAssembly.instantiateStreaming(response,imports);
 return WebAssembly.instantiate(await response.arrayBuffer(),imports);
}
/** Standalone civic-v7 build, compiled without legacy catalogues. */
export async function loadCivicCore(){
 const {imports,bind}=civicHost();
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(civicBytes):Uint8Array.from(atob(civicBytes),c=>c.charCodeAt(0));
 const {instance}=await WebAssembly.instantiate(bytes,imports);
 const civic=bind(instance.exports);
 if(!civic)throw new Error('Missing civic-v7 exports');
 return {civic,version:'civic-v7',civicOnly:true};
}
export async function loadRustCore(bytes){
 const {imports,bind}=civicHost();
 const {instance}=await (bytes==null?instantiateCore(imports):WebAssembly.instantiate(bytes,imports));
 return new RustCore(instance.exports,bind(instance.exports));
}
class RustCore{
 #x;#registry;
 constructor(exports,civic){this.civic=civic;this.#x=exports;this.#registry=new FinalizationRegistry(h=>exports.ager_release(h));this.version=this.#call('ager_version');}
 #text(){const x=this.#x;return dec.decode(new Uint8Array(x.memory.buffer,x.ager_out_ptr(),x.ager_out_len()));}
 /** Calls an export; string arguments are copied into wasm memory for the call's duration. */
 #raw(name,args){
  const x=this.#x,owned=[],flat=[];
  for(const a of args){
   if(typeof a!=='string'){flat.push(a);continue;}
   const bytes=enc.encode(a),ptr=x.ager_alloc(bytes.length);new Uint8Array(x.memory.buffer,ptr,bytes.length).set(bytes);owned.push([ptr,bytes.length]);flat.push(ptr,bytes.length);
  }
  try{const r=x[name](...flat);if(r<0)throw new Error(this.#text());return r;}
  finally{for(const [p,n] of owned)x.ager_free(p,n);}
 }
 #call(name,...args){this.#raw(name,args);return this.#text();}
 #world(h){const w=new RustWorld(this,h);this.#registry.register(w,h,w);return w;}
 _invoke(name,...args){return this.#call(name,...args);}
 _release(w){this.#registry.unregister(w);this.#x.ager_release(w.handle);}
 createWorld(seed=240,options={}){
  if(options.civicRevision)return new CivicWorld(this.civic,sim.createWorld(seed,options));
  return this.#world(this.#raw('ager_create',[JSON.stringify({seed,options})]));}
 /** Takes over a live sim.js world (state is not revalidated; compare hashes when that matters). */
 adopt(world){
  if(typeof world==='string' && world.includes('"civicRevision"'))world=JSON.parse(world);
  if(world?.civic)return new CivicWorld(this.civic,structuredClone(world));
  return this.#world(this.#raw('ager_adopt',[typeof world==='string'?world:JSON.stringify(world)]));}
 loadWorld(text){
  if(text.includes('"civicRevision"'))return new CivicWorld(this.civic,sim.loadWorld(text));
  return this.#world(this.#raw('ager_load',[text]));}
 playReplay(text){
  if(text.includes('"civicRevision"'))return new CivicWorld(this.civic,sim.replayCivic(text,this.civic));
  return this.#world(this.#raw('ager_replay',[text]));}
}

// Detached handles are useful for tools and replay. Normal local play calls
// rustAdvance directly, so it never needs this copy or a delta round trip.
class CivicWorld {
 #engine; #world; #dirty=false;
 constructor(engine,world){
  if(!engine)throw new Error('Rebuild the Wasm module for civic-v7');
  this.#engine=engine; this.#world=world;
 }
 command(c){
  const result=this.#engine.withWorld(this.#world,{},()=>sim.command(this.#world,c));
  if(result.ok)this.#dirty=true;
  return result;
 }
 validateCommand(c){return this.#engine.withWorld(this.#world,{},()=>sim.validateCommand(this.#world,c));}
 advance(days=1,options={}){sim.advanceCivic(this.#world,days,options,this.#engine);this.#dirty=true;}
 stepOneEvent(){this.#dirty=true;return sim.stepOneEvent(this.#world);}
 stateText(){return JSON.stringify(this.#world);}
 state(){return structuredClone(this.#world);}
 delta(){if(!this.#dirty)return [];this.#dirty=false;return [[[],this.state()]];}
 stateHash(){return sim.stateHash(this.#world);}
 validate(){sim.validateWorld(this.#world);return true;}
 saveWorld(){return sim.saveWorld(this.#world);}
 exportReplay(){return sim.exportReplay(this.#world);}
 release(){this.#world=null;this.#engine=null;}
}
export class RustWorld{
 #core;
 constructor(core,handle){this.#core=core;this.handle=handle;}
 command(c){return JSON.parse(this.#core._invoke('ager_command',this.handle,JSON.stringify(c)));}
 validateCommand(c){return JSON.parse(this.#core._invoke('ager_validate_command',this.handle,JSON.stringify(c)));}
 advance(days=1,{regionalEconomy=true}={}){this.#core._invoke('ager_advance',this.handle,days,regionalEconomy?1:0);}
 stepOneEvent(){return JSON.parse(this.#core._invoke('ager_step_event',this.handle));}
 stateText(){return this.#core._invoke('ager_state',this.handle);}
 state(){return JSON.parse(this.stateText());}
 /** Changes since the host last saw this world (adoption or a previous delta) as [[path,value]…]. */
 delta(){return JSON.parse(this.#core._invoke('ager_delta',this.handle));}
 stateHash(){return this.#core._invoke('ager_hash',this.handle);}
 validate(){this.#core._invoke('ager_validate',this.handle);return true;}
 saveWorld(){return this.#core._invoke('ager_save',this.handle);}
 exportReplay(){return this.#core._invoke('ager_export_replay',this.handle);}
 release(){this.#core._release(this);}
}

// Authority bridge: a sim.js world object stays bound to its wasm twin while only the Rust core
// mutates it. Any other mutation path calls invalidate(); a cheap fingerprint guards the rest.
const bound=new WeakMap();
const fingerprint=w=>`${w.day}|${w.nextSeq}|${w.nextEvent}|${w.journal?.length}|${w.treasury}|${w.grain}`;
export function invalidate(w){bound.get(w)?.twin.release();bound.delete(w);}
function twin(core,w){
 const b=bound.get(w);if(b&&b.print===fingerprint(w))return b.twin;
 invalidate(w);const t=core.adopt(w);bound.set(w,{twin:t,print:fingerprint(w)});return t;
}
/** Applies the twin's changes to w in place; a root patch replaces w's contents and key order. */
function publish(w,t){
 for(const [path,value] of t.delta()){
  if(!path.length){for(const k of Object.keys(w))delete w[k];Object.assign(w,value);continue;}
  let o=w;for(let i=0;i<path.length-1;i++)o=o[path[i]];o[path.at(-1)]=value;
 }
 bound.get(w).print=fingerprint(w);
}
export function rustAdvance(core,w,days=1,options){
 if(w.civic){invalidate(w);return sim.advanceCivic(w,days,options,core.civic);}
 const t=twin(core,w);t.advance(days,options);publish(w,t);}
export function rustCommand(core,w,c){
 if(w.civic){invalidate(w);return core.civic.withWorld(w,{},()=>sim.command(w,c));}
 const t=twin(core,w),r=t.command(c);if(r.ok)publish(w,t);return r;}
/** Hash of a bound, unmodified world from its twin; null when the world is not bound. */
export function rustHash(w){const b=bound.get(w);return b&&b.print===fingerprint(w)?b.twin.stateHash():null;}
