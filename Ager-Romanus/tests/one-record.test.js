// The faults of 4.3.1 in which an older page or rule said something else than the constitution (B1 to B9). Each failed there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign, scenarios } from '../tools/start-campaign.mjs';
import { POLICIES } from '../tools/compare-policies.mjs';
import { advance, command, getBuildings, saveWorld, loadWorld, validateCommand } from '../src/sim.js';
import { HOUSE, nameOf, officeDef, officesOf, personOf, recordOf, rights, you } from '../src/polity/state.js';
import { TALK } from '../src/polity/regard.js';
import { townSupply } from '../src/town-supply.js';
import { waterPlan } from '../src/water-plan.js';
import { waterOf, waterText } from '../src/water-measure.js';
import { supplyPanel } from '../src/town-supply-ui.js';
import { verdict } from '../src/town-glance.js';
import { nameOf as storyName } from '../src/settlement-story.js';
import { realmPanel, setRealmTab } from '../src/realm-ui.js';
import { openings } from './helpers/openings.mjs';

test('B1: a stone names whoever let the work, under a title that the record attests or none', () => {
  let stones = 0;
  for (const [town, era, seed] of [['cosa-218', 1, 240], ['cosa-218', 1, 11], ['corinth-44', 0, 240], ['fregellae-209', 0, 11]]) {
    const w = startCampaign(town, { seed, era }), by = new Map();
    for (let d = 0; d < 900; d++) { advance(w, 1); for (const x of w.constitution.contracts) if (x.man) by.set(`${x.tile}/${x.building}`, nameOf(w, x.by)); }
    const titles = new Set(Object.values(recordOf(w).offices).map(o => o.title.text));
    for (const x of w.settlement.realm.inscriptions) { stones++; if (by.has(`${x.tile}/${x.type}`)) assert.deepEqual(x.names, [by.get(`${x.tile}/${x.type}`)], `${town}: ${x.type}`); assert.ok(x.title === null || titles.has(x.title), x.title); if (x.names[0] === nameOf(w, you(w))) assert.ok(rights(w, you(w), 'works').carry || personOf(w, you(w)).past.length, 'you sign only what you let'); }
    assert.equal(saveWorld(loadWorld(saveWorld(w))).length, saveWorld(w).length);
  }
  assert.ok(stones >= 8, `${stones} stones`);
});
test('B2: nobody draws money, grain, men or soldiers from Rome by himself, and envoys need a decree', () => {
  for (const w of openings()) for (const act of ['funds', 'grain', 'relief', 'colonists', 'sanction', 'envoy']) { const r = validateCommand(w, { type: 'realm.rome', act, friend: 0 }); assert.equal(r.ok, false, `${w.options.scenario} ${w.startYearBCE} ${act}`); assert.ok(r.message); }
  const w = startCampaign('colony', { seed: 240 }); setRealmTab('rome'); assert.doesNotMatch(realmPanel(w), /influence/i);
});
test('B3: what another people owes is an affair of war, peace and envoys', () => {
  for (const w of openings()) for (const [i, p] of w.settlement.realm.peoples.entries()) for (const act of ['dues-heavy', 'dues-light', 'works']) if (!rights(w, you(w), 'foreign').alone) assert.equal(validateCommand(w, { type: 'realm.people', people: i, act }).ok, false, `${w.options.scenario} ${act} ${p.stance}`);
});
test('B4: the decrees in force on the first day were not brought by a man who has just come in', () => {
  for (const w of openings()) for (const d of w.constitution.decrees) { assert.notEqual(personOf(w, d.proposer)?.household, HOUSE, `${w.options.scenario} ${w.startYearBCE}`); assert.ok(personOf(w, d.proposer)); }
});
test('B5: one need, one building: no second comitium, and no shrine within reach of another', () => {
  for (const seed of [11, 240]) for (const [town, era] of [['fregellae-209', 0], ['cosa-218', 1]]) {
    const w = startCampaign(town, { seed, era }), count = type => w.map.tiles.filter(t => t.building?.type === type).length, first = count('compitum'), halls = ['comitium', 'curia'].map(count);
    advance(w, 1080); assert.ok(count('compitum') - first <= 3, `${town} ${seed}: ${count('compitum') - first} shrines`); assert.deepEqual(['comitium', 'curia'].map(count), halls, `${town} ${seed}`); assert.ok(count('capitolium') <= 1);
  }
});
test('B6: whoever leads the contingent has no office at home, and no magistrate keeps his own records', () => {
  for (const [town, era, seeds] of [['cosa-218', 0, [1, 5]], ['fregellae-209', 0, [2, 11]], ['sicily-agyrium', 0, [1, 3]]]) for (const seed of seeds) {
    const w = startCampaign(town, { seed, era });
    for (let d = 0; d < 1440; d += 10) { POLICIES['follows the steward'](w); advance(w, 10); for (const p of w.people) { const held = officesOf(w, p.id).filter(o => o !== 'priest'); if (held.includes('contingent-commander') || held.includes('secretary')) assert.equal(held.length, 1, `${town} ${seed} day ${w.day}: ${held}`); } }
  }
});
test('B7 and B8: the pages count the office you hold, and know one patron', () => {
  const w = startCampaign('cosa-218', { seed: 240, era: 1 }); assert.equal(verdict(w).house.lines[0], '1 office held by men of the family');
  setRealmTab('house'); const kin = realmPanel(w); assert.ok(kin.includes(w.settlement.realm.rome.friends[0].name)); assert.equal(w.settlement.realm.rome.friends[0].name, storyName(w, 'patron'));
});
test('B9: water has one measure on every page', () => {
  for (const w of openings()) {
    const m = waterOf(w), where = `${w.options.scenario} ${w.startYearBCE}`; assert.equal(townSupply(w).water, m.share, where); assert.equal(TALK.find(t => t.id === 'water').value(w), m.share, where); assert.equal(waterPlan(w).served.size + m.own, m.served, where);
    assert.ok(supplyPanel(w).includes(waterText(m)), where); if (m.served < m.homes) assert.ok(m.share < 100, where);
  }
});

test('a campaign begins alike whatever was played before it in the same session', () => {
  const opening = () => saveWorld(startCampaign('placentia-218', { seed: 1 })), first = opening(), w = startCampaign('cosa-218', { seed: 11, era: 1 });
  for (const p of w.people) p.roles.push('council');
  assert.equal(opening(), first);
});
