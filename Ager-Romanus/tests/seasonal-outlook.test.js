import test from 'node:test';
import assert from 'node:assert/strict';
import * as feedback from '../src/town-feedback.js';
import { createWorld, stateHash } from '../src/sim.js';

test('the harvest marker follows the next queued gathering, never an invented supply of public grain', () => {
  for (const opts of [{ rules: 'living' }, {}]) {
    const w = createWorld(240, opts), hash = stateHash(w);
    const next = w.queue.find(item => item.type === 'harvest');
    assert.equal(feedback.seasonalOutlook(w).grain, `Harvest ${next.day}d`);
    assert.equal(stateHash(w), hash);
    assert.deepEqual(feedback.seasonalOutlook({ ...w, options: { ...w.options, information: 'strict' } }), {});
  }
});

test('settlers need every migration condition, including farm reserves, at the next seasonal check', () => {
  const w = { day: 89, options: {}, queue: [], living: {}, population: 100, housing: 105,
    grain: 900, estates: [{ grain: 900 }], health: 60, cohorts: [{ food: 80 }, { food: 85 }], stats: { lastHarvest: 4000 } };
  const forecast = changes => feedback.seasonalOutlook({ ...w, ...changes }).population;
  assert.equal(forecast({}), 'Settlers in 1d');
  assert.equal(forecast({ day: 90 }), 'Settlers in 90d');
  assert.equal(forecast({ living: null }), undefined);
  assert.equal(forecast({ grain: 899 }), 'Need stores');
  assert.equal(forecast({ housing: 104 }), 'Need homes');
  assert.equal(forecast({ cohorts: [{ food: 95 }, { food: 79 }] }), 'Need food');
  assert.equal(forecast({ health: 59 }), 'Poor health');
  assert.equal(forecast({ stats: { lastHarvest: 3999 } }), 'Settlers wait');
  assert.match(feedback.seasonalOutlook({ ...w, stats: { lastHarvest: 0 } }).migration, /first harvest/);
});
