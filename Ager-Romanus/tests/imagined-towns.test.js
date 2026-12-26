// The seven kinds of imagined town: each opens in its own year under the record of its model, none claims to be attested,
// and each has the citizens, the neighbours, the names and the road to Rome of the part of the world it lies in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, createWorld, loadWorld, saveWorld, stateHash, validateCommand } from '../src/sim.js';
import { CHARTERS, yearsOf } from '../src/founding.js';
import { evidence } from '../src/polity/check.js';
import { recordOf } from '../src/polity/state.js';
import { daysToRome } from '../src/neighbourhood.js';

const imagined = (charter, year, seed = 31) => startCampaign('generated-colony', { charter, year, seed }), KINDS = Object.keys(CHARTERS);
const STATUS = { citizen: 'roman-colony', latin: 'latin-colony', guard: 'roman-colony', mature: 'roman-colony', caesarian: 'roman-colony', post: 'command-post', greek: 'provincial-city' };

test('every kind opens in each of its years, under the record of its kind', () => {
  assert.deepEqual(KINDS.toSorted(), Object.keys(STATUS).toSorted());
  for (const charter of KINDS) for (const year of yearsOf(charter)) {
    const w = imagined(charter, year), rec = recordOf(w);
    assert.equal(w.startYearBCE, year); assert.equal(rec.status, STATUS[charter]); assert.equal(rec.phases[w.constitution.phase] !== undefined, true);
    assert.equal(w.constitution.phase === 'founding', CHARTERS[charter].founds, `${charter}: only a colony that is being founded has commissioners`);
    assert.equal(w.governance.institution, CHARTERS[charter].profile);
  }
});

test('nothing about an imagined town is called attested', () => {
  for (const charter of KINDS) assert.ok([...evidence(recordOf(imagined(charter)))].every(([, e]) => e.label !== 'attested'), charter);
});

test('a town that stands already has nothing to survey, and no town begins in another year', () => {
  const base = imagined('mature'), make = founding => createWorld(3, { ...base.options, content: base.content, founding });
  for (const bad of [{ rite: 'cardinal' }, { auspices: 'wait' }, { year: 194 }]) assert.throws(() => make({ charter: 'mature', rite: 'terrain', auspices: 'proceed', ...bad }), /Unknown founding/);
  assert.equal(make({ charter: 'mature', rite: 'terrain', auspices: 'proceed', year: 125 }).startYearBCE, 125);
});

test('the Greek city has Greek citizens and neighbours, and keeps clear of Roman institutions', () => {
  const w = imagined('greek');
  assert.ok(w.people.filter(p => p.citizenship === 'local' && !p.roles.includes('roman')).length > 10);
  assert.ok([...w.society.actors, ...w.settlement.realm.houses].every(x => !/us\b/.test(x.name)), 'nobody here bears a Roman name');
  assert.deepEqual(w.neighbors.map(n => n.name), CHARTERS.greek.neighbours);
  assert.ok(w.map.tiles.some(t => t.building?.type === 'theatre'));
  const plot = w.map.tiles.find(t => !t.building && !t.road && t.terrain === 'grass');
  assert.equal(validateCommand(w, { type: 'build', building: 'comitium', tile: plot.id }).ok, false);
});

test('Spain is as far from Rome as it was, and Italy is near', () => {
  assert.ok(daysToRome(imagined('post'), 90) >= 6 && daysToRome(imagined('post'), 270) >= 20, 'by sea in summer, by the coast road in winter');
  assert.ok(daysToRome(imagined('latin'), 90) <= 5);
});

test('every kind can be played for a year, saved and read again', () => {
  for (const charter of KINDS) { const w = imagined(charter); advance(w, 370); assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w), charter); }
});
