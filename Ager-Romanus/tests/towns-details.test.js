import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, advance, command, saveWorld, loadWorld, validateCommand, stateHash, validateWorld } from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { enlargedContent } from '../src/enlarged-content.js';
import { TOWNS } from '../src/towns.js';
import { PLACE_COORDINATES } from '../src/settlement-catalog.js';
import { LOCAL_CHRONICLE } from '../src/living.js';
import { chronicleClaim } from '../src/chronicle-evidence.js';
import { REALM_PETITIONS } from '../src/realm.js';
import { builtTiles, trackBuilt, touchBuilt } from '../src/built.js';
import { indexGraph, planRoute } from '../src/transport-graph.js';
import { landBetween } from '../src/hinterland-geo.js';
import { ATLAS_GEOGRAPHY } from '../src/atlas-data.js';
import { inRing, ancientWater } from '../src/ancient-coast.js';

const content = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
const town = (scenario, seed = 3, extra = {}) => createWorld(seed, { scenario, content, ...RULES, ...extra });

test('no neighbour town stands in a lake of its regional map', () => {
  for (const t of Object.values(TOWNS)) for (const [name, lon, lat, rx, ry] of t.region?.lakes ?? []) for (const n of t.neighbors) {
    const at = PLACE_COORDINATES[n]; if (!at) continue;
    assert.ok(Math.hypot((at[0] - lon) / rx, (at[1] - lat) / ry) >= 1, `${n} lies in ${name}`);
  }
  const [lon, lat] = PLACE_COORDINATES.Marruvium, [, x, y, rx] = TOWNS['alba-fucens-303'].region.lakes[0];
  assert.ok(lon > x + rx * .9 && Math.abs(lat - y) < .03, 'Marruvium is on the east shore of the Fucine Lake');
});

test('Alba Fucens has its Italian war, with a source for each entry', () => {
  for (const id of ['alba-besieged', 'tolenus']) {
    const e = LOCAL_CHRONICLE.find(x => x.id === id);
    assert.deepEqual(e.places, ['alba-fucens-303']); assert.match(JSON.stringify(chronicleClaim(e)), id === 'tolenus' ? /Civil Wars 1\.43/ : /Periochae 72/);
  }
  assert.equal(LOCAL_CHRONICLE.find(x => x.id === 'tolenus').yearBCE, 90);
  const w = town('alba-fucens-303', 9, { era: 3 });
  for (let m = 0; m < 16; m++) { advance(w, 30); for (const d of [...w.decisions]) command(w, { type: 'decide', id: d.id, choice: d.choices[0].id }); }
  assert.ok(w.events.some(e => e.title === 'A consul falls on the Tolenus'));
});

test('the burning spear is Fregellae’s alone and costs nothing unanswered', () => {
  const p = REALM_PETITIONS['spear-169'];
  assert.deepEqual(p.places, ['fregellae-209']); assert.equal(p.yearBCE, 169);
  const idle = p.choices.find(c => c.id === p.unanswered); assert.ok(idle && !idle.coins && !idle.grain && !idle.influence);
});

test('the built-parcel list is fresh outside an advance and kept, then dropped on change, inside one', () => {
  const w = createWorld(12), free = w.map.tiles.find(t => !t.building && !t.road);
  const before = builtTiles(w); assert.notEqual(builtTiles(w), before, 'no list is kept outside an advance');
  trackBuilt(w, true);
  const kept = builtTiles(w); assert.equal(builtTiles(w), kept);
  free.building = { type: 'well', progress: 0, level: 1, condition: 100 }; touchBuilt(w);
  assert.ok(builtTiles(w).includes(free)); assert.equal(builtTiles(w).length, kept.length + 1);
  trackBuilt(w, false); free.building = null;
  assert.deepEqual(builtTiles(w).map(t => t.id), before.map(t => t.id));
});

test('a long advance equals the same days taken one at a time', () => {
  const a = town('cosa-218', 21), b = town('cosa-218', 21);
  advance(a, 120); for (let d = 0; d < 120; d++) advance(b, 1);
  assert.equal(stateHash(a), stateHash(b)); assert.equal(validateWorld(a), true);
});

test('checking a civic command leaves the world untouched and agrees before and after reconciliation', () => {
  const w = town('cosa-218', 5); advance(w, 45);
  const hash = stateHash(w), parcels = w.map.tiles.filter(t => t.owner === 'private' && !t.building).slice(0, 40).map(t => t.id);
  const commands = [...parcels.map(tile => ({ type: 'society.purchaseLand', tile, offer: 150 })), { type: 'society.purchaseLand', tile: '5', offer: 150 }, { type: 'society.split', group: w.society.groups[0].id, count: 1, name: 'Cadets' }];
  const first = commands.map(c => validateCommand(w, c));
  assert.equal(stateHash(w), hash); assert.equal(first.at(-2).ok, false, 'a parcel is named by number');
  w.cohorts[0].wealth += 7;                                  // a pending flow: the projection must now reconcile a copy
  const pending = stateHash(w), second = commands.map(c => validateCommand(w, c));
  assert.deepEqual(second, first); assert.equal(stateHash(w), pending);
});

test('an indexed transport graph plans the same routes as a raw one', () => {
  const graph = { nodes: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], edges: [
    { id: 'ab', from: 'a', to: 'b', type: 'road', days: 2, cost: 10, capacity: 100, open: true, security: 9000 },
    { id: 'bc', from: 'b', to: 'c', type: 'road', days: 1, cost: 5, capacity: 100, open: true, security: 9000 },
    { id: 'ac', from: 'a', to: 'c', type: 'sea', days: 1, cost: 40, capacity: 100, open: true, security: 9000 }] };
  const raw = planRoute(structuredClone(graph), 'a', 'c', { day: 1, quantity: 50 });
  assert.deepEqual(planRoute(indexGraph(graph), 'a', 'c', { day: 1, quantity: 50 }), raw); assert.deepEqual(raw.edges, ['ab', 'bc']);
  assert.throws(() => planRoute(indexGraph(graph), 'a', 'z', { day: 1, quantity: 50 }), /Unknown route endpoint/);
});

test('the banded land test agrees with the ring-by-ring one', () => {
  const rings = ATLAS_GEOGRAPHY.world.land.features.map(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).flat();
  const slow = (lon, lat) => !ancientWater(lon, lat) && rings.some(p => inRing(lon, lat, p[0]) && !p.slice(1).some(h => inRing(lon, lat, h)));
  const land = landBetween(42.2, 42.6);
  for (let i = 0; i < 400; i++) { const lon = 11 + (i % 20) * .03, lat = 42.15 + Math.floor(i / 20) * .025; assert.equal(land(lon, lat), slow(lon, lat), `${lon},${lat}`); }
});

test('saves of the old simulation version are refused', () => {
  const w = createWorld(7);
  assert.throws(() => loadWorld(JSON.stringify({ ...JSON.parse(saveWorld(w)), version: 2 })), /unsupported save version/);
});
