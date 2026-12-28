// Face to face: every matter makes a scene, looking changes nothing, and what is done without a vote is answered for.
import test from 'node:test'; import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs'; import { openings } from './helpers/openings.mjs';
import { advance, command, loadWorld, saveWorld, stateHash, validateCommand } from '../src/sim.js';
import { SETS, beatsOf, bench, bystanders, sceneOf, setFor } from '../src/coram.js';
import { MATTERS } from '../src/polity/matters.js'; import { openCases } from '../src/polity/desk.js'; import { HOUSE, personOf, you, yourOffices } from '../src/polity/state.js'; import { tie } from '../src/polity/people.js';
import { boldIssue, unanswered } from '../src/polity/boldness.js'; import { ROUNDS, SEATS, count, free, panel, weighed } from '../src/polity/iudicium.js';

test('text falls into beats without losing a word', () => {
  for (const text of ['He has come before light. The boy is twelve.', '“You could have said it quietly,” says he, and goes. Nobody answers.', 'A gate. “I forbid it,” he says. “Go home.” They go.', 'One loaf in twelve has never come into this house']) assert.equal(beatsOf(text).map(b => b.text).join(' ').replace(/\s+/g, ' '), text);
  assert.ok(beatsOf('He waits. “Give me back the ox, or the price of the ox.” Nobody speaks.').some(b => b.voice)); assert.ok(beatsOf('The word “no” is one you know.').every(b => !b.voice));
  // The same in the marks of other languages, and no sentence ends at a short form.
  for (const [text, voices] of [['Il compte. « Rentrez chez vous ! » Ils partent. « Je l’interdis », dit-il.', 2], ['Er wartet. „Geh heim“, sagt er. „Und komm nicht wieder.“ Keiner spricht.', 2], ['Espera. «Devuélveme el buey.» Nadie habla.', 1], ['Fondée en 197 av. J.-C. par le consul. Elle tient.', 0]]) { const beats = beatsOf(text); assert.equal(beats.map(b => b.text).join(' '), text); assert.equal(beats.filter(b => b.voice).length, voices, text); }
  const long = `${'Un mot après l’autre, et la ligne est pleine. '.repeat(4)}Fondée en 197 av. J.-C. par le consul, elle tient encore debout.`; assert.ok(beatsOf(long).length > 1 && beatsOf(long).every(b => !/av\.$/.test(b.text)));
});
test('every place a matter names has a set', () => { for (const [kind, m] of Object.entries(MATTERS)) for (const s of m.steps ?? [m]) assert.ok(SETS.includes(setFor(s.place ?? m.place ?? '')), kind); assert.equal(setFor('Your door'), 'atrium'); assert.equal(setFor('The landing'), 'shore'); assert.equal(setFor('The council house'), 'curia'); assert.equal(setFor('The river gate'), 'shore'); });
test('every opening and its first season can be played as scenes, and looking changes nothing', () => {
  let scenes = 0; for (const w of openings()) for (let d = 0; d < 60; d += 10) { const before = stateHash(w); for (const c of openCases(w)) { const s = sceneOf(w, c); if (!s) continue; scenes++; assert.ok(SETS.includes(s.set) && s.beats.length && s.options.length && s.speaker.id !== you(w), c.kind); assert.doesNotMatch(JSON.stringify(s), /undefined|NaN|\[object/); bench(w, c.id); bystanders(w, c); } assert.equal(stateHash(w), before); advance(w, 10); }
  assert.ok(scenes > 60, `${scenes}`);
});
const bold = () => { const w = startCampaign('cosa-218', { era: 1, seed: 240 }); const purpose = ['water', 'feast', 'store', 'relief', 'streets'].find(p => !boldIssue(w, p)); return [w, purpose]; };
test('an officeholder may act on his own word; it is money nobody voted, and it is remembered', () => {
  const [w, purpose] = bold(); assert.ok(purpose && yourOffices(w).length); const before = w.constitution.decrees.length, r = command(w, { type: 'polity.overstep', purpose }); assert.ok(r.ok, r.message);
  if (unanswered(w).length) { assert.equal(w.constitution.decrees.length, before + 1); assert.deepEqual(w.constitution.decrees.at(-1).terms.purpose, purpose); } assert.ok(!validateCommand(w, { type: 'polity.overstep', purpose: 'water' }).ok, 'not again at once');
  assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w)); const none = startCampaign('colony', { seed: 240 }); assert.equal(boldIssue(none, 'water').code, 'NO_OFFICE');
});
test('it ends before judges, and what one says to them decides it', () => {
  const [w] = bold(); w.constitution.bold = [{ day: 0, purpose: 'water', budget: 260, decree: null, answered: false }]; for (const p of w.people) if (p.roles.includes('council') && p.household !== HOUSE) p.ties[HOUSE] = Math.min(0, tie(p, HOUSE));
  for (let i = 0; i < 320 && !w.desk.cases.some(c => c.kind === 'charge'); i++) advance(w); const c = w.desk.cases.find(c => c.kind === 'charge'); assert.ok(c, 'a charge'); assert.ok(personOf(w, c.data.accuser)); assert.ok(sceneOf(w, c).options.some(o => o.id === 'plead'));
  const all = []; for (const a of '012') for (const b of '012') for (const d of '012') all.push(a + b + d); const names = panel(w, c), strike = [...names].sort((a, b) => a.at - b.at).slice(0, 2).map(p => p.id), result = pleas => count(weighed(w, c, { strike, pleas }));
  assert.equal(weighed(w, c, { strike, pleas: '' }).length, Math.min(SEATS, names.length)); assert.ok(new Set(all.map(p => result(p).a)).size > 1, 'the choice matters'); assert.ok(ROUNDS.every(r => r.lines.length === 3));
  w.agenda = []; const best = all.sort((x, y) => result(y).a - result(x).a)[0], votes = result(best), before = w.constitution.convictions, r = command(w, { type: 'polity.trial', case: c.id, strike, pleas: best, patron: false }); assert.ok(r.ok, r.message); assert.equal(w.constitution.convictions - before, free(votes) ? 0 : 1); assert.equal(w.constitution.answers.at(-1).vote.for, votes.a); assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w));
});
