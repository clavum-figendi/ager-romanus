// Who may do what. The same checks answer for the player, his colleague and his rivals.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign, scenarios } from '../tools/start-campaign.mjs';
import { advance, command, exportReplay, loadWorld, playReplay, saveWorld, stateHash, validateCommand } from '../src/sim.js';
import { TOWNS } from '../src/towns.js';
import { affairs, holdersOf, inTown, HOUSE, officeDef, personOf, phaseOf, recordOf, rights, you, yourOffices } from '../src/polity/state.js';
import { change, eligible } from '../src/polity/government.js';
import { agents, openCases, slot, taken, view } from '../src/polity/desk.js';
import { PURPOSES, standing } from '../src/polity/purposes.js';
import { tie } from '../src/polity/people.js';
import { fateMonth, sack } from '../src/polity/fates.js';
import { askInstead, paidFrom, refusal } from '../src/ask-instead.js';
import { quote } from '../src/market-day.js';

const town = (scenario, more) => startCampaign(scenario, more), order = (w, c) => { const r = command(w, c); assert.ok(r.ok, `${c.type}: ${r.message}`); return r; };
const code = (w, c) => validateCommand(w, c).code ?? 'ok';
const ctxOf = () => ({ report() {}, refresh() {} });

test('at Cosa a quaestor spends nothing without a decree, and a decree lets him spend what it says', () => {
  const w = town('cosa-218', { era: 1 }), site = w.map.tiles.find(t => t.owner === 'public' && !t.building && !t.road && t.terrain === 'grass').id;
  assert.deepEqual(yourOffices(w), ['quaestor']);
  assert.equal(code(w, { type: 'release', quantity: 50 }), 'NO_DECREE');
  assert.equal(code(w, { type: 'build', tile: site, building: 'well' }), 'NO_OFFICE', 'works belong to the chief magistrates');
  assert.equal(code(w, { type: 'tax', rate: 5 }), 'TAX'); assert.equal(code(w, { type: 'ration', enabled: true }), 'NO_DECREE');
  order(w, { type: 'polity.propose', purpose: 'store', budget: 60, limit: 400, fund: 'public' });
  assert.equal(w.constitution.motions.length, 1); assert.equal(code(w, { type: 'release', quantity: 50 }), 'NO_DECREE', 'a proposal is not a decree');
  for (const p of w.people) w.constitution.motions[0].pledges[p.id] = 60;
  advance(w, 2); const d = w.constitution.decrees.find(x => x.terms.purpose === 'store'); assert.ok(d, 'the council agreed');
  const before = w.grain; order(w, { type: 'release', quantity: 50 }); assert.equal(before - w.grain, 50); assert.equal(d.terms.used >= 50, true);
  assert.equal(code(w, { type: 'release', quantity: 390 }), 'OVER_BUDGET');
});
test('what you buy on market day is paid by the first decree that has the money, and nobody is told to ask himself', () => {
  const lot = { type: 'fair', slot: 0, supply: false }, left = (w, purpose) => { const d = w.constitution.decrees.find(x => x.terms.purpose === purpose); return d.budget - d.spent; };
  for (const [scenario, ask] of [['cosa-218', /Ask the council for more\.$/], ['tarraco-218', /Ask the quaestor of the army [A-Z]\w+ [A-Z][\w ]+ for more\.$/]]) {
    const w = town(scenario), { fee } = quote(w, 0, false), had = left(w, 'running'); assert.ok(left(w, 'measures') < fee && had >= fee, scenario);
    assert.equal(paidFrom(w, lot), `From running costs, ${had} coins left`);
    // Where the decree for the stalls has enough, it pays, as in games begun before.
    const rich = town(scenario); rich.constitution.decrees.find(x => x.terms.purpose === 'measures').budget = fee; order(rich, lot); assert.equal(left(rich, 'measures'), 0); assert.equal(left(rich, 'running'), had);
    order(w, lot); assert.equal(left(w, 'running'), had - fee); assert.equal(left(w, 'measures'), 30); assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
    assert.match(refusal(w, { type: 'settlement.mules', count: 20 }), ask);
  }
  const w = town('tarraco-218'); for (const d of w.constitution.decrees) if (d.terms.purpose === 'running') d.spent = d.budget;
  assert.equal(refusal(w, lot), 'The decree has 30 coins left. You may propose more.');
});
test('grain from abroad waits for a decree of its own, and the page offers to bring it', () => {
  const load = { type: 'import', neighbor: 0, quantity: 200 }, cosa = town('cosa-218'), tarraco = town('tarraco-218');
  assert.equal(refusal(cosa, load), 'Nothing is decreed for this yet. The chief magistrate Publius Sestius must agree to it first.'); assert.match(askInstead(cosa, load), />Ask Publius Sestius: buy grain abroad</);
  assert.equal(refusal(tarraco, load), 'Nothing is decreed for this yet. You may propose it.'); assert.match(askInstead(tarraco, load), />Bring it yourself: buy grain abroad</);
});
test('the officer at Tarraco can neither declare war, nor make an alliance, nor stand for election', () => {
  for (const era of [0, 1]) {
    const w = town('tarraco-218', { era });
    for (const act of ['war', 'alliance', 'peace']) assert.equal(rights(w, you(w), 'foreign').alone, false, act);
    assert.notEqual(code(w, { type: 'realm.people', people: 0, act: 'war' }), 'ok');
    for (const office of phaseOf(w).offices) assert.equal(code(w, { type: 'polity.stand', office, person: you(w) }), 'NO_OFFICE');
    assert.ok(phaseOf(w).offices.every(o => officeDef(w, o).filledBy !== 'election'));
  }
});
test('at Ostia in 240 the player holds no office and Rome governs', () => {
  const w = town('colony'); assert.deepEqual(yourOffices(w), []); assert.equal(w.authority.spend, false);
  assert.equal(affairs(w).spend.decide.every(x => !['duumvir', 'council'].includes(x)), true);
});
test('your own farm is let without an office, and another man’s is his own affair', () => {
  for (const id of scenarios) {
    const w = town(id), house = w.society.actors.find(a => a.id === w.society.player).group, tenant = w.society.groups.find(g => g.id !== house && g.tenure === 'tenant').id, farm = mine => w.society.tenures.find(t => t.owner === house === mine && !t.tenant && t.owner !== tenant);
    const lease = t => ({ type: 'society.lease', estate: t.estate, tenant, rent: w.estates[t.estate].area, days: 360 });
    assert.equal(code(w, lease(farm(true))), 'ok', id); assert.equal(code(w, lease(farm(false))), 'NOT_ASKED', id);
  }
});
test('at Palma the officer loses his command when the settlers form an association', () => {
  const w = town('palma-123'), held = yourOffices(w); assert.ok(held.length);
  const t = recordOf(w).transitions.find(x => x.from === w.constitution.phase && !recordOf(w).phases[x.to].offices.includes(held[0])) ?? recordOf(w).transitions.find(x => !recordOf(w).phases[x.to].offices.includes(held[0]));
  w.constitution.phase = t.from; change(w, t, { ...ctxOf(), syncHouse() {} });
  assert.equal(yourOffices(w).includes(held[0]), false); assert.equal(w.constitution.phase, t.to);
});
test('every phase of every town can be entered, and no office is held that does not exist there', () => {
  for (const scenario of scenarios) for (const era of [0, ...(TOWNS[scenario]?.eras ?? []).map((_, i) => i + 1)]) {
    const w = town(scenario, { era });
    for (const t of recordOf(w).transitions) {
      if (w.constitution.phase !== t.from) continue;
      change(w, t, { ...ctxOf(), syncHouse() {} });
      assert.deepEqual(Object.keys(w.constitution.offices).sort(), [...phaseOf(w).offices].sort(), `${w.constitution.id}/${t.to}`);
      for (const [id, list] of Object.entries(w.constitution.offices)) { assert.ok(list.length <= officeDef(w, id).seats); for (const h of list) assert.ok(personOf(w, h.holder), `${id} is held by somebody known`); }
    }
  }
});
test('a year left alone at Cosa holds elections, and the first decisions of the winners can be listed', () => {
  const w = town('cosa-218'); advance(w, 400);
  assert.ok(w.constitution.polls.length >= 2); const last = w.constitution.polls.at(-1); assert.ok(last.names.length >= 3, 'the vote names people who moved it');
  assert.ok(Object.values(w.constitution.offices).flat().some(h => h.acts.length), 'somebody in office did something');
  assert.equal(w.taxRate, 0);
});
test('while you are away the business goes to whoever holds the other seat', () => {
  const w = town('cosa-218', { era: 1 }); let c; for (let d = 0; d < 60 && !c; d++) { advance(w, 1); c = openCases(w).find(x => x.owner === you(w)); } assert.ok(c, 'somebody has come by the second month');
  order(w, { type: 'visit.go', to: 90 }); assert.equal(inTown(w, you(w)), false);
  assert.equal(code(w, { type: 'release', quantity: 10 }), 'NOT_PRESENT');
  advance(w, 30); assert.ok(openCases(w).every(x => x.id !== c.id) || c.step > 0, 'the matter did not wait');
});
test('two commitments never overlap', () => {
  const w = town('cosa-218', { era: 1 }); let n = 0;
  for (let d = 0; d < w.country.length; d++) if (command(w, { type: 'polity.inspect', district: d }).ok) n++;
  assert.ok(n >= 3); const seen = new Set();
  for (const a of w.agenda) for (let i = 0; i < a.parts; i++) { const k = `${a.person}/${a.day}/${a.part + i}`; assert.equal(seen.has(k), false, k); seen.add(k); }
  assert.equal(slot(w, you(w), w.day, 4), -1); saveWorld(w);
});
test('a mandate gives the same result by itself, after a reload and in a replay', () => {
  const w = town('cosa-218', { era: 1, seed: 11 }), who = agents(w).find(p => p.roles.includes('steward')).id, kin = agents(w).find(p => p.condition !== 'enslaved' && p.id !== who).id;
  order(w, { type: 'polity.mandate', to: kin, scope: 'spend', ceiling: 200, reserve: 500, report: 'after' });
  order(w, { type: 'polity.mandate', to: who, scope: 'house', ceiling: 80, reserve: 0, report: 'after' });
  // One charge to each: whoever has one, or has been sent out today, is taken.
  assert.match(validateCommand(w, { type: 'polity.mandate', to: who, scope: 'estate', ceiling: 80, reserve: 0, report: 'after' }).message, /has a charge already/); assert.equal(taken(w, who), 'house');
  const reloaded = loadWorld(saveWorld(w)); advance(w, 240); for (let i = 0; i < 240; i++) advance(reloaded, 1);
  assert.equal(stateHash(w), stateHash(reloaded)); assert.ok(w.desk.mandates.some(m => m.log.length), 'he did something');
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
});
test('the seed ship can be played four ways, and each leaves another account', () => {
  const run = play => {
    const w = town('cosa-218', { era: 1 }); play.before?.(w); advance(w, 204);
    for (let d = 0; d < 14; d++) { advance(w, 1); const c = openCases(w).find(x => x.kind === 'seed-ship'); if (c) play.act?.(w, c); }
    advance(w, 6); const e = w.constitution.episodes.at(-1); assert.ok(e, 'the cycle ended in an account'); return { ...e, tie: w.people.reduce((n, p) => n + tie(p, HOUSE), 0), purse: w.society.groups.find(g => g.id === w.society.actors.find(a => a.id === 'aelia').group).wealth };
  };
  const left = run({}), delegate = run({ before: w => { const free = agents(w).filter(p => p.condition !== 'enslaved'); for (const [i, scope] of ['spend', 'market', 'house'].entries()) order(w, { type: 'polity.mandate', to: free[i].id, scope, ceiling: 100, reserve: 200, report: 'after' }); } });
  const go = run({ act: (w, c) => { if (c.owner !== you(w)) return; command(w, { type: 'polity.case', case: c.id, way: 'go', option: '', person: '' }); const o = view(w, c).options.find(x => x.present) ?? view(w, c).options.find(x => x.fair > 0) ?? view(w, c).options[0]; command(w, { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' }); } });
  const letter = run({ act: (w, c) => { const o = view(w, c).options.find(x => !x.present && x.fair > 0) ?? view(w, c).options[0]; command(w, { type: 'polity.case', case: c.id, way: c.owner === you(w) ? 'decide' : 'write', option: o.id, person: '' }); } });
  assert.ok(go.lost <= delegate.lost && go.lost <= left.lost, 'whoever goes himself loses least to damp');
  assert.equal(new Set([left, delegate, go, letter].map(x => JSON.stringify([x.lost, x.spent, x.missed, x.tie, x.purse]))).size, 4);
});
test('no roll and no raid ends a campaign by itself: two earlier failures stand in the record first', () => {
  const w = town('cosa-218'), told = [], ctx = { report: (...a) => told.push(a[1]), refresh() {}, open() {}, purse: () => ({ wealth: 0, debt: 900 }) };
  for (const day of [30, 60, 140, 250]) { w.day = day; assert.equal(w.fate.house, null, `day ${day}`); fateMonth(w, ctx, standing); }
  assert.equal(w.fate.house.kind, 'bankrupt'); assert.ok(w.fate.house.causes.length >= 2); assert.ok(told.filter(t => t === 'A creditor at the door').length >= 3, 'somebody came to the door each time');
  assert.equal(code(w, { type: 'polity.inspect', district: 0 }), 'BLOCKED'); assert.equal(code(w, { type: 'polity.fate', on: true }), 'ok');
});
test('Placentia in 200 is plundered when nobody has kept it, and held when somebody has', () => {
  const siege = ditch => { const w = town('placentia-218', { difficulty: 'hard' }), heads = () => w.cohorts.reduce((n, c) => n + c.count, 0), before = heads(), told = []; w.constitution.ditch = ditch; sack(w, { report: (...a) => told.push(a), refresh() {} }, standing); return { before, after: heads(), title: told[0][1], text: told[0][2], diverged: w.constitution.diverged.length, w }; };
  const left = siege(0), kept = siege(16);
  assert.ok(left.after < left.before / 2); assert.match(left.title, /sacked/); assert.match(left.text, /Livy 31\.10/); assert.equal(left.w.fate.town, null, 'one sack alone does not end a campaign');
  assert.equal(kept.after, kept.before); assert.equal(kept.diverged, 1, 'the chronicle says that this departs from the record');
});
test('no decree, purpose or office names something the records do not know', () => {
  for (const [id, p] of Object.entries(PURPOSES)) assert.ok(p.budget >= 0 && p.days > 0 && p.name && p.text, id);
  const w = town('sicily-agyrium'); for (const [office] of Object.entries(w.constitution.offices)) assert.ok(holdersOf(w, office).length <= officeDef(w, office).seats);
});

test('a site visit changes the next hearing at each fourth-century settlement', () => {
  for (const [scenario, kind, day, option, wait, echo] of [
    ['fregellae-328', 'freg-ash', 26, 'trace', 84, /line of posts/],
    ['tarracina-329', 'anxur-furrow', 23, 'turn', 104, /fig tree/],
  ]) {
    const w = town(scenario, { seed: 43 });
    advance(w, day);
    const c = openCases(w).find(k => k.kind === kind);
    assert.equal(c.owner, you(w));
    const decide = { type: 'polity.case', case: c.id, way: 'decide', option, person: '' };
    assert.equal(code(w, decide), 'NOT_PRESENT');
    order(w, { ...decide, way: 'go', option: '' });
    order(w, decide);
    const again = loadWorld(saveWorld(w));
    advance(again, wait);
    const next = openCases(again).find(k => k.kind === kind);
    assert.equal(next.data.stage, 1);
    assert.equal(next.data.was, option);
    assert.match(view(again, next).text, echo);
  }
});

test('the founders leave and earlier residents still have influence without a seat in the assembly', () => {
  for (const scenario of ['tarracina-329', 'fregellae-328']) {
    const w = town(scenario, { seed: 43 });
    assert.equal(holdersOf(w, 'founders').length, 3);
    assert.deepEqual(yourOffices(w), []);
    change(w, recordOf(w).transitions[0], { ...ctxOf(), syncHouse() {} });
    assert.equal(holdersOf(w, 'founders').length, 0);
    assert.equal(holdersOf(w, 'chief-magistrate').length, 2);
    const resident = w.people.find(p => p.interest === 'earlier' && p.sex === 'm');
    assert.ok(resident.roles.includes('broker'));
    assert.equal(rights(w, resident.id, 'elections').votes, false);
    assert.equal(eligible(w, resident, 'chief-magistrate'), false);
    assert.equal(rights(w, you(w), 'elections').votes, true);
  }
});
