import test from 'node:test';
import assert from 'node:assert/strict';
import * as content from '../src/content.js';
import * as sim from '../src/sim.js';
const pack={manifest:{id:'example.clay',version:'1.0.0',dependencies:{}},content:{commodities:{clay:{name:'Clay',unit:'basket',initial:0}},buildings:{pit:{name:'Clay pit',cost:13,timber:2,stone:1,days:2,description:'Dig clay',history:'A gameplay abstraction.',placeable:true,role:'producer',visual:'quarry',production:{inputs:{timber:1},outputs:{clay:7},labor:2}}}}};
export {pack};
test('private investment needs a connected civic road instead of an isolated adjacent street',()=>{
 const w=sim.createWorld(240);for(const t of w.map.tiles)t.road=false;w.map.tiles[18+17*28].road=true;
 sim.advance(w,30);assert.equal(w.stats.privateMaterialSales,0);assert.ok(!w.map.tiles.some(t=>t.building?.private));
 for(let x=13;x<=18;x++)w.map.tiles[x+17*28].road=true;for(let y=13;y<=17;y++)w.map.tiles[13+y*28].road=true;
 sim.advance(w,30);assert.ok(w.stats.privateMaterialSales>0);assert.equal(sim.validateWorld(w),true);
});
test('new commodity construction inputs cannot be forged by blueprints or insufficient inventory',()=>{
 const p=structuredClone(pack);p.content.buildings.pit.materials={clay:2};const w=sim.createWorld(1,{content:content.resolveContent([p])}),c={type:'build',building:'pit',tile:11+11*28},hash=sim.stateHash(w);
 assert.equal(sim.command(w,c).ok,false);assert.equal(sim.stateHash(w),hash);w.inventory.clay=2;w.logistics.ledger.clay.initial+=2;assert.equal(sim.command(w,c).ok,true);assert.equal(w.inventory.clay,0);sim.advance(w,3);w.logistics.ledger.timber.consumed+=w.timber;w.timber=0;sim.advance(w,27);assert.equal(w.inventory.clay,0,'missing real recipe input prevents production');assert.equal(sim.validateWorld(w),true);
});
test('per-world pack buildings pay their own costs, finish and produce a new commodity',()=>{
 assert.equal(typeof content.resolveContent,'function');
 const db=content.resolveContent([pack]),w=sim.createWorld(240,{content:db}),base=sim.createWorld(240),tile=11+11*28;
 assert.equal(sim.getBuildings(w).pit.cost,13);assert.equal(sim.getBuildings(base).pit,undefined);
 const coin=w.treasury,wood=w.timber;assert.equal(sim.command(w,{type:'build',building:'pit',tile}).ok,true);
 assert.equal(w.treasury,coin-13);assert.equal(w.timber,wood-2);
 sim.advance(w,3);assert.equal(w.map.tiles[tile].building.progress,100);
 sim.advance(w,27);sim.advance(base,30);assert.equal(w.inventory.clay,7);assert.equal(w.timber,base.timber-3);
 assert.equal(sim.validateWorld(w),true);assert.equal(w.options.content,undefined);
 assert.throws(()=>{w.content.buildings.pit.cost=0;},TypeError);
 const loaded=sim.loadWorld(sim.saveWorld(w));assert.equal(sim.stateHash(loaded),sim.stateHash(w));
 assert.equal(sim.stateHash(sim.playReplay(sim.exportReplay(w))),sim.stateHash(w));
});
