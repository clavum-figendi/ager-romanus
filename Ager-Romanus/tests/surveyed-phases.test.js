import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../src/new-campaign.js';
import { SURVEYED } from '../src/surveyed-towns.js';
import { TOWNS } from '../src/towns.js';
import { connectedRoads, hasRoadAccess } from '../src/transport-graph.js';
import { ownerPlots } from '../src/town-feedback.js';
import { townSupply } from '../src/town-supply.js';
import { waterNames } from '../src/watch-waters.js';
import { district } from '../src/market-day.js';
import { forumFront, squareOf } from '../src/civic-place.js';
import { advance, exportReplay, loadWorld, playReplay, saveWorld, stateHash, validateWorld } from '../src/sim.js';

const at = (w, x, y) => w.map.tiles[y * w.map.width + x];
const sites = (w, type) => w.map.tiles.filter(t => t.building?.type === type);
const water = w => w.map.tiles.filter(t => t.terrain === 'water').map(t => t.id);

test('each dated opening keeps street access to its landings and leaves room to build', () => {
  for (const scenario of SURVEYED) {
    const eras = TOWNS[scenario]?.eras ?? [];
    let waters;
    for (let era = 0; era <= eras.length; era++) {
      const w = startCampaign(scenario, { era }), name = w.constitution.id;
      const reached = connectedRoads(w.map), served = t => hasRoadAccess(w.map, t.id, reached);
      assert.ok(sites(w, 'forum').some(served), name);
      assert.ok(ownerPlots(w).some(served), name + ' has a vacant plot along a street');
      assert.equal(w.map.tiles.filter(t => t.estateId !== undefined).length, 20, name);
      const supply = townSupply(w);
      assert.equal(supply.haul, 100, name + ' can haul the harvest');
      if (sites(w, 'market').length) assert.equal(supply.share, 100, name + ' has a working market');
      for (const type of ['landing', 'harbor', 'shipyard', 'saltworks', 'fishery', 'temple']) {
        for (const t of sites(w, type)) assert.ok(served(t), name + ' ' + type + ' has a path from the forum');
      }
      if (era === 0) waters = water(w);
      else assert.deepEqual(water(w), waters, name + ' keeps the same rivers and coastline');
    }
  }
});

test('the renewed Cosa keeps its arx, forum, coastal anchorage and water guide', () => {
  const early = startCampaign('cosa-218'), late = startCampaign('cosa-218', { era: 1 });
  for (const w of [early, late]) {
    assert.equal(at(w, 34, 57).building?.type, 'temple');
    assert.equal(at(w, 34, 57).terrain, 'hill');
    assert.ok(waterNames(w).length);
  }
  for (const type of ['forum', 'landing']) assert.equal(sites(early, type)[0].id, sites(late, type)[0].id);
  assert.ok(ownerPlots(late).length > ownerPlots(early).length);
  assert.ok(!at(early, 45, 22).road && at(late, 45, 22).road);
});

test('the Liris foundation has two dry approaches, a downstream tributary and a separate plan from 209', () => {
  const early = startCampaign('fregellae-328'), later = startCampaign('fregellae-209');
  const forum = sites(early, 'forum')[0], roads = connectedRoads(early.map);
  assert.equal(squareOf(early), 'timber');
  assert.deepEqual(forumFront(early.map, forum), [1, 0]);
  assert.ok(sites(early, 'housing').every(t => hasRoadAccess(early.map, t.id, roads)));
  assert.ok(sites(early, 'housing').some(t => t.x > forum.x));
  for (const type of ['market', 'temple', 'wall', 'landing', 'comitium', 'curia', 'baths']) assert.equal(sites(early, type).length, 0, type);
  assert.equal(sites(later, 'comitium').length, 1);
  assert.doesNotMatch(district(early)[2], /Via Latina/);
  assert.match(district(later)[2], /Via Latina/);
  assert.notDeepEqual(water(early), water(later));
  const labels = waterNames(early);
  assert.ok(labels.some(([name, x, y]) => name === 'Trerus' && x < forum.x && y > forum.y));
  for (const [, x, y] of labels) assert.equal(at(early, x, y).terrain, 'water');
  assert.ok(early.map.tiles.every(t => t.terrain !== 'water' || !t.road));
  const run = early.map.tiles.filter(t => t.y === 38 && t.terrain === 'water');
  assert.ok(run.length > 0 && run.length <= 3 && run.at(-1).x < forum.x);
  assert.ok(at(early, run[0].x - 1, 38).road && at(early, run.at(-1).x + 1, 38).road);
});

test('Tarracina has its own shore, with a working path from the upper town', () => {
  const w = startCampaign('tarracina-329'), forum = sites(w, 'forum')[0], roads = connectedRoads(w.map);
  assert.equal(squareOf(w), 'balance');
  assert.deepEqual(forumFront(w.map, forum), [0, 1]);
  assert.equal(district(w)[0], 'fish');
  assert.ok(sites(w, 'landing').some(t => t.y > forum.y && hasRoadAccess(w.map, t.id, roads)));
  for (const type of ['harbor', 'navalia', 'shipyard']) assert.equal(sites(w, type).length, 0, type);
  assert.ok(waterNames(w).some(([name, x, y]) => name === 'Mare Tyrrhenum' && y > forum.y && at(w, x, y).terrain === 'water'));
});

test('Tarraco has an occupied lower quarter and a distinct military height in both phases', () => {
  const lower = w => sites(w, 'housing').filter(t => t.x >= 42 && t.x <= 58 && t.y >= 54 && t.y <= 62);
  const early = startCampaign('tarraco-218'), later = startCampaign('tarraco-218', { era: 1 });
  for (const w of [early, later]) {
    assert.ok(lower(w).length >= 12);
    assert.ok(sites(w, 'barracks').some(t => t.y < 54 && t.x >= 51));
    assert.ok(sites(w, 'smithy').some(t => t.y >= 54));
    assert.equal(sites(w, 'landing').length, 1);
  }
  assert.ok(lower(later).length > lower(early).length);
});

test('Carthage preserves Byrsa and the two linked basins, with the landing in the outer one', () => {
  for (const era of [0, 1]) {
    const w = startCampaign('carthage-122', { era });
    assert.equal(at(w, 60, 46).terrain, 'hill');
    assert.ok(!at(w, 60, 46).building);
    assert.notEqual(at(w, 65, 60).terrain, 'water', 'the island');
    assert.notEqual(at(w, 69, 60).terrain, 'water', 'the strip of land east of the inner basin');
    for (let y = 62; y <= 70; y++) assert.equal(at(w, 65, y).terrain, 'water', 'narrow link between the basins');
    for (let y = 70; y <= 72; y++) assert.equal(at(w, 66, y).terrain, 'water', 'channel from the outer basin');
    for (let x = 66; x <= 73; x++) assert.equal(at(w, x, 72).terrain, 'water', 'channel to the gulf');
    assert.equal(at(w, 62, 66).building?.type, 'landing');
  }
});

test('temple approaches stay clear through the second pass, including the ruins of Corinth', () => {
  for (const era of [0, 1]) {
    const w = startCampaign('paestum-273', { era });
    for (const y of [38, 51, 53]) {
      assert.equal(at(w, 48, y).building?.type, 'temple');
      assert.ok(at(w, 47, y).road);
      assert.equal(at(w, 49, y).owner, 'sacred');
      assert.ok(!at(w, 49, y).building);
    }
  }
  const w = startCampaign('corinth-44');
  for (const x of [46, 47, 49, 50]) {
    assert.equal(at(w, x, 43).owner, 'sacred');
    assert.ok(!at(w, x, 43).building);
  }
  assert.equal(at(w, 48, 43).building?.type, 'temple');
  assert.ok(at(w, 51, 43).road);
  assert.equal(at(w, 52, 43).building?.type, 'well');
  assert.equal(at(w, 46, 67).terrain, 'hill');
  assert.equal(at(w, 46, 67).building?.type, 'temple');
  assert.ok(at(w, 45, 67).road, 'the ascent reaches the sanctuary from the west');
  for (let y = 9; y <= 18; y++) assert.equal(at(w, 48, y).terrain, 'water', 'Lechaion opens to the Gulf');
  advance(w, 30);
  validateWorld(w);
  assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w));
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
});
