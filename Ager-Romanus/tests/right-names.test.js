// Titles, names and dates (H1 to H12): every governed opening is gone through.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance } from '../src/sim.js';
import { openings } from './helpers/openings.mjs';
import { stoneOf, titleCut, worksCut } from '../src/stones.js';
import { dedication, titulus, titulusMeaning } from '../src/town-fates.js';
import { inscriptionsHTML } from '../src/town-glance.js';
import { getBuildings } from '../src/sim.js';
import { holdersOf, nameOf, recordOf } from '../src/polity/state.js';
import { nameOf as storyName, GOVERNED_LINES } from '../src/settlement-story.js';
import { campaignBriefing } from '../src/campaign-briefing.js';
import { pledgePanel } from '../src/mandates.js';
import { AIMS } from '../src/aims.js';
import { politicalEra } from '../src/political-map.js';

const LATIN = { Q: 'Quaestor', CENS: 'Censor', PR: 'Praetor', AED: 'Aedile', IIVIR: 'Duovir', IIVIRI: 'Duovir', IIIIVIR: 'Quattuorvir', IIIIVIRI: 'Quattuorvir', PRAEF: 'Prefect', MAG: 'Magister', COS: 'Consul', COSS: 'Consul' };
/** The last year and day of men whom the sources know, and whom the game names. */
const DEAD = { 'Gnaeus Cornelius Scipio': [211, 270], 'Gaius Julius Caesar': [44, 15], 'Lucius Licinius Crassus': [91, 200], 'Gaius Sempronius Tuditanus': [197, 359], 'Gaius Sempronius Gracchus': [121, 120] };
const names = w => [...w.settlement.realm.rome.friends.map(f => f.name), storyName(w, 'patron'), ...Object.keys(w.constitution.offices).flatMap(o => holdersOf(w, o).map(h => nameOf(w, h.holder)))];
const alive = w => { const year = w.startYearBCE - Math.floor(w.day / 360), day = w.day % 360; for (const n of names(w)) { const [y, d] = DEAD[n] ?? [0]; assert.ok(!y || year > y || year === y && day <= d, `${n} at ${w.options.scenario} in ${year}, day ${day}`); } };

test('no stone bears a title that the record lacks, and none the record’s own marks', () => {
  for (const w of openings()) {
    const attested = new Set(Object.values(recordOf(w).offices).map(o => o.title.text)), where = `${w.options.scenario} ${w.startYearBCE}`;
    w.settlement.realm.inscriptions = ['well', 'temple', 'tower', 'warehouse', 'monument'].map((type, tile) => ({ day: 0, type, tile, names: [nameOf(w, w.people[0].id)], title: [...attested].find(Boolean) ?? null, council: true, approved: null }));
    const html = inscriptionsHTML(w, getBuildings(w)).replaceAll('\u200b', ''), cut = titulus(w) ?? [], small = dedication(w, 'temple');
    for (const text of [html, cut.join(' '), titulusMeaning(w), JSON.stringify(small)]) assert.doesNotMatch(text, /composite|undefined/i, where);
    for (const word of [...html.matchAll(/<blockquote[^>]*>([^<]*)/g)].flatMap(m => m[1].split(/[· ]+/)).concat(cut.flatMap(l => l.split(' · ')))) if (LATIN[word] && word !== 'Q') assert.ok(attested.has(LATIN[word]), `${where}: ${word}`);
    if (recordOf(w).status === 'provincial-city') { assert.match(html, /lang="grc"/); assert.doesNotMatch(html, /VIR|SENATVS/); assert.match(html, /invented/); }
  }
});
test('the gerundive agrees with the work', () => {
  for (const [types, form] of [[['temple'], 'FACIVNDAM'], [['monument'], 'FACIVNDAM'], [['tower'], 'FACIVNDAM'], [['warehouse'], 'FACIVNDA'], [['well'], 'FACIVNDVM'], [['curia', 'well'], 'FACIVNDA']]) assert.equal(worksCut(types).faciunda, form, types.join());
  assert.equal(titleCut(null), null); const w = startCampaign('cosa-218', { seed: 1, era: 1 }), x = { day: 0, type: 'temple', names: ['Publius Sestius'], title: null, council: true, approved: 'Lucius Titius' };
  assert.deepEqual(stoneOf(w, x).lines, ['P · SESTIVS', 'DE · SENATVS · SENTENTIA · AEDEM', 'FACIVNDAM · COERAVIT', 'L · TITIVS · PROBAVIT']);
});
test('nobody whom the sources know is named after his death, as campaigns open and as they run', () => {
  for (const w of openings()) alive(w);
  for (const [town, era, days] of [['corinth-44', 0, 120], ['carthage-122', 1, 120], ['tarraco-218', 1, 1100], ['tarraco-218', 0, 60], ['narbo-118', 0, 60]]) { const w = startCampaign(town, { seed: 240, era }); for (let d = 0; d < days; d += 5) { advance(w, 5); alive(w); } }
});
test('Tarraco has the praetors of Livy, each in his year', () => {
  const w = startCampaign('tarraco-218', { seed: 240, era: 1 }), seen = []; for (let y = 0; y < 5; y++) { advance(w, 100 - w.day % 360 + (y ? 360 : 0)); seen.push(nameOf(w, holdersOf(w, 'praetor')[0].holder)); }
  assert.deepEqual(seen, ['Gaius Sempronius Tuditanus', 'Quintus Minucius Thermus', 'Publius Manlius', 'Sextus Digitius', 'Gaius Flaminius']);
});
test('Caesar’s colony is told before his death, and he is nobody’s patron after the Ides', () => {
  const w = startCampaign('corinth-44', { seed: 240 }); assert.equal(w.settlement.realm.rome.friends[0].name, 'Gaius Julius Caesar'); advance(w, 40);
  const day = title => w.events.find(e => e.title === title)?.day; assert.ok(day('A colony on the ruins') < day('Caesar is murdered')); assert.equal(w.settlement.realm.rome.friends[0].name, 'Gaius Julius Caesar Octavianus');
});
test('friends at Rome fit the town and the year; a commander in the field is not one of them', () => {
  const lists = [...openings()].map(w => w.settlement.realm.rome.friends.slice(1).map(f => f.name).join()); assert.ok(new Set(lists).size > lists.length / 2, 'they differ from town to town');
  assert.ok(!startCampaign('tarraco-218', { seed: 240 }).settlement.realm.rome.friends.some(f => /Scipio/.test(f.name)));
  for (const line of Object.values(GOVERNED_LINES)) for (const [, name] of line) assert.doesNotMatch(name, /^(Lucius|Titus|Aulus|Gnaeus) Claudius/);
});
test('each opening has its own name and its own aims', () => {
  const titles = new Set(); for (const w of openings()) { const title = campaignBriefing(w).title; assert.ok(!titles.has(title), title); titles.add(title); if (w.startYearBCE < 211) assert.doesNotMatch(`${title}${pledgePanel(w, 3600)}`, /Scipio/); assert.doesNotMatch(pledgePanel(w, 3600), /final|objective/); }
  for (const id of new Set([...openings()].map(w => recordOf(w).id))) if (!id.startsWith('generated')) assert.ok(AIMS[id], id);
});
test('the political map follows the treaties', () => {
  const holds = (year, at) => politicalEra(year).realms.find(p => p.polys.some(poly => { let hit = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[i], [bx, by] = poly[j]; if (ay > at[1] !== by > at[1] && at[0] < (bx - ax) * (at[1] - ay) / (by - ay) + ax) hit = !hit; } return hit; }))?.name;
  const PO = [9.7, 45.05], EPHESUS = [27.6, 37.95], SYRACUSE = [15.2, 37.1], PELLA = [22.5, 40.7], NICOMEDIA = [30, 40.8], CYRENE = [21.8, 32.7], CIRTA = [6.6, 36.2], rome = /^Rom/;
  assert.doesNotMatch(holds(197, PO), rome); assert.match(holds(188, PO), rome); assert.match(holds(197, EPHESUS), /Seleucid/); assert.equal(holds(188, EPHESUS), 'Pergamon'); assert.equal(holds(140, EPHESUS), 'Pergamon'); assert.match(holds(132, EPHESUS), rome);
  assert.equal(holds(212, SYRACUSE), 'Syracuse'); assert.match(holds(211, SYRACUSE), rome); assert.equal(holds(168, PELLA), 'Macedon'); assert.match(holds(167, PELLA), /republics/); assert.equal(holds(100, NICOMEDIA), 'Bithynia'); assert.match(holds(73, NICOMEDIA), rome);
  assert.equal(holds(100, CYRENE), 'Cyrene'); assert.match(holds(73, CYRENE), rome); assert.equal(holds(47, CIRTA), 'Numidia'); assert.match(holds(45, CIRTA), rome);
});
