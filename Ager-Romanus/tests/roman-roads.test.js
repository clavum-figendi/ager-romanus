import test from 'node:test';
import assert from 'node:assert/strict';
import { REGIONAL_ROAD_CANDIDATES } from '../content/geography/regional-road-candidates.js';
import { FRONTIER_REGIONS } from '../src/frontier-region.js';
import { ruralGeography } from '../src/hinterland-geo.js';
import { shapeLand } from '../src/landform.js';
import { namedWays, outerRoads } from '../src/country-land.js';
import { ROADS, roadLines, roadNear, roadsFrom, romanRoads } from '../src/roman-roads.js';
import { startCampaign } from '../tools/start-campaign.mjs';

const names = year => new Set(romanRoads(year).map(r => r.name));

test('a map shows only the named roads that were there in its year', () => {
  const early = names(303); for (const n of ['Via Appia', 'Via Latina', 'Via Salaria', 'Via Valeria']) assert.ok(early.has(n), n);
  for (const n of ['Via Flaminia', 'Via Aurelia', 'Via Aemilia', 'Via Cassia', 'Via Domitia']) assert.ok(!early.has(n), n);
  assert.ok(!names(313).has('Via Appia')); assert.ok(names(312).has('Via Appia'));
  for (const [n, year] of [['Via Flaminia', 220], ['Via Aemilia', 187], ['Via Postumia', 148], ['Via Popilia', 132], ['Via Aemilia Scauri', 109]]) { assert.ok(!names(year + 1).has(n), n); assert.ok(names(year).has(n), n); }
  for (const year of [NaN, Infinity, 0, -1, '240']) assert.deepEqual(romanRoads(year), []);
});

test('the Imperial network is not drawn: no Severiana, no harbour roads, nothing without a name', () => {
  const drawn = new Set(romanRoads(30).flatMap(r => r.lines)), used = REGIONAL_ROAD_CANDIDATES.filter(r => r.lines.some(l => drawn.has(l)));
  assert.ok(used.length > 50); for (const r of used) assert.doesNotMatch(r.name, /Neronis|Ostia-Antium|Antium-Tarracinae|Portus-|Tibur-Treba/);
  for (const [id, [name, since, text]] of Object.entries(ROADS)) { assert.ok(name && since > 30 && since <= 400, id); assert.match(text, /[.]$/, id); assert.ok(romanRoads(30).some(r => r.id === id), id); }
});

test('the pointer finds the nearest road within its reach and is told where the line comes from', () => {
  const [a, b] = [{ id: 'appia', surveyed: true }, { id: 'latina', surveyed: false }], roads = [{ road: a, runs: [[[0, 0], [100, 0]]] }, { road: b, runs: [[[0, 40], [100, 40]]] }];
  assert.equal(roadNear(roads, 50, 6, 9), a); assert.equal(roadNear(roads, 50, 33, 9), b); assert.equal(roadNear(roads, 50, 20, 9), null); assert.equal(roadNear(roads, 130, 0, 9), null);
  assert.equal(roadLines(a)[0], 'Via Appia'); assert.match(roadLines(a)[2], /surveyed/); assert.match(roadLines(b)[2], /stations/);
});

test('towns that lay on a named road have it in their fields, on the plan and in the country', () => {
  for (const [scenario, name, ways] of [['colony', 'Via Ostiensis', 1], ['fregellae-209', 'Via Latina', 2], ['alba-fucens-303', 'Via Valeria', 2], ['tarraco-218', 'Road of Heracles', 2], ['puteoli-194', 'Via Campana', 1]]) {
    const w = startCampaign(scenario, { seed: 240 }), geo = ruralGeography(w), land = shapeLand(w), lines = outerRoads(w, land);
    assert.ok(geo.named.some(r => r.road.name === name && r.runs.length), scenario);
    assert.equal(geo.roads.length, geo.named.reduce((n, r) => n + r.runs.length, 0));
    const named = namedWays(w, land, lines).filter(r => r.road.name === name); assert.equal(named.length, ways, scenario);
    for (const { runs: [out, town] } of named) { assert.deepEqual(out[0], town.at(-1), 'the outer road begins where the map’s own road ends'); assert.ok(out.length > 20); }
  }
});

test('a road leaves a town by the bearing it really has', () => {
  const place = { lon: 13.538889, lat: 41.536667 }, ways = roadsFrom(place, 200); // Fregellae: north-west to Fabrateria and Rome, south-east to Aquinum
  assert.deepEqual(ways.map(w => [w.road.name, Math.sign(w.lon - place.lon), Math.sign(w.lat - place.lat)]).sort((a, b) => a[1] - b[1]), [['Via Latina', -1, 1], ['Via Latina', 1, -1]]);
  assert.deepEqual(roadsFrom({ lon: 9.6977, lat: 45.0526 }, 200), [], 'Placentia had no consular road before the Aemilia');
  assert.ok(roadsFrom({ lon: 9.6977, lat: 45.0526 }, 148).some(w => w.road.name === 'Via Postumia'));
  assert.ok(Object.keys(FRONTIER_REGIONS).length > 10);
});
