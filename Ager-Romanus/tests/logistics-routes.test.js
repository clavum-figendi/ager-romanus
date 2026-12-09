import test from 'node:test';import assert from 'node:assert/strict';
import {createWorld,command,advance,validateWorld,saveWorld,loadWorld,stateHash,exportReplay,playReplay} from '../src/sim.js';
import {resolveContent} from '../src/content.js';
import {logisticsGraph,commodityBalance} from '../src/logistics.js';
import {planRoute} from '../src/transport-graph.js';
const buildLanding=w=>{const t=w.map.tiles.find(t=>t.owner==='public'&&!t.building&&t.terrain==='grass'&&w.map.tiles.some(n=>n.terrain==='water'&&Math.abs(n.x-t.x)+Math.abs(n.y-t.y)===1));assert.ok(command(w,{type:'build',building:'landing',tile:t.id}).ok);advance(w,23);};
test('live routed imports reserve real cargo, river directions differ and closures replan next legs',()=>{
 const w=createWorld();assert.ok(w.logistics);buildLanding(w);
 const g=logisticsGraph(w),inbound=planRoute(g,'n0','city',{day:w.day,quantity:100}),outbound=planRoute(g,'city','n0',{day:w.day,quantity:100});
 assert.notEqual(inbound.days,outbound.days);assert.notEqual(inbound.cost,outbound.cost);assert.ok(g.edges.find(e=>e.id==='r4:up-a').capacity<g.edges.find(e=>e.id==='r4:b').capacity);assert.ok(inbound.edges.length>=2);
 const before=w.neighbors[0].grain;assert.ok(command(w,{type:'import',neighbor:0,quantity:100}).ok);assert.equal(w.neighbors[0].grain,before-100);
 const s=w.shipments.at(-1);advance(w,1);w.routes[4].open=false;
 advance(w,20);assert.equal(s.status,'arrived');assert.ok(w.logistics.legacy[String(s.id)].reroutes>0);
 assert.equal(validateWorld(w),true);
});
test('spatial extraction requires owned deposits, tools and labour and buffers until a connected haul',()=>{
 const w=createWorld();const tile=w.map.tiles.find(t=>t.terrain==='hill'&&t.owner==='public'&&!t.building);assert.ok(command(w,{type:'build',building:'quarry',tile:tile.id}).ok);advance(w,31);
 const node=w.logistics.stores.find(s=>s.tile===tile.id);assert.ok(node.goods.stone>0);const before=w.stone;
 assert.equal(command(w,{type:'logistics.haul',tile:tile.id,commodity:'stone',quantity:1}).ok,false,'isolated pit has no connected road');
 const privateTile=w.map.tiles.find(t=>t.owner==='private');const h=stateHash(w);assert.equal(command(w,{type:'logistics.extract',tile:privateTile.id,workers:8}).ok,false);assert.equal(stateHash(w),h);
 assert.equal(w.stone,before);assert.equal(commodityBalance(w).stone.error,0);assert.equal(validateWorld(w),true);
});
test('assigned content crops actually harvest on their declared date into private inventory',()=>{
 const content=resolveContent([{manifest:{id:'test.crops',version:'1.0.0',dependencies:{}},content:{commodities:{flax:{name:'Flax',unit:'bundle',initial:0}},crops:{flax:{name:'Flax',commodity:'flax',harvestDay:60,yield:80}}}}]);
 const w=createWorld(240,{content});assert.ok(command(w,{type:'logistics.crop',estate:3,crop:'flax'}).ok);
 advance(w,59);assert.equal(w.logistics.privateInventory[3].flax,0);advance(w,1);assert.ok(w.logistics.privateInventory[3].flax>0);assert.equal(w.inventory.flax,0,'private harvest is not public stock');
 assert.equal(commodityBalance(w).flax.error,0);assert.equal(validateWorld(w),true);
 assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});
test('shipped barley assignment changes the actual harvest date and reconciles the grain ledger',()=>{
 const w=createWorld(240),control=createWorld(240);assert.equal(command(w,{type:'logistics.crop',estate:3,crop:'barley'}).ok,true);
 advance(w,210);advance(control,210);assert.ok(w.stats.produced>control.stats.produced);assert.equal(w.logistics.crops[3].lastHarvest,210);
 const l=w.stats.grainLedger;assert.equal(w.grain,l.initial+l.harvest+l.imports-l.releases-l.rations-l.festivals-l.aid-l.losses);assert.equal(validateWorld(w),true);
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});
test('finite external trade debits cash and goods, holds closed journeys, and never duplicates arrivals',()=>{
 const w=createWorld(2,{scenario:'harbor'});advance(w,30);const before=w.logistics.market.goods.tools,coins=w.treasury;
 assert.ok(command(w,{type:'logistics.trade',commodity:'tools',quantity:10,direction:'buy'}).ok);assert.equal(w.logistics.market.goods.tools,before-10);assert.ok(w.treasury<coins);const q=w.tools;
 for(const r of w.routes)r.closedUntil=100;
 advance(w,40);assert.equal(w.tools,q);assert.equal(w.logistics.shipments[0].status,'held');assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
 advance(w,40);assert.equal(w.tools,q+10);advance(w,1);assert.equal(w.tools,q+10);assert.equal(commodityBalance(w).tools.error,0);
 assert.equal(validateWorld(w),true);
});
