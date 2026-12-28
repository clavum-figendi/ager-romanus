import test from 'node:test';
import assert from 'node:assert/strict';
import { countryLife, sailsOut } from '../src/country-life.js';
import { outerRoads } from '../src/country-land.js';
import { loadLandform, shapeLand } from '../src/landform.js';
import { startCampaign } from '../tools/start-campaign.mjs';

const places = mesh => Array.from({ length: mesh.count }, (_, i) => mesh.instanceMatrix.array.slice(i * 16, i * 16 + 16)).filter(m => Math.hypot(m[0], m[1], m[2]) > .01).map(m => [m[12], m[13], m[14]]);
test('ships are out in the sailing year and in no storm, and never on land; the roads fill on market days and empty at night', () => {
  const w = startCampaign('cosa-218', { seed: 240 }), land = shapeLand(w), life = countryLife(w, land, outerRoads(w, land)), [ships, carts, walkers] = life.group.children, fair = d => { w.day = d; return sailsOut(w); };
  for (const d of [0, 5, 300, 355]) assert.equal(fair(d), 0, `winter day ${d}`); assert.ok([100, 101, 102, 103, 104].some(d => fair(d) === 1), 'full summer');
  for (let d = 90; d < 130; d++) { w.day = d; life.update(d * 37, w); const { sailing, fishing } = life.counts(), at = places(ships); assert.equal(at.length, sailing + fishing); for (const [x, , z] of at) assert.ok(land.at(x, z) < 0, `a ship on land at ${x}, ${z}`); for (const m of [carts, walkers]) for (const [x, y, z] of places(m)) assert.ok(Math.abs(land.at(x, z) - y) < .5, 'on the ground'); }
  const heads = d => { w.day = d; life.update(1, w); return life.counts().abroad; }; assert.ok(heads(8 * 14) > heads(8 * 14 + 1));
  life.update(1, w, 1); assert.equal(places(carts).length + places(walkers).length, 0); life.dispose();
});
test('a lake has fishermen, one to a stretch of deep water, and no merchantmen, on every level of detail', async () => {
  const w = startCampaign('alba-fucens-303', { seed: 240 }); await loadLandform(w.geography); const land = shapeLand(w); w.day = 107;
  for (const rich of [true, false]) { const life = countryLife(w, land, outerRoads(w, land), { rich }), [boats] = life.group.children; life.update(40, w); const { sailing, fishing } = life.counts(); assert.equal(sailing, 0); assert.ok(fishing > 0 && fishing <= 4 && boats.count === fishing); life.dispose(); }
});
