import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_CONTENT} from '../src/content.js';
import {createWorld,command,advance,saveWorld,loadWorld,stateHash,exportReplay,playReplay,validateWorld} from '../src/sim.js';
import {provincialContent,SICILY_PACK,provincialDuty} from '../src/provincial-scenario.js';
import {readContentPack,writeContentPack} from '../src/packs.js';

test('Agyrium is a local tithe community, not an Ostia reskin',()=>{
 const content=provincialContent(DEFAULT_CONTENT),w=createWorld(73,{content,scenario:'sicily-agyrium'});
 assert.equal(w.startYearBCE,73);assert.equal(w.map.width,28);assert.equal(w.geography,undefined);
 assert.equal(w.taxRate,10);assert.equal(w.authority.levy,false);assert.equal(w.authority.tax,false);
 assert.equal(w.society.actors[0].name,'Apollodorus Pyragrus');
 assert.deepEqual(w.neighbors.map(n=>n.name),['Herbita','Henna','Catina','Syracuse']);
 assert.ok(w.cohorts.every(c=>!c.status.includes('Latin')));
 assert.ok(w.society.religion.networks.some(n=>n.name.includes('Demeter')));
 assert.equal(command(w,{type:'tax',rate:20}).ok,false);
 assert.equal(validateWorld(w),true);
 assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
});

test('a bounded provincial grain remittance pays freight, travels and replays',()=>{
 const w=createWorld(73,{content:provincialContent(),scenario:'sicily-agyrium'});
 const grain=w.grain,coins=w.treasury;
 assert.equal(command(w,{type:'logistics.remit',quantity:200}).ok,true);
 assert.equal(w.grain,grain-200);assert.ok(w.treasury<coins);assert.ok(w.logistics.freight>0);
 assert.equal(w.logistics.shipments[0].commodity,'grain');
 assert.equal(w.logistics.shipments[0].status,'transit');
 assert.equal(command(w,{type:'logistics.remit',quantity:1}).ok,false);
 assert.equal(validateWorld(w),true);
 const resumed=loadWorld(saveWorld(w));
 advance(w,40);advance(resumed,40);
 assert.equal(w.logistics.shipments[0].status,'arrived');
 assert.equal(w.logistics.market.goods.grain,0);
 assert.equal(stateHash(w),stateHash(resumed));
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
 assert.equal(validateWorld(w),true);
 const classic=createWorld(73);
 assert.equal(command(classic,{type:'logistics.remit',quantity:200}).ok,false);
 assert.equal(validateWorld(classic),true);
});

test('local contracts and cult consume real goods without conferring coercive rights',()=>{
 const w=createWorld(73,{content:provincialContent(),scenario:'sicily-agyrium',rules:'living'});
 assert.equal(command(w,{type:'society.lease',estate:0,tenant:'g1',rent:12,days:360}).ok,true);
 const tenant=w.society.groups.find(g=>g.id==='g1');
 assert.equal(w.society.tenures[0].tenant,tenant.id);
 assert.equal(command(w,{type:'society.resolveDispute',dispute:0,choice:'evict'}).code,'AUTHORITY');
 const sacred=w.map.tiles.find(t=>t.owner==='sacred');
 assert.equal(command(w,{type:'society.purchaseLand',tile:sacred.id,offer:500}).ok,false);
 const parcel=w.map.tiles.find(t=>t.owner==='private'&&!t.building&&t.terrain==='grass'&&t.estateId===undefined);
 assert.equal(command(w,{type:'society.purchaseLand',tile:parcel.id,offer:120}).ok,true);
 assert.equal(parcel.owner,'public');
 const grain=w.grain;
 assert.equal(command(w,{type:'society.ritual',network:'civic',source:'public'}).ok,true);
 assert.equal(w.grain,grain-120);assert.equal(w.society.ledger.ritualMoney,100);assert.ok(w.society.dailyLaborDelta<0);
 advance(w,30);assert.ok(w.society.ledger.rent>0);
 assert.equal(validateWorld(w),true);
 assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});

test('remittance validates routes, funds, bounded annual mandates and immutable pack roundtrip',()=>{
 assert.deepEqual(readContentPack(writeContentPack(SICILY_PACK)),SICILY_PACK);
 const original=JSON.stringify(DEFAULT_CONTENT),content=provincialContent();
 assert.equal(JSON.stringify(DEFAULT_CONTENT),original);assert.equal(provincialContent(content),content);
 const w=createWorld(73,{content,scenario:'sicily-agyrium'});
 for(const quantity of [0,-1,201,1.5,'200']){
  const before=stateHash(w);assert.equal(command(w,{type:'logistics.remit',quantity}).ok,false);assert.equal(stateHash(w),before);
 }
 const closed=structuredClone(w);closed.routes.forEach(r=>r.open=false);
 assert.equal(command(closed,{type:'logistics.remit',quantity:200}).code,'ROUTE');
 const poor=structuredClone(w);poor.treasury=0;
 assert.equal(command(poor,{type:'logistics.remit',quantity:200}).code,'FUNDS');
 assert.equal(command(w,{type:'logistics.remit',quantity:200}).ok,true);
 advance(w,360);assert.equal(provincialDuty(w).remaining,200);
 assert.equal(validateWorld(w),true);
});
