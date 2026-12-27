// What every position settles by itself, and private trade: a share in a cargo and one ship or string of mules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, loadWorld, saveWorld, validateCommand, validateWorld } from '../src/sim.js';
import { AFFAIRS, HOUSE, RECORDS, personOf, rights, you } from '../src/polity/state.js';
import { ACTS, offered } from '../src/polity/alone.js';
import { own } from '../src/polity/position.js';
import { purse } from '../src/polity/index.js';
import { KINDS, mostOf, routes, skippers } from '../src/polity/ventures.js';
import { isYours, openCases, view } from '../src/polity/desk.js';
import { tie } from '../src/polity/people.js';
import { polityPanel } from '../src/polity-ui.js';

const give = (w, c) => { const r = command(w, c); assert.ok(r.ok, `${JSON.stringify(c)}: ${r.message}`); return r; };
/** Every opening of a real town, by its record. */
const openings = RECORDS.filter(r => !r.id.startsWith('generated')).map(r => ({ id: r.id, scenario: r.scenario, era: RECORDS.filter(x => x.scenario === r.scenario).sort((a, b) => b.startBCE - a.startBCE).indexOf(r) }));
test('every position decides something alone in its first ten days, and somebody remembers it', () => {
  for (const { id, scenario, era } of openings) {
    const w = startCampaign(scenario, { era, seed: 3 }); if (w.constitution.id !== id) assert.fail(`${id} is ${w.constitution.id}`); advance(w, 5);
    const list = offered(w), office = AFFAIRS.filter(a => rights(w, you(w), a).alone); assert.ok(list.length || office.length, `${id} settles nothing by itself`);
    for (const x of list) {
      w.agenda = []; const c = { type: 'polity.alone', act: x.act, which: x.choices[0].which }, v = validateCommand(w, c); if (!v.ok) { assert.equal(v.code, 'RECENT', `${id}, ${x.act}: ${v.message}`); continue; }
      const before = JSON.stringify([w.people.map(p => p.ties[HOUSE]), w.settlement.realm.rome]); give(w, c); assert.notEqual(JSON.stringify([w.people.map(p => p.ties[HOUSE]), w.settlement.realm.rome]), before, `${id}, ${x.act}: nobody noticed`);
      assert.ok(w.constitution.answers.at(-1).said.length > 30); assert.equal(validateCommand(w, c).code, 'RECENT');
    }
    if (list.length) assert.ok(own(w).some(x => x.panel === 'estate')); validateWorld(w); assert.equal(saveWorld(loadWorld(saveWorld(w))), saveWorld(w));
  }
});
test('one gains and another waits', () => {
  const w = startCampaign('cosa-218', { era: 1, seed: 4 }), x = offered(w).find(x => x.act === 'first'), [a, b] = x.choices.map(c => personOf(w, c.which)), was = [tie(a, HOUSE), tie(b, HOUSE)]; give(w, { type: 'polity.alone', act: 'first', which: a.id }); assert.ok(tie(a, HOUSE) > was[0] && tie(b, HOUSE) < was[1]);
  const lyons = startCampaign('lugdunum-43', { seed: 4 }), names = offered(lyons).map(x => x.act); assert.ok(names.includes('speak') && names.includes('witness')); assert.equal(validateCommand(lyons, { type: 'polity.alone', act: 'books', which: '' }).code, 'NO_OFFICE'); assert.ok(Object.values(ACTS).every(a => a.text.length < 200));
});
test('a share in a cargo comes back with the ship, or not at all, and never exceeds a third', () => {
  let home = 0, gone = 0, quarrels = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const w = startCampaign('colony', { seed }), m = w.constitution.merchants.find(m => m.ship && tie(personOf(w, m.person), HOUSE) > -20), most = mostOf(m); assert.equal(validateCommand(w, { type: 'polity.share', merchant: m.person, coins: Math.min(400, most + 20) }).code, 'OVER_BUDGET'); give(w, { type: 'polity.share', merchant: m.person, coins: most });
    let cargo = null; for (let d = 0; d < 400 && w.constitution.stakes.length; d++) { advance(w, 1); const s = w.constitution.stakes[0]; if (s?.cargo !== null && s && !cargo) { cargo = w.constitution.cargoes.find(x => x.id === s.cargo); assert.ok(cargo && s.coins * 3 <= cargo.coins + 2, `${s.coins} of ${cargo?.coins}`); } }
    const c = openCases(w).find(c => c.kind === 'share-quarrel'); if (c) { quarrels++; assert.ok(isYours(w, c)); for (const o of view(w, c).options) assert.ok(o.after.length > 10); give(w, { type: 'polity.case', case: c.id, way: 'decide', option: 'halves', person: '' }); }
    if (w.events.some(e => e.title.startsWith('Your share from')) || c) home++; else if (w.events.some(e => /has lost a cargo/.test(e.title))) gone++; validateWorld(w);
  }
  assert.ok(home >= 6, `${home} came home, ${gone} did not, ${quarrels} quarrels`);
});
test('one ship or one string of mules, run by somebody else, on real routes and in season', () => {
  const w = startCampaign('colony', { seed: 2 }); assert.ok(skippers(w).every(p => p.id !== you(w))); give(w, { type: 'polity.carrier', act: 'buy', what: 'ship', coins: 0 }); assert.equal(validateCommand(w, { type: 'polity.carrier', act: 'buy', what: 'mules', coins: 0 }).code, 'BLOCKED');
  const spent = purse(w).wealth, names = routes(w).map(r => r.name); assert.ok(names.includes('Massalia')); assert.ok(names.length > 3);
  const to = routes(w)[0]; give(w, { type: 'polity.carrier', act: 'send', what: to.to, coins: KINDS.ship.hold }); assert.ok(purse(w).wealth < spent); assert.equal(validateCommand(w, { type: 'polity.carrier', act: 'send', what: to.to, coins: 60 }).code, 'NOT_PRESENT'); assert.match(polityPanel(w, 'business', {}), new RegExp(`On the way to ${to.name}`));
  for (let i = 0; i < 160 && w.constitution.carrier?.voyage; i++) advance(w, 1); if (w.constitution.carrier) { assert.equal(w.constitution.carrier.trips, 1); assert.ok(w.constitution.carrier.hull < 88); } validateWorld(w); assert.equal(saveWorld(loadWorld(saveWorld(w))), saveWorld(w));
  const war = startCampaign('wartime-218', { seed: 2 }); assert.ok(!routes(war, 'ship').some(r => r.name === 'Carthage'), 'no Roman ship puts in at Carthage in a war with her');
  const inland = startCampaign('alba-fucens-303', { seed: 2 }); assert.equal(validateCommand(inland, { type: 'polity.carrier', act: 'buy', what: 'ship', coins: 0 }).code, 'ROUTE');
});
test('whoever has a say over the landing and goods lying there is written down', () => {
  const w = startCampaign('puteoli-194', { era: 1, seed: 1 }); assert.ok(rights(w, you(w), 'market').alone, 'an aedile sees to the market'); give(w, { type: 'polity.carrier', act: 'buy', what: 'mules', coins: 0 }); assert.match(polityPanel(w, 'business', {}), /Office and trade/);
  const r = routes(w)[0]; give(w, { type: 'polity.carrier', act: 'send', what: r.to, coins: 60 }); for (let i = 0; i < 80 && w.constitution.carrier.voyage; i++) advance(w, 1); assert.equal(w.constitution.carrier.mixed, 1);
});
