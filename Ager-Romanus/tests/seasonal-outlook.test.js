import test from 'node:test';
import assert from 'node:assert/strict';
import * as feedback from '../src/town-feedback.js';
import { createWorld, stateHash } from '../src/sim.js';

test('the harvest marker follows the next queued gathering, never an invented supply of public grain', () => {
  for (const opts of [{ rules: 'living' }, {}]) {
    const w = createWorld(240, opts), hash = stateHash(w);
    const next = w.queue.find(item => item.type === 'harvest');
    assert.equal(feedback.seasonalOutlook(w).grain, `Next harvest in ${next.day} days`);
    assert.equal(stateHash(w), hash);
    assert.deepEqual(feedback.seasonalOutlook({ ...w, options: { ...w.options, information: 'strict' } }), {});
  }
});

test('settlers need every migration condition, including farm reserves, at the next seasonal check', () => {
  const w = { day: 89, options: {}, queue: [], living: {}, population: 100, housing: 105,
    grain: 900, estates: [{ grain: 900 }], health: 60, cohorts: [{ food: 80 }, { food: 85 }], stats: { lastHarvest: 4000 } };
  const forecast = changes => feedback.seasonalOutlook({ ...w, ...changes }).population;
  assert.match(forecast({}), /^Migration in 1 day if conditions allow · Conditions favour new settlers/);
  assert.match(forecast({ day: 90 }), /^Migration in 90 days /);
  assert.equal(forecast({ living: null }), undefined);
  assert.match(forecast({ grain: 899 }), /half a year of grain/);
  assert.match(forecast({ housing: 104 }), /Fewer than five places free/);
  assert.match(forecast({ cohorts: [{ food: 95 }, { food: 79 }] }), /food access below 80%/);
  assert.match(forecast({ health: 59 }), /Health below 60/);
  assert.match(forecast({ stats: { lastHarvest: 3999 } }), /Last harvest below /);
  assert.match(forecast({ stats: { lastHarvest: 0 } }), /first harvest/);
});
