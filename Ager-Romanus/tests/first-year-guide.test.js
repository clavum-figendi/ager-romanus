import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, command, advance, stateHash } from '../src/sim.js';
import { guideSteps } from '../src/view.js';
import { lessonContent, missingLane } from '../src/lessons.js';
import { goalsCard, goalsPanel, readProgress } from '../src/lessons-ui.js';
import { bundledContent } from '../src/bundled-content.js';
import { planRoad, commissionRoad } from '../src/construction-planner.js';

const town = () => createWorld(240, { scenario: 'lesson-1', content: lessonContent(bundledContent()) });
const at = (x, y) => y * 28 + x;

test('guide explains unfinished works, recognises planned roads only after completion and tracks actual orders', () => {
  const w = town(), tile = at(14, 14);
  assert.ok(command(w, { type: 'build', building: 'well', tile }).ok);
  const well = guideSteps(w)[0];
  assert.equal(well.done, false);
  assert.match(well.text, /% complete/);
  assert.equal(well.tile, tile);
  const plan = planRoad(w, at(13,17), at(13,20), 'road');
  assert.ok(commissionRoad(w, plan, {}).ok);
  assert.equal(guideSteps(w)[1].done, false);
  assert.match(guideSteps(w)[1].text, /under construction/);
  advance(w, 30);
  assert.ok(guideSteps(w)[0].done);
  assert.ok(guideSteps(w)[1].done);
  assert.match(guideSteps(w)[3].text, /Distribute/);
  assert.ok(command(w, { type: 'release', quantity: 50 }).ok);
  assert.ok(guideSteps(w)[3].done);
});

test('lesson shows only unresolved addresses, explains isolated streets, and removes links when connected', () => {
  const w = town(), ui = { seen: new Set() }, progress = readProgress();
  const panel = () => goalsPanel(w, ui, progress);
  const links = () => Array.from(panel().matchAll(/data-tile="(\d+)"/g), m => Number(m[1]));
  const hash = stateHash(w);
  assert.deepEqual(links(), missingLane(w));
  assert.match(goalsCard(w, ui, progress), /data-tile="513"/);
  assert.equal(stateHash(w), hash);
  w.map.tiles[at(9,17)].road = true;
  assert.match(panel(), /isolated street/);
  for (let x = 9; x <= 16; ++x) w.map.tiles[at(x,17)].road = true;
  assert.deepEqual(links(), missingLane(w));
  assert.equal(links().length, 2);
  for (let y = 18; y <= 20; ++y) w.map.tiles[at(13,y)].road = true;
  assert.deepEqual(links(), []);
  assert.doesNotMatch(panel(), /isolated street/);
});
