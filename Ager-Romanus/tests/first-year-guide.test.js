import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, command, getBuildings, loadWorld, saveWorld, stateHash, validateCommand, validateWorld } from '../src/sim.js';
import { CHAPTERS, PARTS_OF_PAGE, currentStep, markedGround, newGuide, opened, readGuide, recordSteps, sight, tomorrow } from '../src/first-year.js';
import { courseHTML, guideCard, guideStrip, settlersHTML, stakesLines, yearPanel, yearVerdict } from '../src/first-year-ui.js';
import { siteCheck } from '../src/works-impact.js';
import { ownerPlots, settlerConditions } from '../src/town-feedback.js';
import { readProgress } from '../src/lessons-ui.js';
import { campaignNames, startCampaign } from '../src/new-campaign.js';
import { startCampaign as freeTown } from './helpers/free-town.mjs';
import { pages } from './helpers/pages.mjs';
import { TOWNS, daysPlayed, openingDay } from '../src/towns.js';
import { LESSONS } from '../src/lessons.js';
import { lessonWorld } from '../src/lesson-worlds.js';
import { PURPOSES } from '../src/polity/purposes.js';
import { eligible, nextPoll } from '../src/polity/government.js';
import { agents, freeParts, isYours, openCases, view } from '../src/polity/desk.js';
import { inquestView } from '../src/polity/inquest.js';
import { suggested } from '../src/polity/position.js';
import { rulings } from '../src/grain-case.js';
import { HOUSE, personOf, you } from '../src/polity/state.js';

const able = (w, order) => validateCommand(w, order).ok;
/** What a player does who carries out each step with the first thing that is allowed. */
const DO = {
  answer: w => openCases(w).filter(c => isYours(w, c)).flatMap(c => view(w, c).options.map(o => ({ type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' }))),
  go: w => w.country.map(d => ({ type: 'polity.inspect', district: d.id })),
  charge: w => agents(w).map(p => ({ type: 'polity.mandate', to: p.id, scope: 'estate', ceiling: 80, reserve: 800, report: 'above-loss' })),
  propose: w => Object.entries(PURPOSES).flatMap(([purpose, { budget, grain: limit }]) => [{ type: 'polity.propose', purpose, budget, limit, fund: 'public' }, ...w.people.map(p => ({ type: 'polity.ask', purpose, budget, limit, fund: 'public', person: p.id }))]),
  talk: w => w.constitution.motions.flatMap(m => w.people.map(p => ({ type: 'polity.persuade', motion: m.id, person: p.id, how: 'reason', against: false }))),
  write: w => [{ type: 'polity.estate', act: 'use', what: 'grain:hold', person: '' }],
  measure: w => { const { round, file, clues } = inquestView(w); return clues.size ? [{ type: 'polity.inquest', file: round, act: 'judge', index: file.cause, amount: file.size * 16, ruling: Object.keys(rulings[file.cause])[0] }] : [{ type: 'polity.inquest', file: round, act: 'read', index: file.cause }]; },
  work: w => suggested(w).map(o => o.command).filter(c => PURPOSES[c.purpose].affair === 'works'),
  bids: w => openCases(w).filter(c => c.kind === 'letting' && isYours(w, c)).flatMap(c => view(w, c).options.map(o => ({ type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' }))),
  learn: w => w.neighbors.map((_, i) => ({ type: 'polity.neighbour', neighbor: i, act: 'learn' })).concat(w.neighbors.map((_, i) => ({ type: 'polity.neighbour', neighbor: i, act: 'back' }))),
  stand: w => Object.keys(w.constitution.offices).filter(o => eligible(w, personOf(w, you(w)), o)).concat(nextPoll(w)?.office ?? []).flatMap(office => [you(w), ''].map(person => ({ type: 'polity.stand', office, person: person || 'nobody' }))),
  canvass: w => w.people.filter(p => p.household !== HOUSE).map(p => ({ type: 'polity.canvass', person: p.id, office: nextPoll(w).office, how: 'greet' })),
};
function play(w) {
  const guide = newGuide(), seen = new Set(), log = [];
  for (let i = 0; i < 3000; i++) {
    recordSteps(w, guide, seen); const now = currentStep(w, guide, seen); if (!now) return { guide, log };
    const { step, chapter } = now, key = `${chapter.id}/${step.id}`; if (log.at(-1)?.key !== key) log.push({ key, day: w.day });
    if (step.kind === 'see' || step.kind === 'page') { seen.add(`step:${step.id}`); continue; }
    if (step.kind === 'look') { seen.add(sight(chapter.id, step.view ? 'view' : 'overlay', step.view ?? step.overlay)); continue; }
    // A step that waits for tomorrow, or for somebody to come, is slept on.
    if (step.kind === 'time' || step.idle?.(w) || tomorrow(w, step, freeParts)) { advance(w, 1); if (w.day - log.at(-1).day > 400) assert.fail(`${w.options.scenario}: ${key} never comes`); continue; }
    const ground = markedGround(w, step), order = step.tool ? ground && { type: 'build', building: step.tool, tile: ground.tile } : DO[step.id]?.(w).find(o => able(w, o));
    // What cannot be done today can be done tomorrow: the day is full, or the man is out of town.
    if (order && able(w, order)) command(w, order); else advance(w, 1);
    if (w.day - log.at(-1).day > 200) assert.fail(`${w.options.scenario}: ${key} cannot be done`);
  }
  return assert.fail(`${w.options.scenario}: the year never ends`);
}

test('the first year can be learnt to its end in every opening, whatever the player is there', () => {
  for (const scenario of campaignNames()) for (let era = 0; era <= (TOWNS[scenario]?.eras?.length ?? 0); era++) {
    const w = startCampaign(scenario, { era }), { log } = play(w); validateWorld(w);
    assert.ok(daysPlayed(w) <= 420, `${scenario}:${era} ends after ${daysPlayed(w)} days`); assert.ok(log.length >= 12, `${scenario}:${era} asks for ${log.length} things`);
    const whole = log.find(x => x.key.startsWith('beyond/')).day - openingDay(w); assert.ok(whole <= 60, `${scenario}:${era} shows the whole of the page in two months: ${whole}`);
  }
});

test('an order on a full day waits for tomorrow, and the guide with it: nothing is counted as done that has not been done', () => {
  const w = startCampaign('cosa-218', { era: 1 }), go = CHAPTERS.find(c => c.id === 'day').steps.find(s => s.id === 'go'); while (freeParts(w) > 1) command(w, DO.answer(w).concat(DO.charge(w), DO.propose(w)).find(o => able(w, o)));
  assert.equal(tomorrow(w, go, freeParts), false); command(w, DO.go(w).find(o => able(w, o))); assert.equal(go.done(w), false, 'he has not ridden yet'); assert.equal(tomorrow(w, go, freeParts), true); assert.match(go.text(w), /tomorrow/); advance(w, 1); assert.equal(go.done(w), true);
});

test('the page is opened part by part, every part once, and all of it when the player asks', () => {
  const w = startCampaign('cosa-218', { era: 1 }), guide = newGuide(), first = currentStep(w, guide, new Set()); assert.deepEqual([...opened(guide, first)], ['hub:council']); assert.equal(new Set(PARTS_OF_PAGE).size, PARTS_OF_PAGE.length);
  assert.deepEqual([...opened(guide, { index: CHAPTERS.length - 1 })].sort(), [...PARTS_OF_PAGE].sort()); assert.equal(opened({ ...guide, all: true }, first), null); assert.equal(opened(guide, null), null);
  for (const hub of ['council', 'town', 'people', 'records', 'trade']) assert.ok(PARTS_OF_PAGE.includes(`hub:${hub}`), hub); for (const l of LESSONS) assert.ok(CHAPTERS.some(c => c.practice === l.id), `${l.id} is practised somewhere`);
});

test('the ground marked for a well is ground the rules allow, and serves houses that none reaches', () => {
  const step = CHAPTERS.flatMap(c => c.steps).find(s => s.site); assert.equal(step.skip(startCampaign('cosa-218', { era: 1 })), true, 'nobody is sent to dig before water has been voted');
  const w = lessonWorld(LESSONS[2]), forum = w.map.tiles.find(t => t.building?.type === 'forum'), ground = markedGround(w, step);
  assert.equal(step.skip(w), false); assert.ok(ground.homes > 0 && ground.cells.includes(ground.tile)); assert.match(step.text(w, ground), new RegExp(`serve ${ground.homes} house`));
  for (const id of ground.cells) { const t = w.map.tiles[id]; assert.ok(siteCheck(w, step.tool, id).ok && !t.road && Math.max(Math.abs(t.x - forum.x), Math.abs(t.y - forum.y)) > 2, String(id)); }
});

test('nothing but a road, a gate or an arch may be placed on a street', () => {
  const w = freeTown('colony'), defs = getBuildings(w), street = w.map.tiles.find(t => t.road && t.owner === 'public' && !t.building && able(w, { type: 'build', building: 'well', tile: t.id }));
  assert.ok(street, 'the rules by themselves would allow it');
  for (const [key, d] of Object.entries(defs)) if (d.placeable && !['road', 'bridge', 'wall', 'arch'].includes(key)) assert.equal(siteCheck(w, key, street.id).code, 'STREET', key);
  assert.notEqual(siteCheck(w, 'wall', street.id).code, 'STREET');
});

test('a guide leaves the campaign as it was, keeps what is done and survives a damaged record', () => {
  const w = startCampaign('cosa-218', { era: 1 }), hash = stateHash(w), guide = newGuide(), seen = new Set(), now = currentStep(w, guide, seen);
  assert.equal(now.chapter.id, 'door'); assert.match(guideCard(w, now, { ground: null, speaker: null, paused: true, compact: false, folded: false }), /1 of 11.*Somebody at your door.*Go on/s); assert.equal(stateHash(w), hash);
  seen.add('step:signs'); assert.deepEqual(recordSteps(w, guide, seen), ['door/signs']); assert.equal(currentStep(w, guide, seen).step.id, 'answer');
  assert.match(yearPanel(guide, now, {}), /Learning the game.*Practise/s); assert.doesNotMatch(courseHTML(null, null), /class="done"/, 'nobody has learnt what he was not taught'); assert.match(yearVerdict(w), /Your first year is over/);
  for (let i = 0; i < 60; i++) { const next = currentStep(w, guide, seen); if (next) guide.skipped.push(`${next.chapter.id}/${next.step.id}`); }
  assert.equal(currentStep(w, guide, seen), null, 'every step can be skipped'); recordSteps(w, guide, seen); assert.equal(courseHTML(guide, null).match(/class="done"/g).length, CHAPTERS.length);
  assert.deepEqual(readProgress(JSON.stringify({ guides: { a: { done: ['day/go', 3], ended: 1 }, b: null, c: { done: 'x' } } })).guides, { a: { done: ['day/go'], skipped: [], folded: false, all: true, ended: true, judged: false } }, 'a guide begun in 5.0.2 has the whole page open');
  assert.equal(readGuide(undefined), null); assert.deepEqual(readGuide(newGuide()), newGuide()); assert.equal(stateHash(loadWorld(saveWorld(w))), hash);
});

test('in every opening the course can be followed to its end, and its card is drawn at every step', () => {
  for (const id of campaignNames()) for (let era = 0; era <= (TOWNS[id]?.eras?.length ?? 0); era++) {
    const w = startCampaign(id, { seed: 240, era }), guide = newGuide(), seen = new Set(), met = new Set();
    for (let now; now = currentStep(w, guide, seen);) {
      const key = `${now.chapter.id}/${now.step.id}`, at = { ground: markedGround(w, now.step), speaker: w.people[0], paused: true, compact: false, folded: false }; assert.ok(!met.has(key), `${id}: ${key} comes again`); met.add(key);
      for (const html of [guideCard(w, now, at), guideStrip(w, now, { ...at, here: false }), yearPanel(guide, now, {})]) assert.doesNotMatch(html, /undefined|NaN|\[object/, `${id}: ${key}`); guide.skipped.push(key);
    }
    assert.ok(met.size > 12, `${id}: ${met.size} steps`);
  }
});

test('what a page is opened for stands on it, so that it can be lit', () => {
  const html = new Map(pages(startCampaign('cosa-218', { seed: 240, era: 1 })));
  for (const s of CHAPTERS.flatMap(c => c.steps).filter(s => s.kind === 'page')) for (const target of s.target) assert.match(html.get(s.panel), new RegExp(`class="(?:[^"]* )?${target.match(/\.([\w-]+)[^.]*$/)[1]}[ "]`), `${s.id}: ${target}`);
});

test('every step names what the player should do, and every chapter says what it rests on', () => {
  const w = startCampaign('cosa-218', { era: 1 });
  for (const c of CHAPTERS) {
    assert.ok(c.lesson.length > 40 && c.lesson.length < 230 && c.source.length > 40, c.id); assert.equal(c.flow.length, 4);
    for (const s of c.steps) assert.ok(s.text(w, null).length > 12 && s.text(w, null).length < 240 && (['time', 'see'].includes(s.kind) || s.label) && (s.kind !== 'page' || s.here), `${c.id}/${s.id}`);
  }
});

test('the briefing says who you are and who decides; what brings settlers follows the rules', () => {
  assert.match(stakesLines(startCampaign('cosa-218', { era: 1 })).join(' '), /quaestor in his first year.*You may bring before the council: public money.*You can only ask for these.*special levies/s);
  assert.match(stakesLines(startCampaign('tarraco-218')).join(' '), /Gnaeus|commander|general/i); assert.match(stakesLines(startCampaign('colony')).join(' '), /no office|Rome/i);
  const w = startCampaign('cosa-218', { era: 1 }); assert.ok(settlerConditions(w).some(c => c.id === 'harvest' && !c.met)); assert.ok(ownerPlots(w).length > 0);
  assert.match(settlersHTML(w), /of 5 still missing.*What is said of the town decides how many come/s); assert.doesNotMatch(settlersHTML(w), /ration|goodwill/i);
});
