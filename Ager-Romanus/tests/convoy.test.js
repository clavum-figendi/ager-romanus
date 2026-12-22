import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,command,advance,stateHash,saveWorld,loadWorld,playReplay,exportReplay,validateCommand} from '../src/sim.js';
import {carrierList,grainJourney,commodityBalance} from '../src/logistics.js';
import {distribute} from '../src/dispatch.js';
const order={type:'convoy',r0:150,r1:91,r2:0,r3:0,r4:0,r5:0,r6:0,r7:0,limit:0};

test('manifest validation is atomic and unknown fields and quantities cannot enter a replay',()=>{
 const w=createWorld(),hash=stateHash(w);
 for(const change of [{limit:1},{r1:601},{r4:2},{r1:-1},{r2:1.2},{r3:'50'},{r0:0,r1:0},{limit:null},{r8:5}])
  assert.equal(command(w,{...order,...change}).ok,false);
 assert.equal(stateHash(w),hash);
 w.neighbors[1].grain=50;
 assert.equal(validateCommand(w,order).code,'STOCK');
 w.authority.spend=false;
 assert.equal(validateCommand(w,order).code,'AUTHORITY');
});

test('each transfer runs on its actual day, releases capacity and survives save and replay',()=>{
 const w=createWorld(),start=w.grain,paid=w.treasury;
 assert.ok(command(w,order).ok);
 assert.equal(paid-w.treasury,w.stats.tradePaid);
 assert.equal(w.grain,start);
 const [s,t]=w.shipments;
 assert.equal(s.arrival,3);
 assert.equal(grainJourney(w,s).eta,6);
 assert.equal(grainJourney(w,t).eta,9);
 assert.equal(carrierList(w)[0].capacity,350);
 advance(w,3);
 assert.equal(carrierList(w)[0].capacity,350); // second leg now limits new loads
 assert.equal(grainJourney(w,s).eta,6);
 assert.equal(w.logistics.legacy[0].edge,'r0:b');
 const copy=loadWorld(saveWorld(w));
 advance(w,3);
 assert.equal(s.status,'arrived');
 assert.equal(carrierList(w)[0].capacity,500);
 assert.equal(t.status,'transit');
 advance(w,3);advance(copy,6);
 assert.equal(w.stats.grainLedger.imports,241);
 assert.equal(stateHash(w),stateHash(copy));
 assert.equal(stateHash(w),stateHash(playReplay(exportReplay(w))));
 assert.ok(Object.values(commodityBalance(w)).every(x=>!x.error));
});

test('a closure at a transfer holds grain and delivery credits exactly once on reopening',()=>{
 const w=createWorld();
 command(w,{...order,r1:0});
 w.routes[0].closedUntil=6;
 advance(w,4);
 assert.ok(grainJourney(w,w.shipments[0]).held);
 assert.equal(w.stats.grainLedger.imports,0);
 const copy=loadWorld(saveWorld(w));
 advance(copy,6);
 assert.equal(copy.stats.grainLedger.imports,150);
 assert.equal(copy.shipments[0].status,'arrived');
 assert.equal(copy.events.filter(e=>e.title==='Grain held at the transfer').length,1);
});

test('the clerk can split a large purchase and suggests water only when navigable',()=>{
 const w=createWorld(),hash=stateHash(w);
 assert.deepEqual(distribute(w,carrierList(w),750,true),{r0:500,r1:250,r2:0,r3:0,r4:0,r5:0,r6:0,r7:0});
 assert.equal(stateHash(w),hash);
 const t=w.map.tiles.find(t=>t.owner==='public'&&!t.building&&t.terrain==='grass'&&w.map.tiles.some(n=>n.terrain==='water'&&Math.abs(n.x-t.x)+Math.abs(n.y-t.y)===1));
 assert.ok(command(w,{type:'build',building:'landing',tile:t.id}).ok);
 advance(w,23);
 w.weather='fair';
 assert.equal(distribute(w,carrierList(w),120,false).r4,120);
 w.weather='dry';
 assert.equal(carrierList(w)[4].reason,'Low water');
});

test('quick purchases also follow true leg timing and satisfy the trade guide',async()=>{
 const {quickPurchase}=await import('../src/dispatch.js');
 const {CHAPTERS}=await import('../src/first-year.js');
 const w=createWorld();
 assert.ok(command(w,quickPurchase(w,0,200)).ok);
 assert.ok(CHAPTERS.flatMap(c=>c.steps).find(step=>step.panel==='region').done(w));
 advance(w,6);
 assert.equal(w.stats.grainLedger.imports,200);
});

test('the campaign host records and replays a joint order',async()=>{
 const {CampaignServer,NETWORK_COMPATIBILITY}=await import('../src/network.js');
 const server=new CampaignServer(),host=server.join({...NETWORK_COMPATIBILITY,name:'Host'});
 assert.ok(server.join({...NETWORK_COMPATIBILITY,name:'Guest'}).ok);
 assert.ok(server.command(host.token,order).ok);
 assert.ok(server.advance(host.token,{days:10}).ok);
 assert.equal(server.view(host.token).own.city.stats.grainLedger.imports,241);
 assert.equal(CampaignServer.playReplay(server.exportReplay(host.token).replay).hash(),server.hash());
});
