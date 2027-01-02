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
  const powers = year => politicalEra(year).realms.map(r => r.name);
  assert.doesNotMatch(JSON.stringify(politicalEra(328)), /Ptolemy|Seleucus|Lysimachus/);
  // Alexander holds the east while he lives; his generals divide it, and Seleucus is not yet on this map.
  assert.ok(powers(329).includes('Alexander’s conquests') && powers(324).includes('Alexander’s conquests'));
  assert.equal(politicalEra(323), politicalEra(305));
  assert.match(politicalEra(315).label, /Successors/);
  for (const name of ['Antigonus', 'Ptolemy', 'Lysimachus', 'Rome and its allies', 'Samnites']) assert.ok(powers(315).includes(name), name);
  assert.ok(!powers(315).includes('Seleucus') && !powers(315).includes('Alexander’s conquests'));
  assert.equal(powers(329)[0], powers(315)[0]);
  assert.match(politicalEra(304).label, /300/);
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
  // Each town hears of its own neighbours: the islands and the coast road at Tarracina, the valley at Fregellae.
  const ids = w => localChronicle(w).map(e => e.id);
  for (const id of ['ufentine-tribe', 'pontiae-colony', 'duoviri-navales', 'coast-colonies']) assert.ok(ids(coast).includes(id) && !ids(river).includes(id), id);
  for (const id of ['interamna-colony', 'hernici-war', 'sora-colony', 'pyrrhus-liris']) assert.ok(ids(river).includes(id) && !ids(coast).includes(id), id);
  for (const w of [coast, river]) {
    const years = localChronicle(w).map(e => e.yearBCE);
    assert.deepEqual(years, years.toSorted((a, b) => b - a));
    assert.ok(ids(w).includes('ausones-betrayed'));
    assert.ok(ids(w).indexOf('pyrrhus') < ids(w).indexOf('beneventum'));
  }
  assert.ok(ids(river).indexOf('pyrrhus') < ids(river).indexOf('pyrrhus-liris'));
  assert.equal(chronicleClaim(localChronicle(river).find(e => e.id === 'pyrrhus-liris')).citations[0].source, 'florus');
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

test('what the two foundations say is said whole in all six languages', async () => {
  const { TOWNS } = await import('../src/towns.js'), { FATES } = await import('../src/town-fates.js'), { AIMS } = await import('../src/aims.js'), { CHRONICLE_SOURCES } = await import('../src/chronicle-evidence.js');
  const said = new Set();
  for (const id of ['tarracina-329', 'fregellae-328']) {
    const t = TOWNS[id], w = startCampaign(id), fate = FATES[t.place];
    for (const text of [t.town, t.name, t.geography, t.interpretation, t.officeName, t.folk, t.title?.region, t.title?.blurb, ...(t.title?.tags ?? []).map(tag => tag[1]), ...t.briefing.flatMap(b => b.slice(1)),
      t.landscape.name, t.landscape.landform, t.landscape.sanctuary, t.landscape.caption, ...t.landscape.clusters, ...t.peoples.flatMap(p => [p.name, p.where, p.note, ...(p.turns ?? []).flatMap(turn => [turn.title, turn.text])]),
      ...fate.text, fate.sources, ...deedsFor(w).flatMap(d => [d.title, d.text]), AIMS[id][0], ...AIMS[id].slice(1).map(aim => aim.title)]) if (text) said.add(text);
    for (const e of localChronicle(w)) {
      const claim = chronicleClaim(e), source = CHRONICLE_SOURCES[claim.citations[0].source];
      for (const text of [e.title, e.text, claim.geography, claim.limitations, claim.citations[0].passage, source.title, source.date, source.limitations]) said.add(text);
    }
  }
  // The two civic records: every name, term and note on evidence that is more than an identifier or a Latin title.
  const { readFileSync } = await import('node:fs'), records = JSON.parse(readFileSync(new URL('../content/constitutions/constitutions.json', import.meta.url), 'utf8')).constitutions;
  const prose = value => { if (typeof value === 'string') { if (value.includes(' ') && /[a-z]{3}/.test(value) && value !== 'triumvir coloniae deducendae') said.add(value); } else if (value && typeof value === 'object') Object.values(value).forEach(prose); };
  for (const record of records) if (['tarracina-329', 'fregellae-328'].includes(record.id)) prose(record);
  assert.ok(said.size > 280, String(said.size));
  for (const code of ['de', 'el', 'es', 'fr', 'it', 'la']) {
    const { default: catalog } = await import(`../src/locales/${code}.js`), fields = new Set(Object.keys(catalog).filter(key => key.includes(' · ')).flatMap(key => key.split(' · ')));
    // A passage is figures alone, and a place of one word may have the same name in every language. The towns have their own.
    const known = text => Object.hasOwn(catalog, text) || fields.has(text) || /^[\d.,;–\s]+$/.test(text);
    assert.deepEqual([...said].filter(text => text.includes(' ') && !known(text) && !text.split(' · ').every(known)), [], code);
    for (const town of ['Tarracina', 'Fregellae']) assert.ok(Object.hasOwn(catalog, town), `${town} in ${code}`);
  }
});
