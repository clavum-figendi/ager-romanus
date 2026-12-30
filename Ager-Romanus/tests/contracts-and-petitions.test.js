// A town that Rome governs, and a house that builds for others: how a well is won at Ostia in three ways, what a Roman may
// answer, who may bid for a work and who may not, and what a map is for when somebody else does the building.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, getBuildings, loadWorld, saveWorld, validateCommand, validateWorld } from '../src/sim.js';
import { PURPOSES, purse } from '../src/polity/index.js';
import { HOUSE, holdersOf, personOf, rights, table, you } from '../src/polity/state.js';
import { isYours, openCases, view } from '../src/polity/desk.js';
import { alreadyPut, bringers, openDecrees } from '../src/polity/decrees.js';
import { inForce } from '../src/polity/government.js';
import { hear, pleads } from '../src/polity/petitions.js';
import { fronts, mayBid, sureties } from '../src/polity/jobs.js';
import { role, siteFor, terms } from '../src/polity/asking.js';
import { firstSite, siteCheck } from '../src/works-impact.js';
import { polityPanel } from '../src/polity-ui.js';
import { changeTie, tie } from '../src/polity/people.js';

const WELL = { purpose: 'water', budget: 260, limit: 0 }, ostia = seed => startCampaign('colony', { seed }), wells = w => w.map.tiles.filter(t => ['well', 'cistern'].includes(t.building?.type) && t.building.progress === 100).length;
const give = (w, c) => { const r = command(w, c); assert.ok(r.ok, `${c.type}: ${r.message}`); return r; };
/** Goes on, answering whatever is asked about petitions and contracts with the first answer that can be paid. */
function until(w, done, days) {
  for (let i = 0; i < days && !done(); i++) { for (const c of openCases(w).filter(c => isYours(w, c) && /^(roman-price|job|supply)/.test(c.kind))) { const o = view(w, c).options.find(o => validateCommand(w, { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' }).ok); if (o) give(w, { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' }); } advance(w, 1); }
  return done();
}
test('at Ostia a well can be won by a petition, by a friend at Rome, and out of one’s own purse', () => {
  const won = way => [1, 2, 3, 4, 5, 6].filter(seed => {
    const w = ostia(seed), before = wells(w); w.constitution.tried['table-water'] = 0;                     // nobody else is to bring it first
    for (const f of w.settlement.realm.rome.friends) f.favour = 45; way(w); return until(w, () => wells(w) > before, 330);
  }).length;
  const petition = won(w => give(w, { type: 'polity.propose', ...WELL, fund: 'public' })), patron = won(w => give(w, { type: 'polity.patron', ...WELL, fund: 'public', friend: 0 }));
  assert.ok(petition >= 2, `${petition} of 6 by petition`); assert.ok(patron >= petition, `${patron} of 6 by a friend, ${petition} by petition`);
  const purseBefore = [], own = won(w => { purseBefore.push(purse(w).wealth); give(w, { type: 'polity.propose', ...WELL, fund: 'family' }); until(w, () => openDecrees(w, 'works', 'water').length > 0, 10); const d = openDecrees(w, 'works', 'water')[0]; assert.deepEqual(d.decidedBy, ['leading-colonists'], 'what you pay for needs nobody at Rome'); give(w, { type: 'polity.carry', decree: d.id, quantity: 0 }); });
  assert.ok(own >= 5, `${own} of 6 at one’s own cost`);
});
test('a Roman grants it, says nothing, or names a price; and the next one has promised nothing', () => {
  const w = ostia(3), seen = new Set(); assert.ok(pleads(w, 'works') && pleads(w, 'spend')); assert.deepEqual(table(w, 'works'), ['leading-colonists', 'roman-magistrates']);
  for (let id = 0; id < 60; id++) for (const purpose of ['streets', 'water', 'settlers']) seen.add(hear(w, { id, proposer: you(w), terms: { purpose }, budget: 140 }, null)); assert.deepEqual([...seen].sort(), ['grant', 'price', 'silence']);
  // A promise that nobody wrote down is worth what the next man remembers.
  const told = { kept: 0, lost: 0 }; for (let seed = 1; seed <= 12; seed++) { const v = ostia(seed); give(v, { type: 'polity.propose', ...WELL, fund: 'public' }); advance(v, 2); const m = v.constitution.motions.find(m => m.terms.purpose === 'water'); if (!m) continue; m.plea = { state: 'promised', until: v.day + 400, by: 'year-0', written: false }; m.day = v.day + 399; advance(v, 402); if (v.events.some(e => e.title === 'Nobody knows of any promise')) told.lost++; else told.kept++; }
  assert.ok(told.lost > told.kept, JSON.stringify(told)); assert.ok(told.kept > 0);
});
test('councils of other peoples stay closed to you', () => {
  for (const id of ['tarraco-218', 'sinope-45', 'sicily-agyrium']) { const w = startCampaign(id, { seed: 1 }); assert.ok(!pleads(w, 'works'), id); }
  const kese = startCampaign('tarraco-218', { seed: 1 }); assert.equal(rights(kese, you(kese), 'lease').block, false);
});
test('in two years in which you do nothing, works are let at Ostia all the same', () => {
  for (const seed of [1, 2]) { const w = ostia(seed), before = wells(w); advance(w, 720); assert.ok(w.constitution.contracts.some(x => x.state === 'done'), 'a contract was carried out'); assert.ok(wells(w) > before); validateWorld(w); }
});
test('your house bids, builds and is looked at; whoever lets a work or pays for it cannot bid', () => {
  let had = 0; for (const seed of [1, 2, 3, 4]) {
    const w = ostia(seed); assert.ok(until(w, () => w.constitution.contracts.some(x => x.state === 'called'), 200)); const x = w.constitution.contracts.find(x => x.state === 'called'); assert.equal(mayBid(w, x), '');
    const bid = { type: 'polity.bid', contract: x.id, price: 45, days: 60, person: fronts(w)[0].id, surety: sureties(w)[0]?.id ?? '' }; assert.match(polityPanel(w, 'business', {}), /polity\.bid/); give(w, bid); assert.equal(validateCommand(w, bid).code, 'BLOCKED');
    const purseThen = purse(w).wealth; until(w, () => ['done', 'void'].includes(x.state), 200); if (!x.job) continue; had++; assert.equal(x.state, 'done'); assert.equal(x.paid > 0 && x.job.spent > 0, true); assert.notEqual(purse(w).wealth, purseThen); validateWorld(w); assert.equal(saveWorld(loadWorld(saveWorld(w))), saveWorld(w));
  }
  assert.ok(had >= 3, `the lowest price had it ${had} times`);
  const cosa = startCampaign('cosa-218', { era: 1, seed: 2 }); until(cosa, () => cosa.constitution.contracts.some(x => x.state === 'called'), 200); const x = cosa.constitution.contracts.find(x => x.state === 'called'); assert.ok(holdersOf(cosa, 'quaestor').some(h => h.holder === you(cosa))); assert.match(mayBid(cosa, x), /paying yourself/); assert.equal(validateCommand(cosa, { type: 'polity.bid', contract: x.id, price: 45, days: 60, person: you(cosa), surety: '' }).code, 'SUBJECT');
});
test('the two contractors have something in hand in their first month', () => {
  const harbour = startCampaign('harbor', { seed: 5 }); assert.ok(!harbour.constitution.contracts.some(x => x.job), 'not on the first morning'); advance(harbour, 6); const x = harbour.constitution.contracts.find(x => x.job); assert.ok(x, 'a contract in hand'); assert.ok(until(harbour, () => x.state === 'done', 200)); validateWorld(harbour);
  const army = startCampaign('wartime-218', { seed: 5 }); assert.ok(until(army, () => army.constitution.supply !== null, 30)); assert.ok(until(army, () => army.constitution.supply === null, 140)); assert.ok(army.events.some(e => /^(The receipt is here|She has not arrived|Refused on the beach)/.test(e.title))); validateWorld(army);
});
test('a surety who has to pay remembers it', () => {
  const w = startCampaign('harbor', { seed: 6 }); advance(w, 7); const x = w.constitution.contracts.find(x => x.job), s = personOf(w, x.job.surety), was = tie(s, HOUSE); x.job.stone = 'near'; x.job.gang = null; for (const c of openCases(w)) if (c.kind === 'job') c.state = 'settled';
  x.due = w.day - 90; advance(w, 2); assert.equal(x.state, 'void'); assert.ok(tie(s, HOUSE) <= was - 30); changeTie(s, HOUSE, 5); validateWorld(w);
});
test('the map builds for whoever builds, and asks for everybody else', () => {
  const w = startCampaign('cosa-218', { era: 1, seed: 1 }); assert.equal(role(w, 'well'), 'ask'); assert.equal(role(w, 'quarry'), 'ask'); assert.equal(terms(w, 'quarry', 0).purpose, 'yards'); const at = w.map.tiles.find(t => siteFor(w, 'well', t.id).ok), wet = w.map.tiles.find(t => t.terrain === 'water'); assert.ok(at); assert.equal(siteFor(w, 'well', wet.id).ok, false); assert.equal(siteCheck(w, 'well', at.id).ok, true);
  assert.equal(validateCommand(w, { type: 'build', building: 'well', tile: at.id }).ok, false, 'asking is not building');
  const t = terms(w, 'well', at.id), to = holdersOf(w, 'chief-magistrate')[0].holder; for (const p of w.people) changeTie(p, HOUSE, 60); give(w, { type: 'polity.ask', ...t, limit: 0, fund: 'public', person: to });
  assert.ok(until(w, () => at.building?.type === 'well', 200), 'it stands where it was asked for');
  assert.equal(validateCommand(w, { type: 'polity.ask', ...t, limit: 0, fund: 'public', person: to, place: { tile: wet.id, building: 'well' } }).ok, false); assert.equal(validateCommand(w, { type: 'polity.ask', ...t, limit: 0, fund: 'public', person: to, place: { tile: at.id, building: 'temple' } }).ok, false);
  const free = startCampaign('generated-colony', { seed: 1 }); if (!free.constitution) assert.equal(role(free, 'well'), 'build'); assert.ok(getBuildings(w).well && PURPOSES.water);
});
test('a workshop is asked for under the public yards, goes up where it was voted, and the woodcutters are paid as before', () => {
  const w = startCampaign('cosa-218', { era: 1, seed: 1 }), site = firstSite(w, 'smithy'), t = terms(w, 'smithy', site.id); assert.deepEqual([t.purpose, t.place], ['yards', { tile: site.id, building: 'smithy' }]);
  const decree = place => { const d = { id: w.constitution.nextDecree++, caseId: null, affair: 'works', proposer: you(w), decidedBy: ['council'], terms: { purpose: 'yards', place, limit: 0, used: 0 }, budget: t.budget, spent: 0, until: w.day + 360, closed: false, fund: 'public', rebate: 0 }; w.constitution.decrees.push(d); return d; };
  // Men on wages stand in nobody's way: the workshop can still be asked for.
  const wages = decree(null), asker = bringers(w, 'works')[0], order = { type: 'polity.ask', ...t, limit: 0, fund: 'public', person: asker }; assert.ok(alreadyPut(w, 'yards')); assert.equal(alreadyPut(w, 'yards', false, t.place), false); assert.equal(validateCommand(w, order).ok, true, validateCommand(w, order).message);
  const other = decree(t.place); assert.ok(alreadyPut(w, 'yards', false, t.place)); assert.deepEqual([inForce(wages), inForce(other)], [true, false]);
  until(w, () => !!w.map.tiles[site.id].building, 120); assert.equal(w.map.tiles[site.id].building?.type, 'smithy'); assert.doesNotThrow(() => validateWorld(w)); assert.equal(loadWorld(saveWorld(w)).day, w.day);
  assert.deepEqual([wages.spent % 20, other.spent > 0], [0, true], `the wages come out of their own decree: ${wages.spent}, ${other.spent}`);
});
