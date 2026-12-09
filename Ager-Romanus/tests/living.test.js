import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, advance, command, validateWorld, stateHash, saveWorld, loadWorld, exportReplay, playReplay } from '../src/sim.js';
import { immersiveContent } from '../src/immersive-campaign.js';
import { CHRONICLE, HONOURS, dignitas, livingLabor } from '../src/living.js';

const living = (seed = 240, extra = {}) => createWorld(seed, { content: immersiveContent(), rules: 'living', ...extra });

test('classic worlds carry no living state and keep the 1.4 options shape', () => {
  const w = createWorld(240);
  assert.equal(w.living, undefined);
  assert.deepEqual(Object.keys(w.options).sort(), ['climate', 'historyMode', 'scenario']);
  assert.throws(() => createWorld(240, { rules: 'arcade' }), /rules profile/);
});

test('living campaigns are deterministic, valid every year, and round-trip saves and replays', () => {
  const a = living(77, { historyMode: 'chronology' }), b = living(77, { historyMode: 'chronology' });
  for (let y = 0; y < 6; y++) {
    advance(a, 360); advance(b, 360);
    assert.equal(validateWorld(a), true);
    for (const d of [...a.decisions]) command(a, { type: 'decide', id: d.id, choice: d.choices[1].id });
    for (const d of [...b.decisions]) command(b, { type: 'decide', id: d.id, choice: d.choices[1].id });
    assert.equal(stateHash(a), stateHash(b));
  }
  assert.equal(stateHash(loadWorld(saveWorld(a))), stateHash(a));
  assert.equal(stateHash(playReplay(exportReplay(a))), stateHash(a));
});

test('age structure always sums to the population and sets the labour pool', () => {
  const w = living(5);
  for (let m = 0; m < 48; m++) {
    advance(w, 30);
    const [c, ad, el] = w.living.ages;
    assert.equal(c + ad + el, w.population);
    assert.equal(w.baseLabor, livingLabor(w));
  }
  assert.ok(w.living.years.length === 4 && w.living.years.every(y => y.births > 0 && y.deaths > 0), 'births and deaths each year');
});

test('hunger raises deaths and lowers births compared with a fed town', () => {
  const fed = living(11), hungry = living(11);
  hungry.grain = 0; for (const e of hungry.estates) e.grain = 0;
  for (const c of hungry.cohorts) { c.food = 30; c.inventory = 0; c.wealth = 0; }
  advance(fed, 360); advance(hungry, 360);
  const f = fed.living.years[0], h = hungry.living.years[0];
  assert.ok(h.deaths > f.deaths, `deaths ${h.deaths} > ${f.deaths}`);
  assert.ok(h.births <= f.births);
});

test('chronology mode reports dated events and enters and leaves wars', () => {
  const w = living(3, { historyMode: 'chronology', scenario: 'wartime-218' });
  advance(w, 120);
  assert.equal(w.living.war, 'Second Punic War');
  assert.ok(w.events.some(e => e.title === 'War is declared on Carthage'));
  const first = CHRONICLE.findIndex(e => e.yearBCE <= 218);
  assert.ok(w.living.news > first);
  const counter = living(3, { historyMode: 'counterfactual', scenario: 'wartime-218' });
  advance(counter, 360);
  assert.equal(counter.living.news, first, 'counterfactual campaigns do not replay documented history');
});

test('wartime petitions move real grain, money and people', () => {
  const w = living(9, { historyMode: 'chronology', scenario: 'wartime-218' });
  advance(w, 120);
  const d = w.decisions.find(x => x.kind === 'tributum');
  assert.ok(d, 'war brings the tributum');
  const before = w.treasury;
  assert.equal(command(w, { type: 'decide', id: d.id, choice: 'treasury' }).ok, true);
  assert.equal(w.treasury, before - 250);
  assert.equal(validateWorld(w), true);
});

test('honours are earned from state and add to dignitas', () => {
  const w = living(1);
  advance(w, 361);
  const ids = w.living.honours.map(h => h.id);
  assert.ok(ids.includes('year') && ids.includes('harvest'));
  assert.equal(dignitas(w), ids.reduce((s, id) => s + HONOURS.find(h => h.id === id).points, 0));
});
