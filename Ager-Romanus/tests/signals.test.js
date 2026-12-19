import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advance,validateWorld,stateHash,saveWorld,loadWorld,exportReplay,playReplay} from '../src/sim.js';
import {surveyedContent,SURVEYED} from '../src/surveyed-towns.js';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {expandedContent} from '../src/expansion.js';
import {enlargedContent} from '../src/enlarged-content.js';

const catalog = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', chronicleRevision: 'local-v1', hazardRevision: 'spatial-v1', contractRevision: 'contracts-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
import {command} from '../src/sim.js';
import {network,sight,signals,rankedSites,signalIssue,alarm} from '../src/signals.js';
import {responseStrength,dailyWorld} from '../src/settlement-world.js';
const make=scenario=>createWorld(240,{...RULES,scenario,content:surveyedContent(catalog,createWorld(240,{...RULES,scenario,content:catalog}))});
const order=tile=>({type:'signal',tile});
test('all surveyed starts can light a signal and protect fields',()=>{
 for(const scenario of SURVEYED){
  const w=make(scenario),hash=stateHash(w),net=network(w),pick=rankedSites(w,net)[0];
  assert.ok(pick,scenario);
  const plan=network(w,w.map.tiles[pick.tile]);
  assert.equal(hash,stateHash(w));
  assert.ok(plan.estates.size,scenario);
  assert.ok(command(w,order(pick.tile)).ok,scenario);
  assert.deepEqual(network(w).estates,plan.estates);
  validateWorld(w);
 }
});
test('ridge grazing, intervening forest and range block sight symmetrically',()=>{
 const tiles=[0,0,3,0,0].map((elevation,x)=>({x,y:0,elevation})),m={tiles,width:5};
 assert.ok(!sight(m,tiles[0],tiles[4],4));
 tiles[2].elevation=1;
 assert.ok(sight(m,tiles[4],tiles[0],4));
 assert.ok(!sight(m,tiles[0],tiles[4],3));
 tiles[2].terrain='forest';assert.ok(!sight(m,tiles[4],tiles[0],4));
});
test('signals charge once, expire, save and replay',()=>{
 const w=make('colony'),q=order(rankedSites(w,network(w))[0].tile),cash=w.treasury,wood=w.timber;
 for(const bad of [{...q,tile:-1},{...q,cost:0},{...q,tile:1.5}])assert.equal(command(w,bad).ok,false);
 assert.ok(command(w,q).ok);assert.equal(cash-w.treasury,72);assert.equal(wood-w.timber,6);
 assert.equal(command(w,q).ok,false);
 const broken=structuredClone(w);signals(broken)[0].day++;assert.throws(()=>validateWorld(broken));
 const copy=loadWorld(saveWorld(w));
 for(const game of [w,copy]){
  advance(game,179);assert.equal(signals(game).length,1);
  advance(game,1);assert.equal(signals(game).length,0);validateWorld(game);
 }
 assert.equal(stateHash(w),stateHash(copy));assert.equal(stateHash(w),stateHash(playReplay(exportReplay(w))));
});
test('warnings help a real response and reduce losses without conjuring troops',()=>{
 const w=make('colony'),control=structuredClone(w);
 assert.ok(command(w,order(rankedSites(w,network(w))[0].tile)).ok);
 const site=[...network(w).estates][0];
 const t={site,id:0,kind:'brigands',from:0,strength:40,arrives:0,target:'estate',prepared:'none',sally:0};
 assert.ok(alarm(w,t));assert.equal(responseStrength(w,t),0);
 assert.equal(responseStrength(w,{...t,sally:15}),27);
 assert.equal(responseStrength(w,{...t,sally:15,target:'village'}),15);
 const before=w.estates[site].grain;
 for(const game of [w,control]){
  game.settlement.world.threats.push({...t});
  dailyWorld(game,{report(){}});
 }
 assert.ok(before>control.estates[site].grain);
 assert.equal(before-w.estates[site].grain,Math.floor((before-control.estates[site].grain)/2));
});
test('a relay beyond direct range falls silent if the first station is lost',()=>{
 const w=make('colony'),base=network(w),a=rankedSites(w,base).find(q=>{
  const t=w.map.tiles[q.tile];return Math.hypot(t.x-base.forum.x,t.y-base.forum.y)>20;
 });
 assert.ok(command(w,order(a.tile)).ok);
 const b=rankedSites(w,network(w)).find(q=>!sight(w.map,base.forum,w.map.tiles[q.tile],30));
 assert.ok(command(w,order(b.tile)).ok);assert.equal(network(w).live.length,2);
 w.map.tiles[a.tile].building={type:'housing',progress:100,condition:100};
 assert.equal(network(w).live.length,0);
});
