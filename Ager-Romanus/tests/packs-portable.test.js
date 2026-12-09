import test from 'node:test';import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';import * as portable from '../src/portable.js';import {resolveContent} from '../src/content.js';import {canonicalHash} from '../src/kernel.js';
const mod={manifest:{id:'example.blueprint',version:'1.0.0',dependencies:{}},content:{buildings:{cistern:{name:'Cistern',cost:29,timber:1,stone:2,days:3,description:'Water storage.',history:'Gameplay abstraction.',placeable:true,role:'well',visual:'well'}}}};
test('authored worlds preserve edited parcels, roads, starting buildings, regional graph and initial stock, then replay from that origin',()=>{
 const w=sim.createWorld(84,{content:resolveContent([mod])});const t=w.map.tiles[11+11*28];t.terrain='hill';t.road=true;t.fertility=17;t.building={type:'cistern',progress:100,level:1,condition:88};w.routes[0].capacity=123;w.routes[0].travelDays=19;w.treasury=819;w.neighbors[0].grain=1234;
 const text=portable.exportWorld(w,'A hand-authored colony'),p=JSON.parse(text);assert.ok(p.data.state,'must contain authored state, not only seed');
 const n=portable.loadWorldPackage(text);assert.deepEqual(n.map,w.map);assert.deepEqual(n.routes,w.routes);assert.equal(n.treasury,819);assert.equal(n.neighbors[0].grain,1234);assert.equal(n.origin.state.treasury,819);
 assert.equal(sim.command(n,{type:'tax',rate:7}).ok,true);sim.advance(n,47);assert.equal(sim.stateHash(sim.playReplay(sim.exportReplay(n))),sim.stateHash(n));
 const bad=JSON.parse(text);bad.data.state.map.tiles[0].building={type:'unknown',progress:100,level:1,condition:100};bad.hash=canonicalHash(bad.data);assert.throws(()=>portable.loadWorldPackage(JSON.stringify(bad)),/Invalid/);
});
test('modded objects depend on content definitions, never carry inventory, and pay current authority costs atomically',()=>{
 const w=sim.createWorld(1,{content:resolveContent([mod])});const t=w.map.tiles[11+11*28];assert.equal(sim.command(w,{type:'build',building:'cistern',tile:t.id}).ok,true);sim.advance(w,3);
 const text=portable.exportObject(w,[t.id]);assert.ok(!text.includes('inventory'));const object=portable.loadObject(text,w);const id=12+11*28,before=w.treasury;assert.equal(portable.placeObject(w,object,id).ok,true);assert.equal(w.treasury,before-29);
 const base=sim.createWorld(1),hash=sim.stateHash(base);assert.throws(()=>portable.loadObject(text,base),/content|incompatible/i);assert.equal(sim.stateHash(base),hash);
 const n=sim.createWorld(1,{content:resolveContent([mod])});n.authority.construct=false;const h=sim.stateHash(n);assert.equal(portable.placeObject(n,object,id).ok,false);assert.equal(sim.stateHash(n),h);
});
