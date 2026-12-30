import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, command, loadWorld, saveWorld, stateHash, validateCommand, validateWorld } from '../src/sim.js';
import { PARTS_OF_PAGE, STATIONS, openedBy, stationNow, tapsOf, waitsForTime } from '../src/first-days.js';
import { endingHTML } from '../src/hints-ui.js';
import { firstDaysWorld } from '../src/lesson-worlds.js';
import { isFirstDays } from '../src/lesson-seeds.js';
import { campaignNames, startCampaign } from '../src/new-campaign.js';
import { TOWNS, daysPlayed } from '../src/towns.js';
import { cisternOf, storyOver } from '../src/polity/first-days.js';
import { forecast, opinion } from '../src/polity/decrees.js';
import { freeParts, isYours, openCases, view } from '../src/polity/desk.js';
import { suggested } from '../src/polity/position.js';
import { personOf, you } from '../src/polity/state.js';
import { meetingPlace } from '../src/visit-ui.js';
import { lotAt } from '../src/happenings.js';

const now = { paused: true, walks: true, speaker: { name: 'Syrus' }, hub: () => 'council', tab: k => k, page: k => k, rail: k => k };
const mine = (w, kind) => openCases(w).find(c => c.kind === kind && isYours(w, c)), decide = (w, kind, pick = 0) => { const c = mine(w, kind), o = view(w, c).options.filter(o => !o.closed && !o.present).at(pick); const r = command(w, { type: 'polity.case', case: c.id, way: 'decide', option: typeof pick === 'string' ? pick : o.id, person: '' }); assert.ok(r.ok, r.message); };
const propose = w => { const r = command(w, suggested(w).find(o => o.command.purpose === 'water').command); assert.ok(r.ok, r.message); return w.constitution.motions.at(-1); };
/** The nearest councillor who is against it. */
const doubter = (w, m) => w.people.filter(p => p.roles.includes('council') && p.id !== you(w) && p.where === 'town' && opinion(w, p, m) < 0).sort((a, b) => opinion(w, b, m) - opinion(w, a, m))[0];
const reason = (w, m, person) => { const r = command(w, { type: 'polity.persuade', motion: m.id, person, how: 'reason', against: false }); assert.ok(r.ok, r.message); };

/** Plays the story as it is told: what each station asks for, and time where it waits. */
function play({ answer = 'promise', persuade = true, building = 'cistern', last = 'rope' } = {}) {
  const w = firstDaysWorld(), seen = new Set(), met = [];
  for (let i = 0; i < 200; i++) {
    const at = stationNow(w, seen); if (!at) return { w, met }; const { station } = at; if (met.at(-1) !== station.id) met.push(station.id);
    for (const t of tapsOf(w, station, now)) { assert.ok(t.at.length || t.ground || t.when, station.id); assert.doesNotMatch(`${t.why} ${t.press}`, /undefined|null|NaN/); }
    if (waitsForTime(w, station)) { advance(w, 1); continue; }
    switch (station.id) {
      case 'door': decide(w, 'newcomer-water', answer); break;
      case 'thirst': seen.add('overlay:thirsty'); break;
      case 'money': { const m = propose(w); if (!persuade && !w.constitution.votes.length) advance(w, 1); else assert.equal(forecast(w, m), 'Too close to call.'); break; }
      case 'voice': { const m = w.constitution.motions.at(-1); reason(w, m, doubter(w, m).id); break; }
      case 'ground': { const { tile, homes } = station.site(w), r = command(w, { type: 'build', building, tile }); assert.ok(r.ok, r.message); assert.ok(homes >= 2, 'it reaches houses without water'); break; }
      case 'builder': decide(w, mine(w, 'letting') ? 'letting' : 'approval'); break;
      case 'bucket': decide(w, 'newcomer-water', last); break;
    }
  }
  return assert.fail(`the story stays at ${met.at(-1)}`);
}

test('the story is told in eight stations and in less than a month, and whatever is answered it comes to its end', () => {
  for (const answer of ['promise', 'mule', 'no']) for (const last of ['drink', 'elder', 'rope']) {
    const { w, met } = play({ answer, last }); assert.deepEqual(met, STATIONS.map(s => s.id)); assert.ok(w.day <= 30, `${answer}: ${w.day} days`); assert.ok(storyOver(w)); validateWorld(w); assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w));
    assert.match(endingHTML(w, 'Narbo'), /will remember it\. So will .*who spoke against it.*What you have left behind.*On to Narbo.*Stay at Cosa/s); assert.doesNotMatch(endingHTML(w), /On to|undefined/);
  }
  assert.equal(cisternOf(play({ building: 'well' }).w).building, 'well', 'a well is water too');
});

test('one voice decides: without it the vote is lost, whoever is won turns it, and what was lost can be brought again', () => {
  const start = () => { const w = firstDaysWorld(); decide(w, 'newcomer-water'); return { w, m: propose(w) }; }, { w: lost } = start(); advance(lost, 1); const v = lost.constitution.votes.at(-1); assert.deepEqual([v.passed, v.for], [false, v.against]);
  const { w, m } = start(), against = w.people.filter(p => p.roles.includes('council') && p.where === 'town' && opinion(w, p, m) < 0 && opinion(w, p, m) > -9); assert.ok(against.length >= 4);
  for (const { id } of against) for (const how of ['reason', 'promise']) { const x = start(); assert.ok(command(x.w, { type: 'polity.persuade', motion: x.m.id, person: id, how, against: false }).ok); advance(x.w, 1); assert.equal(x.w.constitution.votes.at(-1).passed, true, `${id} ${how}`); }
  const { met } = play({ persuade: false }); assert.deepEqual(met, STATIONS.map(s => s.id), 'the second time it passes');
  const again = tapsOf(lost, STATIONS[2], now).map(t => t.why).join(' '); assert.match(again, /that is a no/); assert.equal(stationNow(lost, new Set(['overlay:thirsty'])).station.id, 'money', 'it leads back to the proposal');
});

test('while it is told nobody else comes, what either of the two could settle is yours, and afterwards the town is as any other', () => {
  const { w } = play(), kinds = new Set(w.desk.cases.map(c => c.kind)); assert.deepEqual([...kinds].sort(), ['approval', 'letting', 'newcomer-water']); assert.ok(w.desk.cases.every(c => c.owner === you(w))); const over = w.day;
  for (let i = 0; i < 90; i++) { for (const c of openCases(w).filter(c => isYours(w, c))) for (const o of view(w, c)?.options.filter(o => !o.closed && !o.present) ?? []) if (command(w, { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' }).ok) break; advance(w, 1); }
  const later = w.desk.cases.filter(c => c.opened > over); assert.ok(later.length >= 3, 'then people come'); assert.ok(later[0].opened - over >= 4, 'but not on the next day'); assert.ok(!later.some(c => c.kind === 'newcomer-water'));
});

test('the story left lying does not stop the town for ever', () => {
  const w = firstDaysWorld(); for (let i = 0; i < 200; i++) advance(w, 1); assert.ok(w.desk.cases.some(c => c.kind !== 'newcomer-water'), 'somebody else has come'); validateWorld(w);
});

test('the man comes to the door, and at the end he stands beside what was built', () => {
  const w = firstDaysWorld(), c = mine(w, 'newcomer-water'); assert.equal(meetingPlace(c, view(w, c)), 'own'); assert.equal(personOf(w, c.data.man).interest, 'new');
  const seen = new Set(['overlay:thirsty']); decide(w, 'newcomer-water'); const m = propose(w); reason(w, m, doubter(w, m).id); advance(w, 1); command(w, { type: 'build', building: 'cistern', tile: STATIONS[5].site(w).tile });
  while (stationNow(w, seen).station.id !== 'bucket' || !mine(w, 'newcomer-water')) { for (const k of ['letting', 'approval']) if (mine(w, k)) decide(w, k); advance(w, 1); }
  const end = mine(w, 'newcomer-water'); assert.equal(lotAt(meetingPlace(end, view(w, end))), cisternOf(w).tile); assert.equal(lotAt('own'), null); assert.equal(lotAt(undefined), null);
});

test('the page is opened part by part, and only in this one campaign', () => {
  const all = STATIONS.flatMap(s => s.opens); assert.equal(new Set(all).size, all.length); for (const key of all) assert.ok(PARTS_OF_PAGE.includes(key), key); assert.equal(openedBy(0).size, 0); assert.deepEqual([...openedBy(STATIONS.length - 1)].sort(), [...all].sort());
  for (const s of STATIONS) assert.ok(s.title && s.wish.length > 20 && s.wish.length < 90, s.id);
  for (const id of campaignNames()) { const w = startCampaign(id); assert.equal(isFirstDays(w), false); assert.equal(stationNow(w, new Set()), null); }
});

test('a day that is full does not stop it: what was ordered is done tomorrow', () => {
  const w = firstDaysWorld(); decide(w, 'newcomer-water'); for (const [i] of w.country.entries()) if (freeParts(w) > 1) command(w, { type: 'polity.inspect', district: i }); const m = w.people.find(p => p.roles.includes('council') && p.id !== you(w) && p.where === 'town'); while (freeParts(w) > 0) assert.ok(command(w, { type: 'polity.canvass', person: m.id, office: 'chief-magistrate', how: 'greet' }).ok);
  const order = suggested(w).find(o => o.command.purpose === 'water').command; assert.ok(validateCommand(w, order).ok); command(w, order); const at = stationNow(w, new Set(['overlay:thirsty'])); assert.equal(at.station.id, 'voice'); assert.equal(waitsForTime(w, at.station), true); advance(w, 1); assert.equal(w.constitution.motions.length, 1);
});

test('no campaign begins with somebody at the door, and no two worlds begin alike', () => {
  const first = new Map();
  for (const id of campaignNames()) for (let era = 0; era <= (TOWNS[id]?.eras?.length ?? 0); era++) for (const seed of [240, 7, 99]) {
    const w = startCampaign(id, { era, seed }); assert.equal(openCases(w).filter(c => isYours(w, c)).length, 0, `${id}:${era} is quiet on the first morning`); let day = null, kind = ''; while (day === null && daysPlayed(w) < 50) { advance(w, 1); const c = openCases(w).find(c => isYours(w, c)); if (c) { day = daysPlayed(w); kind = c.kind; } }
    assert.ok(day === null || day >= 4, `${id}:${era} seed ${seed}: ${kind} on day ${day}`); assert.ok(day !== null && day <= 42, `${id}:${era} seed ${seed}: nobody comes for ${day} days`); if (!first.has(id + era)) first.set(id + era, new Set()); first.get(id + era).add(`${kind}/${day}`);
  }
  assert.ok([...first.values()].filter(s => s.size > 1).length > first.size * .8, 'another seed is another beginning');
});
