import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, stateHash } from '../src/sim.js';
import { trialWorld } from '../src/trial-world.js';

test('a provisional campaign shares only its frozen catalogue and follows the same clock', () => {
  const live = startCampaign('cosa-218', { seed: 240, era: 1 });
  const before = stateHash(live), trial = trialWorld(live), reference = structuredClone(live);
  assert.equal(trial.content, live.content);
  assert.deepEqual(trial, reference);
  advance(trial, 31);
  advance(reference, 31);
  assert.equal(stateHash(trial), stateHash(reference));
  trial.map.tiles[0].terrain = 'water';
  trial.logistics.stores[0].goods.stone++;
  trial.journal.push({});
  assert.equal(stateHash(live), before);
  assert.equal(live.journal.length, 0);
});

test('a trial of a detached town also detaches mutable content', () => {
  const live = { content: { buildings: { road: { cost: 10 } } } };
  trialWorld(live).content.buildings.road.cost++;
  assert.equal(live.content.buildings.road.cost, 10);
});
