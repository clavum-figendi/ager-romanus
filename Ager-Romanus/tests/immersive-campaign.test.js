import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_CONTENT,deepFreeze,validateContent,resolveContent} from '../src/content.js';
import {canonicalHash} from '../src/kernel.js';
import {createWorld,stateHash,validateWorld,command,advance,saveWorld,loadWorld,exportReplay,playReplay} from '../src/sim.js';
import {connectedRoads,hasRoadAccess} from '../src/transport-graph.js';
import {OSTIA_CITY_MAP} from '../src/atlas-data.js';
import {logisticsGraph,commodityBalance,regionalPlan} from '../src/logistics.js';
import {planRoute} from '../src/transport-graph.js';
const immersive=await import('../src/immersive-campaign.js').catch(()=>({}));
const city=(scenario='colony')=>createWorld(240,{content:immersive.immersiveContent(DEFAULT_CONTENT),scenario});
const ok=(w,c)=>{const r=command(w,c);assert.equal(r.ok,true,JSON.stringify({c,r}));};

test('outermost parcel 4095 is a real construction target with native save and multi-day replay',()=>{
 const w=city();ok(w,{type:'build',building:'well',tile:4095});assert.equal(w.map.tiles[4095].building.progress,0);assert.equal(validateWorld(w),true);
 const pending=loadWorld(saveWorld(w));assert.equal(stateHash(pending),stateHash(w));
 advance(w,80);advance(pending,80);assert.equal(w.map.tiles[4095].building.progress,100);assert.equal(stateHash(pending),stateHash(w));assert.equal(validateWorld(w),true);assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
 const before=stateHash(w);for(const tile of [-1,4096,4160])assert.equal(command(w,{type:'build',building:'well',tile}).ok,false);assert.equal(stateHash(w),before);
});

test('north-up Ostia lanes connect sourced anchors, not a transplanted eastern river',()=>{
 const w=city(),m=OSTIA_CITY_MAP;assert.equal(w.map.tiles[32*64+32].building.type,'forum');assert.equal(w.map.tiles[23*64+32].terrain,'water');assert.notEqual(w.map.tiles[32*64+40].terrain,'water');
 const reached=connectedRoads(w.map);for(const {tile:[x,y],kind} of m.anchors.filter(a=>a.kind==='road'))assert.equal(hasRoadAccess(w.map,y*64+x,reached),true);
 for(const [u,v] of [[-6,0],[6,0]]){const x=32+Math.round((883*u+469*v)/1000),y=32+Math.round((-469*u+883*v)/1000);assert.equal(reached.has(y*64+x),true);}
 const estates=w.map.tiles.filter(t=>t.estateId!==undefined);assert.deepEqual(estates.map(t=>t.estateId).sort((a,b)=>a-b),Array.from({length:20},(_,i)=>i));assert.ok(estates.every(t=>t.id>783));
 ok(w,{type:'build',building:'landing',tile:24*64+32});assert.equal(command(w,{type:'build',building:'landing',tile:32*64+40}).ok,false);
});

test('expanded spatial extraction and hauling use real connected outer deposits',()=>{
 const w=city(),tile=48*64+55;ok(w,{type:'build',building:'quarry',tile});advance(w,20);ok(w,{type:'logistics.extract',tile,workers:12});
 assert.equal(validateWorld(w),true);const before=w.deposits.stone;advance(w,12);assert.ok(w.deposits.stone<before);assert.ok(w.logistics.shipments.some(s=>s.commodity==='stone'&&s.depart===30));
 advance(w,15);assert.ok(w.logistics.shipments.some(s=>s.commodity==='stone'&&s.status==='arrived'));assert.equal(commodityBalance(w).stone.error,0);assert.equal(validateWorld(w),true);assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
 const hash=stateHash(w);assert.equal(command(w,{type:'logistics.extract',tile:4096,workers:8}).ok,false);assert.equal(stateHash(w),hash);
});

test('inland communities reach the Tiber via Roma, with no invented inland river ports',()=>{
 const w=city('harbor'),g=logisticsGraph(w);assert.ok(g.edges.filter(e=>e.type==='river').every(e=>!['n0','n1','n2'].includes(e.from)&&!['n0','n1','n2'].includes(e.to)));
 for(const neighbor of [0,1,2]){const p=regionalPlan(w,neighbor,100);assert.ok(p.nodes.includes('n3'),'inland alternate road leg reaches Roma before river');assert.equal(g.edges.find(e=>e.id===p.edges[0]).type,'road');assert.ok(p.edges.some(id=>g.edges.find(e=>e.id===id).type==='river'));}
 const direct=regionalPlan(w,3,100);assert.equal(g.edges.find(e=>e.id===direct.edges[0]).type,'river');
 const outbound=planRoute(g,'city','n3',{day:0,quantity:100,allowedTypes:['river']});assert.ok(outbound.days>direct.days);
 const stock=w.neighbors[0].grain;ok(w,{type:'import',neighbor:0,quantity:100});assert.equal(w.neighbors[0].grain,stock-100);advance(w,40);assert.equal(w.shipments[0].status,'arrived');assert.equal(validateWorld(w),true);
 const external=planRoute(logisticsGraph(w),'external','city',{day:40,quantity:10});assert.deepEqual(external.nodes,['external','city']);ok(w,{type:'logistics.trade',commodity:'tools',quantity:10,direction:'buy'});advance(w,10);assert.equal(w.logistics.shipments.at(-1).status,'arrived');assert.equal(commodityBalance(w).tools.error,0);assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('resolved profile dependencies, added goods and custom scenarios survive the new-campaign adapter',()=>{
 const custom={...structuredClone(DEFAULT_CONTENT.scenarios.colony),id:'custom-valley',name:'Custom valley',initial:{inventory:{clay:7}}};
 const base=resolveContent([{manifest:{id:'test.goods',version:'1.0.0',dependencies:{}},content:{commodities:{clay:{name:'Clay',unit:'basket',initial:0}},scenarios:{'custom-valley':custom}}},{manifest:{id:'test.dependent',version:'1.0.0',dependencies:{'test.goods':'^1.0.0'}},content:{patches:[{table:'buildings',id:'well',field:'cost',expect:90,value:80},{table:'scenarios',id:'colony',field:'initial',expect:{},value:{grain:1234}}]}}]);
 const db=immersive.immersiveContent(base);assert.deepEqual(db.packs,base.packs);assert.equal(db.buildings.well.cost,80);assert.equal(createWorld(1,{content:db}).grain,1234);
 const w=createWorld(1,{content:db,scenario:'custom-valley'});assert.equal(w.map.width,28);assert.equal(w.inventory.clay,7);assert.equal(validateWorld(w),true);assert.deepEqual(db.scenarios['custom-valley'],base.scenarios['custom-valley']);
});

test('immersive content is opt-in, immutable, memoized and leaves custom scenarios and defaults intact',()=>{
 assert.equal(typeof immersive.immersiveContent,'function');
 const before=canonicalHash(DEFAULT_CONTENT),legacy=stateHash(createWorld(240));
 const base=structuredClone(DEFAULT_CONTENT);base.scenarios.custom={...structuredClone(base.scenarios.colony),id:'custom',name:'My valley'};delete base.hash;base.hash=canonicalHash(base);deepFreeze(base);
 const db=immersive.immersiveContent(base);assert.equal(immersive.immersiveContent(base),db);assert.equal(validateContent(db),true);
 assert.deepEqual(db.scenarios.custom,base.scenarios.custom);assert.equal(createWorld(240,{content:db,scenario:'custom'}).map.width,28);
 assert.equal(db.scenarios.colony.initial.mapSize,64);assert.equal(db.scenarios.colony.initial.atlasId,'ostia-castrum');assert.ok(Object.isFrozen(db.scenarios.colony.initial));
 assert.notEqual(db.hash,base.hash);assert.equal(canonicalHash(DEFAULT_CONTENT),before);assert.equal(stateHash(createWorld(240)),legacy);
 const world=createWorld(240,{content:db});assert.equal(world.map.width,64);assert.equal(world.map.height,64);assert.equal(world.map.tiles.length,4096);assert.deepEqual(world.geography,{atlasId:'ostia-castrum',placeId:'ostia'});assert.equal(validateWorld(world),true);
 assert.deepEqual(world.neighbors.map(n=>n.name),['Laurentum','Lavinium','Fregenae','Roma']);assert.equal(createWorld().neighbors[3].name,'Ostia');
});
