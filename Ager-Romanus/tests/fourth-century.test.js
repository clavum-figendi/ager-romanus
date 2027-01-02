import test from 'node:test';
import assert from 'node:assert/strict';
import { openingList, startCampaign } from '../tools/start-campaign.mjs';
import { advance, saveWorld, loadWorld, stateHash, validateWorld, exportReplay, playReplay } from '../src/sim.js';
import { campaignBriefing } from '../src/campaign-briefing.js';
import { planNote } from '../src/period-notes.js';
import { politicalEra } from '../src/political-map.js';
import { localChronicle, deedsFor } from '../src/living.js';
import { chronicleClaim } from '../src/chronicle-evidence.js';
import { monthlyRealm } from '../src/realm.js';
import { raiseRaid, foeOf } from '../src/settlement-world.js';
import { hasOne } from '../src/settlement-catalog.js';
import { playableAt } from '../src/visit-destination.js';
import { romeTravelDays, consularEntry, comitiaCalendar } from '../src/republican-governance.js';
import { armiesOf } from '../src/wars.js';

test('one pin, two plans and three dates at Fregellae', () => {
  const list = openingList().filter(o => o.place === 'fregellae');
  assert.deepEqual(list.map(o => [o.year, o.era]), [[328, 0], [209, 0], [177, 1]]);
  const townAt = y => playableAt('Fregellae', y)?.opening ?? null;
  assert.deepEqual([329, 328, 321, 320, 316, 313, 209, 177, 125].map(townAt), [null, 328, 328, null, null, 328, 209, 177, null]);
  assert.equal(playableAt('Tarracina', 330), null);
  assert.equal(playableAt('Tarracina', 329).place, 'tarracina');
  const first = startCampaign('fregellae-328'), later = startCampaign('fregellae-209');
  for (const building of ['curia', 'comitium']) {
    assert.equal(hasOne(first, building), false);
    assert.equal(hasOne(later, building), true);
  }
  assert.equal(romeTravelDays(first), 5);
  assert.equal(romeTravelDays(later), 4);
  assert.equal(first.constitution.romeDays, 5);
  assert.equal(later.constitution.romeDays, 4);
  assert.equal(consularEntry({ startYearBCE: 329 }, 329), 121);
  for (const year of [324, 309, 301]) assert.equal(comitiaCalendar(first, (328 - year) * 360).year, year - 1);
  assert.match(planNote(first), /left bank/);
  assert.doesNotMatch(planNote(first), /Via Latina/);
  assert.match(planNote(later), /Via Latina/);
  assert.notEqual(campaignBriefing(first).plate, campaignBriefing(later).plate);
  assert.match(politicalEra(329).label, /330/);
  assert.doesNotMatch(JSON.stringify(politicalEra(328)), /Ptolemy|Seleucus|Lysimachus/);
  assert.match(politicalEra(303).label, /300/);
});

test('the maritime levy dispute and a new survey have separate dated sources', () => {
  const coast = startCampaign('tarracina-329'), river = startCampaign('fregellae-328');
  for (const w of [coast, river]) {
    assert.equal(deedsFor(w).length, 3);
    const news = localChronicle(w);
    for (const e of news) assert.ok(chronicleClaim(e).citations.length);
    assert.equal(news[0].yearBCE, w.startYearBCE);
    assert.ok(news.some(e => e.id === 'war-for-campania' && e.yearBCE === 326));
    assert.equal(news.some(e => e.id === 'anxur-fregellae'), w === coast);
    assert.ok(news.some(e => e.id === 'second-samnite-peace' && e.war === null));
  }
  assert.ok(localChronicle(coast).some(e => e.id === 'anxur-service' && e.yearBCE === 207));
  assert.ok(armiesOf(315, 120).some(a => a.label.includes('Samnite')));
});

test('the Liris attack respects peace, a crowded front and counterfactual play', () => {
  const trial = ({ stance = 'hostile', busy = false, history = 'grounded' } = {}) => {
    const w = startCampaign('fregellae-328');
    w.historyMode = history;
    w.day = (328 - 320) * 360 + 120;
    w.settlement.realm.peoples[0].stance = stance;
    const ctx = { report() {}, refresh() {}, addDecision() {} };
    const raid = (...args) => raiseRaid(w, ...args, ctx);
    if (busy) raid('brigands', 2, 35);
    monthlyRealm(w, { ...ctx, raid });
    return w.settlement.world.threats.map(t => foeOf(w, t));
  };
  assert.deepEqual(trial(), ['Samnites']);
  assert.deepEqual(trial({ stance: 'friendly' }), []);
  assert.deepEqual(trial({ busy: true }), ['brigands']);
  assert.deepEqual(trial({ history: 'counterfactual', stance: 'friendly' }), []);
});

for (const scenario of ['tarracina-329', 'fregellae-328']) test(scenario + ' — local news survives save, replay and a change of government', () => {
  const w = startCampaign(scenario, { seed: 43 });
  assert.equal(w.constitution.phase, 'founding');
  advance(w, 46);
  assert.ok(w.events.some(e => e.title === localChronicle(w)[0].title));
  assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w));
  assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
  advance(w, 330);
  assert.notEqual(w.constitution.phase, 'founding');
  assert.equal(validateWorld(w), true);
  assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w));
});
