import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,stateHash,saveWorld,loadWorld,inspectQueue,stepOneEvent,inspectionPending,validateWorld} from '../src/sim.js';
import {LocalRecovery} from '../src/local-recovery.js';
import {firstDaysWorld} from '../src/lesson-worlds.js';
import {stationNow} from '../src/first-days.js';
import {canonicalHash} from '../src/kernel.js';
import {startCampaign} from '../tools/start-campaign.mjs';
const key='test';
class Storage{constructor(){this.data=new Map();this.fail=null;}getItem(k){return this.data.get(k)??null;}setItem(k,v){if(this.fail?.(k))throw Object.assign(new Error('full'),{name:'QuotaExceededError'});this.data.set(k,v);}removeItem(k){this.data.delete(k);}}
test('the first answer at Cosa can be saved and recovered before a single day passes',()=>{
 const morning=firstDaysWorld();
 validateWorld(morning);
 assert.equal(stateHash(loadWorld(saveWorld(morning))),stateHash(morning));
 // Use a fresh opening. The browser takes its first checkpoint inside execute().
 const w=firstDaysWorld(),s=new Storage(),r=new LocalRecovery(s,key);
 const visitor=w.desk.cases.find(c=>c.kind==='newcomer-water');
 assert.equal(stationNow(w,new Set()).station.id,'door');
 const answer={type:'polity.case',case:visitor.id,way:'decide',option:'promise',person:''};
 assert.ok(r.execute(w,{kind:'command',command:answer}).ok);
 const found=new LocalRecovery(s,key).recover();
 assert.deepEqual(found.errors,[]);assert.equal(found.entries,1);
 assert.equal(found.world.day,0);assert.equal(stateHash(found.world),stateHash(w));
 assert.equal(found.world.constitution.told['newcomer-water'].was,'promise');
 assert.equal(stationNow(found.world,new Set()).station.id,'thirst');
});
test('sorted detached queue is read only; stepping shares daily and phase hooks',()=>{
 const a=createWorld(240),b=loadWorld(saveWorld(a));const hash=stateHash(a),q=inspectQueue(a);q[0].type='bad';assert.equal(stateHash(a),hash);
 let count=0;while(a.day<365||inspectionPending(a)){stepOneEvent(a);assert.ok(++count<1000);}advance(b,a.day);assert.equal(stateHash(a),stateHash(b));
});
test('snapshot-bound accepted commands/time survive fresh recovery without pagehide',()=>{
 const s=new Storage(),r=new LocalRecovery(s,key),w=createWorld(240);r.checkpoint(w);
 assert.ok(r.execute(w,{kind:'command',command:{type:'tax',rate:12}}).ok);r.execute(w,{kind:'advance',days:31});
 const restored=new LocalRecovery(s,key).recover();assert.equal(stateHash(restored.world),stateHash(w));assert.equal(restored.entries,2);
 assert.ok(r.lastMutation.changes.length);assert.equal(restored.world.journal.length,1);
});
test('interrupted pending/current/backup writes and corruption have diagnostics',()=>{
 for(const failKey of [key+'.backup',key,key+'.journal']){
 const s=new Storage(),r=new LocalRecovery(s,key),w=createWorld(241);r.checkpoint(w);advance(w,2);s.fail=k=>k===failKey;assert.throws(()=>r.checkpoint(w));s.fail=null;
 const found=new LocalRecovery(s,key).recover();assert.equal(stateHash(found.world),stateHash(w));assert.equal(found.source,'.pending');}
 const s=new Storage(),r=new LocalRecovery(s,key),w=createWorld(240);r.checkpoint(w);s.setItem(key+'.backup',saveWorld(w));s.setItem(key,'broken');s.setItem(key+'.pending','bad');const found=new LocalRecovery(s,key).recover();assert.equal(found.source,'.backup');assert.equal(found.errors.length,2);
});
test('quota rejection does not publish a command and leaves durable history intact',()=>{
 const s=new Storage(),r=new LocalRecovery(s,key),w=createWorld(240);r.checkpoint(w);const hash=stateHash(w);s.fail=k=>k.endsWith('.journal');assert.throws(()=>r.execute(w,{kind:'command',command:{type:'tax',rate:12}}),/full/);assert.equal(stateHash(w),hash);assert.equal(r.errors.at(-1).code,'quota');s.fail=null;assert.equal(stateHash(new LocalRecovery(s,key).recover().world),hash);
});
test('mid-day event cursor is journal replayable; snapshots and commands stay locked',()=>{
 const s=new Storage(),r=new LocalRecovery(s,key),w=createWorld(240);r.checkpoint(w);let n=0;do{r.execute(w,{kind:'event'});assert.ok(++n<100);}while(!inspectionPending(w));
 assert.throws(()=>saveWorld(w),/Finish/);assert.equal(command(w,{type:'tax',rate:12}).ok,false);
 const restored=new LocalRecovery(s,key).recover().world;assert.equal(stateHash(restored),stateHash(w));assert.ok(inspectionPending(restored));advance(w,0);advance(restored,0);assert.equal(stateHash(w),stateHash(restored));
});
test('foreign or corrupt journal cannot attach and export is a strict safe allowlist',()=>{
 const s=new Storage(),r=new LocalRecovery(s,key),w=createWorld(240);r.checkpoint(w);r.execute(w,{kind:'advance',days:1});const j=JSON.parse(s.getItem(key+'.journal'));j.entries[0].after='bad';s.setItem(key+'.journal',JSON.stringify(j));const fresh=new LocalRecovery(s,key),found=fresh.recover();assert.equal(found.world.day,0);assert.ok(found.errors.length);fresh.error('test',new Error('Bearer SECRET'));const d=JSON.stringify(fresh.diagnostic(w));assert.ok(!d.includes('SECRET'));assert.ok(!d.includes('Bearer'));
});

test('contract-revision agriculture/reservations match the daily dispatcher across harvest and month',()=>{
 const opts={rules:'living',evidenceProfile:'mediterranean-v1',contractRevision:'contracts-v1'},a=createWorld(73,opts),b=loadWorld(saveWorld(a));
 let count=0;while(a.day<365||inspectionPending(a)){stepOneEvent(a);assert.ok(++count<1000);}advance(b,a.day);assert.equal(stateHash(a),stateHash(b));
});
test('batch roads and blueprints are persisted through their authoritative APIs',async()=>{
 const {planRoad}=await import('../src/construction-planner.js');
 const s=new Storage(),r=new LocalRecovery(s,key),w=createWorld(240),context={connected:false,campaign:1,revision:0};r.checkpoint(w);
 let plan;for(let i=0;i<w.map.tiles.length&&!plan;i++){const p=planRoad(w,i,i+1,'road');if(p.ok)plan=p;}
 assert.ok(plan);assert.ok(r.execute(w,{kind:'road',start:plan.start,end:plan.end,type:plan.type,context}).ok);
 assert.equal(stateHash(new LocalRecovery(s,key).recover().world),stateHash(w));
 let next;for(let i=0;i<w.map.tiles.length&&!next;i++){const p=planRoad(w,i,i+1,'road');if(p.ok)next=p;}assert.ok(next);
 assert.ok(r.execute(w,{kind:'blueprint',object:next.object,tile:next.anchor}).ok);
 assert.equal(stateHash(new LocalRecovery(s,key).recover().world),stateHash(w));
});

/** A world whose next look at `field` fails, `after` that many looks: a fault in the middle of a day. */
const broken=(w,field,after)=>{let value=w[field],looks=0;Object.defineProperty(w,field,{configurable:true,enumerable:true,get(){if(looks++>=after)throw new Error('fault made on purpose');return value;},set(v){value=v;}});};
test('a fault in the middle of a day strikes the entry out and the campaign is taken up again whole',()=>{
 const s=new Storage(),r=new LocalRecovery(s,key),w=createWorld(240);r.checkpoint(w);r.execute(w,{kind:'advance',days:3});r.execute(w,{kind:'command',command:{type:'tax',rate:12}});
 const whole=stateHash(w),day=w.day;broken(w,'neighbors',2);let fault;try{r.execute(w,{kind:'advance',days:1});}catch(e){fault=e;}
 assert.ok(fault?.recover);assert.equal(w.day,day+1);assert.match(fault.message,/on purpose/);
 const found=r.recover();assert.equal(found.world.day,day);assert.equal(stateHash(found.world),whole);assert.equal(found.entries,2);
 r.execute(found.world,{kind:'advance',days:2});assert.equal(stateHash(new LocalRecovery(s,key).recover().world),stateHash(found.world));
});
test('an unsealed journal is recovered, days joined; an altered entry is refused and the snapshot stands',()=>{
 const s=new Storage(),r=new LocalRecovery(s,key),w=createWorld(240);r.checkpoint(w);for(let i=0;i<7;i++)r.execute(w,{kind:'advance',days:1});r.execute(w,{kind:'command',command:{type:'tax',rate:12}});for(let i=0;i<4;i++)r.execute(w,{kind:'advance',days:1});
 const j=JSON.parse(s.getItem(key+'.journal'));assert.deepEqual(j.entries.map(x=>x.op.days??x.op.kind),[7,'command',4]);assert.ok(j.entries.every(x=>x.after===undefined));
 assert.equal(stateHash(new LocalRecovery(s,key).recover().world),stateHash(w));
 for(const alter of [x=>{x.entries[0].op.days=6;},x=>{x.entries[1].op.command.rate=13;},x=>{x.entries.pop();},x=>{delete x.checksum;}]){
  const bad=structuredClone(j);alter(bad);const t=new Storage();t.setItem(key,s.getItem(key));t.setItem(key+'.journal',JSON.stringify(bad));
  const found=new LocalRecovery(t,key).recover();assert.equal(found.world.day,0);assert.match(found.errors.at(-1).message,/checksum/);
 }
});
test('thirty days are sealed with a hash, and a journal that no longer leads there is refused',()=>{
 const s=new Storage(),r=new LocalRecovery(s,key),w=createWorld(240);r.checkpoint(w);for(let i=0;i<31;i++)r.execute(w,{kind:'advance',days:1});
 assert.deepEqual(r.active.entries.map(x=>[x.op.days,typeof x.after]),[[30,'string'],[1,'undefined']]);assert.equal(stateHash(new LocalRecovery(s,key).recover().world),stateHash(w));
 r.active.entries[0].after='0'.repeat(r.active.entries[0].after.length);r.write(r.active,r.active.entries);const found=new LocalRecovery(s,key).recover();assert.equal(found.world.day,0);assert.match(found.errors.at(-1).message,/diverged/);
});
test('a journal of 4.4 and before still opens, and goes on in the new form',()=>{
 const s=new Storage(),w=createWorld(240),r=new LocalRecovery(s,key);r.checkpoint(w);const entries=[];
 for(const op of [{kind:'advance',days:2},{kind:'command',command:{type:'tax',rate:12}}]){const entry={seq:entries.length,before:stateHash(w),op};if(op.kind==='advance')advance(w,op.days);else command(w,op.command);entry.after=stateHash(w);entry.checksum=canonicalHash(entry);entries.push(entry);}
 s.setItem(key+'.journal',JSON.stringify({version:1,base:r.active.base,entries}));const next=new LocalRecovery(s,key),found=next.recover();assert.equal(found.errors.length,0);assert.equal(stateHash(found.world),stateHash(w));
 next.execute(found.world,{kind:'advance',days:3});const last=new LocalRecovery(s,key).recover();assert.equal(last.entries,1,'from a snapshot of its own');assert.equal(stateHash(last.world),stateHash(found.world));
 s.setItem(key+'.journal',JSON.stringify({version:1,base:r.active.base,entries:entries.map(({checksum,...x})=>x)}));assert.equal(new LocalRecovery(s,key).recover().entries,0);
});
test('a journal written under the rules of an earlier release is played on under those of today',()=>{
 const s=new Storage(),w=createWorld(240),r=new LocalRecovery(s,key);r.checkpoint(w);const entries=[];let before=stateHash(w);
 for(const days of [2,3]){const entry={seq:entries.length,before,op:{kind:'advance',days},after:canonicalHash({elsewhere:days})};entry.checksum=canonicalHash(entry);before=entry.after;entries.push(entry);}
 const put=list=>s.setItem(key+'.journal',JSON.stringify({version:1,base:r.active.base,entries:list}));put(entries);
 const next=new LocalRecovery(s,key),found=next.recover();assert.deepEqual([found.errors.length,found.world.day],[0,5]);
 next.execute(found.world,{kind:'advance',days:1});assert.equal(new LocalRecovery(s,key).recover().world.day,6);
 s.setItem(key,saveWorld(createWorld(240)));put([entries[0],{...entries[1],before:entries[0].before}]);assert.equal(new LocalRecovery(s,key).recover().world.day,0,'a broken chain is refused');
});
test('a town that is given something new when an older snapshot is opened still finds the days written down after it',()=>{
 const s=new Storage(),w=startCampaign('cosa-218',{seed:3}),envelope=JSON.parse(saveWorld(w)),old=envelope.state;delete old.constitution.told;envelope.checksum=canonicalHash(old);
 s.setItem(key,JSON.stringify(envelope));assert.notEqual(stateHash(loadWorld(JSON.stringify(envelope))),envelope.checksum,'its hash is another once it is open');
 const entries=[{seq:0,op:{kind:'advance',days:9},after:'of its own time'}],journal={release:'5.0.2',base:envelope.checksum,entries};s.setItem(key+'.journal',JSON.stringify({version:2,...journal,checksum:canonicalHash(journal)}));
 const found=new LocalRecovery(s,key).recover();assert.deepEqual([found.errors.length,found.world.day,found.entries],[0,9,1]);
});
test('another campaign, begun in the same session, is not written into the journal of the first',()=>{
 const s=new Storage(),r=new LocalRecovery(s,key),first=createWorld(240),second=createWorld(241);r.execute(first,{kind:'advance',days:5});r.execute(second,{kind:'advance',days:2});
 const found=new LocalRecovery(s,key).recover();assert.equal(found.errors.length,0);assert.equal(stateHash(found.world),stateHash(second));
});
test('the inspector sees one day at a time while joining is off',()=>{
 const s=new Storage(),r=new LocalRecovery(s,key),w=createWorld(240);r.joining=false;for(let i=0;i<3;i++)r.execute(w,{kind:'advance',days:1});
 assert.equal(r.active.entries.length,3);const m=r.lastMutation;assert.deepEqual(m.changes.find(c=>c.path==='day'),{path:'day',before:2,after:3});assert.equal(m.to,stateHash(w));
});
test('a first snapshot made ready elsewhere is stored with the first deed, and only if nothing changed since',async()=>{
 const prepare=async w=>({text:saveWorld(w),stored:null,base:stateHash(w)}),fresh=()=>{const s=new Storage();return {s,r:new LocalRecovery(s,key),w:createWorld(240)};};
 const a=fresh();await a.r.ready(a.w,prepare);assert.equal(a.s.data.size,0,'looking round leaves nothing behind');
 assert.ok(a.r.execute(a.w,{kind:'command',command:{type:'tax',rate:12}}).ok);assert.equal(stateHash(new LocalRecovery(a.s,key).recover().world),stateHash(a.w));
 // The world moved on after the snapshot was made: it is not used.
 const b=fresh();await b.r.ready(b.w,prepare);advance(b.w,3);b.r.checkpoint(b.w);assert.equal(new LocalRecovery(b.s,key).recover().world.day,b.w.day);
 // It moved on while the snapshot was being made, or the making failed.
 const c=fresh();await c.r.ready(c.w,async w=>{const made=await prepare(w);advance(w,2);return made;});c.r.checkpoint(c.w);assert.equal(stateHash(new LocalRecovery(c.s,key).recover().world),stateHash(c.w));
 const d=fresh();await d.r.ready(d.w,async()=>{throw new Error('no worker');});d.r.checkpoint(d.w);assert.equal(stateHash(new LocalRecovery(d.s,key).recover().world),stateHash(d.w));
});
