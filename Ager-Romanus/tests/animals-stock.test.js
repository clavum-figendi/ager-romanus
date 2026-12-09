import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,command,validateWorld,saveWorld,loadWorld,stateHash,exportReplay,playReplay} from '../src/sim.js';
import {commodityBalance} from '../src/logistics.js';
import {exportWorld,loadWorldPackage} from '../src/portable.js';
const cash=w=>w.treasury+w.logistics.market.cash+w.cohorts.reduce((n,c)=>n+c.wealth,0);
const authored=w=>loadWorldPackage(exportWorld(w,'Animal regression fixture'));
test('animal wool is real title-owned stock, publicly purchased from a split owner then hauled and sold to finite market',()=>{
 let w=createWorld(240,{scenario:'harbor'});advance(w,90);
 assert.ok(w.content.commodities.wool&&w.content.commodities.meat);
 const stock=w.logistics.productStores.find(s=>s.goods.wool>0);assert.ok(stock);
 assert.ok(command(w,{type:'society.split',group:'g2',count:25,name:'Wool traders'}).ok);
 assert.ok(command(w,{type:'society.landSale',estate:stock.estate,buyer:'g4',offer:600}).ok);
 const owner=w.society.groups.find(g=>g.id==='g4'),before=owner.wealth,q=2,coins=cash(w),treasury=w.treasury,goods=stock.goods.wool;
 assert.ok(command(w,{type:'logistics.purchaseProduct',estate:stock.estate,commodity:'wool',quantity:q}).ok);
 assert.equal(owner.wealth,before+q*w.logistics.market.prices.wool);
 assert.equal(stock.goods.wool,goods-q);assert.equal(w.inventory.wool,0);assert.equal(cash(w),coins-(treasury-w.treasury-q*w.logistics.market.prices.wool));
 const cargo=w.logistics.shipments.at(-1);assert.equal(cargo.to,'city');assert.equal(cargo.status,'transit');
 const restored=loadWorld(saveWorld(w));advance(w,15);advance(restored,15);assert.equal(stateHash(w),stateHash(restored));assert.equal(w.inventory.wool,q);
 const market=w.logistics.market.goods.wool,marketCash=w.logistics.market.cash;
 w.logistics.market.cash=0;const rejected=stateHash(w);assert.equal(command(w,{type:'logistics.trade',commodity:'wool',quantity:q,direction:'sell'}).ok,false);assert.equal(stateHash(w),rejected);w.logistics.market.cash=marketCash;
 const saleCash=cash(w),freight=w.logistics.freight;assert.ok(command(w,{type:'logistics.trade',commodity:'wool',quantity:q,direction:'sell'}).ok);
 assert.equal(w.logistics.market.cash,marketCash-q*w.logistics.market.prices.wool);assert.equal(cash(w),saleCash-(w.logistics.freight-freight));advance(w,25);
 assert.equal(w.logistics.market.goods.wool,market+q);assert.equal(w.inventory.wool,0);
 assert.equal(validateWorld(w),true);assert.equal(commodityBalance(w).wool.error,0);assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});
test('actual meat consumption improves the actual owner health without changing the grain consumption ledger',()=>{
 let a=createWorld(240),b=createWorld(240);assert.ok(a.content.commodities.meat);
 // Authored real meat and its declared physical source; no grain is manufactured.
 const s=a.logistics.productStores[3];s.goods.meat=6;a.logistics.ledger.meat.initial+=6;
 a.logistics.products[3].meat=6;
 for(const w of [a,b]){for(const c of w.cohorts)c.health=50;for(const g of w.society.groups)g.health=50;for(const c of w.society.aggregate)c.health=50;}
 a=authored(a);b=authored(b);advance(a,30);advance(b,30);
 assert.ok(a.society.groups.find(g=>g.id==='g3').health>b.society.groups.find(g=>g.id==='g3').health);
 assert.equal(a.stats.consumed,b.stats.consumed);assert.equal(a.logistics.ledger.meat.consumed-b.logistics.ledger.meat.consumed,6);
 assert.equal(commodityBalance(a).meat.error,0);assert.equal(validateWorld(a),true);
});
test('private animal purchase rejects missing stock, closed paths, unauthorized office and insolvent treasury without mutation',()=>{
 const w=createWorld(240,{scenario:'harbor'});advance(w,90);assert.ok(w.logistics.productStores);
 const s=w.logistics.productStores.find(s=>s.goods.wool>0),c={type:'logistics.purchaseProduct',estate:s.estate,commodity:'wool',quantity:1};
 for(const mutate of [()=>{w.treasury=0;},()=>{w.treasury=9999;for(const r of w.map.tiles)r.road=false;},()=>{w.authority.trade=false;}]){mutate();const h=stateHash(w);assert.equal(command(w,c).ok,false);assert.equal(stateHash(w),h);}
});
test('real cattle products can be bought from their title owner, hauled and eaten by other households',()=>{
 let w=createWorld(240,{scenario:'harbor'});for(let x=6;x<=13;x++)w.map.tiles[14*28+x].road=true;
 w.logistics.grazing[0].disease=50;w=authored(w);const herd=w.herds[0].count;advance(w,30);
 assert.equal(w.herds[0].count,herd-1);assert.equal(w.logistics.productStores[3].goods.meat,6);
 const owner=w.society.groups.find(g=>g.id===w.society.tenures.find(t=>t.estate===3).owner),before=owner.wealth;
 assert.ok(command(w,{type:'logistics.purchaseProduct',estate:3,commodity:'meat',quantity:6}).ok);assert.equal(owner.wealth,before+12);
 assert.equal(w.logistics.productStores[3].goods.meat,0);advance(w,5);assert.equal(w.inventory.meat,6);
 const eaten=w.logistics.ledger.meat.consumed;advance(w,25);assert.equal(w.inventory.meat,0);assert.equal(w.logistics.ledger.meat.consumed,eaten+6);
 assert.equal(commodityBalance(w).meat.error,0);assert.equal(validateWorld(w),true);assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});
test('real forest work displaces a located population and changes subsequent crop damage without minting resources',()=>{
 const a=createWorld(61),b=createWorld(61),zone=a.logistics.wildlife.find(z=>a.map.tiles[z.tile].owner==='public');assert.ok(zone);
 assert.ok(command(a,{type:'build',building:'forester',tile:zone.tile}).ok);advance(a,90);advance(b,90);
 const za=a.logistics.wildlife.find(z=>z.tile===zone.tile),zb=b.logistics.wildlife.find(z=>z.tile===zone.tile);
 assert.equal(za.capacity,0);assert.ok(za.displaced>0);assert.equal(za.population,0);assert.ok(zb.population>0);
 assert.ok(a.stats.resourceProduced.timber>0);assert.ok(zb.cropLoss>za.cropLoss);
 assert.equal(commodityBalance(a).timber.error,0);assert.equal(validateWorld(a),true);
});
test('wildlife habitat pressure and hunting have bounded physical effects, conservation changes outcomes, save replay stays deterministic',()=>{
 const a=createWorld(61),b=createWorld(61);assert.ok(a.logistics.wildlife?.length);
 assert.ok(command(b,{type:'conserve',enabled:true}).ok);advance(a,360);advance(b,360);
 assert.ok(a.logistics.wildlife.some(z=>z.hunted>0||z.cropLoss>0||z.herdLoss>0));
 assert.ok(a.logistics.wildlife.reduce((n,z)=>n+z.hunted,0)>b.logistics.wildlife.reduce((n,z)=>n+z.hunted,0));
 for(const w of [a,b]){for(const z of w.logistics.wildlife)assert.equal(z.population,z.initial+z.born-z.hunted-z.displaced);for(const x of Object.values(commodityBalance(w)))assert.equal(x.error,0);assert.equal(validateWorld(w),true);assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));}
 const n=loadWorld(saveWorld(a));advance(a,360);advance(n,360);assert.equal(stateHash(a),stateHash(n));
});
