// Local-only crash recovery. No network APIs or credentials enter this module.
import {saveWorld,loadWorld,stateHash,applyCommand as command,advanceCivic as advance,inspectionPending,stepOneEvent} from './sim.js';
import {placeObject} from './portable.js';
import {planRoad,commissionRoad} from './construction-planner.js';
import {canonicalHash} from './kernel.js';
import {RELEASE} from './credits.js';
import {rustAdvance,rustCommand,rustHash,invalidate} from './wasm-core.js';
import {parcel} from './save-shelf.js';
const MAX=1000,SEAL=30,LIMIT=4000000;
let rust=null;
/** Routes clock advances and state hashes through a Rust/WebAssembly core; null restores JavaScript. */
export function useRustCore(core){rust=core;}
export const nativeClock=w=>!!rust&&(w.civic
 ? !!rust.civic&&w.options.civicRevision==='civic-v7'
 : !rust.civicOnly&&!w.promise&&!w.geography?.atlasId?.startsWith('survey-'));
const hash=w=>(nativeClock(w)&&rustHash(w))||stateHash(w);
function applyOperation(w,op){
 if(inspectionPending(w)&&!['advance','event'].includes(op.kind))return {ok:false,message:'Finish the inspected day first'};
 // A partially inspected day must finish with its captured allocation.
 if(op.kind==='advance'&&nativeClock(w)&&!inspectionPending(w)&&Number.isInteger(op.days)&&op.days>=0&&op.days<=36000){rustAdvance(rust,w,op.days);return {ok:true};}
 invalidate(w);
 if(op.kind==='blueprint')return placeObject(w,op.object,op.tile);
 if(op.kind==='road')return commissionRoad(w,planRoad(w,op.start,op.end,op.type),op.context);
 if(op.kind==='command')return w.civic&&nativeClock(w)
  ? rustCommand(rust,w,op.command) : command(w,op.command);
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
/** What tells a world from itself after a deed: nothing changes it but what the journal has written down first. */
const mark=w=>`${w.day}|${w.nextSeq}|${w.nextEvent}|${w.journal.length}`;
export class LocalRecovery{
 constructor(storage,key){this.made=null;this.storage=storage;this.key=key;this.errors=[];this.active=null;this.last=null;this.world=null;this.stamp=null;this.saving=false;this.joining=true;}
 // What the last accepted operation changed, worked out only when asked (the developer inspector): replaying the journal
 // to just before and just after it costs nothing on the ordinary path, where a copy of the whole world per day did.
 get lastMutation(){const m=this.last;if(!m)return null;if(!m.changes){const from=this.replay(m.text,m.entries.slice(0,-1)),to=this.replay(m.text,m.entries);Object.assign(m,{from:hash(from),to:hash(to),changes:changes(from,to)});}return {action:m.action,from:m.from,to:m.to,changes:m.changes,limit:200};}
 error(stage,e){const x={stage,code:e?.name==='QuotaExceededError'?'quota':'corrupt-or-unavailable',message:String(e?.message||e).slice(0,300)};this.errors.push(x);this.errors=this.errors.slice(-20);return x;}
 read(key){try{return this.storage.getItem(key);}catch(e){this.error('read',e);return null;}}
 /** The entries of a stored journal, once its own checksum (version 2) or that of every entry (version 1) has been proved. */
 entriesOf(raw){
  if(raw.length>LIMIT)throw new Error('Journal size limit');
  const j=JSON.parse(raw);if(j.version!==1&&j.version!==2||!Array.isArray(j.entries))throw new Error('Journal format');
  if(j.version===2?j.checksum!==canonicalHash({release:j.release,base:j.base,entries:j.entries}):j.entries.some(r=>r.checksum===undefined))throw new Error('Journal checksum mismatch');
  return j;
 }
 /**
  * Does again what was written down. `strict`, for a journal of this very release: every hash must be met. The rules of a
  * later release may give the same day another ending, so a journal of an earlier one is proved by its own chain of hashes
  * and played on by the rules of today, as far as they allow it.
  */
 replay(text,entries,strict=true){
  if(!Array.isArray(entries)||entries.length>MAX)throw new Error('Journal count limit');
  const w=loadWorld(text);let work=0,state=hash(w);
  for(const [i,r] of entries.entries()){
   if(r.seq!==i||r.checksum!==undefined&&(r.before!==(strict?hash(w):state)||r.checksum!==canonicalHash({seq:r.seq,before:r.before,after:r.after,op:r.op})))throw new Error('Journal binding/checksum mismatch');
   work+=r.op.kind==='advance'?r.op.days:r.op.kind==='event'?Math.max(0,(w.queue[0]?.day??w.day+36000)-w.day):0;if(work>36000)throw new Error('Journal replay work limit');
   const result=applyOperation(w,r.op);if(!strict&&!result.ok)break;if(!result.ok||strict&&r.after!==undefined&&r.after!==hash(w))throw new Error('Journal replay diverged');state=r.after??state;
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
  if(raw)try{j=this.entriesOf(raw);}catch(e){this.error('journal',e);}
  if(j&&!candidates.some(c=>hash(c.w)===j.base))this.error('journal',new Error('Journal has no matching snapshot'));
  const recovered=[],strict=j?.release===RELEASE;
  for(const c of candidates){
   let entries=[];
   if(j&&j.base===hash(c.w))try{c.w=this.replay(c.text,j.entries,strict);entries=j.entries;}catch(e){this.error('journal replay',e);c.w=loadWorld(c.text);}
   recovered.push({...c,entries});
  }
  // Journal-bound progress wins over an unbound staged snapshot at an equal day.
  recovered.sort((a,b)=>b.w.day-a.w.day||b.entries.length-a.entries.length||['.pending','','.backup'].indexOf(a.suffix)-['.pending','','.backup'].indexOf(b.suffix));
  const best=recovered[0];if(!best)throw new Error('No valid local snapshot; download diagnostics or import a save.');
  // What an earlier release wrote is not continued: the next action starts from a snapshot of its own.
  if(best.entries.length&&!strict){this.active=null;this.world=null;this.last=null;return {world:best.w,source:best.suffix||'current',entries:best.entries.length,errors:structuredClone(this.errors)};}
  const start=loadWorld(best.text);this.active={text:best.text,base:hash(start),baseDay:start.day,entries:best.entries};this.world=best.w;this.last=null;
  return {world:best.w,source:best.suffix||'current',entries:best.entries.length,errors:structuredClone(this.errors)};
 }
 /** True when nothing has been journaled since the last checkpoint, so it still holds this world. */
 unchanged(w){return !!this.active&&this.world===w&&this.active.entries.length===0&&this.active.baseDay===w.day;}
 /** Has the first snapshot of a campaign proved, hashed and packed elsewhere while the player looks round. It is stored with the first deed, not before. */
 async ready(w,prepare){
  const now=mark(w);
  try{const made=await prepare(w);if(mark(w)===now)this.made={w,now,...made};}catch{this.made=null;}
 }
 checkpoint(w){
  const {made}=this;this.made=null;
  try{
   if(made?.w===w&&made.now===mark(w)){this.store(made.text,made.stored,{text:made.text,base:made.base,baseDay:w.day,entries:[]});this.world=w;return true;}
   const text=saveWorld(w);loadWorld(text);
   this.store(text,this.storage.place&&parcel(text,w),{text,base:hash(w),baseDay:w.day,entries:[]});this.world=w;return true;
  }catch(e){this.error('checkpoint',e);throw e;}
 }
 /** The checkpoint of the clock: `prepare` takes a plain copy of the world and proves, hashes and packs it elsewhere, while play goes on. Only the writing is done here. */
 async checkpointAway(w,prepare){
  if(this.saving)return false;
  const {active}=this;if(!active||this.world!==w||inspectionPending(w))return this.checkpoint(w);
  // What is done from now on belongs to the journal of the new snapshot, so no day is joined to an entry before it.
  const mark=active.from=active.entries.length,baseDay=w.day;this.saving=true;
  try{
   const {text,base,stored}=await prepare(w);if(this.active!==active||this.world!==w)return false;
   this.store(text,stored,{text,base,baseDay,entries:active.entries.slice(mark).map((entry,seq)=>({...entry,seq}))});return true;
  }catch(e){this.error('checkpoint',e);throw e;}finally{this.saving=false;}
 }
 /** Puts a proved snapshot in the place of the last one, which becomes the backup. Whenever this is cut short, one of the three still opens. */
 store(text,stored,active){
  const {storage,key}=this,place=k=>stored?storage.place(k,stored):storage.setItem(k,text),stamp=()=>storage.stamp?storage.stamp(key):storage.getItem(key);
  place(key+'.pending');
  // What this session wrote was proved when it was written; only a save from elsewhere is proved again.
  try{const old=stamp();if(old){if(old!==this.stamp)loadWorld(storage.getItem(key));if(storage.copy)storage.copy(key,key+'.backup');else storage.setItem(key+'.backup',old);}}
  catch(e){if(e.name==='QuotaExceededError')throw e;this.error('previous snapshot',e);}
  place(key);this.stamp=stamp();
  this.write(active,active.entries);
  storage.removeItem(key+'.pending');this.active=active;
 }
 /** Stores the journal of a snapshot under one checksum: an entry carries none of its own. */
 write({base},entries){
  const encoded=JSON.stringify({version:2,release:RELEASE,base,entries,checksum:canonicalHash({release:RELEASE,base,entries})});if(encoded.length>LIMIT)throw new Error('Journal size limit; save a snapshot before continuing');
  this.storage.setItem(this.key+'.journal',encoded);
 }
 /** Writes the operation down, then does it. A replay does the same from the same snapshot; every SEAL days or entries a hash proves it. */
 execute(w,op){
  try{
   // The journal continues one campaign only: another one, just begun, loaded or undone, starts from a snapshot of its own.
   if(!this.active||this.world!==w)this.checkpoint(w);
   if(this.active.entries.length>=(op.kind==='event'?MAX-1:MAX)){if(inspectionPending(w))throw new Error('Finish current day before journal rollover');this.checkpoint(w);}
   if(w.day+(op.days||0)-this.active.baseDay>36000)throw new Error('Journal day limit; save a snapshot before continuing');
   const {active}=this,kept=active.entries,run=kept.at(-1),sum=op.kind==='advance'&&run?.op.kind==='advance'&&run.after===undefined?run.op.days+op.days:0;
   const days=this.joining&&kept.length>(active.from??0)&&sum&&sum<=SEAL&&!inspectionPending(w)?sum:0;
   const entry=days?{...run,op:{kind:'advance',days}}:{seq:kept.length,op:structuredClone(op)},entries=[...(days?kept.slice(0,-1):kept),entry];
   this.write(active,entries);let result;
   // A fault half way leaves this copy of the world unfit: the entry is struck out, and the caller takes the world up again from the journal.
   try{result=applyOperation(w,op);}catch(e){this.write(active,kept);this.world=null;e.recover=true;throw e;}
   if(!result.ok){this.write(active,kept);return result;}
   active.entries=entries;
   // The action is written down and done: a seal that finds no room is no reason to refuse it.
   if(entry.op.days>=SEAL||!days&&entries.length%SEAL===0){entry.after=hash(w);try{this.write(active,entries);}catch(e){this.error('seal',e);}}
   this.last={action:entry.op,text:active.text,entries};return result;
  }catch(e){this.error('operation',e);throw e;}
 }
 diagnostic(w){
  // Deliberate allowlist, not a dump of storage/settings/session/error stacks.
  return {format:'ager-local-diagnostic',version:w.version,scenario:w.options.scenario,contentManifest:{hash:w.contentHash,packs:(w.content?.packs||[]).map(p=>({id:p.id,version:p.version,contentHash:p.contentHash}))},date:{day:w.day,startYearBCE:w.startYearBCE},hash:hash(w),recentCommands:(this.active?.entries||[]).slice(-20).map(r=>({kind:r.op.kind,type:r.op.command?.type,days:r.op.days})),errors:this.errors.map(e=>({stage:e.stage,code:e.code})),notice:'Local opt-in export. No automatic submission; excludes tokens, raw commands and arbitrary error text.'};
 }
}
