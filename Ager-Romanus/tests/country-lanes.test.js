// The country map: lanes keep to dry ground, and the walls of the town stand on the ground that is drawn for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { estateLane, hinterlandModel } from '../src/hinterland-model.js';
import { townExtent, townWalls } from '../src/town-circuit.js';
import { startCampaign, scenarios } from '../tools/start-campaign.mjs';

test('no lane of a surveyed town runs over the open sea, and the town is drawn with all its walls', () => {
  let towns = 0;
  for (const id of scenarios) {
    const w = startCampaign(id, { seed: 240 }), model = hinterlandModel(w), place = w.geography?.placeId, [x0, y0, x1, y1] = townExtent(w.map, place);
    for (const { points } of townWalls(w.map, place)) for (const [x, y] of points) assert.ok(x >= x0 && x <= x1 + 1 && y >= y0 && y <= y1 + 1, `${id}: a wall at ${x}, ${y}`);
    if (!model.geo) continue; towns++;
    for (const e of model.estates) { const lane = estateLane(model, e); for (let i = 1; i < lane.length; i++) for (let k = 0; k <= 40; k++) { const p = lane[i].map((v, j) => lane[i - 1][j] + (v - lane[i - 1][j]) * k / 40); assert.ok(model.geo.onLand(...model.geo.unproject(...p)), `${id}: the lane of holding ${e.id} at ${p}`); } }
  }
  assert.ok(towns >= 10);
});
