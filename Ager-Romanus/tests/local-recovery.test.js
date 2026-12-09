import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,stateHash,saveWorld,loadWorld,inspectQueue,stepOneEvent,inspectionPending} from '../src/sim.js';
import {LocalRecovery} from '../src/local-recovery.js';
const key='test';
class Storage{constructor(){this.data=new Map();this.fail=null;}getItem(k){return this.data.get(k)??null;}setItem(k,v){if(this.fail?.(k))throw Object.assign(new Error('full'),{name:'QuotaExceededError'});this.data.set(k,v);}removeItem(k){this.data.delete(k);}}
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
