import test from 'node:test';
import assert from 'node:assert/strict';
import { openingList, startCampaign } from '../tools/start-campaign.mjs';
import { advance, createWorld, exportReplay, loadWorld, playReplay, saveWorld, stateHash, validateWorld } from '../src/sim.js';
import { TOWNS, daysPlayed, openingDay, openingTerms } from '../src/towns.js';
import { CHRONICLE, LOCAL_CHRONICLE, chronicleTiming, localChronicle } from '../src/living.js';
import { chronicleReportProvenance } from '../src/chronicle-evidence.js';
import { CIVIL_MONTHS, civil } from '../src/civil-calendar.js';
import { closingDay } from '../src/lessons.js';
import { stapleYieldFactor } from '../src/agriculture-work.js';

const OPENS = { 'placentia-218': 90, 'tarraco-218': 210, 'palma-123': 210, 'lugdunum-43': 90 };

test('four towns open on the day of their year that the sources point to, and every other opening on the first of March', () => {
  for (const { scenario, era, founding, year } of openingList()) {
    const w = startCampaign(scenario, { era, ...(founding ? { charter: founding.charter, year } : {}) }), day = era ? 0 : OPENS[scenario] ?? 0;
    assert.equal(w.day, day, `${scenario}/${era}`); assert.equal(openingDay(w), day); assert.equal(daysPlayed(w), 0); assert.ok(validateWorld(w));
    assert.ok(w.events.every(e => e.day === day), 'nothing is told of the days before');
  }
  // Pridie Kalendas Iunias (Asconius on Cicero, Against Piso, p. 3 Clark, in Madvig’s correction; the manuscripts have January).
  const { day, month, yearBCE } = civil(OPENS['placentia-218'], 218); assert.deepEqual([day, CIVIL_MONTHS[month], yearBCE], [31, 'May', 218]);
});

test('a town founded in summer takes over a standing crop, and one founded in autumn has the harvest in the barn', () => {
  const summer = startCampaign('placentia-218'), autumn = startCampaign('palma-123'), spring = createWorld(summer.seed, { ...Object.fromEntries(Object.entries(summer.options).filter(([k]) => k !== 'opens')), content: summer.content });
  assert.equal(spring.day, 0, 'a campaign of an earlier release goes on from the day it began');
  for (const w of [spring, summer]) while (w.day < 119) advance(w, 1);
  const worked = w => w.logistics.crops.reduce((n, a) => n + stapleYieldFactor(w, a), 0);
  assert.ok(worked(summer) >= worked(spring) && worked(summer) < worked(spring) * 1.2, 'the corn is as good as if the town had sown it');
  const barns = w => w.estates.reduce((n, e) => n + e.grain, 0), country = w => w.country.reduce((n, d) => n + d.grain / Object.values(d.households).reduce((a, b) => a + b, 0), 0);
  assert.ok(barns(autumn) > barns(startCampaign('narbo-118')), 'after the harvest'); assert.ok(country(autumn) > country(startCampaign('narbo-118')) * 1.9);
  assert.deepEqual([...new Set(autumn.logistics.crops.map(a => a.work.sowStart))], [211], 'the first sowing is that of this autumn');
});

test('campaigns that open on their own day pass every monthly check past the new year, close after four full years, and are saved and replayed', () => {
  for (const id of Object.keys(OPENS)) {
    const w = startCampaign(id, { seed: 11 }); assert.equal(closingDay(w), OPENS[id] + 4 * 360, id);
    for (let month = 0; month < 14; month++) { advance(w, 30); assert.ok(validateWorld(w), `${id}, day ${w.day}`); }
    assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w)); assert.equal(stateHash(playReplay(exportReplay(w))), stateHash(w));
  }
});

test('an opening day is the first of a month, and only a town with a government has one', () => {
  const { options, content, seed } = startCampaign('placentia-218');
  for (const opens of [45, 0, 360, -30, '90']) assert.throws(() => createWorld(seed, { ...options, content, opens }), /opening day/, String(opens));
  const { constitutionRevision: _, ...older } = options; assert.throws(() => createWorld(seed, { ...older, content }), /opening day/);
  assert.deepEqual(openingTerms('placentia-218'), { opens: 90 }); assert.deepEqual(openingTerms('placentia-218', 1), {}); assert.deepEqual(openingTerms('generated-colony'), {});
  for (const [id, town] of Object.entries(TOWNS)) for (const x of [town, ...town.eras ?? []]) assert.ok(x.opens === undefined || x.opens % 30 === 0 && x.opens < 360, id);
});

test('a campaign that opens in the middle of a war knows it', () => {
  const war = (id, era = 0) => startCampaign(id, { era }).living.war;
  assert.equal(war('cosa-218'), null, 'war was declared in May'); for (const id of ['placentia-218', 'tarraco-218', 'fregellae-209']) assert.equal(war(id), 'Second Punic War', id);
  assert.equal(war('paestum-273', 1), 'Second Punic War'); assert.equal(war('paestum-273'), null); assert.equal(war('brundisium-244'), 'First Punic War'); assert.equal(war('colony'), null);
  for (const id of ['lugdunum-43', 'turris-41', 'equestris-45']) assert.equal(war(id), 'Civil war', id); assert.equal(war('aleria-81'), null, 'Sulla has won'); assert.equal(war('corinth-44'), null);
  // The war ends when the news says so.
  const w = startCampaign('cosa-218', { era: 1 }); assert.equal(w.living.war, 'Second Macedonian War'); advance(w, 200); assert.equal(w.living.war, null);
});

test('reports that an earlier release dated otherwise still open with their saves', () => {
  const moved = { 'hasdrubal-siege': 'placentia-218', metaurus: 'placentia-218', 'spartacus-crushed': 'copia-193', crassus: 'sicily-agyrium', 'corinth-refounded': 'corinth-44', 'lugdunum-founded': 'lugdunum-43', 'palma-founded': 'palma-123' };
  for (const [event, id] of Object.entries(moved)) {
    const w = startCampaign(id, { era: id === 'copia-193' ? 1 : 0 }), entry = [...CHRONICLE, ...LOCAL_CHRONICLE].find(e => e.id === event), now = chronicleTiming(w, entry), then = chronicleTiming(w, entry, true);
    assert.equal(then.scheduledDay, (w.startYearBCE - entry.yearBCE) * 360 + entry.at, event); assert.notEqual(then.scheduledDay, now.scheduledDay, event);
    if (![...CHRONICLE, ...localChronicle(w)].includes(entry)) continue;
    advance(w, Math.max(then.scheduledDay + then.jitter, w.day + 1) - w.day);
    const as = when => { const save = structuredClone(w); save.events.unshift({ id: save.nextEvent++, day: save.day, category: 'politics', severity: 'info', title: entry.title, text: entry.text, provenance: { ...chronicleReportProvenance(save, entry, when.scheduledDay, when.jitter) } }); save.events.splice(150); return save; };
    assert.ok(validateWorld(as(then)), event); assert.throws(() => validateWorld(as({ ...then, scheduledDay: then.scheduledDay - 3 })), /provenance/, event);
  }
});

test('a campaign that an earlier release opened in March keeps the days and the order of its news', () => {
  for (const [id, event, opens] of [['lugdunum-43', 'lugdunum-founded', 90], ['palma-123', 'palma-founded', 210]]) {
    const w = startCampaign(id), { opens: _, ...options } = w.options, older = { ...w, options }, list = localChronicle(older), at = list.findIndex(e => e.id === event), entry = list[at];
    assert.equal(chronicleTiming(older, entry).scheduledDay, entry.at, id); assert.equal(chronicleTiming(w, entry).scheduledDay, opens, id); assert.equal(chronicleTiming(older, entry, true).scheduledDay, opens, 'a save that 6.4 has told it to again');
    for (const x of [w, older]) { const days = localChronicle(x).map(e => chronicleTiming(x, e).scheduledDay); assert.deepEqual(days, days.toSorted((a, b) => a - b), id); }
    if (id === 'lugdunum-43') assert.ok(at < list.findIndex(e => e.id === 'mutina') && localChronicle(w).findIndex(e => e.id === event) > localChronicle(w).findIndex(e => e.id === 'mutina'), 'before the war at Mutina, and after it');
  }
});
