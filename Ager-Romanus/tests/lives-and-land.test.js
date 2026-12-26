// What a private life in a governed town is made of: the estate book, the household, names and promises, neighbours with
// somebody to speak for them, soldiers who are missed at home, answers that became a custom, and how two men stand together.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../src/new-campaign.js';
import { advance, command, loadWorld, saveWorld, stateHash, validateCommand, validateWorld } from '../src/sim.js';
import { BEARS, DATES, balance, lenders } from '../src/polity/estate.js';
import { completePolity, purse } from '../src/polity/index.js';
import { ageOf, tie } from '../src/polity/people.js';
import { HOUSE, holdersOf, personOf, you } from '../src/polity/state.js';
import { isYours, openCases, view } from '../src/polity/desk.js';
import { knownFor, seen } from '../src/polity/renown.js';
import { accepted, knows } from '../src/polity/neighbours.js';
import { fromFarms } from '../src/polity/muster.js';
import { nextPoll, outlook, prospects, units } from '../src/polity/government.js';
import { oathIssue } from '../src/polity/decrees.js';
import { rodHolder } from '../src/polity/familia.js';
import { TOWNS } from '../src/towns.js';

const give = (w, order) => { const r = command(w, order); assert.ok(r.ok, `${order.type}: ${r.message}`); return r; };
const estate = (w, act, what = '-', person = '') => give(w, { type: 'polity.estate', act, what, person });
const on = (w, day) => advance(w, (day - w.day % 360 + 360) % 360 || 360);

test('a barn kept until January is sold for the price of that month, and is empty afterwards', () => {
  const w = startCampaign('cosa-218', { era: 1, seed: 7 }); estate(w, 'use', 'grain:hold');
  on(w, 200); const e = w.constitution.estate; assert.ok(e.store.grain > 0, 'the corn lies under your seal'); assert.ok(e.book.some(b => /barn/.test(b.text) && b.coins === 0));
  on(w, DATES.dear - 1); const before = purse(w).wealth, stored = e.store.grain; advance(w, 1);
  assert.equal(e.store.grain, 0); assert.ok(purse(w).wealth > before && purse(w).wealth <= before + Math.ceil(stored * w.price / 100)); validateWorld(w);
});

test('a loan on a field is paid on its day, or the field goes to the lender', () => {
  for (const poor of [false, true]) {
    const w = startCampaign('cosa-218', { era: 1, seed: 9 }), from = lenders(w)[0], fields = balance(w, purse(w)).fields; estate(w, 'borrow', '300', from.id);
    const l = w.constitution.estate.loans[0]; assert.equal(w.country[l.district].fields[l.field].tenure, 'yours');
    advance(w, l.due - w.day - 1); if (poor) purse(w).wealth = 0; advance(w, 1);
    assert.equal(w.constitution.estate.loans.length, 0); assert.equal(balance(w, purse(w)).fields, poor ? fields - 1 : fields);
  }
  assert.deepEqual(BEARS, { vines: 3, olives: 7 });
});

test('an answer becomes a custom, is given again without you, and comes back when its price has changed', () => {
  const w = startCampaign('cosa-218', { era: 1, seed: 5 });
  const ask = () => { for (let i = 0; i < 900; i++) { const c = openCases(w).find(x => x.kind === 'dawn-visitor' && isYours(w, x)); if (c) return c; advance(w, 1); } return null; };
  const first = ask(), option = view(w, first).options.find(o => validateCommand(w, { type: 'polity.case', case: first.id, way: 'decide', option: o.id, person: '' }).ok).id;
  give(w, { type: 'polity.case', case: first.id, way: 'decide', option, person: '' }); give(w, { type: 'polity.custom', case: first.id, end: -1 });
  const [rule] = w.desk.rules; assert.equal(rule.option, option);
  for (let i = 0; i < 900 && !rule.used; i++) advance(w, 1);
  assert.ok(rule.used > 0, 'the next visitor had the same answer'); assert.match(w.desk.cases.filter(c => c.kind === 'dawn-visitor').at(-1).outcome.decidedBy, /^h/);
  rule.grounds.dear = 2; const again = ask(); advance(w, 1); assert.match(again.data.changed, /Bread is/, 'it says what is different now'); validateWorld(w);
  give(w, { type: 'polity.custom', case: '', end: rule.id }); assert.equal(w.desk.rules.length, 0);
});

test('a neighbour has somebody who speaks for it, and remembers a promise kept and one broken', () => {
  const w = startCampaign('cosa-218', { era: 1, seed: 6 }), l = w.constitution.leaders[0]; assert.ok(l.leader && l.rival && l.leader !== l.rival);
  const know = i => { advance(w, 1); if (!knows(w, i)) give(w, { type: 'polity.neighbour', neighbor: i, act: 'learn' }); };
  know(0); give(w, { type: 'polity.neighbour', neighbor: 0, act: 'promise' });
  const trust = w.neighbors[0].trust; purse(w).wealth += 500; advance(w, 1); give(w, { type: 'polity.neighbour', neighbor: 0, act: 'deliver' }); assert.ok(w.neighbors[0].trust > trust); assert.equal(l.kept, 1);
  const other = w.constitution.leaders[1]; know(1); give(w, { type: 'polity.neighbour', neighbor: 1, act: 'promise' }); advance(w, 220); assert.equal(other.broken, 1); assert.equal(other.owed, null);
});

test('nobody judges between two towns unless both want him or Rome has asked', () => {
  const settle = (trust, influence) => {
    const w = startCampaign('cosa-218', { era: 1, seed: 8 }); w.neighbors.forEach(n => { n.trust = trust; }); w.settlement.world.relations.forEach(r => { r.trust = trust; }); w.settlement.realm.rome.influence = influence;
    w.peers.nextQuarrel = w.day; assert.equal(accepted(w, 0, 1), trust >= 45); for (let i = 0; i < 31 && !w.peers.quarrel; i++) advance(w, 1); return w.desk.cases.find(c => c.data.kind === 'peer-quarrel') ?? null;
  };
  assert.ok(settle(60, 0)); assert.equal(settle(20, 0), null); assert.match(settle(20, 60).data.text ?? 'The senate', /The senate/);
});

test('men who march have names, and are missed at the harvest and at the vote', () => {
  const w = startCampaign('cosa-218', { seed: 4 }); let before = [];
  for (let i = 0; i < 1500 && !w.activeLevy; i++) { before = units(w).map(u => u.come); advance(w, 1); }
  assert.ok(w.activeLevy > 0, 'Rome calls, and somebody in the town sends them'); advance(w, 1);
  const m = w.constitution.muster; assert.ok(m.named.length >= 3 && m.named.every(s => s.state === 'serving')); assert.ok(fromFarms(w) > 0); assert.ok(units(w).some((u, i) => u.come < before[i]));
  for (let i = 0; i < 260 && w.constitution.muster; i++) advance(w, 1); assert.equal(w.constitution.muster, null); assert.ok(w.events.some(e => e.title === 'The men come home'));
});

test('people name you after the places where they see you, and forget', () => {
  const w = startCampaign('cosa-218', { era: 1, seed: 3 }); assert.deepEqual(knownFor(w), []); seen(w, 'builder', 12); assert.deepEqual(knownFor(w), ['builder']);
  for (let i = 0; i < 5; i++) w.constitution.renown.builder -= Math.ceil(w.constitution.renown.builder / 4); assert.deepEqual(knownFor(w), []);
});

test('two candidates stand together, and the forecast is given in words', () => {
  const w = startCampaign('cosa-218', { era: 1, seed: 2 }), { office, day } = nextPoll(w); advance(w, day - w.day - 38); give(w, { type: 'polity.stand', office, person: you(w) });
  const mate = w.people.find(p => validateCommand(w, { type: 'polity.pair', office, person: p.id }).ok); give(w, { type: 'polity.pair', office, person: mate.id }); assert.equal(validateCommand(w, { type: 'polity.pair', office, person: mate.id }).ok, false);
  const words = outlook(w, prospects(w, office)); assert.match(words, /Likely|In front|Behind|will not get in/); assert.doesNotMatch(words, /\d/, 'no numbers, and nobody’s ballot');
});

test('in a Latin colony a decree is stopped only by somebody the council stands behind', () => {
  const w = startCampaign('cosa-218', { era: 1, seed: 2 }), d = w.constitution.decrees[0]; assert.ok(d);
  for (const p of w.people) if (p.roles.includes('council') && p.household !== HOUSE) p.ties[HOUSE] = -80; const alone = oathIssue(w, d);
  assert.ok(alone && /oath|council|swear/i.test(alone.message)); assert.equal(oathIssue(startCampaign('puteoli-194', { era: 1 }), d), null, 'the rule of Bantia is not carried to citizen colonies');
});

test('those held as slaves in your house: a deputy, a will, and freedom that waits for a magistrate', () => {
  const w = startCampaign('cosa-218', { era: 1, seed: 2 }), [a, b] = w.familia.members.map(m => m.person), house = (act, person, value = '') => give(w, { type: 'polity.household', act, person, value });
  house('deputy', a); assert.equal(w.familia.deputy, a); house('will', b); assert.ok(w.familia.members.find(m => m.person === b).willed);
  assert.ok(rodHolder(w)); house('free', a); assert.equal(personOf(w, a).condition, 'freed'); assert.equal(w.familia.deputy, null); assert.ok(tie(personOf(w, a), HOUSE) > 0);
  assert.equal(validateCommand(w, { type: 'polity.household', act: 'count', person: b, value: '' }).ok, false, 'a Latin frees nobody by the count at Rome'); validateWorld(w);
  for (const type of ['buy', 'sell']) assert.equal(validateCommand(w, { type: 'polity.household', act: type, person: b, value: '' }).ok, false);
});

test('only Roman citizens are asked for the tributum', () => {
  const asked = (id, era = 0) => { const w = startCampaign(id, { era, seed: 11 }); advance(w, 720); return w.desk.cases.some(c => c.data.kind === 'tributum'); };
  assert.equal(asked('cosa-218'), false); assert.equal(asked('fregellae-209'), false); assert.equal(asked('placentia-218'), false);
});

test('a governed town has one story: no career points, no goals of the year, no honours for a magistrate’s reign', () => {
  const w = startCampaign('cosa-218', { era: 0, seed: 12 }), people = JSON.stringify(w.settlement.story.people), goals = JSON.stringify(w.settlement.story.goals); advance(w, 370);
  assert.equal(JSON.stringify(w.settlement.story.goals), goals); assert.equal(w.settlement.story.career.points <= 2, true); assert.ok(w.living.honours.every(h => /cosa|loyal-eighteen|portus|refound/i.test(h.id) || h.id.includes('-')));
  assert.equal(JSON.parse(people).length, 4); assert.ok(!w.events.some(e => /Goal met|The year in review|^Career/.test(e.title)));
});

test('Cosa opens in 197 on another plan than in 218: more ground marked out, and most of it still empty', () => {
  const early = startCampaign('cosa-218', { era: 0 }), late = startCampaign('cosa-218', { era: 1 }), roads = w => w.map.tiles.filter(t => t.road).length, houses = w => w.map.tiles.filter(t => t.building?.type === 'housing').length;
  assert.deepEqual([early.startYearBCE, late.startYearBCE], [218, TOWNS['cosa-218'].eras[0].start]); assert.ok(roads(late) > roads(early)); assert.ok(late.map.tiles.some((t, i) => t.road && !early.map.tiles[i].road)); assert.ok(houses(late) >= houses(early));
});

test('a campaign saved before these chapters were written is completed when it is opened', () => {
  const w = startCampaign('cosa-218', { era: 1, seed: 14 }); advance(w, 30); const g = w.constitution, whole = Object.keys(g).sort().join();
  for (const k of ['estate', 'renown', 'field', 'pairs', 'beaten', 'tokens', 'guardian', 'hidden', 'sided', 'sacred', 'vowed', 'muster', 'light', 'nextRule', 'readied', 'leaders']) delete g[k];
  delete w.desk.rules; delete w.familia.deputy; for (const m of w.familia.members) delete m.willed;
  completePolity(w); assert.equal(Object.keys(g).sort().join(), whole); validateWorld(w); advance(w, 60); validateWorld(w); assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w)); assert.ok(ageOf(w, personOf(w, you(w))) > 0 && holdersOf(w, 'chief-magistrate').length);
});
