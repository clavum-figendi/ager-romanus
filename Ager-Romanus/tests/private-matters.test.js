import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, command, exportReplay, loadWorld, playReplay, saveWorld, stateHash, validateWorld } from '../src/sim.js';
import { startCampaign } from '../tools/start-campaign.mjs';
import { LESSONS } from '../src/lessons.js';
import { PRIVATE_MATTERS, sceneAfter } from '../src/polity/private-matters.js';
import { playedAs } from '../src/polity/played-as.js';
import { freeParts, isYours, openCases, view } from '../src/polity/desk.js';
import { hearingList } from '../src/polity/local-testimony.js';
import { hearingView } from '../src/polity/hearing.js';
import { sealPhase, sealView } from '../src/polity/seal.js';
import { inquestView, nextSale } from '../src/polity/inquest.js';
import { rulings } from '../src/grain-case.js';
import { HOUSE, personOf, purse } from '../src/polity/state.js';
import { tie } from '../src/polity/people.js';
import { sceneOf } from '../src/coram.js';
import { onTheMap } from '../src/world-matters.js';
import { traces } from '../src/traces.js';

const isPrivate = c => Object.hasOwn(PRIVATE_MATTERS, c.kind);
const reply = (w, c, option) => { const order = { type: 'polity.case', case: c.id, way: 'decide', option, person: '' }, r = command(w, order); assert.equal(r.ok, true, r.message); return order; };
/** Lets days pass until one of a kind stands at the door. */
function until(w, kind, within = 700) { for (let d = 0; d < within; d++) { const c = openCases(w).find(c => c.kind === kind); if (c) return c; clear(w); advance(w, 1); } assert.fail(`${kind} within ${within} days`); }
/** Answers everybody who waits, those with business of their own with a no. */
const clear = w => { for (const c of openCases(w).filter(c => isYours(w, c))) { const o = isPrivate(c) ? view(w, c).options.at(-1) : view(w, c).options.find(o => !o.present); if (o) command(w, { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' }); } };

test('in every campaign people bring their own business to the door, spread over the year and never two at once', () => {
  for (const scenario of ['cosa-218', 'narbo-118', 'buthrotum-43', 'sicily-agyrium']) {
    const w = startCampaign(scenario, { seed: 240 }), came = [];
    for (let d = 0; d < 720; d++) {
      const here = openCases(w).filter(isPrivate); assert.ok(here.length <= 1, `${scenario}, day ${w.day}`);
      for (const c of here) { assert.ok(isYours(w, c)); if (c.opened === w.day) { came.push({ day: w.day, kind: c.kind, ...c.data }); assert.ok(sceneOf(w, c), 'it can be heard face to face'); assert.ok(onTheMap(w).some(m => m.id === c.id)); } }
      clear(w); advance(w, 1);
    }
    assert.deepEqual(new Set(came.map(c => c.kind)), new Set(Object.keys(PRIVATE_MATTERS)), scenario);
    assert.ok(came.length >= 12 && came.length <= 26, `${scenario}: ${came.length} in two years`);
    // Nobody knocks in the first days. The first dispute belongs to the opening, and comes in its first season.
    assert.ok(came[0].day >= 5 && came[0].day <= 24, `${scenario}: ${came[0].day}`);
    assert.equal(came.find(c => c.kind === 'two-stories').story, hearingList(w)[0]); assert.ok(came.find(c => c.kind === 'two-stories').day < 120, scenario);
    for (const [i, c] of came.entries()) if (i) assert.ok(c.day - came[i - 1].day >= 18, scenario);
    const stories = came.filter(c => c.kind === 'two-stories'); assert.equal(new Set(stories.map(c => c.story)).size, stories.length, 'nobody comes twice within two years');
    // Each after the first in its own season: no lamb is born at midsummer, no cistern falls in the winter rains, no coaster sails in January.
    const day = c => c.day % 360; for (const c of stories.slice(1)) { if (c.story === 'flock') assert.ok(day(c) < 45 || day(c) >= 215); if (c.story === 'water') assert.ok(day(c) >= 85 && day(c) < 215); if (c.story === 'cargo') assert.ok(day(c) < 265); if (c.story === 'tiles') assert.ok(day(c) >= 35 && day(c) < 245); }
    validateWorld(w); assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w)); assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
  }
  // Two seeds do not bring the same people on the same days.
  const days = seed => { const w = startCampaign('cosa-218', { seed }), out = []; for (let d = 0; d < 240; d++) { for (const c of openCases(w).filter(isPrivate)) if (c.opened === w.day) out.push(`${w.day}/${c.kind}`); advance(w, 1); } return out.join(); };
  assert.notEqual(days(7), days(240));
  const lesson = startCampaign('cosa-218', { era: 1, seed: LESSONS[0].seed }); for (let d = 0; d < 40; d++) { assert.ok(!openCases(lesson).some(isPrivate), 'a prepared morning has its own business'); advance(lesson, 1); }
});

test('a dispute is heard from the first answer on, and whoever is sent away remembers it', () => {
  const w = startCampaign('cosa-218', { seed: 240 }), c = until(w, 'two-stories'), sent = structuredClone(w), { man, other } = c.data;
  const order = reply(w, c, 'second'); assert.equal(sceneAfter(w, order), 'private-hearing');
  assert.equal(hearingView(w).stage, 'inquiry'); assert.equal(hearingView(w).clues[0].label, personOf(w, other).name);
  assert.ok(!traces(w).some(t => t.id === c.id), 'the beginning of a hearing is no matter settled');
  for (const act of ['enough', 'left']) assert.equal(command(w, hearingView(w).choices.find(x => x.id === act).command).ok, true);
  advance(w, 12); assert.equal(command(w, hearingView(w).choices.find(x => x.id === 'release').command).ok, true);
  assert.ok(traces(w).some(t => t.title === hearingView(w).title), 'the judgement itself is remembered');
  const before = [man, other].map(id => tie(personOf(sent, id), HOUSE)), no = reply(sent, sent.desk.cases.find(x => x.id === c.id), 'away');
  assert.equal(sceneAfter(sent, no), null); assert.equal(hearingView(sent), null);
  for (const other of [{ type: 'polity.inspect', district: 0 }, { type: 'polity.case', case: 'case-999', way: 'decide', option: 'first', person: '' }, { type: 'polity.case', case: c.id, way: 'go', option: '', person: '' }]) assert.equal(sceneAfter(w, other), null, 'every other order leads nowhere');
  assert.deepEqual([man, other].map(id => tie(personOf(sent, id), HOUSE)), before.map(n => n - 3));
});

test('to look at the goods or for the sack takes no part of the day, and no at the door is no at the market', () => {
  const w = startCampaign('cosa-218', { seed: 240 }), lot = until(w, 'sealed-lot'), refused = structuredClone(w);
  assert.equal(lot.due, sealPhase(w).due); assert.equal(view(w, lot).title, sealView(w).title); assert.ok(!onTheMap(w).some(m => m.id === 'under-seal'), 'he is not in two places');
  const parts = freeParts(w); assert.equal(sceneAfter(w, reply(w, lot, 'look')), 'under-seal'); assert.equal(freeParts(w), parts); assert.equal(sealPhase(w).phase, 'offer'); assert.ok(onTheMap(w).some(m => m.id === 'under-seal'));
  const money = purse(refused).wealth; assert.equal(sceneAfter(refused, reply(refused, refused.desk.cases.find(c => c.id === lot.id), 'no')), null); assert.equal(sealPhase(refused).phase, 'settled'); assert.equal(purse(refused).wealth, money);
  const sack = until(w, 'missing-sack'), free = freeParts(w), page = inquestView(w); assert.equal(sack.data.file, page.next); assert.equal(sack.data.man, page.parties.seller);
  assert.equal(sceneAfter(w, reply(w, sack, 'look')), 'inquest'); assert.equal(freeParts(w), free); validateWorld(w);
});

test('whoever goes to a bargain or into a sale by himself has answered those at the door', () => {
  const w = startCampaign('cosa-218', { seed: 240 }), lot = until(w, 'sealed-lot'), stateOf = c => w.desk.cases.find(x => x.id === c.id).state;
  assert.equal(command(w, { type: 'polity.seal', id: lot.data.lot, act: 'pass' }).ok, true); assert.equal(stateOf(lot), 'settled'); assert.ok(!traces(w).some(t => t.id === lot.id));
  const sack = until(w, 'missing-sack'); assert.equal(command(w, { type: 'polity.inquest', file: sack.data.file, act: 'read', index: 1 }).ok, true); assert.equal(stateOf(sack), 'settled');
  assert.equal(nextSale(w), null, 'nobody comes about what is in hand'); const { file: { cause, size } } = inquestView(w); advance(w, 1);
  assert.equal(command(w, { type: 'polity.inquest', file: sack.data.file, act: 'judge', index: cause, amount: size * 16, ruling: Object.keys(rulings[cause])[0] }).ok, true); assert.equal(nextSale(w).file, sack.data.file + 1);
  validateWorld(w); assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
});

test('they want you: nobody who looks after your house answers for you, and whoever waits in vain goes away', () => {
  const w = startCampaign('cosa-218', { seed: 240 }), steward = w.people.find(p => p.household === HOUSE && p.roles.includes('steward'));
  assert.equal(command(w, { type: 'polity.mandate', to: steward.id, scope: 'house', ceiling: 100, reserve: 0, report: 'after' }).ok, true);
  const c = until(w, 'two-stories'); advance(w, c.due - w.day - 1); assert.equal(openCases(w).some(x => x.id === c.id), true, 'it still waits for you'); advance(w, 2);
  const over = w.desk.cases.find(x => x.id === c.id); assert.equal(over.state, 'settled'); assert.equal(over.outcome.option, ''); assert.equal(hearingView(w), null);
});

test('the journal of an earlier release, which knew nothing of them, is played on without them', () => {
  const w = startCampaign('cosa-218', { seed: 240 }), knocked = () => w.desk.cases.filter(isPrivate).length;
  playedAs(w, '5.2.0', () => { for (let d = 0; d < 40; d++) { clear(w); advance(w, 1); } }); assert.equal(knocked(), 0);
  for (let d = 0; d < 40 && !knocked(); d++) { clear(w); advance(w, 1); } assert.equal(knocked(), 1, 'afterwards they come');
  assert.throws(() => playedAs(w, '5.2.0', () => { throw new Error('a journal can end badly'); }), /badly/); for (let d = 0; d < 90 && knocked() < 2; d++) { clear(w); advance(w, 1); } assert.equal(knocked(), 2);
});
