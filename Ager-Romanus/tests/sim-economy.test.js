import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,stateHash,BUILDINGS} from '../src/sim.js';
const estateStock=w=>w.estates.reduce((a,e)=>a+e.grain,0);
function ledger(w) { const l=w.stats.grainLedger; return l.initial+l.harvest+l.imports-l.releases-l.rations-l.festivals-l.aid-l.losses; }

test('annual farms produce real grain, households consume it, drought harms poorer access first',()=>{
 const fair=createWorld(22),dry=createWorld(22,{climate:'dry'});
 advance(fair,720);advance(dry,720);
 assert.ok(fair.stats.produced>0);assert.ok(fair.stats.consumed>0); assert.ok(dry.stats.produced<fair.stats.produced);
 assert.ok(dry.cohorts[0].food<dry.cohorts[3].food);assert.ok(dry.cohorts[0].debt>fair.cohorts[0].debt);
 assert.equal(fair.grain,ledger(fair));assert.equal(dry.grain,ledger(dry));
 assert.ok(fair.stats.harvestHistory.length===2);assert.ok(estateStock(fair)>=0);
});

test('regional imports debit finite seller stock and capacity, arrive once and reconcile public ledger',()=>{
 const w=createWorld(),before=w.neighbors[0].grain,g=w.grain;
 assert.equal(command(w,{type:'import',neighbor:0,quantity:400}).ok,true);
 const s=w.shipments[0];assert.equal(w.neighbors[0].grain,before-400);assert.equal(w.grain,g);assert.equal(s.status,'transit');
 const h=stateHash(w);assert.equal(command(w,{type:'import',neighbor:0,quantity:200}).ok,false);assert.equal(stateHash(w),h);
 advance(w,s.arrival-1);assert.equal(w.grain,g);advance(w,1);assert.equal(w.grain,g+400);
 assert.equal(s.status,'arrived');advance(w,1);assert.equal(w.grain,g+400);assert.equal(w.grain,ledger(w));
 assert.equal(command(w,{type:'release',quantity:100}).ok,true);assert.equal(w.grain,g+300);assert.equal(w.grain,ledger(w));
 command(w,{type:'ration',enabled:true});advance(w,30);assert.ok(w.stats.grainLedger.rations>0);assert.equal(w.grain,ledger(w));
});

test('landing enables river shipping; dry water and closure fall back to road capacity',()=>{
 const w=createWorld(); const t=w.map.tiles.find(t=>t.owner==='public'&&!t.building&&t.terrain==='grass'&&w.map.tiles.some(n=>n.terrain==='water'&&Math.abs(t.x-n.x)+Math.abs(t.y-n.y)===1));
 assert.ok(t);assert.equal(command(w,{type:'build',building:'landing',tile:t.id}).ok,true);advance(w,BUILDINGS.landing.days+1);
 assert.equal(command(w,{type:'import',neighbor:0,quantity:900}).ok,true);assert.equal(w.shipments.at(-1).route,4);
 w.routes[4].open=false;
 assert.equal(command(w,{type:'import',neighbor:0,quantity:600}).ok,false);
 assert.equal(command(w,{type:'import',neighbor:0,quantity:300}).ok,true);assert.equal(w.shipments.at(-1).route,0);
});
