import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, command, exportReplay, playReplay, replayCivic, loadWorld, saveWorld, stateHash, validateWorld } from '../src/sim.js';
import { startCampaign, scenarios } from '../tools/start-campaign.mjs';
import { openingsFor } from '../src/campaign-years.js';
import { OPENINGS, open } from '../tools/check-position.mjs';
import { LESSONS } from '../src/lessons.js';
import { inquestView } from '../src/polity/inquest.js';
import { hearingView } from '../src/polity/hearing.js';
import { personOf, you } from '../src/polity/state.js';
import { freeParts } from '../src/polity/desk.js';

const read = (file, index) => ({ type: 'polity.inquest', file, act: 'read', index });
const judge = (file, index, amount) => ({ type: 'polity.inquest', file, act: 'judge', index, amount });
const standing = w => personOf(w, you(w)).standing;
function submit(w, order) {
  const before = freeParts(w), result = command(w, order);
  assert.ok(result.ok, result.message);
  assert.equal(freeParts(w), before - 1);
  assert.equal(result.day, undefined);
}

test('every governed start can inspect its own consignments while standalone and lessons keep practice mode', () => {
  const settings = new Set(), lots = new Set();
  for (const { scenario, era, year, charter } of openingsFor(scenarios)) {
    const w = startCampaign(scenario, { seed: 240, era, ...(charter ? { charter, year } : {}) });
    const h = inquestView(w);
    assert.ok(h.context && !h.reason);
    settings.add(h.context);
    lots.add(h.file.cause + '/' + h.file.size);
    assert.equal(h.round, 0);
    assert.equal(h.total, 0);
    submit(w, read(0, 0));
    assert.deepEqual(inquestView(w).clues, new Set([0]));
    assert.equal(inquestView(w).file.capacity, h.file.capacity);
  }
  assert.ok(settings.size >= 4 && lots.size >= 8);
  assert.equal(inquestView(startCampaign('cosa-218', { era: 1, seed: LESSONS[0].seed })), null);
  assert.equal(inquestView(startCampaign('tarraco-218', { constitution: false })), null);
});

test('each examination and verdict uses the common day, survives reload and earns standing only once', () => {
  let w = startCampaign('tarraco-218', { seed: 240 });
  const causes = new Set();
  for (let i = 0; i < 4; i++) {
    if (i) advance(w, 1);
    const { file } = inquestView(w, i);
    causes.add(file.cause);
    const before = standing(w), chest = w.treasury, grain = w.grain;
    submit(w, read(i, 2));
    w = loadWorld(saveWorld(w));
    assert.equal(inquestView(w).round, i);
    assert.deepEqual(inquestView(w).clues, new Set([2]));
    const verdict = judge(i, file.cause, 16 * file.size);
    submit(w, verdict);
    assert.equal(standing(w), Math.min(100, before + 3));
    assert.equal(w.treasury, chest);
    assert.equal(w.grain, grain);
    assert.equal(inquestView(w).total, 3 * (i + 1));
    assert.equal(command(w, verdict).ok, false);
    assert.equal(command(w, read(i, 3)).ok, false);
  }
  assert.equal(causes.size, 4);
  const end = inquestView(loadWorld(saveWorld(w)));
  assert.equal(end.total, 12);
  assert.equal(end.next, 4);
  assert.equal(inquestView(w, 0).score, 3);
  assert.equal(validateWorld(w), true);
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
  assert.equal(stateHash(replayCivic(exportReplay(w), null)), stateHash(w));
});

test('no future bookings, forged amounts, repeated evidence, skipped files or absences', () => {
  const w = open(OPENINGS.find(o => o.id === 'agyrium-73'), 240), { file } = inquestView(w);
  const wrong = judge(0, (file.cause + 1) % 4, file.size * 16);
  const before = stateHash(w);
  for (const cmd of [wrong, read(1, 0), read(0, -1), read(0, 4), { ...read(0, 0), bonus: 9 }])
    assert.equal(command(w, cmd).ok, false);
  assert.equal(stateHash(w), before);
  w.peers.visit = {};
  assert.equal(command(w, read(0, 1)).code, 'NOT_PRESENT');
  w.peers.visit = null;
  submit(w, hearingView(w).choices[0].command);
  submit(w, read(0, 1));
  assert.equal(command(w, read(0, 1)).ok, false);
  assert.equal(command(w, { ...wrong, amount: 31 }).ok, false);
  submit(w, read(0, 2));
  submit(w, read(0, 3));
  assert.equal(command(w, wrong).code, 'NO_TIME');
  assert.match(inquestView(w).reason, /tomorrow/);
  assert.ok(w.agenda.every(a => a.day === w.day));
  advance(w, 1);
  const start = standing(w);
  submit(w, wrong);
  assert.equal(inquestView(w).score, 0);
  assert.equal(standing(w), start - 2);
  assert.equal(hearingView(w).stage, 'inquiry');
});
