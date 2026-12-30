import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, command, advance, stateHash, getBuildings } from '../src/sim.js';
import { immersiveContent } from '../src/immersive-campaign.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { parcelFacts } from '../src/parcel-info.js';
import { advisorNotes } from '../src/advisor-notes.js';
import { waterTraffic } from '../src/town-journeys.js';
import { valueNoise, fbm, profileElevation, worldElevation } from '../src/cartography.js';
import { FRONTIER_REGIONS } from '../src/frontier-region.js';

const tileOf = (w, type) => w.map.tiles.find(t => t.building?.type === type);

test('parcel fact sheets explain the rule behind each work and never touch the campaign', () => {
  const w = createWorld(240), hash = stateHash(w);
  const granary = parcelFacts(w, tileOf(w, 'granary').id);
  assert.match(granary.lead, /thousandth of the reserve/);
  assert.ok(granary.lines.some(l => l.icon === 'grain' && l.text.includes(`About ${Math.floor(w.grain / 1000)} spoils`)));
  assert.ok(granary.lines.some(l => /upkeep/i.test(l.text)));
  const open = w.map.tiles.find(t => !t.building && !t.road && t.owner === 'public' && t.terrain === 'grass');
  const ground = parcelFacts(w, open.id);
  assert.match(ground.lead, /grassland/);
  assert.ok(ground.lines.some(l => l.tone === 'ok' && /public work may stand/.test(l.text)));
  assert.ok(ground.lines.some(l => /Soil fertility/.test(l.text)));
  const unfinished = w.map.tiles.find(t => !t.building && !t.road && t.owner === 'public' && t.terrain === 'grass' && w.map.tiles.some(o => o.road && Math.abs(o.x - t.x) + Math.abs(o.y - t.y) === 1));
  assert.ok(command(w, { type: 'build', building: Object.keys(getBuildings(w)).find(k => getBuildings(w)[k].role === 'well'), tile: unfinished.id }).ok);
  assert.ok(parcelFacts(w, unfinished.id).lines.some(l => l.icon === 'clepsydra' && /Under construction: 0%/.test(l.text)));
  assert.equal(parcelFacts(w, -1), null);
  const fresh = createWorld(240);
  for (const t of fresh.map.tiles) parcelFacts(fresh, t.id);
  assert.equal(stateHash(fresh), stateHash(createWorld(240)));
  assert.notEqual(hash, stateHash(w));
});

test('advisor notes interpret reserves, upkeep and prices, worst first, with somewhere to act', () => {
  const w = createWorld(240);
  w.grain = 200; w.treasury = 20; w.price = 200;
  const notes = advisorNotes(w), tones = notes.map(n => n.tone);
  assert.deepEqual(tones, [...tones].sort((a, b) => ['bad', 'warn', 'good'].indexOf(a) - ['bad', 'warn', 'good'].indexOf(b)));
  for (const title of ['The granary is nearly empty', 'Upkeep will soon go unpaid', 'Grain is dear']) assert.ok(notes.some(n => n.title === title && n.tone === 'bad'), title);
  assert.ok(notes.every(n => n.action && (n.action.panel || n.action.overlay)));
  const calm = createWorld(240);
  calm.grain = calm.population * 3 * 9;
  assert.ok(advisorNotes(calm).some(n => n.title === 'The reserve is sound' && /9 months/.test(n.text)));
});

test('river boats on the town map are real cargo legs, moorings and fishing boats', () => {
  const w = createWorld(240, { content: immersiveContent(), scenario: 'harbor' }), defs = getBuildings(w);
  w.routes.find(r => r.id === 7).travelDays = 2;
  assert.ok(command(w, { type: 'import', neighbor: 0, quantity: 50 }).ok);
  let cargo = null;
  for (let i = 0; i < 25 && !cargo; i++) { cargo = waterTraffic(w, defs).find(b => b.kind === 'cargo'); if (!cargo) advance(w, 1); }
  assert.ok(cargo, 'an import by river shows a cargo boat');
  assert.equal(cargo.facts.commodity, 'grain');
  assert.equal(cargo.facts.incoming, true);
  assert.ok(cargo.facts.progress >= 0 && cargo.facts.progress <= 1);
  assert.ok(Number.isFinite(cargo.x) && Number.isFinite(cargo.z));
  const tile = w.map.tiles[Math.floor(cargo.z) * w.map.width + Math.floor(cargo.x)];
  assert.equal(tile.terrain, 'water');
  for (let i = 0; i < 30; i++) advance(w, 1);
  assert.ok(!waterTraffic(w, defs).some(b => b.kind === 'cargo'), 'boats leave when the leg is over');
  const cosa = createWorld(5, { scenario: 'cosa-218', content: expandedContent(frontierContent(bundledContent())) });
  assert.ok(waterTraffic(cosa, getBuildings(cosa)).every(b => b.kind !== 'cargo'));
});

test('cartographic relief is deterministic and puts chains and peaks above the lowland', () => {
  assert.equal(valueNoise(3.2, 7.9, 4), valueNoise(3.2, 7.9, 4));
  for (let i = 0; i < 200; i++) { const v = fbm(i * .37, i * .11, 2); assert.ok(v >= 0 && v < 1); }
  const world = worldElevation();
  assert.ok(world(9.0, 46.3, 200) > world(10.5, 45.05, 200) + 800, 'Alps above the Po plain');
  const sicily = FRONTIER_REGIONS.agyrium, elevation = profileElevation(sicily), etna = sicily.peaks.find(p => p[0] === 'Aetna');
  assert.ok(elevation(etna[1], etna[2], 40) > 1500);
  assert.ok(elevation(etna[1], etna[2], 40) > elevation(14.2, 37.2, 40));
  assert.ok(elevation(14.5, 37.6, 0) < 25, 'the coastline is near sea level');
});
