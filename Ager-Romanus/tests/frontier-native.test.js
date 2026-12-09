import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,command,createWorld,exportReplay,loadWorld,playReplay,saveWorld,stateHash} from '../src/sim.js';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {ECONOMY_REVISION,navigableEconomyLeg} from '../src/frontier-economy.js';
import {GOVERNANCE_REVISION} from '../src/republican-governance.js';
import {POPULATION_REVISION} from '../src/legal-population.js';
const options={rules:'living',contractRevision:'contracts-v1',populationRevision:POPULATION_REVISION,governanceRevision:GOVERNANCE_REVISION,economyRevision:ECONOMY_REVISION};
const accept=(w,c)=>{const r=command(w,c);assert.equal(r.ok,true,r.message);};
const roundtrip=w=>{const hash=stateHash(w);assert.equal(stateHash(loadWorld(saveWorld(w))),hash);assert.equal(stateHash(playReplay(exportReplay(w))),hash);};
test('native Cosa campaign journals real fishing, salt processing and cabotage; persists voyage state',()=>{
 const w=createWorld(240,{...options,scenario:'cosa-218',content:frontierContent(bundledContent())});
 assert.equal(w.economy.cash.home,600);assert.equal(w.treasury,3200);
 advance(w,33);while(!navigableEconomyLeg(w,'coast')&&w.day<65)advance(w,1);
 accept(w,{type:'economy.fish',boat:'coaster',quantity:6});assert.equal(w.economy.stores.home.fish,0);assert.equal(w.economy.fishRemaining,174);roundtrip(w);
 advance(w,16);assert.equal(w.economy.stores.home.fish,6);
 accept(w,{type:'economy.process',recipe:'saltFish',batches:2});advance(w,3);assert.equal(w.economy.stores.home.saltedFish,6);
 accept(w,{type:'economy.sail',boat:'coaster',direction:'buy',commodity:'wine',quantity:3});assert.equal(w.economy.stores.home.wine,0);roundtrip(w);
 advance(w,30);assert.equal(w.economy.stores.home.wine,3);accept(w,{type:'economy.eat',commodity:'saltedFish',quantity:2});assert.equal(w.economy.meals,2);roundtrip(w);
});
test('native Fregellae records food production and keeps inland freight on roads',()=>{
 const w=createWorld(240,{...options,scenario:'fregellae-209',content:frontierContent(bundledContent())});
 assert.equal(command(w,{type:'economy.fish',boat:'coaster',quantity:1}).ok,false);
 accept(w,{type:'economy.husbandry'});advance(w,10);assert.ok(w.economy.stores.home.milk>=4);
 accept(w,{type:'economy.process',recipe:'cheese',batches:1});advance(w,3);assert.equal(w.economy.stores.home.cheese,3);roundtrip(w);
});
