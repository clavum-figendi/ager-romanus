import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from '../src/new-campaign.js';
import {advance,command,stateHash,loadWorld,saveWorld,exportReplay,playReplay} from '../src/sim.js';
import {LocalRecovery} from '../src/local-recovery.js';
import {atWork,bound,civicCore,civicEngine,rulesOf} from '../src/civic-engine.js';
import {paths} from '../src/water-service.js';

const proposal={type:'polity.propose',purpose:'store',budget:60,limit:400,fund:'public'};
const town=()=>startCampaign('cosa-218',{era:1,seed:240});

test('orders, votes, elections, saves and replays agree however the days are cut',()=>{
 const daily=town(),w=structuredClone(daily);
 for(const order of [{type:'release',quantity:50},proposal])assert.deepEqual(command(w,order),command(daily,order));
 assert.equal(w.constitution.motions.length,1);
 for(const days of [1,1,28,150,180,1]){
  for(let i=0;i<days;i++)advance(daily,1);
  advance(w,days);
  assert.equal(stateHash(w),stateHash(daily));
 }
 for(const copy of [loadWorld(saveWorld(w)),playReplay(exportReplay(w))])assert.equal(stateHash(copy),stateHash(w));
});

test('hearing deadlines, promises, morale and credit run their course without a government',()=>{
 const w=startCampaign('colony',{constitution:false});
 const order=c=>{const r=command(w,c);assert.ok(r.ok,r.message);};
 order({type:'civic.speech',lines:'00000',voices:'00112',heard:'99999'});
 advance(w,20);order({type:'civic.answer',stage:1,choice:1});
 w.civic.watch.morale=45;
 w.civic.roll.notes.push({neighbor:0,due:30,amount:10,balance:10});
 advance(w,720);
 assert.deepEqual(w.civic.answers,[1,0]);
 assert.equal(w.civic.roll.notes[0].balance,0);
});

test('local recovery replays its journal to the same town',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const journal=new LocalRecovery(storage,'town'),w=town();
 journal.checkpoint(w);
 assert.ok(journal.execute(w,{kind:'command',command:proposal}).ok);
 journal.execute(w,{kind:'advance',days:30});
 assert.equal(stateHash(new LocalRecovery(storage,'town').recover().world),stateHash(w));
});

test('street costs keep uphill effort, barriers, alternate sources and unreachable tiles',()=>{
 const w=town(),map=w.map,sources=[map.tiles[3],map.tiles[map.width*12+12]],{civic}=civicCore();
 const reference=paths(map,sources,48).cost;
 const costs=bound(w,engine=>engine.distances(map,sources,48));
 for(const t of map.tiles)assert.equal(costs[t.id],reference.get(t.id)??255);
 assert.throws(()=>civic.withWorld(w,{},()=>{throw Error('interrupted');}),/interrupted/);
 assert.equal(atWork(w),false);
 assert.equal(civic.withWorld(w,{},()=>civicEngine(w)),civic);
 // A forecast inside a running day gets an engine of its own.
 const other=town();
 assert.notEqual(civic.withWorld(w,{},()=>civicEngine(other)),civic);
 assert.equal(rulesOf(w).civic_slot(0b0011,2),2);
});
