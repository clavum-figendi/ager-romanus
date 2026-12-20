// Local-only crash recovery. No network APIs or credentials enter this module.
import {saveWorld,loadWorld,stateHash,command,advance,inspectionPending,stepOneEvent} from './sim.js';
import {placeObject} from './portable.js';
import {planRoad,commissionRoad} from './construction-planner.js';
import {canonicalHash} from './kernel.js';
import {rustAdvance,rustHash,invalidate} from './wasm-core.js';
const MAX=1000;
let rust=null;
/** Routes clock advances and state hashes through a Rust/WebAssembly core; null restores JavaScript. */
export function useRustCore(core){rust=core;}
export const nativeClock=w=>!!rust&&!w.promise&&!w.civic&&!w.geography?.atlasId?.startsWith('survey-');
const hash=w=>(nativeClock(w)&&rustHash(w))||stateHash(w);
function applyOperation(w,op){
 if(inspectionPending(w)&&!['advance','event'].includes(op.kind))return {ok:false,message:'Finish the inspected day first'};
 // The optional WASM engine predates campaign judgments.
 if(op.kind==='advance'&&nativeClock(w)&&!inspectionPending(w)&&Number.isInteger(op.days)&&op.days>=0&&op.days<=36000){rustAdvance(rust,w,op.days);return {ok:true};}
 invalidate(w);
 if(op.kind==='blueprint')return placeObject(w,op.object,op.tile);
 if(op.kind==='road')return commissionRoad(w,planRoad(w,op.start,op.end,op.type),op.context);
 if(op.kind==='command')return command(w,op.command);
 if(op.kind==='advance'&&Number.isInteger(op.days)&&op.days>=0&&op.days<=36000){advance(w,op.days);return {ok:true};}
 if(op.kind==='event'){return {ok:true,...stepOneEvent(w)};}
 throw new Error('Unsupported recovery operation');
}
function changes(a,b,path='',out=[]){
 if(out.length>=200||a===b)return out;
 if(a&&b&&typeof a==='object'&&typeof b==='object'){
  for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
   if(k==='content'||k==='origin'||k==='journal')continue;
   changes(a[k],b[k],path?path+'.'+k:k,out);if(out.length>=200)break;
  }
 }else out.push({path,before:typeof a==='object'?'[object]':a??null,after:typeof b==='object'?'[object]':b??null});
 return out;
}
export class LocalRecovery{
 constructor(storage,key){this.storage=storage;this.key=key;this.errors=[];this.active=null;this.last=null;}
 // What the last accepted operation changed, worked out only when asked (the developer inspector): replaying the journal
 // to just before and just after it costs nothing on the ordinary path, where a copy of the whole world per day did.
 get lastMutation(){const m=this.last;if(!m)return null;m.changes??=changes(this.replay(m.text,m.entries.slice(0,-1)),this.replay(m.text,m.entries));return {action:m.action,from:m.from,to:m.to,changes:m.changes,limit:200};}
 error(stage,e){const x={stage,code:e?.name==='QuotaExceededError'?'quota':'corrupt-or-unavailable',message:String(e?.message||e).slice(0,300)};this.errors.push(x);this.errors=this.errors.slice(-20);return x;}
 read(key){try{return this.storage.getItem(key);}catch(e){this.error('read',e);return null;}}
 replay(text,entries){
  if(!Array.isArray(entries)||entries.length>MAX)throw new Error('Journal count limit');
  const w=loadWorld(text);let work=0;
  for(const [i,r] of entries.entries()){
   if(r.seq!==i||r.before!==hash(w)||r.checksum!==canonicalHash({seq:r.seq,before:r.before,after:r.after,op:r.op}))throw new Error('Journal binding/checksum mismatch');
   work+=r.op.kind==='advance'?r.op.days:r.op.kind==='event'?Math.max(0,(w.queue[0]?.day??w.day+36000)-w.day):0;if(work>36000)throw new Error('Journal replay work limit');
   const result=applyOperation(w,r.op);if(!result.ok||r.after!==hash(w))throw new Error('Journal replay diverged');
  }
  return w;
 }
 recover(){
  const candidates=[];
  for(const suffix of ['.pending','','.backup']){
   const text=this.read(this.key+suffix);if(!text)continue;
   try{const w=loadWorld(text);candidates.push({text,w,suffix});}catch(e){this.error('snapshot'+suffix,e);}
  }
  const raw=this.read(this.key+'.journal');let j=null;
  if(raw)try{if(raw.length>4000000)throw new Error('Journal size limit');j=JSON.parse(raw);if(j.version!==1||!Array.isArray(j.entries))throw new Error('Journal format');}catch(e){this.error('journal',e);}
  if(j&&!candidates.some(c=>hash(c.w)===j.base))this.error('journal',new Error('Journal has no matching snapshot'));
  const recovered=[];
  for(const c of candidates){
   let entries=[];
   if(j&&j.base===hash(c.w))try{c.w=this.replay(c.text,j.entries);entries=j.entries;}catch(e){this.error('journal replay',e);c.w=loadWorld(c.text);}
   recovered.push({...c,entries});
  }
  // Journal-bound progress wins over an unbound staged snapshot at an equal day.
  recovered.sort((a,b)=>b.w.day-a.w.day||b.entries.length-a.entries.length||['.pending','','.backup'].indexOf(a.suffix)-['.pending','','.backup'].indexOf(b.suffix));
  const best=recovered[0];if(!best)throw new Error('No valid local snapshot; download diagnostics or import a save.');
  this.active={text:best.text,base:hash(loadWorld(best.text)),baseDay:loadWorld(best.text).day,entries:best.entries};this.mirror=null;
  return {world:best.w,source:best.suffix||'current',entries:best.entries.length,errors:structuredClone(this.errors)};
 }
 /** True when nothing has been journaled since the last checkpoint, so it still holds this world. */
 unchanged(w){return !!this.active&&this.active.entries.length===0&&this.active.baseDay===w.day;}
 checkpoint(w){
  try{
   const text=saveWorld(w);loadWorld(text);
   this.storage.setItem(this.key+'.pending',text);
   const old=this.read(this.key);if(old)try{loadWorld(old);this.storage.setItem(this.key+'.backup',old);}catch(e){if(e.name==='QuotaExceededError')throw e;this.error('previous snapshot',e);}
   this.storage.setItem(this.key,text);
   const active={text,base:hash(w),baseDay:w.day,entries:[]};
   this.storage.setItem(this.key+'.journal',JSON.stringify({version:1,base:active.base,entries:[]}));
   this.storage.removeItem(this.key+'.pending');this.active=active;this.mirror=null;return true;
  }catch(e){this.error('checkpoint',e);throw e;}
 }
 execute(w,op){
  try{
   const from=hash(w);if(!this.active||(this.active.entries.at(-1)?.after??this.active.base)!==from)this.checkpoint(w);
   if(op.kind==='event'&&this.active.entries.length>=MAX-1){if(inspectionPending(w))throw new Error('Finish current day before journal rollover');this.checkpoint(w);}
   if(this.active.entries.length>=MAX){if(inspectionPending(w))throw new Error('Finish inspected day before journal rollover');this.checkpoint(w);}
   const candidate=this.mirror||this.replay(this.active.text,this.active.entries),result=applyOperation(candidate,op);
   if(!result.ok){this.mirror=null;return result;}
   if(candidate.day-this.active.baseDay>36000)throw new Error('Journal day limit; save a snapshot before continuing');
   const r={seq:this.active.entries.length,before:from,after:hash(candidate),op:structuredClone(op)};r.checksum=canonicalHash(r);
   const entries=[...this.active.entries,r];
   // Write ahead of publication: a failed quota write never accepts the action.
   const encoded=JSON.stringify({version:1,base:this.active.base,entries});if(encoded.length>4000000)throw new Error('Journal size limit; save a snapshot before continuing');
   this.storage.setItem(this.key+'.journal',encoded);
   const applied=applyOperation(w,op);if(!applied.ok||hash(w)!==r.after)throw new Error('Publication diverged');
   this.active.entries=entries;this.mirror=candidate;this.last={action:r.op,from:r.before,to:r.after,text:this.active.text,entries};return applied;
  }catch(e){this.mirror=null;this.error('operation',e);throw e;}
 }
 diagnostic(w){
  // Deliberate allowlist, not a dump of storage/settings/session/error stacks.
  return {format:'ager-local-diagnostic',version:w.version,scenario:w.options.scenario,contentManifest:{hash:w.contentHash,packs:(w.content?.packs||[]).map(p=>({id:p.id,version:p.version,contentHash:p.contentHash}))},date:{day:w.day,startYearBCE:w.startYearBCE},hash:hash(w),recentCommands:(this.active?.entries||[]).slice(-20).map(r=>({kind:r.op.kind,type:r.op.command?.type,days:r.op.days})),errors:this.errors.map(e=>({stage:e.stage,code:e.code})),notice:'Local opt-in export. No automatic submission; excludes tokens, raw commands and arbitrary error text.'};
 }
}
