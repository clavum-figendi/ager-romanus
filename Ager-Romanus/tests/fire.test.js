import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, advance, command, validateCommand, validateWorld, stateHash, saveWorld, loadWorld, exportReplay, playReplay } from '../src/sim.js';
import { bundledContent } from '../src/bundled-content.js';
import { frontierContent } from '../src/frontier-cities.js';
import { expandedContent } from '../src/expansion.js';
import { ignite, fireRisk, BUCKET_CHAIN, HAZARD_REVISION } from '../src/fire.js';
import { getBuildings } from '../src/content.js';

const content = expandedContent(frontierContent(bundledContent()));
const make = (extra = {}) => createWorld(240, { content, scenario: 'cosa-218', hazardRevision: HAZARD_REVISION, ...extra });
const roleOf = w => k => getBuildings(w)[k]?.role || k;
const homes = w => w.map.tiles.filter(t => t.building?.type === 'housing');

test('spreading fire is opt-in and validated', () => {
  assert.equal(Object.hasOwn(createWorld(240, { content, scenario: 'cosa-218' }), 'fires'), false);
  assert.deepEqual(make().fires, []);
  assert.throws(() => createWorld(240, { hazardRevision: 'other' }), /hazard revision/);
  const plain = createWorld(240, { content, scenario: 'cosa-218' });
  assert.equal(validateCommand(plain, { type: 'fire.fight', tile: 0 }).ok, false);
  const w = make(); w.fires.push({ tile: 0, intensity: 1, since: 0 });
  assert.throws(() => validateWorld(w), /fire record/);
});

test('a blaze damages its building, can spread, and burns out', () => {
  const w = make(); w.weather = 'dry';
  const t = homes(w)[0], before = t.building.condition;
  ignite(w, t.id);
  advance(w, 1);
  assert.ok(t.building.condition < before);
  advance(w, 12);
  assert.ok(!w.fires.some(f => f.tile === t.id && w.day - f.since >= 8), 'no blaze outlives eight days');
  validateWorld(w);
});

test('a bucket chain costs coins and knocks the fire down', () => {
  const w = make(), t = homes(w)[0];
  ignite(w, t.id);
  assert.equal(validateCommand(w, { type: 'fire.fight', tile: homes(w)[1].id }).ok, false);
  const coins = w.treasury, r = command(w, { type: 'fire.fight', tile: t.id });
  assert.equal(r.ok, true, r.message);
  assert.equal(w.treasury, coins - BUCKET_CHAIN.coins);
  assert.equal(w.fires.length, 0);
  w.treasury = 0; ignite(w, t.id);
  assert.match(validateCommand(w, { type: 'fire.fight', tile: t.id }).message, /coins/);
});

test('wells and rain make fire less dangerous', () => {
  const w = make(), r = roleOf(w), house = homes(w).find(t => fireRisk(w, t, r) > 0);
  w.weather = 'dry'; const dry = fireRisk(w, house, r);
  w.weather = 'rain'; const wet = fireRisk(w, house, r);
  assert.ok(wet < dry);
  assert.equal(fireRisk(w, w.map.tiles.find(t => t.terrain === 'water'), r), 0);
  advance(w, 1); w.weather = 'rain'; ignite(w, house.id); advance(w, 1);
  assert.equal(w.fires.length, 0, 'rain puts a young fire out');
});

test('fires survive save, load and replay', () => {
  const w = make({ rules: 'living', contractRevision: 'contracts-v1' });
  w.weather = 'dry'; command(w, { type: 'tax', rate: 8 });
  advance(w, 300);
  const h = stateHash(w);
  assert.equal(stateHash(loadWorld(saveWorld(w))), h);
  assert.equal(stateHash(playReplay(exportReplay(w))), h);
});
