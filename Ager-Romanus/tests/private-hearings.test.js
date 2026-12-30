import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, command, exportReplay, playReplay, loadWorld, saveWorld, stateHash, validateWorld } from '../src/sim.js';
import { startCampaign } from '../tools/start-campaign.mjs';
import { OPENINGS, IMAGINED, open } from '../tools/check-position.mjs';
import { LESSONS } from '../src/lessons.js';
import { hearingDue, hearingParts, hearingVenue, hearingView, settledHearings, summons, untoldStories, HEARING_INTERVAL } from '../src/polity/hearing.js';
import { hearingList, ORIGINAL_HEARINGS } from '../src/polity/local-testimony.js';
import { HEARINGS } from '../src/polity/hearing-stories.js';
import { hearingHTML, hearingLink } from '../src/hearing-ui.js';
import { HOUSE, personOf, purse, you } from '../src/polity/state.js';
import { tie } from '../src/polity/people.js';
import { book, freeParts, open as onDesk, openCases, view } from '../src/polity/desk.js';

const start = (id, seed = 240) => open(OPENINGS.find(o => o.id === id), seed);
const atDoor = w => openCases(w).find(c => c.kind === 'two-stories');
const answer = (w, option, c = atDoor(w)) => command(w, { type: 'polity.case', case: c.id, way: 'decide', option, person: '' });
/** The next dispute of the town, brought to the door today whatever the season. */
function bring(w, story = untoldStories(w)[0]) { const { parties: [a, b] } = summons(w, story); return onDesk(w, 'two-stories', { story, man: a.id, other: b.id }, { report() {} }); }
/** The next one that comes by itself; everybody else who comes meanwhile is left waiting. */
function next(w, within = 400) { for (let d = 0; d < within && !atDoor(w); d++) advance(w, 1); assert.ok(atDoor(w), `somebody comes within ${within} days`); return atDoor(w); }
const choice = (w, id) => hearingView(w).choices.find(a => a.id === id);
function act(w, id) {
  const ch = choice(w, id);
  assert.ok(ch, id);
  assert.equal(ch.reason, null);
  const parts = freeParts(w);
  assert.equal(ch.parts, hearingParts(w, ch.command));
  const x = command(w, ch.command);
  assert.equal(x.ok, true, x.message);
  assert.equal(parts - freeParts(w), ch.parts);
}

test('every governed opening has a dispute of its own, which is brought to the door', () => {
  const settings = new Set(), kinds = new Set(), available = new Set();
  for (const o of [...OPENINGS, ...IMAGINED]) {
    const w = open(o), list = hearingList(w), first = summons(w, list[0]);
    assert.equal(hearingView(w), null, 'nobody is heard who has not come');
    assert.ok(first.source && first.place && first.text.includes(first.parties[0].name) && first.text.includes(first.parties[1].name), o.id);
    assert.notEqual(first.parties[0].id, first.parties[1].id);
    if (!w.constitution.id.endsWith('greek')) assert.ok(!first.parties[0].name.split(' ').some(x => first.parties[1].name.split(' ').includes(x)), 'two of one name are not told apart');
    assert.ok(list.length >= 8);
    assert.equal(new Set(list).size, list.length);
    assert.equal(list.includes('tithe'), ['agyrium-73', 'generated-greek'].includes(w.constitution.id));
    if (w.constitution.id.startsWith('ostia-')) assert.ok(list.includes('cargo'));
    if (w.constitution.id.startsWith('alba-')) assert.ok(!list.includes('cargo'));
    for (const kind of list) available.add(kind);
    assert.equal(w.constitution.hearings, undefined, 'reading is free');
    kinds.add(list[0]);
    const c = bring(w), chest = w.treasury, parts = freeParts(w);
    assert.equal(view(w, c).title, HEARINGS[list[0]].title);
    assert.deepEqual(view(w, c).options.map(x => x.id), ['first', 'second', 'brief', 'away']);
    assert.equal(answer(w, 'brief').ok, true);
    const h = hearingView(w);
    assert.equal(h.stage, 'inquiry');
    assert.equal(h.venue, hearingVenue(w));
    assert.equal(h.total, list.length);
    assert.ok(h.context && h.venueLabel && h.art.length === 3);
    settings.add(h.context);
    act(w, 'enough');
    act(w, 'right');
    assert.equal(hearingDue(w), w.day + 8);
    assert.equal(w.treasury, chest);
    assert.equal(freeParts(w), parts - 2, 'an answer at the door and the ruling');
  }
  assert.equal(settings.size, OPENINGS.length + IMAGINED.length);
  assert.deepEqual(kinds, new Set(ORIGINAL_HEARINGS));
  assert.deepEqual(available, new Set(Object.keys(HEARINGS)));
  assert.equal(hearingView(startCampaign('cosa-218', { era: 1, seed: LESSONS[0].seed })), null);
  assert.equal(hearingView(startCampaign('tarraco-218', { constitution: false })), null);
});

test('each case can be heard once, whatever the order in which they come, and a late answer waits', () => {
  const w = start('agyrium-73'), kinds = new Set(), total = hearingList(w).length;
  for (let n = 1; n <= total; n++) {
    const c = next(w, 1200), { story, man } = c.data;
    assert.ok(!kinds.has(story));
    kinds.add(story);
    const witness = personOf(w, man), before = tie(witness, HOUSE), parts = freeParts(w);
    assert.equal(answer(w, 'first').ok, true);
    assert.ok(tie(witness, HOUSE) > before);
    const h = hearingView(w);
    assert.equal(h.kind, story);
    assert.equal(h.number, n); for (const html of [hearingLink(w, h), hearingHTML(w, h)]) assert.match(html, /Private hearing · [IVX]+ (\/|of) [IVX]+</, 'numbered to the last');
    act(w, 'inspect');
    assert.equal(freeParts(w), parts - 2);
    assert.equal(hearingView(w).clues.length, 2);
    act(w, 'left');
    const due = w.day + h.delay;
    assert.equal(hearingDue(w), due);
    advance(w, h.delay - 1);
    assert.equal(hearingView(w).stage, 'wait');
    assert.equal(settledHearings(w).length, n - 1);
    assert.equal(hearingView(w).choices.length, 0);
    advance(w, 3);
    assert.equal(hearingView(w).stage, 'return');
    assert.ok(w.events.some(e => e.day === due && e.title === h.title));
    act(w, 'release');
    assert.equal(settledHearings(w).length, n);
    assert.equal(settledHearings(w).at(-1).title, h.title);
    assert.equal(hearingDue(w), null);
    assert.equal(hearingView(w).stage, 'end'); assert.doesNotMatch(hearingHTML(w, hearingView(w)), /undefined/);
  }
  advance(w, HEARING_INTERVAL);
  assert.equal(hearingView(w), null, 'what is over goes from the desk after a month');
  assert.deepEqual(untoldStories(w), []);
  assert.equal(validateWorld(w), true);
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
});

test('inspect and trust the evidence, or buy peace with your own money. Both clocks preserve the answer', () => {
  let w = start('ostia-240');
  const before = stateHash(w);
  assert.equal(command(w, { type: 'polity.hearing', kind: 'cart', act: 'split' }).ok, false);
  assert.equal(command(w, { type: 'polity.hearing', kind: 'cart', act: 'first', fee: -2 }).ok, false);
  assert.equal(stateHash(w), before);
  const s = HEARINGS[next(w).data.story], cash = purse(w).wealth, chest = w.treasury, met = w.day;
  assert.equal(s, HEARINGS.cart, 'the first belongs to the opening');
  assert.equal(answer(w, 'second').ok, true);
  act(w, 'hire');
  const h = hearingView(w);
  assert.equal(purse(w).wealth, cash - 12);
  const correct = s.report.indexOf(h.clues[1].text);
  assert.notEqual(correct, -1);
  w = loadWorld(saveWorld(w));
  assert.deepEqual(hearingView(w), h);
  const split = structuredClone(w);
  act(split, 'split');
  assert.equal(purse(split).wealth, cash - 12 - s.cost);
  assert.equal(split.treasury, chest);
  assert.equal(hearingDue(split), met + 8);
  advance(split, 8);
  act(split, 'benefit');
  assert.equal(validateWorld(split), true);
  const wrong = structuredClone(w);
  act(wrong, correct ? 'left' : 'right');
  act(w, correct ? 'right' : 'left');
  advance(w, 8);
  advance(wrong, 8);
  assert.ok(w.constitution.justice > wrong.constitution.justice);
  assert.ok(personOf(w, you(w)).standing > personOf(wrong, you(wrong)).standing);
  act(wrong, 'repay');
  act(w, 'support');
  assert.ok(w.obligations.some(o => o.kind === 'support' && o.creditor === you(w) && o.debtor === w.constitution.hearings[0].parties[correct].id));
  for (const v of [w, wrong, split]) {
    const replay = exportReplay(v);
    assert.equal(stateHash(playReplay(replay)), stateHash(v));
  }
});

test('a busy day, an empty purse, a journey and malformed records do not permit orders', () => {
  const w = start('narbo-45');
  bring(w);
  assert.equal(answer(w, 'brief').ok, true);
  book(w, you(w), w.day, 3, 'polity.inspect');
  assert.equal(command(w, choice(w, 'hire').command).code, 'NO_TIME');
  const tomorrow = structuredClone(w);
  act(tomorrow, 'enough');
  assert.equal(command(tomorrow, choice(tomorrow, 'left').command).code, 'NO_TIME');
  assert.equal(hearingDue(tomorrow), null);
  assert.ok(tomorrow.agenda.every(a => a.day === w.day));
  advance(tomorrow, 1);
  act(tomorrow, 'left');
  assert.equal(hearingDue(tomorrow), tomorrow.day + 8);
  advance(w, 1);
  const cash = purse(w).wealth;
  purse(w).wealth = 0;
  assert.equal(command(w, choice(w, 'hire').command).code, 'OVER_BUDGET');
  purse(w).wealth = cash;
  w.peers.visit = {};
  assert.equal(command(w, choice(w, 'enough').command).code, 'NOT_PRESENT');
  w.peers.visit = null;
  act(w, 'enough');
  act(w, 'right');
  assert.equal(validateWorld(w), true);
  for (const fields of [{ district: 999 }, { due: 0 }, { inquiry: null }, { reply: 'support', closed: 0 }, { kind: 'pretend' }, { revision: 4 }, { plea: 'accord' }]) {
    const bad = structuredClone(w);
    Object.assign(bad.constitution.hearings[0], fields);
    assert.throws(() => validateWorld(bad), /hearing/);
  }
});

test('an agreement needs the right witness and a part of the day, then follows the local date', () => {
  const w = start('agyrium-73');
  while (next(w).data.story !== 'tithe') { assert.equal(answer(w, 'away').ok, true); assert.equal(hearingView(w), null); }
  const cash = purse(w).wealth;
  assert.equal(answer(w, 'first').ok, true);
  const h = hearingView(w);
  assert.equal(h.venue, 'granary');
  assert.equal(h.delay, 7);
  const other = structuredClone(w);
  act(other, 'inspect');
  assert.equal(choice(other, 'accord'), undefined);
  act(w, 'hire');
  const offer = choice(w, 'accord');
  assert.equal(offer.coins, 0);
  assert.equal(offer.parts, 1);
  assert.equal(command(other, offer.command).ok, false);
  assert.equal(command(w, { type: 'polity.hearing', kind: 'tithe', act: 'accord' }).ok, false);
  act(w, 'accord');
  assert.equal(purse(w).wealth, cash - 12);
  assert.equal(hearingView(w).heading, offer.label);
  assert.deepEqual(hearingView(loadWorld(saveWorld(w))), hearingView(w));
  advance(w, h.delay);
  assert.equal(hearingView(w).stage, 'return');
  act(w, 'release');
  const closing = settledHearings(w).at(-1);
  assert.equal(closing.finding, 'Agreement');
  assert.equal(closing.terms, offer.label);
  assert.equal(closing.coins, 12);
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
});

test('orders of older versions keep their calendar and their order, and an old save goes on with those at the door', () => {
  let w = start('tarraco-218');
  const old = (kind, act, more = {}) => { const result = command(w, { type: 'polity.hearing', kind, act, ...more }); assert.equal(result.ok, true, result.message); };
  for (const kind of ['cart', 'surety', 'boundary', 'measure']) {
    const before = freeParts(w);
    assert.equal(command(w, { type: 'polity.hearing', kind: 'cloaks', act: 'brief' }).ok, false, 'one after another');
    old(kind, 'brief');
    if (kind === 'surety') {
      const resumed = loadWorld(saveWorld(w));
      act(resumed, 'inspect');
      assert.equal(command(resumed, { type: 'polity.hearing', kind, act: 'right' }).ok, false);
      act(resumed, 'right');
      assert.equal(freeParts(resumed), before - 2);
      assert.equal(stateHash(playReplay(exportReplay(resumed))), stateHash(resumed));
    }
    old(kind, 'hire');
    old(kind, 'right');
    assert.equal(freeParts(w), before);
    assert.equal(w.constitution.hearings.at(-1).revision, undefined);
    advance(w, 8);
    old(kind, 'release');
    advance(w, HEARING_INTERVAL);
  }
  old('cloaks', 'brief', { revision: 2 });
  act(w, 'inspect');
  act(w, 'accord');
  assert.equal(hearingDue(w), w.day + 12);
  advance(w, 12);
  act(w, 'release');
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
  w = loadWorld(saveWorld(w));
  const { story } = next(w).data;
  assert.ok(!['cart', 'surety', 'boundary', 'measure', 'cloaks'].includes(story), 'nobody comes twice');
  assert.equal(answer(w, 'second').ok, true);
  assert.equal(w.constitution.hearings.at(-1).revision, 3);
  assert.ok(validateWorld(w));
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
});

test('two campaigns of one town hear its disputes in different orders; the newer ones come after the rest in an old journal', () => {
  const orders = new Set();
  for (let seed = 240; seed < 244; seed++) {
    const w = start('cosa-218', seed), told = [];
    for (let n = 0; n < 5; n++) { told.push(next(w, 1200).data.story); assert.equal(answer(w, 'away').ok, true); }
    assert.equal(told[0], hearingList(w)[0], 'the first belongs to the place'); assert.equal(new Set(told).size, told.length); orders.add(told.join());
  }
  assert.equal(orders.size, 4);
  assert.deepEqual(hearingList(start('cosa-218')).slice(-5), ['rain', 'oxen', 'lantern', 'letters', 'snakes'], 'no trunk comes ashore in a town without a port');
});
test('a matter reaches you in one of two ways, and each has an end of its own', () => {
  const told = new Set(), ends = Object.values(HEARINGS).flatMap(s => s.after);
  for (let seed = 240; seed < 260; seed++) { const w = start('cosa-218', seed); told.add(summons(w, hearingList(w)[0]).text.replace(/\b[A-Z][a-z]+ [A-Z][a-z]+( [A-Z][a-z]+)?\b/g, 'N')); }
  assert.equal(told.size, 2); assert.equal(new Set(ends).size, ends.length); assert.equal(ends.length, 3 * Object.keys(HEARINGS).length);
  for (const [kind, s] of Object.entries(HEARINGS)) for (const list of [s.terms, s.result, s.after]) assert.equal(list.length, 3, kind);
  assert.ok(!hearingList(start('alba-303')).includes('letters'), 'no school asked for a fee yet'); assert.ok(hearingList(start('cosa-218')).includes('trunk') === hearingList(start('cosa-218')).includes('cargo'));
});
