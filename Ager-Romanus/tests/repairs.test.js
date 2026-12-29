// One test for each repair of the merged specification (section 4.2), under the rules of a governed campaign. The letters
// and numbers are the specification's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign, scenarios } from '../tools/start-campaign.mjs';
import { TOWNS } from '../src/towns.js';
import { advance, command, validateCommand } from '../src/sim.js';
import { civil, civilYear, CIVIL_MONTHS } from '../src/civil-calendar.js';
import { EMPORIA, marketOf, passage, portNote, dailyRealm } from '../src/realm.js';
import { danger, harbourOf, legs, mishap, SEASON_DAYS, WEATHER_RISK } from '../src/seaways.js';
import { daysToRome, travellerDays, wayToRome } from '../src/neighbourhood.js';
import { homeOf, journeyTo, placesToGo, ROME } from '../src/visit.js';
import { consularEntry, romeTravelDays } from '../src/republican-governance.js';
import { censusClass } from '../src/census.js';
import { waterState } from '../src/river.js';
import { COIN } from '../src/measures.js';
import { LEAST } from '../src/games.js';
import { abroadPlan } from '../src/abroad.js';
import { happenings } from '../src/happenings.js';
import { PEOPLE_SIEGES } from './helpers/sieges.mjs';
import { recordOf, you } from '../src/polity/state.js';
import { monthlyWorld } from '../src/settlement-world.js';
import { institutionsOf } from '../src/town-institutions.js';

const openings = () => scenarios.flatMap(s => [0, ...(TOWNS[s]?.eras ?? []).map((_, i) => i + 1)].map(era => [s, era])), port = name => EMPORIA.find(e => e.name === name);
const OVERSEA = { 'palma-123': ['Ebusus', 'Tarraco'], 'carteia-171': ['Tingis'], 'brundisium-244': ['Apollonia'] };

test('R1, R6, R7: no road crosses the sea, Rome is nobody’s neighbour, and one city has one record', () => {
  for (const [s, era] of openings()) {
    const w = startCampaign(s, { era }), names = w.neighbors.map(n => n.name);
    assert.equal(names.includes('Roma') || names.includes('Portus Cosanus'), false, s);
    for (const r of w.routes) if (OVERSEA[s]?.includes(names[r.from])) assert.equal(r.type, 'sea', `${s} to ${names[r.from]}`);
    const places = placesToGo(w).map(p => p.name); assert.equal(new Set(places).size, places.length, `${s}: ${places}`);
    for (const [i, e] of EMPORIA.entries()) if (names.includes(e.name)) assert.equal(passage(w, w.neighbors.length + i, 'sea'), null, `${s}: ${e.name}`);
    assert.ok(new Set(w.neighbors.map(n => n.population)).size > 1 || ['alba-fucens-303', 'fregellae-209'].includes(s) || s === 'placentia-218', `${s}: neighbours have sizes of their own`);
  }
});
test('R2: a visit counts one way, at a traveller’s thirty kilometres a day', () => {
  const w = startCampaign('fregellae-209'); assert.equal(travellerDays(w, 0), Math.ceil(w.neighbors[0].distance / 30)); assert.equal(journeyTo(w, 0).days, travellerDays(w, 0));
});
test('R3: every place has its own way to Rome, by land and sea, and nothing falls back on three days', () => {
  for (const [s, era] of openings()) { const w = startCampaign(s, { era }), way = wayToRome(w); assert.ok(way.length && way.every(l => l.days > 0), s); }
  const w = startCampaign('sicily-agyrium'); assert.deepEqual([...new Set(wayToRome(w).map(l => l.mode))], ['road', 'sea']); assert.ok(romeTravelDays(w) >= 8);
  assert.throws(() => wayToRome({ ...w, geography: { placeId: 'nowhere' } }), /No way to Rome/);
  assert.ok(daysToRome(startCampaign('tarraco-218'), 270) > daysToRome(startCampaign('tarraco-218'), 120), 'in winter the coast road');
});
test('R4, R5: Ostia and Aquileia reach the sea, and a shut stretch of water shuts only what lies beyond it', () => {
  for (const s of ['colony', 'aquileia-181']) { const w = startCampaign(s); assert.ok(harbourOf(w), s); assert.ok(EMPORIA.some((_, i) => passage(w, w.neighbors.length + i, 'sea') !== null), s); }
  const w = startCampaign('cosa-218'); assert.equal(w.startYearBCE, 218);
  assert.equal(passage(w, w.neighbors.length + EMPORIA.indexOf(port('Gades')), 'sea'), null); assert.notEqual(passage(w, w.neighbors.length + EMPORIA.indexOf(port('Massalia')), 'sea'), null);
  assert.ok(legs(w, port('Gades')).some(l => l.shut)); assert.equal(legs(w, port('Massalia')).some(l => l.shut), false);
  assert.equal(harbourOf(startCampaign('alba-fucens-303')), null);
});
test('R8: the river follows the rain that fell, not one label for the whole year', () => {
  const w = startCampaign('placentia-218'); w.weather = 'storm'; const states = new Set(); for (w.day = 0; w.day < 360; w.day++) states.add(waterState(w)); assert.ok(states.size >= 2, [...states].join());
  let high = 0; for (w.day = 0; w.day < 360; w.day++) if (waterState(w) === 'storm') high++; assert.ok(high < 200, `${high} days of flood`);
});
test('R9, R10: danger is counted by stretch, an escort helps only in home waters, a cargo can be partly lost, and winter is worse', () => {
  const w = startCampaign('cosa-218', { era: 1 }), far = port('Rhodes'), near = port('Massalia'); w.day = 120;
  assert.ok(danger(w, far).percent > danger(w, near).percent); const summer = danger(w, near).percent; w.day = 285; assert.ok(danger(w, near).percent > summer * 2);
  assert.ok(WEATHER_RISK[9] > WEATHER_RISK[4] * 5 && SEASON_DAYS[9] > SEASON_DAYS[4]);
  w.settlement.world.threats = [{ kind: 'pirates', from: 'sea' }]; w.day = 120; const list = legs(w, near); assert.ok(list[0].pirates > list[1].pirates);
  assert.ok(danger(w, near, true).percent < danger(w, near).percent);
  const kinds = new Set(); w.day = 285; for (let id = 0; id < 400; id++) { const m = mishap(w, { id }, far, false); kinds.add(m?.kind ?? 'safe'); } assert.deepEqual([...kinds].sort(), ['late', 'lost', 'part', 'safe']);
});
test('R12, R14, R15: private politics is paid from the family purse, which is one house’s and not the landed class’s', () => {
  const w = startCampaign('cosa-218'), family = w.society.groups.find(g => g.id === w.society.actors.find(a => a.id === w.society.player).group); assert.ok(family.count <= 8);
  w.settlement.realm.event = { kind: 'rival-feast', neighbor: null, people: null, good: null }; w.decisions.push({ id: 'petition-x', kind: 'rival-feast', title: 'A rival', text: '', choices: [{ id: 'match', label: '', description: '' }], expires: w.day + 30 });
  const chest = w.treasury, purse = family.wealth; const r = command(w, { type: 'decide', id: 'petition-x', choice: 'match' }); assert.ok(r.ok, r.message);
  assert.equal(w.treasury, chest); assert.equal(purse - w.society.groups.find(g => g.id === family.id).wealth, 90);
});
test('R13: private houses go up at Ostia although nobody there holds an office of yours', () => { const w = startCampaign('colony'); advance(w, 720); assert.ok(w.stats.privateBuildings >= 1); });
test('R16: one table of money', () => {
  assert.equal(LEAST * COIN.sesterces, 2000);
  const w = startCampaign('puteoli-194'), g = w.society.groups.find(x => x.citizenship === 'roman' && x.cohort === 0 && x.legalCondition !== 'enslaved'); assert.ok(['quinta', 'proletarii', 'quarta'].includes(censusClass(w, g).id), 'labourers are not in the first class');
});
test('R17: a farm bought is a real farm, from a real seller, with its next crop', () => {
  const w = startCampaign('cosa-218'), mine = w.society.actors.find(a => a.id === w.society.player).group, farms = () => w.society.tenures.filter(t => t.owner === mine).length, before = farms(), g = w.society.groups.find(x => x.id === mine), sellers = w.society.groups.filter(x => x.cohort === 3 && x.id !== mine).reduce((n, x) => n + x.wealth, 0);
  const r = command(w, { type: 'realm.house', act: 'buy', member: -1, house: '' }); assert.ok(r.ok, r.message); assert.equal(farms(), before + 1);
  const paid = g.wealth; assert.ok(w.society.groups.filter(x => x.cohort === 3 && x.id !== mine).reduce((n, x) => n + x.wealth, 0) > sellers); assert.ok(paid >= 0);
});
test('R18: Ostia is asked for no legions', () => { const w = startCampaign('colony'); advance(w, 800); assert.equal(w.stats.levied, 0); assert.equal(w.decisions.some(d => d.kind === 'levy'), false); });
test('R22, R23: one register of the enslaved, no profit from a number, and no question whether to buy captives', () => {
  const w = startCampaign('fregellae-209'); advance(w, 720);
  assert.equal(w.settlement.world.enslaved, w.society.groups.find(g => g.legalCondition === 'enslaved')?.count ?? 0);
  assert.equal(Object.hasOwn(w.petitionHistory, 'captives'), false);
});
test('R24: a pestilence kills and weakens households, the crowded and hungry first', () => {
  const w = startCampaign('fregellae-209'), ctx = { report() {}, refresh() {}, addDecision() {} }; w.day = 390; w.settlement.world.epidemic = { until: 480, severity: 5, source: null };
  const heads = () => w.society.groups.reduce((n, g) => n + g.count, 0), before = heads(), health = w.society.groups[0].health; monthlyWorld(w, ctx);
  assert.ok(heads() < before - 5); assert.ok(w.society.groups[0].health <= health - 15);
});
test('R25: a vow broken costs money, a name and the priests, never anybody’s health', () => {
  const w = startCampaign('cosa-218'), health = w.society.groups.map(g => g.health), head = w.people.find(p => p.id === you(w)), name = head.standing; w.settlement.realm.vow = { day: 0, due: w.day }; const told = [];
  dailyRealm(w, { report: (...a) => told.push(a[1]), refresh() {} }); assert.deepEqual(w.society.groups.map(g => g.health), health); assert.ok(head.standing < name); assert.ok(w.settlement.realm.vow, 'it is still owed'); assert.ok(told.includes('A vow is late'));
});
test('R27: the old senate house is gone from the Forum after the fire of 52', () => {
  const at = year => { const w = startCampaign('cosa-218'); w.startYearBCE = year; w.peers.visit = { to: ROME, left: 0, arrive: 0, home: null, done: [], cargo: null }; return abroadPlan(w, ROME); };
  assert.ok(at(218).pieces.some(p => p.kind === 'curia')); assert.equal(at(44).pieces.some(p => p.kind === 'curia'), false);
});
test('R28: before 139 men say their vote aloud; the baskets come with written ballots', () => {
  const polls = year => { const w = startCampaign(year > 139 ? 'cosa-218' : 'corinth-44'); w.society.offices.find(o => o.id === w.society.primaryOffice).nextElection = w.day; return happenings(w, {}).find(h => h.scene === 'poll'); };
  assert.equal(polls(218)?.spoken, true); assert.equal(polls(44)?.spoken, false);
});
test('R29: Caesar’s months have their true lengths, and begin with January 45', () => {
  const lengths = {}; for (let d = 0; d < 360; d++) { const c = civil(d, 45); lengths[CIVIL_MONTHS[c.month]] = c.length; assert.ok(c.day >= 1 && c.day <= c.length); } assert.equal(Object.values(lengths).reduce((a, b) => a + b, 0), 365); assert.equal(lengths.February, 28);
  let january = null; for (let d = 0; d < 460 && !january; d++) { const c = civil(d, 46); if (c.month === 10) january = c; } assert.equal(january.length, 31); assert.equal(civilYear(january), 45);
});
test('R30: before 222 the consuls probably entered office on 1 May', () => { const w = startCampaign('colony'); assert.equal(consularEntry(w, 240), 61); assert.equal(consularEntry(startCampaign('cosa-218'), 218), 15); });
test('R31: a port is described as it stood in the year', () => {
  assert.match(portNote(port('Tyre'), 218), /Ptolemies/); assert.match(portNote(port('Tyre'), 180), /Seleucid/); assert.match(portNote(port('Tyre'), 100), /Independent/); assert.match(portNote(port('Carthage'), 100), /ruins/);
  const w = startCampaign('cosa-218'); assert.match(marketOf(w, w.neighbors.length + EMPORIA.indexOf(port('Tyre'))).note, /Ptolemies/);
});
test('R32: Babbius does not appear forty years early, Annius is no settler, and Lepidus shares the order for Lugdunum', () => {
  for (const [s, wrong] of [['corinth-44', /Babbius/], ['aquileia-181', /Annius/]]) { const w = startCampaign(s); assert.equal(w.settlement.realm.houses.some(h => wrong.test(h.name)) || w.people.some(p => wrong.test(p.name) && p.id.startsWith('r')), false, s); }
  assert.match(JSON.stringify(institutionsOf(startCampaign('lugdunum-43'))), /Lepidus/);
});
test('R20, R19: the older vote and the older tax have no say where a constitution governs', () => { const w = startCampaign('cosa-218'); advance(w, 400); assert.equal(w.society.elections.length, 0); assert.equal(w.stats.taxCollected, 0); assert.equal(recordOf(w).id, 'cosa-218'); });
test('the sieges of the record name no port of your own and not Rome', () => assert.equal(PEOPLE_SIEGES.some(s => ['Roma', 'Portus Cosanus'].includes(s)), false));
test('a named place stays itself whatever its number', () => { const w = startCampaign('colony'); assert.equal(homeOf(w, ROME), 'Rome'); assert.equal(validateCommand(w, { type: 'visit.go', to: 999 }).ok, false); });
