// The figures of the speed brief that hold on any machine. Times are measured by `npm run measure`, when nothing else runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCampaign } from '../tools/start-campaign.mjs';
import { KEPT, grown, measureSizes } from '../tools/measure-speed.mjs';
import { advance, stateHash } from '../src/sim.js';
import { JOBS } from '../src/background.js';
import { rehearse } from '../src/combat.js';
import { raidStage } from '../src/polity/raids.js';

test('the page, its script, a snapshot and the ground texture have not grown by more than a quarter', async () => {
  const kept = JSON.parse(await readFile(KEPT, 'utf8')), now = await measureSizes(); assert.deepEqual(grown(now, Object.fromEntries(Object.keys(now).map(k => [k, kept[k]]))), []);
  assert.ok(now.script < 7e6, 'the script is under 7 MB'); assert.equal(now.groundSide, 2048);
});
test('a raid fought beforehand gives the same day, and one that no longer fits is fought again', () => {
  const w = startCampaign('cosa-218', { seed: 240, era: 1 }); while (!raidStage(w).endsWith('here')) advance(w, 1);
  const plain = structuredClone(w), quick = structuredClone(w), other = structuredClone(w), alone = structuredClone(w), result = JOBS.rehearse(structuredClone(w)); assert.ok(result?.outcome);
  rehearse(null); advance(plain, 1); rehearse(structuredClone(result)); advance(quick, 1); assert.equal(stateHash(quick), stateHash(plain));
  for (const x of [other, alone]) x.settlement.world.threats[0].strength += 7;
  rehearse(null); advance(alone, 1); rehearse(structuredClone(result)); advance(other, 1); assert.equal(stateHash(other), stateHash(alone));
});
