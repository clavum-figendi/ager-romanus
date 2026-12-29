import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, command, exportReplay, playReplay, loadWorld, saveWorld, stateHash, validateWorld } from '../src/sim.js';
import { startCampaign } from '../tools/start-campaign.mjs';
import { OPENINGS, IMAGINED, open } from '../tools/check-position.mjs';
import { LESSONS } from '../src/lessons.js';
import { hearingDue, hearingParts, hearingVenue, hearingView, settledHearings, HEARING_INTERVAL } from '../src/polity/hearing.js';
import { hearingList, ORIGINAL_HEARINGS } from '../src/polity/local-testimony.js';
import { HEARINGS } from '../src/polity/hearing-stories.js';
import { hearingHTML, hearingLink } from '../src/hearing-ui.js';
import { HOUSE, personOf, purse, you } from '../src/polity/state.js';
import { tie } from '../src/polity/people.js';
import { book, freeParts } from '../src/polity/desk.js';

const start = (id, seed = 240) => open(OPENINGS.find(o => o.id === id), seed);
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

test('every governed opening offers a local private hearing, even without public office', () => {
  const settings = new Set(), kinds = new Set(), available = new Set();
  for (const o of [...OPENINGS, ...IMAGINED]) {
    const w = open(o), h = hearingView(w);
    assert.ok(h?.context && h.source && h.speaker, o.id);
    assert.equal(h.stage, 'witness');
    assert.equal(h.venue, hearingVenue(w));
    assert.ok(h.venueLabel && h.art.length === 3);
    const list = hearingList(w);
    assert.ok(list.length >= 8);
    assert.equal(h.total, list.length);
    assert.equal(new Set(list).size, list.length);
    assert.equal(list.includes('tithe'), ['agyrium-73', 'generated-greek'].includes(w.constitution.id));
    if (w.constitution.id.startsWith('ostia-')) assert.ok(list.includes('cargo'));
    if (w.constitution.id.startsWith('alba-')) assert.ok(!list.includes('cargo'));
    for (const kind of list) available.add(kind);
    assert.equal(w.constitution.hearings, undefined, 'reading is free');
    settings.add(h.context);
    kinds.add(h.kind);
    const chest = w.treasury;
    act(w, 'brief');
    act(w, 'enough');
    act(w, 'right');
    assert.equal(hearingDue(w), 8);
    assert.equal(w.treasury, chest);
    assert.equal(freeParts(w), 3);
  }
  assert.equal(settings.size, OPENINGS.length + IMAGINED.length);
  assert.deepEqual(kinds, new Set(ORIGINAL_HEARINGS));
  assert.deepEqual(available, new Set(Object.keys(HEARINGS)));
  assert.equal(hearingView(startCampaign('cosa-218', { era: 1, seed: LESSONS[0].seed })), null);
  assert.equal(hearingView(startCampaign('tarraco-218', { constitution: false })), null);
});

test('each case can be heard once, a late answer waits, and the next hearing opens a month later', () => {
  const w = start('agyrium-73'), kinds = new Set();
  const total = hearingView(w).total;
  for (let n = 1; n <= total; n++) {
    const h = hearingView(w);
    assert.equal(h.number, n); for (const html of [hearingLink(w, h), hearingHTML(w, h)]) assert.match(html, /Private hearing · [IVX]+ (\/|of) [IVX]+</, 'numbered to the last');
    assert.ok(!kinds.has(h.kind));
    kinds.add(h.kind);
    const stale = h.choices[0].command;
    const witness = personOf(w, h.speaker), before = tie(witness, HOUSE), parts = freeParts(w);
    act(w, 'first');
    assert.ok(tie(witness, HOUSE) > before);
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
    advance(w, 29);
    assert.equal(hearingView(w).stage, 'end');
    advance(w, 1);
    assert.equal(command(w, stale).ok, false);
  }
  assert.equal(hearingView(w).stage, 'end'); assert.doesNotMatch(hearingHTML(w, hearingView(w)), /undefined/);
  assert.equal(validateWorld(w), true);
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
});

test('inspect and trust the evidence, or buy peace with your own money. Both clocks preserve the answer', () => {
  let w = start('ostia-240');
  const before = stateHash(w);
  assert.equal(command(w, { type: 'polity.hearing', kind: 'cart', act: 'split' }).ok, false);
  assert.equal(command(w, { type: 'polity.hearing', kind: 'cart', act: 'first', fee: -2 }).ok, false);
  assert.equal(stateHash(w), before);
  const cash = purse(w).wealth, chest = w.treasury;
  act(w, 'second');
  act(w, 'hire');
  const s = HEARINGS.cart, h = hearingView(w);
  assert.equal(purse(w).wealth, cash - 12);
  const correct = s.report.indexOf(h.clues[1].text);
  assert.notEqual(correct, -1);
  w = loadWorld(saveWorld(w));
  assert.deepEqual(hearingView(w), h);
  const split = structuredClone(w);
  act(split, 'split');
  assert.equal(purse(split).wealth, cash - 12 - s.cost);
  assert.equal(split.treasury, chest);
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
  book(w, you(w), w.day, 4, 'polity.inspect');
  const ch = choice(w, 'first');
  assert.equal(ch.reason, command(w, ch.command).message);
  assert.equal(w.constitution.hearings, undefined);
  act(w, 'brief');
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
  act(w, 'brief');
  act(w, 'enough');
  act(w, 'right');
  advance(w, 8);
  act(w, 'release');
  advance(w, HEARING_INTERVAL);
  const h = hearingView(w);
  assert.equal(h.kind, 'tithe');
  assert.equal(h.venue, 'granary');
  assert.equal(h.delay, 7);
  const cash = purse(w).wealth;
  act(w, 'first');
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

test('legacy orders preserve the original calendar and order and saves can take up the new cases', () => {
  let w = start('tarraco-218');
  for (const kind of ['cart', 'surety', 'boundary', 'measure']) {
    assert.equal(hearingView(w).kind, kind, 'the previous announcement is honoured');
    const old = act => {
      const result = command(w, { type: 'polity.hearing', kind, act });
      assert.equal(result.ok, true, result.message);
    };
    const before = freeParts(w);
    old('brief');
    if (kind === 'surety') {
      const resumed = loadWorld(saveWorld(w));
      act(resumed, 'inspect');
      assert.equal(command(resumed, { type: 'polity.hearing', kind, act: 'right' }).ok, false);
      act(resumed, 'right');
      assert.equal(freeParts(resumed), before - 2);
      assert.equal(stateHash(playReplay(exportReplay(resumed))), stateHash(resumed));
    }
    old('hire');
    old('right');
    assert.equal(freeParts(w), before);
    assert.equal(w.constitution.hearings.at(-1).revision, undefined);
    advance(w, 8);
    old('release');
    advance(w, HEARING_INTERVAL);
  }
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
  w = loadWorld(saveWorld(w));
  assert.equal(hearingView(w).kind, 'cloaks');
  act(w, 'brief');
  act(w, 'inspect');
  act(w, 'accord');
  assert.equal(hearingDue(w), w.day + 12);
  assert.ok(validateWorld(w));
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
});

test('each campaign draws its own order after the two matters of the place; an older one keeps the order in which it began', () => {
  const orders = new Set();
  for (let seed = 240; seed < 246; seed++) {
    const w = start('cosa-218', seed), list = hearingList(w), old = hearingList(w, 2);
    assert.deepEqual(list.slice(0, 2), old.slice(0, 2)); assert.deepEqual([...list].sort(), [...old].sort());
    orders.add(list.join());
  }
  assert.ok(orders.size > 4);
  const w = start('cosa-218'), old = hearingList(w, 2);
  for (const kind of old.slice(0, 4)) {
    for (const act of ['brief', 'enough', 'split']) { purse(w).wealth += 100; while (!freeParts(w)) advance(w, 1); const x = command(w, { type: 'polity.hearing', kind, act, revision: 2 }); assert.equal(x.ok, true, `${kind} ${act} ${x.message}`); }
    advance(w, HEARINGS[kind].delay ?? 8); while (!freeParts(w)) advance(w, 1);
    assert.equal(command(w, { type: 'polity.hearing', kind, act: 'release', revision: 3 }).ok, false);
    assert.equal(command(w, { type: 'polity.hearing', kind, act: 'release', revision: 2 }).ok, true); advance(w, HEARING_INTERVAL);
  }
  assert.equal(validateWorld(w), true); assert.equal(hearingView(w).kind, old[4]); assert.equal(choice(w, 'brief').command.revision, 2);
  assert.ok(!old.slice(0, -6).some(k => ['rain', 'oxen', 'lantern', 'snakes'].includes(k)), 'the new matters come after the old');
});
test('a matter reaches you in one of two ways, and each has an end of its own', () => {
  const told = new Set(), ends = Object.values(HEARINGS).flatMap(s => s.after);
  for (let seed = 240; seed < 260; seed++) told.add(hearingView(start('cosa-218', seed)).text.replace(/\b[A-Z][a-z]+ [A-Z][a-z]+( [A-Z][a-z]+)?\b/g, 'N'));
  assert.equal(told.size, 2); assert.equal(new Set(ends).size, ends.length); assert.equal(ends.length, 3 * Object.keys(HEARINGS).length);
  for (const [kind, s] of Object.entries(HEARINGS)) for (const list of [s.terms, s.result, s.after]) assert.equal(list.length, 3, kind);
  assert.ok(!hearingList(start('alba-303')).includes('letters'), 'no school asked for a fee yet'); assert.ok(hearingList(start('cosa-218')).includes('trunk') === hearingList(start('cosa-218')).includes('cargo'));
});
