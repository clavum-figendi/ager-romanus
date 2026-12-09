import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,saveWorld,loadWorld,stateHash,validateCommand} from '../src/sim.js';

test('active recruitment slows an identical work crew and building labour competes with harvest labour',()=>{
 const a=createWorld(240),b=createWorld(240);advance(a,540);advance(b,540);
 command(a,{type:'levy',accept:true});command(b,{type:'levy',accept:false});
 const tile=11+11*28;command(a,{type:'build',building:'temple',tile});command(b,{type:'build',building:'temple',tile});
 advance(a,10);advance(b,10);assert.ok(a.map.tiles[tile].building.progress<b.map.tiles[tile].building.progress);
});

test('unanswered recruitment expires on its precise day, not the next monthly tick',()=>{
 const w=createWorld();advance(w,540);const d=w.decisions.find(d=>d.kind==='levy');assert.ok(d);advance(w,d.expires-w.day);
 assert.equal(w.levyDue,0);assert.ok(!w.decisions.some(d=>d.kind==='levy'));assert.ok(w.routes[0].closedUntil>w.day);
});

test('civic authority covers policy and diplomacy; malformed prototype building keys never execute',()=>{
 const w=createWorld();w.authority.spend=false;
 for(const c of [{type:'ration',enabled:true},{type:'conserve',enabled:true},{type:'diplomacy',neighbor:0,action:'gift'},{type:'build',building:'constructor',tile:319}]) {
  const h=stateHash(w);assert.equal(validateCommand(w,c).ok,false);assert.equal(command(w,c).ok,false);assert.equal(stateHash(w),h);
 }
});

test('save validation rejects schema omissions, forged report/event ids and command payloads even with recomputed checksum',async()=>{
 const {canonicalHash}=await import('../src/kernel.js');const text=saveWorld(createWorld());
 const mutations=[s=>{delete s.stats.resourceProduced;},s=>{s.events[0].id=-1;},s=>{s.queue[0].data=[];},s=>{s.journal.push({day:0,command:{type:'tax',rate:'20'}});},s=>{s.map.tiles[0].building={type:'constructor',progress:100,condition:100,level:1};}];
 for(const change of mutations) {const e=JSON.parse(text);change(e.state);e.checksum=canonicalHash(e.state);assert.throws(()=>loadWorld(JSON.stringify(e)));}
});
