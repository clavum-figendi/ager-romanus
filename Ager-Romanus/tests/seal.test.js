import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign, scenarios } from '../tools/start-campaign.mjs';
import { advance, advanceCivic, applyCommand, command, exportReplay, loadWorld, playReplay, saveWorld, stateHash, validateCommand, validateWorld } from '../src/sim.js';
import { loadCivicCore, rustAdvance, rustCommand } from '../src/wasm-core.js';
import { CHARTERS, yearsOf } from '../src/founding.js';
import { TOWNS } from '../src/towns.js';
import { freeParts, book } from '../src/polity/desk.js';
import { tie } from '../src/polity/people.js';
import { HOUSE, personOf, purse, you } from '../src/polity/state.js';
import { sealView, sealPhase } from '../src/polity/seal.js';
import { GOODS, OPENINGS } from '../src/polity/seal-lots.js';

const town = seed => startCampaign('cosa-218', { era: 1, seed });
const order = (act, id = 0) => ({ type: 'polity.seal', id, act });
function choose(w, act) {
  const view = sealView(w), option = [...view.clues, ...view.choices].find(x => x.order.act === act);
  assert.ok(option, act);
  assert.equal(option.issue, null);
  const r = command(w, option.order);
  assert.ok(r.ok, r.message);
}
const saved = w => loadWorld(saveWorld(w));

test('each opening and every founding year has a local voice, trade and named partner', () => {
  const seen = new Set(), stories = new Set(), titles = new Set();
  for (const scenario of scenarios) {
    const versions = scenario === 'generated-colony'
      ? Object.keys(CHARTERS).flatMap(charter => yearsOf(charter).map(year => ({ charter, year })))
      : Array.from({ length: 1 + (TOWNS[scenario]?.eras?.length ?? 0) }, (_, era) => ({ era }));
    for (const version of versions) {
      const w = startCampaign(scenario, version), v = sealView(w), key = w.constitution.id + (version.year ? '-' + version.year : '');
      assert.ok(Object.hasOwn(OPENINGS, key), key);
      seen.add(key); stories.add(v.story); titles.add(v.title);
      assert.equal(v.phase, 'offer');
      assert.ok(v.title && v.place && v.source.includes('Invented') && v.source.includes('Cato'));
      assert.equal(v.name, personOf(w, v.person).name);
      assert.ok(Object.hasOwn(GOODS, v.good));
      assert.ok(v.stake <= v.purse);
      assert.ok(!w.constitution.seals);
      for (const o of [...v.clues, ...v.choices]) {
        assert.equal(o.issue, null);
        assert.ok(validateCommand(w, o.order).ok);
      }
      choose(w, 'inspect');
      choose(w, 'ask');
      choose(w, 'test');
      advance(w);
      assert.equal(sealPhase(w).phase, 'settled');
      assert.equal(sealView(w).record[0].name, v.name);
      validateWorld(w);
    }
  }
  assert.deepEqual(seen, new Set(Object.keys(OPENINGS)));
  assert.equal(seen.size, 53);
  assert.equal(stories.size, seen.size);
  assert.equal(titles.size, seen.size);
});

test('one condition covers one risk, and the same clues always lead to the same result', () => {
  // For this opening these seeds give sound, spoiled, pledged, and both.
  for (const [seed, flawed, pledged] of [[1, false, false], [3, true, false], [6, false, true], [5, true, true]]) {
    const base = town(seed), v = sealView(base);
    assert.ok(v.clues.every(c => c.text === null));
    const hash = stateHash(base);
    assert.deepEqual(v, sealView(base));
    assert.equal(stateHash(base), hash);
    choose(base, 'inspect');
    assert.equal(freeParts(base), 3);
    assert.equal(sealView(base).clues[1].text, null);
    choose(base, 'ask');
    assert.equal(freeParts(base), 2);
    const clues = sealView(base).clues;
    assert.equal(clues[0].text.includes('froth'), flawed);
    assert.equal(clues[1].text.includes('creditor') && !clues[1].text.includes('paid in full') || clues[1].text.includes('lender keeps'), pledged);
    for (const act of ['trust', 'test', 'clear', 'pass']) {
      const w = structuredClone(base), p = personOf(w, v.person), before = tie(p, HOUSE), chest = w.treasury;
      choose(w, act);
      assert.equal(w.treasury, chest);
      assert.equal(sealView(w).purse, v.purse - (act === 'pass' ? 0 : v.stake));
      assert.equal(validateCommand(w, order('pass')).ok, false);
      if (act !== 'pass') {
        assert.equal(sealView(w).phase, 'waiting');
        assert.equal(sealView(w).record.length, 0);
        advance(w);
      }
      const net = act === 'pass' ? 0 : pledged && act !== 'clear' ? -v.stake : flawed && act !== 'test' ? -v.stake / 2 : v.stake / (act === 'trust' ? 6 : 12);
      const result = sealView(w);
      assert.equal(result.phase, 'settled');
      assert.equal(result.purse, v.purse + net);
      assert.equal(result.record[0].net, net);
      assert.equal(result.record[0].text, result.story);
      assert.ok(result.record[0].decision);
      assert.equal(Math.sign(tie(p, HOUSE) - before), Math.sign(net));
      assert.equal(result.choices.length, 0);
    }
  }
});

test('a warning opens a real favour which can be called in once', () => {
  const w = town(5), { person, purse: before } = sealView(w);
  assert.equal(validateCommand(w, order('help')).ok, false);
  choose(w, 'ask');
  choose(w, 'help');
  const o = w.obligations.find(o => o.debtor === person && o.creditor === you(w));
  assert.equal(o.due, 120);
  assert.equal(o.settled, null);
  assert.equal(purse(w).wealth, before - 20);
  assert.ok(command(w, { type: 'polity.canvass', how: 'favour', office: 'chief-magistrate', person }).ok);
  assert.equal(o.settled, w.day);
  assert.equal(validateCommand(w, order('help')).ok, false);
});

test('malformed, repeat, out of time, stale, away and over-budget orders cannot buy or disclose', () => {
  const w = town(3);
  assert.equal(sealView(startCampaign('colony', { constitution: false })), null);
  for (const c of [order('test', 1), order('ask', -1), order('take'), order('toString'), order(['pass']), { ...order('test'), price: 0 }]) {
    assert.equal(command(w, c).ok, false);
    assert.ok(!w.constitution.seals);
  }
  choose(w, 'inspect');
  assert.equal(validateCommand(w, order('inspect')).code, 'BLOCKED');
  book(w, you(w), w.day, 3, 'polity.case');
  assert.equal(validateCommand(w, order('ask')).code, 'NO_TIME');
  assert.equal(sealView(w).clues[1].text, null);
  advance(w, 8);
  assert.equal(sealView(w).record.length, 0);
  assert.equal(validateCommand(w, order('trust')).code, 'NOT_ASKED');
  assert.ok(command(w, { type: 'visit.go', to: 90 }).ok);
  assert.equal(validateCommand(w, order('trust', 1)).code, 'NOT_PRESENT');
  const broke = town(3);
  purse(broke).wealth = 0;
  assert.equal(validateCommand(broke, order('trust')).code, 'OVER_BUDGET');
  assert.equal(validateCommand(broke, order('pass')).ok, true);
});

test('save, reload, replay and both civic clocks agree, even on the last day of a market', async () => {
  const js = town(1), wasm = structuredClone(js), core = await loadCivicCore();
  function run(days) { advanceCivic(js, days); rustAdvance(core, wasm, days); }
  function both(c) {
    const r = applyCommand(js, c);
    assert.ok(r.ok);
    assert.deepEqual(rustCommand(core, wasm, c), r);
  }
  run(7);
  both(order('ask'));
  assert.deepEqual(sealView(saved(js)), sealView(js));
  both(order('trust'));
  const pending = saved(js);
  run(1); advance(pending);
  assert.equal(stateHash(pending), stateHash(js));
  const result = sealView(js);
  assert.deepEqual(sealPhase(js), { id: 1, phase: 'offer', due: 15 });
  assert.equal(result.record[0].id, 0);
  assert.equal(result.record[0].day, 8);
  assert.equal(result.record[0].net, 10);
  both(order('test', 1));
  assert.deepEqual(sealView(js).record, result.record);
  run(1);
  assert.deepEqual(sealView(js).record.map(r => r.id), [1, 0]);
  assert.equal(stateHash(wasm), stateHash(js));
  assert.equal(stateHash(saved(js)), stateHash(js));
  assert.equal(stateHash(playReplay(exportReplay(js))), stateHash(js));
});

test('twelve distinct goods in a circuit, a bounded book, and a merchant’s edge', () => {
  const w = town(1), goods = new Set();
  for (let i = 0; i < 13; i++) {
    if (i < 12) goods.add(sealView(w).good);
    choose(w, 'pass');
    advance(w, 8);
  }
  assert.deepEqual(goods, new Set(Object.keys(GOODS)));
  assert.equal(sealView(w).record.length, 12);
  assert.equal(sealView(w).record.at(-1).id, 1);
  w.constitution.renown.merchant = 10;
  const before = freeParts(w);
  choose(w, 'ask');
  assert.equal(freeParts(w), before);
  validateWorld(w);
});

test('the name survives the partner and bad save records are rejected', () => {
  const w = town(1), { name, person } = sealView(w);
  choose(w, 'trust');
  w.people = w.people.filter(p => p.id !== person);
  assert.equal(sealView(w).name, name);
  advance(w);
  assert.equal(sealView(w).record[0].name, name);
  const valid = town(3);
  choose(valid, 'inspect');
  const [x] = valid.constitution.seals;
  for (const patch of [{ act: 'pay' }, { day: 4 }, { checked: 5 }, { award: 500 }, { checked: 0, act: 'help' }]) {
    valid.constitution.seals = [{ ...x, ...patch }];
    assert.throws(() => validateWorld(valid));
  }
  valid.constitution.seals = [x, x];
  assert.throws(() => validateWorld(valid));
});

test('partners remember past dealings and a friend can ask after the debts for you', () => {
  const w = town(1), { person } = sealView(w);
  choose(w, 'trust');
  advance(w);
  assert.ok(w.constitution.reasons.some(r => r.of === person && r.why.includes('profit')));
  // Let only this one partner be in town for the next market.
  advance(w, 7);
  for (const p of w.people) if (p.roles.includes('broker') && p.id !== person) p.where = 'country';
  personOf(w, person).ties[HOUSE] = 25;
  assert.equal(sealView(w).person, person);
  assert.match(sealView(w).story, /did well together/);
  const before = freeParts(w);
  choose(w, 'ask');
  assert.equal(freeParts(w), before);
});

// Independent search, with the piece in the left pan throughout.
function solve({ target, weights }) {
  function place(i, left, right, pans) {
    if (i === weights.length) return left === right ? pans : null;
    return place(i + 1, left, right, pans + '-')
      ?? place(i + 1, left, right + weights[i], pans + 'R')
      ?? place(i + 1, left + weights[i], right, pans + 'L');
  }
  return place(0, target, 0, '');
}
const weigh = (pans, id = 0) => ({ ...order('weigh', id), pans });

test('the broker offers changing, attainable challenges requiring at least two weights', () => {
  const w = town(240), sets = new Set(), targets = new Set();
  let last;
  for (let id = 0; id < 600; id++) {
    const { scale } = sealView({ ...w, day: 8 * id });
    const { weights, target } = scale;
    assert.ok(weights.length === 4 || weights.length === 5);
    assert.ok(weights.every(x => Number.isInteger(x) && x > 0));
    assert.ok(target >= 3 && target <= 28 && !weights.includes(target));
    assert.notEqual(last?.target, target);
    assert.notDeepEqual(last?.weights, weights);
    assert.ok(solve(scale));
    sets.add(weights.join('/')); targets.add(target); last = scale;
  }
  assert.equal(sets.size, 6);
  assert.ok(targets.size >= 24);
});

test('retry costs nothing, the correct weighing sticks and its fee settles exactly once', () => {
  const w = town(240), offer = sealView(w), hash = stateHash(w), solution = 'L-R-';
  assert.equal(offer.scale.target, 5);
  assert.deepEqual(offer.scale.weights, [1, 3, 6, 12]);
  assert.equal(offer.scale.issue, null);
  for (const bad of [order('weigh'), weigh('----'), weigh('L-R--'), weigh([solution]), weigh('R-L-'), weigh('LLXX'), weigh(solution, 1), { ...weigh(solution), bonus: 999 }]) {
    assert.equal(command(w, bad).ok, false);
  }
  assert.equal(stateHash(w), hash);
  assert.ok(command(w, weigh(solution)).ok);
  assert.equal(command(w, weigh(solution)).ok, false);
  assert.equal(freeParts(w), 4);
  const loaded = saved(w), v = sealView(loaded);
  assert.equal(v.scale.solved, true);
  assert.equal(v.scale.pans, solution);
  assert.equal(v.purse, offer.purse);
  assert.equal(v.stake, offer.stake);
  assert.match(v.choices[0].hint, /Gain 12 coins/);
  assert.match(v.choices[1].hint, /Gain 8 coins/);
  choose(loaded, 'inspect');
  assert.equal(sealView(loaded).scale.pans, solution);
  choose(loaded, 'trust');
  assert.equal(command(loaded, weigh(solution)).ok, false);
  advance(loaded);
  const { record, purse: total } = sealView(loaded);
  assert.equal(record[0].solved, true);
  assert.equal(record[0].bonus, 4);
  assert.equal(record[0].net, 12);
  assert.equal(total, offer.purse + 12);
  assert.equal(stateHash(playReplay(exportReplay(loaded))), stateHash(loaded));
  advance(loaded);
  assert.equal(sealView(loaded).purse, total);
  w.constitution.seals[0].pans = '----';
  assert.throws(() => validateWorld(w), /market balance/);
});

test('no weighing fee on losses, gifts or declines, and no debt to the next seller', () => {
  const w = town(5), { scale, stake } = sealView(w);
  assert.ok(command(w, weigh(solve(scale))).ok);
  for (const [act, net] of [['trust', -stake], ['help', -20], ['pass', 0]]) {
    const copy = structuredClone(w);
    choose(copy, 'inspect');
    choose(copy, act);
    advance(copy);
    const [r] = sealView(copy).record;
    assert.equal(r.net, net);
    assert.equal(r.solved, true);
    assert.equal(r.bonus, 0);
  }
  advance(w, 8);
  assert.equal(sealView(w).scale.solved, false);
  assert.equal(sealView(w).record.length, 0);
  assert.equal(command(w, weigh(solve(scale))).ok, false);
});
