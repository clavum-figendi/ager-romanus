// What is at stake: rivals who go round, neglect that somebody pays for, a year that is reckoned up, and a player who is
// helped by nothing but what he does. The full table is `node tools/measure-stakes.mjs`; this holds its short version.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, loadWorld, saveWorld } from '../src/sim.js';
import { HOUSE, personOf, you } from '../src/polity/state.js';
import { debtsOf, owe, standBy, tie } from '../src/polity/people.js';
import { closeYear, deed, fades, suffers, thanked } from '../src/polity/absence.js';
import { appeal, runners, units } from '../src/polity/government.js';
import { entry, index } from '../src/polity/entries.js';

const cosa = seed => startCampaign('cosa-218', { seed, era: 1 }), OFFICE = 'chief-magistrate';
/** A year in which nobody of your house does anything. */
const idle = seed => { const w = cosa(seed); advance(w, 300); const words = Object.values(w.constitution.agreements); advance(w, 65); return { w, words }; };
const years = [1, 2, 3].map(idle);

test('those who stand go round the forum, and whoever does nothing has nobody’s word', () => {
  for (const { w, words } of years) {
    assert.ok(words.length >= 3, `${words.length} words given`); assert.ok(!words.some(id => personOf(w, id)?.household === HOUSE), 'nobody gives his word to somebody he has not met');
  }
});
test('the year is reckoned up: three things, with their reasons', () => {
  for (const { w } of years) { const { three } = w.constitution.closed; assert.ok(three.length >= 1 && three.length <= 3); assert.ok(three.some(d => !d.good), 'a year of doing nothing has a cost'); for (const d of three) assert.match(d.text, /[.!?”]$/); }
  const w = cosa(4); for (let i = 0; i < 5; i++) deed(w, `Bad ${i}.`, false, 20 + i); deed(w, 'Good.', true, 3); closeYear(w);
  assert.equal(w.constitution.closed.three.length, 3); assert.ok(w.constitution.closed.three.some(d => d.good), 'what went well is named too'); assert.equal(w.constitution.deeds.length, 0);
});
test('the player has no advantage that others do not have', () => {
  const w = cosa(5), other = runners(w, OFFICE).find(p => p.household !== HOUSE), brother = { ...structuredClone(other), household: HOUSE }, none = new Set(); assert.ok(other);
  const score = c => units(w).map(u => appeal(w, u, c, OFFICE, [], none, true)), mates = [other.household, HOUSE]; w.people = w.people.filter(p => !mates.includes(p.household)); const was = score(other); for (const p of w.people) p.ties[HOUSE] = p.ties[other.household] ?? 0; assert.deepEqual(score(brother), was);
});
test('neglect makes a man forgotten, and somebody pays for it', () => {
  const p = { standing: 60 }; for (let i = 0; i < 90; i++) fades(p, 2); assert.equal(p.standing, 25); p.standing = 12; fades(p, 5); assert.equal(p.standing, 12);
  const w = cosa(6), man = w.people.find(p => p.roles.includes('council') && p.household !== HOUSE), was = tie(man, HOUSE); suffers(w, 'justice', 'A fence', man.id); assert.ok(tie(man, HOUSE) < was);
  const name = man.standing; thanked(w, man.id, 'A drain'); assert.equal(man.standing, name + 2); assert.equal(w.constitution.deeds.filter(d => !d.good).length, 2);
});
test('a promise is asked for before it can be broken', () => {
  const w = cosa(7), man = w.people.find(p => p.roles.includes('council') && p.household !== HOUSE), me = you(w), debt = () => { owe(w, me, man.id, 'support', { due: w.day + 90 }); return tie(man, HOUSE); };
  let was = debt(); assert.equal(standBy(w, man.id, me, 1), 'kept'); assert.ok(tie(man, HOUSE) > was); assert.equal(standBy(w, man.id, me, 1), null, 'once');
  was = debt(); assert.equal(standBy(w, man.id, me, 0), 'broken'); assert.ok(tie(man, HOUSE) < was); assert.equal(debtsOf(w, man.id).filter(o => o.debtor === me).length, 0);
});
test('the new things explain themselves, and a year of them can be saved', () => {
  const { w } = years[0], refs = index(w).flatMap(([, list]) => list); for (const id of ['answer', 'visit', 'raid', 'rivals', 'absence', 'payer']) { assert.ok(refs.includes(`thing:${id}`)); assert.ok(entry(w, `thing:${id}`).what); }
  assert.equal(saveWorld(loadWorld(saveWorld(w))), saveWorld(w));
});
