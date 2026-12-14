import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, command, validateCommand, stateHash, advance, loadWorld, saveWorld } from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { fregellaeContent, settlementContent } from '../src/settlement.js';
import { headline, newsSince, activeSites, siteChanges, forecast, roadFraction } from '../src/town-feedback.js';
import { CAMPAIGN_GOALS } from '../src/lessons.js';
import { mandates, pledgeStatus } from '../src/mandates.js';
import { travellers } from '../src/travellers.js';

const content = expandedContent(frontierContent(bundledContent()));
const town = (scenario, db = content) => createWorld(5, { scenario, content:db, rules:'living',
  contractRevision:'contracts-v1', evidenceProfile:'mediterranean-v1', populationRevision:'legal-populations-v1',
  governanceRevision:'republican-governance-v1', settlementRevision:'settlement-v6' });

test('simultaneous reports retain the alarm even when later orders are routine', () => {
  const w = town('colony'), id = w.nextEvent - 1;
  assert.ok(command(w,{type:'festival'}).ok);
  assert.ok(command(w,{type:'release',quantity:50}).ok);
  const batch = newsSince(w.events,id);
  assert.equal(headline(batch, () => false).title,'The civic feast');
  assert.deepEqual(newsSince(w.events,batch[0].id),[]);
});

test('construction pins match completed parcels and distinguish cancellation', () => {
  const w = town('colony');
  const build = id => ({type:'build',building:'well',tile:id});
  const site = w.map.tiles.find(t => validateCommand(w,build(t.id)).ok);
  assert.ok(command(w,build(site.id)).ok);
  const before = activeSites(w), saved = saveWorld(w);
  assert.ok(command(w,{type:'construction.cancel',tile:site.id}).ok);
  assert.deepEqual(siteChanges(before,activeSites(w),w,w.content.buildings),[]);
  const loaded = loadWorld(saved);
  advance(loaded,20);
  assert.ok(siteChanges(before,activeSites(loaded),loaded,loaded.content.buildings).some(t => t.id === site.id));
});

test('the local bath exception survives saving and leaves the standard content intact', () => {
  const db = fregellaeContent(content), w = town('fregellae-209',db);
  assert.equal(w.content.buildings.baths.fromYearBCE,undefined);
  assert.equal(settlementContent(content,6).buildings.baths.fromYearBCE,150);
  assert.equal(stateHash(loadWorld(saveWorld(w))),stateHash(w));
});

test('all local promises have measurable objectives and never mutate the campaign', () => {
  assert.deepEqual(Object.keys(mandates).sort(),Object.keys(CAMPAIGN_GOALS).sort());
  for (const scenario of Object.keys(mandates)) {
    const w = town(scenario), hash = stateHash(w);
    for (const choice of [1,2]) {
      const result = pledgeStatus(w,choice);
      assert.ok(result.targets.every(t=>Number.isFinite(t.value) && t.target>0),scenario);
    }
    assert.equal(stateHash(w),hash);
  }
});

test('a real grain purchase creates a directional journey and a rate estimate respects strict information', () => {
  const w=town('colony'), base={day:w.day,treasury:w.treasury};
  const buy=w.neighbors.map((_,neighbor)=>({type:'import',neighbor,quantity:100})).find(c=>validateCommand(w,c).ok);
  assert.ok(buy && command(w,buy).ok);
  const trip=travellers(w).find(t=>t.id.startsWith('grain-'));
  assert.equal(trip.out,false);
  assert.equal(roadFraction(trip),1);
  assert.equal(forecast(base,w,'treasury'),null);
  advance(w,8);
  assert.ok(Number.isInteger(forecast(base,w,'treasury').monthly));
  assert.equal(forecast(base,{...w,options:{information:'strict'}},'treasury'),null);
});

test('a distribution uses a real street from a civic depot to an occupied house', async () => {
  const {distributionRoute}=await import('../src/town-journeys.js');
  const w=town('colony'), before=stateHash(w), route=distributionRoute(w,w.content.buildings);
  assert.ok(route && route.points.length>1);
  assert.equal(w.map.tiles[route.destination].building.type,'housing');
  for (const {x,z} of route.points) assert.ok(w.map.tiles[Math.floor(z)*w.map.width+Math.floor(x)].road);
  assert.equal(stateHash(w),before);
});

test('regional house details are stable and leave the grand houses distinct', async () => {
  const {houseTradition}=await import('../src/scene-model.js');
  for(const [placeId,level,feature] of [['carthage',1,'terrace'],['narbo',1,'timber'],['corinth',2,'portico'],['tarraco',1,'stoneBase']]){
    const geography={placeId};
    const t=town(Object.keys(mandates).find(id=>id.startsWith(placeId+'-'))).map.tiles.find(t=>t.building?.type==='housing'&&houseTradition(geography,t,level)===feature);
    assert.ok(t,placeId);
    assert.equal(houseTradition(geography,t,4),null);
  }
});
