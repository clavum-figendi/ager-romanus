import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { groundMonth, insideCircuit } from '../src/settlement-geography.js';
import { hinterlandModel } from '../src/hinterland-model.js';
import { validateContent } from '../src/content.js';
import { settlementContent } from '../src/settlement.js';

const content = expandedContent(frontierContent(bundledContent()));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', evidenceProfile: 'mediterranean-v1' };
const town = (scenario = 'cosa-218', seed = 21, revision = 'settlement-v2') => sim.createWorld(seed, { scenario, content, ...RULES, settlementRevision: revision });
const valid = (w, building) => w.map.tiles.filter(t => sim.validateCommand(w, { type: 'build', building, tile: t.id }).ok);

test('v2 campaigns record elevation, open sea, marsh and shore; v1 campaigns are unchanged', () => {
  const w = town();
  assert.ok(w.map.tiles.every(t => Number.isSafeInteger(t.elevation) && t.elevation >= 0 && t.elevation <= 9));
  const count = g => w.map.tiles.filter(t => t.ground === g).length;
  assert.ok(count('sea') > 300 && count('marsh') > 0 && count('shore') > 0, 'Cosa has sea, marsh and shore');
  assert.ok(w.map.tiles.filter(t => t.terrain === 'hill').every(t => t.elevation >= 5), 'hills are high ground');
  assert.equal(sim.validateWorld(w), true);
  const v1 = town('cosa-218', 21, 'settlement-v1');
  assert.ok(v1.map.tiles.every(t => !Object.hasOwn(t, 'elevation') && !Object.hasOwn(t, 'ground')));
  assert.equal(Object.hasOwn(v1.content.buildings, 'necropolis'), false);
  assert.equal(sim.validateWorld(v1), true);
  assert.equal(validateContent(settlementContent(content, 2)), true, 'v2 content keeps every scenario contract valid');
});

test('marsh must be drained before building, and drainage is a journaled command that replays', () => {
  const w = town('colony', 4);
  const marsh = w.map.tiles.find(t => t.ground === 'marsh' && t.owner === 'public');
  const blocked = sim.validateCommand(w, { type: 'build', building: 'well', tile: marsh.id });
  assert.equal(blocked.code, 'TERRAIN'); assert.match(blocked.message, /marsh/i);
  const treasury = w.treasury;
  assert.deepEqual(sim.command(w, { type: 'settlement.drain', tile: marsh.id }), { ok: true });
  assert.equal(Object.hasOwn(marsh, 'ground'), false); assert.equal(w.treasury, treasury - 80);
  assert.equal(sim.command(w, { type: 'settlement.drain', tile: marsh.id }).code, 'TERRAIN', 'dry ground cannot be drained twice');
  assert.equal(sim.command(w, { type: 'settlement.drain', tile: -1 }).code, 'MALFORMED');
  sim.advance(w, 90);
  assert.equal(sim.stateHash(sim.playReplay(sim.exportReplay(w))), sim.stateHash(w));
  const v1 = town('colony', 4, 'settlement-v1');
  assert.equal(sim.command(v1, { type: 'settlement.drain', tile: marsh.id }).code, 'MALFORMED', 'unknown before v2');
});

test('baths, theatres and warehouses cover 2×2 parcels', () => {
  const w = town('fregellae-209', 9);
  w.inventory.tiles = 100; w.logistics.ledger.tiles.boundaryIn += 100; w.treasury += 5000;
  const site = valid(w, 'warehouse')[0];
  assert.ok(sim.command(w, { type: 'build', building: 'warehouse', tile: site.id }).ok);
  const annexes = w.map.tiles.filter(t => t.building?.type === 'annex');
  assert.deepEqual(annexes.map(t => [t.x - site.x, t.y - site.y]).sort(), [[0, 1], [1, 0], [1, 1]]);
  assert.ok(annexes.every(t => t.building.of === site.id));
  assert.equal(sim.validateCommand(w, { type: 'build', building: 'well', tile: annexes[0].id }).code, 'OCCUPIED');
  sim.advance(w, 60);
  assert.equal(w.map.tiles[site.id].building.progress, 100);
  assert.equal(sim.validateWorld(w), true);
  // A footprint that would reach water or another building is refused.
  const cramped = w.map.tiles.find(t => t.terrain !== 'water' && t.owner === 'public' && !t.building && !t.road && !t.ground && w.map.tiles[t.id + 1]?.terrain === 'water');
  assert.equal(sim.validateCommand(w, { type: 'build', building: 'warehouse', tile: cramped.id }).code, 'TERRAIN');
});

test('burial grounds belong outside the walls, and the priests notice', () => {
  const w = town('colony', 7), priests = w.factions[2].support;
  const forum = w.map.tiles.find(t => t.building?.type === 'forum');
  assert.equal(insideCircuit(w.map, forum), true);
  const inside = w.map.tiles.find(t => t.owner === 'public' && !t.building && !t.road && !t.ground && t.terrain !== 'water' && insideCircuit(w.map, t));
  assert.match(sim.validateCommand(w, { type: 'build', building: 'necropolis', tile: inside.id }).message, /outside the town/);
  const without = structuredClone(w);
  sim.advance(without, 420);
  assert.ok(without.factions[2].support < priests, 'no burial ground: the priests grow uneasy');
  assert.ok(sim.command(w, { type: 'build', building: 'necropolis', tile: valid(w, 'necropolis')[0].id }).ok);
  sim.advance(w, 420);
  assert.ok(w.factions[2].support >= priests);
});

test('summer marsh fever and storm floods change real state', () => {
  const w = town('cosa-218', 3);
  const homes = w.map.tiles.filter(t => t.building?.type === 'housing');
  const marshHome = homes[0];
  for (const t of w.map.tiles) if (Math.max(Math.abs(t.x - marshHome.x), Math.abs(t.y - marshHome.y)) === 2 && !t.building && !t.road && t.terrain !== 'water') { t.ground = 'marsh'; break; }
  marshHome.elevation = 1;
  let delta = 0; w.day = 200;
  groundMonth(w, {}, d => { delta += d; }, homes, () => {});
  assert.ok(delta < 0, 'fever lowers health');
  delta = 0; w.day = 20; groundMonth(w, {}, d => { delta += d; }, homes, () => {});
  assert.equal(delta, 0, 'no fever in winter');
  const low = w.map.tiles.filter(t => t.building && t.building.type !== 'annex' && t.elevation <= 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => w.map.tiles[(t.y + dy) * 64 + t.x + dx]?.terrain === 'water'));
  assert.ok(low.length > 0, 'Cosa has buildings on low ground by the water');
  const before = low.reduce((n, t) => n + t.building.condition, 0);
  w.weather = 'storm';
  for (let d = 0; d < 20; d++) { w.day = 1000 + d * 30; groundMonth(w, {}, () => {}, homes, () => {}); }
  assert.ok(low.reduce((n, t) => n + t.building.condition, 0) < before, 'storms damage low buildings');
});

test('a generated colony is drawn from the seed and plays like any campaign', () => {
  const a = town('generated-colony', 11), b = town('generated-colony', 11), c = town('generated-colony', 12);
  const map = w => w.map.tiles.map(t => t.terrain[0] + (t.building?.type?.[0] ?? '.')).join('');
  assert.equal(map(a), map(b)); assert.notEqual(map(a), map(c));
  assert.equal(a.map.width, 64); assert.equal(a.geography.atlasId, 'generated');
  assert.equal(a.map.tiles.filter(t => t.estateId !== undefined).length, 20);
  assert.ok(a.map.tiles.some(t => t.building?.type === 'forum') && a.map.tiles.some(t => t.terrain === 'hill'));
  assert.deepEqual(a.neighbors.map(n => n.name), ['Vicus Superior', 'Pagus Silvanus', 'Castellum Novum', 'Forum Vetus']);
  sim.advance(a, 400); assert.equal(sim.validateWorld(a), true);
  assert.equal(sim.stateHash(sim.playReplay(sim.exportReplay(a))), sim.stateHash(a));
  assert.throws(() => sim.createWorld(11, { scenario: 'generated-colony', content, ...RULES, settlementRevision: 'settlement-v1' }), /Unknown scenario/);
});

test('journeys follow real distances where both places are known', () => {
  const ostia = town('colony', 2), byName = n => ostia.neighbors.find(x => x.name === n);
  assert.ok(byName('Roma').distance >= 20 && byName('Roma').distance <= 26, 'Ostia to Rome is about 23 km');
  assert.ok(ostia.routes.every(r => r.travelDays >= 2 && r.travelDays <= 6));
  const sicily = town('sicily-agyrium', 2), syr = sicily.routes.find(r => sicily.neighbors[r.from].name === 'Syracuse' && r.type === 'road');
  assert.ok(syr.travelDays > sicily.routes.find(r => sicily.neighbors[r.from].name === 'Henna' && r.type === 'road').travelDays, 'Syracuse is farther than Henna');
});

test('colonial countryside is surveyed into centuriae; Agyrium keeps irregular fields', () => {
  const grid = hinterlandModel(town('cosa-218', 5));
  assert.equal(grid.provenance.georeferenced, true);
  assert.equal(Math.round(grid.centuriation.cw * 5), 710, 'a centuria of 20 actus, about 710 m, at 5 m per pixel');
  assert.ok(grid.estates.every(e => e.polygon.length === 4));
  const sicily = hinterlandModel(town('sicily-agyrium', 5));
  assert.equal(sicily.centuriation, null);
  assert.ok(sicily.estates.every(e => e.polygon.length > 4), 'irregular Greek fields');
});
