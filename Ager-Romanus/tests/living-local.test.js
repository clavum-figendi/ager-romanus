import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, advance, command, validateWorld, stateHash, saveWorld, loadWorld, exportReplay, playReplay } from '../src/sim.js';
import { bundledContent } from '../src/bundled-content.js';
import { frontierContent } from '../src/frontier-cities.js';
import { LOCAL_CHRONICLE, localChronicle, deedsFor, deedProgress, dignitas } from '../src/living.js';
import { chronicleClaim } from '../src/chronicle-evidence.js';

const content = frontierContent(bundledContent());
const base = { content, rules: 'living', contractRevision: 'contracts-v1', evidenceProfile: 'mediterranean-v1' };
const make = (scenario, extra = {}) => createWorld(240, { ...base, scenario, chronicleRevision: 'local-v1', historyMode: 'chronology', ...extra });

test('local chronicle is opt-in and requires Living rules with Contracts v1', () => {
  const plain = createWorld(240, { ...base, scenario: 'cosa-218' });
  assert.equal(plain.living.local, undefined);
  assert.equal(Object.hasOwn(plain.options, 'chronicleRevision'), false);
  assert.throws(() => createWorld(240, { content, scenario: 'cosa-218', chronicleRevision: 'local-v1' }), /Living rules and Contracts v1/);
  assert.throws(() => createWorld(240, { ...base, scenario: 'cosa-218', chronicleRevision: 'local-v2' }), /Living rules and Contracts v1/);
});

test('every local event is sorted per town and backed by an evidence claim', () => {
  for (const e of LOCAL_CHRONICLE) assert.ok(chronicleClaim(e).citations.length === 1, e.id);
  for (const scenario of ['cosa-218', 'fregellae-209', 'colony', 'sicily-agyrium']) {
    const list = localChronicle({ options: { scenario } });
    assert.ok(list.length > 0, scenario);
    for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].yearBCE * 360 - list[i - 1].at >= list[i].yearBCE * 360 - list[i].at, `${scenario} order at ${list[i].id}`);
  }
});

test('Cosa hears of the captured supply ships in 217 BCE and stays valid through saves and replays', () => {
  const w = make('cosa-218');
  advance(w, 470);
  assert.ok(w.events.some(e => e.title === 'Supply ships taken off Cosa'));
  assert.equal(validateWorld(w), true);
  assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w));
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
});

test('Agyrium meets Verres and the governor’s grain purchase moves real grain and coin', () => {
  const w = make('sicily-agyrium');
  advance(w, 60);
  assert.ok(w.events.some(e => e.title === 'C. Verres governs Sicily'));
  const d = w.decisions.find(x => x.kind === 'frumentum');
  assert.ok(d, 'frumentum petition offered');
  const grain = w.grain, coin = w.treasury;
  assert.equal(command(w, { type: 'decide', id: d.id, choice: 'deliver' }).ok, true);
  assert.equal(w.grain, grain - 250);
  assert.equal(w.treasury, coin + 150);
  assert.equal(validateWorld(w), true);
});

test('counterfactual campaigns skip the local chronicle', () => {
  const w = make('fregellae-209', { historyMode: 'counterfactual' });
  const start = w.living.local;
  advance(w, 720);
  assert.equal(w.living.local, start);
});

test('town deeds score only with the local chronicle and only for their town', () => {
  const w = make('fregellae-209');
  assert.deepEqual(deedsFor(w).map(d => d.id), ['freg-sextilius', 'freg-granary', 'freg-magnet']);
  assert.equal(deedProgress(w, 'freg-granary'), Math.floor(w.grain * 100 / 8000));
  advance(w, 29); assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w));
  const before = dignitas(w); w.grain = 9000; advance(w, 1);
  assert.ok(w.living.honours.some(h => h.id === 'freg-granary'));
  assert.equal(dignitas(w) - before >= 3, true);
  const plain = createWorld(240, { content, rules: 'living', contractRevision: 'contracts-v1', scenario: 'fregellae-209' });
  assert.deepEqual(deedsFor(plain), []);
  plain.living.honours.push({ id: 'freg-granary', day: 0 });
  assert.throws(() => validateWorld(plain), /living honours/);
});
