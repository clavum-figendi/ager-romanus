import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,validateWorld,saveWorld,loadWorld,stateHash,exportReplay,playReplay} from '../src/sim.js';

test('canonical daily society, single command journal, conservation and persisted replay',()=>{
 const w=createWorld(240);
 assert.ok(w.society,'society initialized in canonical world');
 assert.equal(command(w,{type:'society.split',group:'g1',count:40,name:'Northern tenants'}).ok,true);
 assert.equal(w.journal.length,1);
 advance(w,239);
 assert.equal(w.society.lastDay,239);
 const labor=w.labor;
 assert.equal(command(w,{type:'society.ritual',network:'sanctuary',source:'owned'}).ok,true);
 assert.ok(w.labor<labor);
 advance(w,0);assert.ok(w.labor<labor,'ordinary refresh keeps society labor');
 advance(w,121);assert.ok(w.society.elections.length>0);
 assert.equal(validateWorld(w),true);
 assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('regional economy option suppresses only automatic neighbour meals and harvest',()=>{
 const a=createWorld(11),b=createWorld(11);
 advance(a,30);advance(b,30,{regionalEconomy:false});
 assert.ok(a.stats.regionalConsumed>0);assert.equal(b.stats.regionalConsumed,0);
 assert.equal(a.stats.consumed,b.stats.consumed);assert.equal(a.society.lastDay,b.society.lastDay);
 advance(b,210,{regionalEconomy:false});assert.equal(b.stats.regionalProduced,0);assert.ok(b.stats.produced>0);
});
