import test from 'node:test'; import assert from 'node:assert/strict';
import { magistrates } from '../src/mandates.js'; import { scenarios } from '../tools/start-campaign.mjs'; import { distribute } from '../src/dispatch.js'; import { carrierList, charterPlan } from '../src/logistics.js'; import { startCampaign } from '../tools/start-campaign.mjs';
import { ANCIENT_SEA, MARSHES, ancientSeaRing, ancientWater, inRing, marshAt } from '../src/ancient-coast.js'; import { person } from '../src/stage/creatures.js'; import { streetHair } from '../src/stage/heads.js';

test('every town of the title screen starts with magistrates, and so does a pack town with a constitution of its own', () => {
  for (const id of scenarios) assert.ok(magistrates(id, null), id);
  assert.equal(magistrates('river-town', null), false); assert.equal(magistrates('river-town', { government: { constitutions: [{ scenario: 'river-town' }] } }), true);
});
test('a load is shared out among the carriers that can still get through', () => {
  const w = startCampaign('cosa-218'), rows = carrierList(w), stuck = rows.map(r => ({ ...r })); assert.ok(rows.some(r => r.capacity));
  assert.ok(Object.values(distribute(w, rows, 40, true)).some(Boolean));
  // A list drawn up before the roads closed still offers room on them.
  for (const r of w.routes) r.closedUntil = w.day + 90;
  assert.equal(charterPlan(w, rows[0].id, 40), null);
  for (const fast of [true, false]) assert.doesNotThrow(() => distribute(w, stuck, 40, fast));
});
test('the ancient sea and the marshes are where their rings say, tested point by point', () => {
  const near = ring => ring.flatMap(([x, y]) => [[x, y], [x + .003, y - .002], [x - .004, y + .001]]), points = [...ANCIENT_SEA.flatMap(s => near(ancientSeaRing(s))), ...MARSHES.flatMap(m => near(m.ring))]; let wet = 0;
  for (const [lon, lat] of points) { const sea = ANCIENT_SEA.some(s => inRing(lon, lat, ancientSeaRing(s))); wet += sea; assert.equal(ancientWater(lon, lat), sea); assert.equal(marshAt(lon, lat), MARSHES.find(m => inRing(lon, lat, m.ring)) ?? null); }
  assert.ok(wet > 0 && wet < points.length);
});
test('a body or a head of hair is modelled once', () => {
  assert.equal(person('citizen', .05), person('citizen', .05)); assert.equal(streetHair('knot', .02), streetHair('knot', .02));
});
