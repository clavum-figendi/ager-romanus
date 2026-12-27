import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {startCampaign} from '../src/new-campaign.js';
import {advanceCivic as advance,applyCommand as command,stateHash,saveWorld,exportReplay,playReplay} from '../src/sim.js';
import {loadCivicCore,loadRustCore,rustAdvance,rustCommand} from '../src/wasm-core.js';
import {useRustCore,nativeClock,LocalRecovery} from '../src/local-recovery.js';
import {civicEngine} from '../src/civic-engine.js';
import {paths} from '../src/water-service.js';

const small=await loadCivicCore();
const full=await loadRustCore(readFileSync(new URL('../src/wasm/ager_core.wasm',import.meta.url)));
const proposal={type:'polity.propose',purpose:'store',budget:60,limit:400,fund:'public'};
const town=()=>startCampaign('cosa-218',{era:1,seed:240});

test('current orders, votes, elections, saves and replays agree in both Wasm builds',()=>{
 const js=town(),w=structuredClone(js),handle=full.adopt(js);
 for(const order of [{type:'release',quantity:50},proposal]){
  const expected=command(js,order);
  assert.deepEqual(rustCommand(small,w,order),expected);
  assert.deepEqual(handle.command(order),expected);
 }
 assert.equal(js.constitution.motions.length,1);
 for(const days of [1,1,28,150,180,1]){
  advance(js,days);rustAdvance(small,w,days);handle.advance(days);
  assert.equal(stateHash(w),stateHash(js));
  assert.equal(handle.stateHash(),stateHash(js));
 }
 assert.equal(handle.saveWorld(),saveWorld(js));
 assert.equal(handle.exportReplay(),exportReplay(js));
 const copy=full.loadWorld(handle.saveWorld()),replay=full.playReplay(handle.exportReplay());
 assert.equal(copy.stateHash(),handle.stateHash());
 assert.equal(replay.stateHash(),stateHash(playReplay(exportReplay(w))));
 for(const item of [copy,replay,handle])item.release();
});

test('hearing deadlines, promises, morale, credit and recalled pleas stay in sync',()=>{
 const js=startCampaign('colony',{constitution:false}),w=structuredClone(js);
 const run=days=>{advance(js,days);rustAdvance(small,w,days);assert.equal(stateHash(w),stateHash(js));};
 const order=c=>{const r=command(js,c);assert.ok(r.ok,r.message);assert.deepEqual(rustCommand(small,w,c),r);};
 order({type:'civic.speech',lines:'00000',voices:'00112',heard:'99999'});
 run(20);order({type:'civic.answer',stage:1,choice:1});
 for(const x of [js,w]){
  x.civic.watch.morale=45;
  x.civic.roll.notes.push({neighbor:0,due:30,amount:10,balance:10});
 }
 run(10);run(80);run(70);run(200);run(360);
 assert.deepEqual(w.civic.answers,[1,0]);
 assert.equal(w.civic.roll.notes[0].balance,0);
});

test('local recovery can replay a civic journal with the other engine',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const journal=new LocalRecovery(storage,'town'),w=town();
 useRustCore(small);
 try{
  assert.ok(nativeClock(w));
  journal.checkpoint(w);
  assert.ok(journal.execute(w,{kind:'command',command:proposal}).ok);
  journal.execute(w,{kind:'advance',days:30});
 }finally{useRustCore(null);}
 assert.equal(nativeClock(w),false);
 assert.equal(stateHash(new LocalRecovery(storage,'town').recover().world),stateHash(w));
});

test('Wasm street costs preserve uphill effort, barriers, alternate sources and unreachable tiles',()=>{
 const w=town(),map=w.map,sources=[map.tiles[3],map.tiles[map.width*12+12]];
 const reference=paths(map,sources,48).cost;
 for(const {civic} of [small,full]){
  const costs=civic.withWorld(w,{},()=>civic.distances(map,sources,48));
  for(const t of map.tiles)assert.equal(costs[t.id],reference.get(t.id)??255);
  assert.throws(()=>civic.withWorld(w,{},()=>{throw Error('interrupted');}),/interrupted/);
  assert.equal(civicEngine(w),undefined);
  assert.equal(civic.withWorld(w,{},()=>civicEngine(w)),civic);
 }
});
