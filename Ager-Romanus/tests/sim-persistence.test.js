import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import {canonicalHash} from '../src/kernel.js';

function campaign(w) {
 const c=cmd=>{const r=sim.command(w,cmd);assert.equal(r.ok,true,r.message);};
 c({type:'build',building:'road',tile:12*28+11});
 sim.advance(w,31);c({type:'diplomacy',neighbor:0,action:'road'});
 c({type:'build',building:'quarry',tile:4*28+4});
 sim.advance(w,209);c({type:'release',quantity:250});c({type:'tax',rate:7});
 sim.advance(w,300);c({type:'levy',accept:true});
 c({type:'import',neighbor:1,quantity:300});sim.advance(w,45);
 c({type:'festival'});sim.advance(w,360*8-w.day);
 return w;
}

test('versioned save round trip preserves pending works, shipments and exact future state',()=>{
 assert.equal(typeof sim.saveWorld,'function');assert.equal(typeof sim.loadWorld,'function');
 const w=sim.createWorld();sim.command(w,{type:'build',building:'well',tile:11*28+11});sim.command(w,{type:'import',neighbor:0,quantity:300});sim.advance(w,2);
 const text=sim.saveWorld(w),copy=sim.loadWorld(text);assert.equal(sim.stateHash(copy),sim.stateHash(w));
 sim.advance(w,3600);sim.advance(copy,3600);assert.equal(sim.stateHash(w),sim.stateHash(copy));
});

test('save rejects corruption, unsupported versions and even rehashed structural violations',()=>{
 assert.equal(typeof sim.saveWorld,'function');
 const w=sim.createWorld(),text=sim.saveWorld(w);
 for(const bad of ['',text.slice(0,-5),text.replace('3200','3201'),JSON.stringify({...JSON.parse(text),version:999})]) assert.throws(()=>sim.loadWorld(bad));
 for(const mutate of [s=>{s.grain=-1;},s=>{s.map.tiles[1].id=0;},s=>{s.queue[0].day=-1;},s=>{s.population++;},s=>{s.stats.grainLedger.initial++;},s=>{s.queue[0].type='runCode';},s=>{s.queue=[];},s=>{s.estates[0].grain=0.5;}]) {
  const e=JSON.parse(text);mutate(e.state);e.checksum=Number.isSafeInteger(e.state.estates[0].grain)?canonicalHash(e.state):'bad';assert.throws(()=>sim.loadWorld(JSON.stringify(e)));
 }
});

test('accepted command replay regenerates eight-year campaign with hash verification',()=>{
 assert.equal(typeof sim.exportReplay,'function');assert.equal(typeof sim.playReplay,'function');
 const w=campaign(sim.createWorld(240)),replay=sim.exportReplay(w),copy=sim.playReplay(replay);
 assert.equal(sim.stateHash(w),sim.stateHash(copy));
 const bad=JSON.parse(replay);bad.journal[0].command.tile=-1;assert.throws(()=>sim.playReplay(JSON.stringify(bad)));
});

test('ten years are bit-identical at daily, batched and maximum speed; fast enough headlessly',()=>{
 const a=sim.createWorld(87),b=sim.createWorld(87),c=sim.createWorld(87);const start=performance.now();
 for(let i=0;i<3600;i++) sim.advance(a,1);
 for(let i=0;i<120;i++) sim.advance(b,30);
 sim.advance(c,3600);
 assert.equal(sim.stateHash(a),sim.stateHash(b));assert.equal(sim.stateHash(b),sim.stateHash(c));
 assert.ok(performance.now()-start<8000);assert.equal(c.stats.harvestHistory.length,10);assert.ok(c.events.length<=150);assert.ok(c.queue.length<100);
});

test('read-only command validation matches execution without mutations',()=>{
 assert.equal(typeof sim.validateCommand,'function');const w=sim.createWorld(),h=sim.stateHash(w);
 assert.equal(sim.validateCommand(w,{type:'build',building:'well',tile:11*28+11}).ok,true);
 assert.equal(sim.validateCommand(w,{type:'tax',rate:22}).ok,false);assert.equal(sim.stateHash(w),h);
});

export {campaign};
