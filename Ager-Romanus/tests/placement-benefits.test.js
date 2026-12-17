import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDINGS, BUILDINGS_V6 } from '../src/settlement-catalog.js';
import { DEFAULT_CONTENT } from '../src/content.js';
import * as info from '../src/parcel-info.js';
import * as impact from '../src/works-impact.js';

// Keep the layout explicit: distance is measured from the service, including diagonals.
function town() {
  const tiles = Array.from({ length: 15 * 5 }, (_, id) => ({ id, x: id % 15, y: Math.floor(id / 15), owner: 'public', road: false }));
  const put = (id, type, condition = 100) => { tiles[id].building = { type, condition, progress: 100 }; };
  const content = { buildings: { ...DEFAULT_CONTENT.buildings, ...BUILDINGS, ...BUILDINGS_V6 } };
  return { world: { content, settlement: {}, map: { width: 15, height: 5, tiles } }, put };
}

test('a workshop quotes the actual monthly recipe, not guaranteed income', () => {
  const { world } = town();
  assert.equal(info.placementBenefit(world, 'pottery', 0), 'Up to 16 amphorae + 8 tiles/month · needs 24 clay + 4 timber and 8 workers');
  assert.equal(info.placementBenefit(world, 'claypit', null), 'Up to 30 clay/month · needs 6 workers');
  assert.equal(info.placementBenefit(world, 'clinic', 1), DEFAULT_CONTENT.buildings.clinic.description);
});

test('extraction shows only remaining public deposits reachable from the chosen site', () => {
  const { world } = town();
  world.map.tiles[17].owner = 'private';
  world.logistics = { deposits: [
    { tile: 16, commodity: 'ore', remaining: 9 }, { tile: 17, commodity: 'ore', remaining: 8 },
    ...[0, 1, 15, 16, 17, 31].map(tile => ({ tile, commodity: 'timber', remaining: 10 })),
  ] };
  assert.equal(info.placementBenefit(world, 'mine', 16), '9 ore left here · needs tools and timber');
  assert.equal(info.placementBenefit(world, 'quarry', 16), 'No stone left here');
  assert.equal(info.placementBenefit(world, 'forester', 16), '40 timber within reach · needs tools');
});

test('roads count only additional forum links, including plots on an isolated branch', () => {
  const { world, put } = town();
  put(0, 'forum'); put(16, 'housing'); put(19, 'housing'); put(20, 'market');
  put(21, 'housing'); world.map.tiles[21].building.progress = 30;
  for (const id of [1, 4, 5, 6]) world.map.tiles[id].road = true;
  const before = structuredClone(world);
  assert.equal(impact.roadBenefit(world, [2, 3]), 'New forum links · 1 home · 1 public work');
  assert.equal(impact.roadBenefit(world, [2]), 'Extends the forum road · no new buildings linked');
  assert.equal(impact.roadBenefit(world, [3]), 'No link to the forum yet');
  put(0, 'forum', 24);
  assert.equal(impact.roadBenefit(world, [2, 3]), 'No link to the forum yet');
  put(0, 'forum');
  assert.deepEqual(world, before);
});

test('inspection agrees with placement for extended reach and publicly accessible timber', () => {
  const { world, put } = town();
  put(0, 'aqueduct'); put(12, 'housing'); put(30, 'forester');
  world.map.tiles[31].owner = 'private';
  world.logistics = { workers: {}, deposits: [{ tile: 31, commodity: 'timber', remaining: 80 }] };
  const facts = id => info.parcelFacts(world, id).lines.map(l => l.text).join(' ');
  assert.match(facts(0), /1 house within 12 parcels/);
  assert.match(facts(30), /0 timber left within reach/);
});

test('the campaign guide locates finished houses off the forum network, not construction sites', () => {
  const { world, put } = town();
  put(0, 'forum'); put(16, 'housing'); put(18, 'housing'); put(22, 'housing');
  put(23, 'housing'); world.map.tiles[23].building.progress = 50;
  world.map.tiles[1].road = true;
  world.map.tiles[3].road = true;
  assert.deepEqual(impact.isolatedHomes(world), [18, 22]);
  world.map.tiles[2].road = true;
  assert.deepEqual(impact.isolatedHomes(world), [22]);
});
