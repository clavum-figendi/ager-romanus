import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, command, getBuildings, loadWorld, saveWorld, stateHash, validateCommand, validateWorld } from '../src/sim.js';
import { CHAPTERS, hintFor, showable, stepNow } from '../src/hints.js';
import { LEVELS, courseHTML, levelOf, levelsHTML, settlersHTML, stakesLines } from '../src/hints-ui.js';
import { waterSite } from '../src/good-ground.js';
import { siteCheck } from '../src/works-impact.js';
import { ownerPlots, settlerConditions } from '../src/town-feedback.js';
import { readProgress } from '../src/lessons-ui.js';
import { campaignNames, startCampaign } from '../src/new-campaign.js';
import { startCampaign as freeTown } from './helpers/free-town.mjs';
import { pages } from './helpers/pages.mjs';
import { TOWNS } from '../src/towns.js';
import { LESSONS } from '../src/lessons.js';
import { lessonWorld } from '../src/lesson-worlds.js';
import { isYours, openCases, view } from '../src/polity/desk.js';

const able = (w, order) => validateCommand(w, order).ok, now = { paused: true, walks: true, speaker: null, hub: () => 'town', tab: k => k, page: k => k, rail: k => k };
const openings = campaignNames().flatMap(id => Array.from({ length: (TOWNS[id]?.eras?.length ?? 0) + 1 }, (_, era) => [id, era]));

test('no hint comes in the first days of a campaign, never two in a week, and each of them once', () => {
  for (const [id, era] of openings) {
    const w = startCampaign(id, { era }), learnt = [], told = []; let last = -10;
    for (let d = 0; d < 200; d++) {
      const c = hintFor(w, learnt, last, new Set(), now);
      if (c) { if (c.id !== 'alarm') { assert.ok(w.day >= 5, `${id}: ${c.id} on day ${w.day}`); assert.ok(w.day - last >= 7, `${id}: two hints in a week`); } told.push(c.id); learnt.push(c.id); last = w.day; }
      for (const x of openCases(w).filter(x => isYours(w, x))) for (const o of view(w, x)?.options.filter(o => !o.present && !o.closed) ?? []) if (command(w, { type: 'polity.case', case: x.id, way: 'decide', option: o.id, person: '' }).ok) break;
      advance(w, 1);
    }
    assert.equal(new Set(told).size, told.length); assert.ok(told.length >= 4, `${id}:${era} ${told}`);
  }
});

test('whoever has done a thing by himself is not told how, and a hint changes nothing in the campaign', () => {
  const w = startCampaign('cosa-218', { era: 1 }), hash = stateHash(w); advance(w, 60); const copy = loadWorld(saveWorld(w)), first = hintFor(w, [], 0, new Set(), now);
  assert.ok(first); for (const c of CHAPTERS) { c.when(w); for (const s of c.steps) { s.skip?.(w, now); s.done(w, new Set()); s.taps(w, now); } } assert.equal(stateHash(w), stateHash(copy)); assert.notEqual(stateHash(w), hash);
  const land = CHAPTERS.find(c => c.id === 'land'); while (!land.when(w)) advance(w, 1); assert.ok(stepNow(w, land, new Set(), now)); assert.ok(showable(w, now).includes('land'));
  assert.ok(command(w, { type: 'polity.estate', act: 'use', what: 'grain:hold', person: '' }).ok); assert.equal(stepNow(w, land, new Set(), now), null); assert.ok(!showable(w, now).includes('land'));
});

test('a raid and a quarrel come before everything else', () => {
  const w = startCampaign('cosa-218', { era: 1 }); advance(w, 60); w.constitution.raid = { over: false, arrives: w.day + 9 }; assert.equal(hintFor(w, [], w.day - 1, new Set(), now).id, 'alarm', 'it does not wait for the week to be over');
  assert.notEqual(hintFor(w, ['alarm'], 0, new Set(), now)?.id, 'alarm'); assert.equal(hintFor(w, CHAPTERS.map(c => c.id), 0, new Set(), now), null);
});

test('what a page is opened for stands on it, so that it can be lit', () => {
  const w = startCampaign('cosa-218', { seed: 240, era: 1 }), html = new Map(pages(w)); let read = 0;
  for (const s of CHAPTERS.flatMap(c => c.steps)) for (const t of s.taps(w, now).filter(t => t.go)) for (const at of t.at) { const [, panel, name] = /data-panel="([\w:]+)"\] \.([\w-]+)/.exec(at); read++; assert.match(html.get(panel), new RegExp(`class="(?:[^"]* )?${name}[ "]`), `${panel} ${name}`); }
  assert.ok(read >= 6, `${read} pages to be read`);
});

test('every step says what is to be pressed, and every chapter what it rests on', () => {
  const w = startCampaign('cosa-218', { era: 1 });
  for (const c of CHAPTERS) {
    assert.ok(c.lesson.length > 40 && c.lesson.length < 230 && c.source.length > 40, c.id); assert.equal(c.flow.length, 4); assert.ok(c.steps.length && c.steps.length < 4);
    for (const s of c.steps) for (const t of s.taps(w, now)) { assert.ok(t.press || t.go, `${c.id}/${s.id}: ${t.at}`); assert.ok(t.press.length < 60 && t.why.length < 200, `${c.id}/${s.id}: ${t.press} ${t.why}`); assert.ok(t.at.length || t.ground, `${c.id}/${s.id}`); }
  }
  for (const l of LESSONS) assert.ok(CHAPTERS.some(c => c.practice === l.id), `${l.id} is practised somewhere`);
});

test('the ground marked for a well is ground the rules allow, and serves houses that none reaches', () => {
  const w = lessonWorld(LESSONS[2]), forum = w.map.tiles.find(t => t.building?.type === 'forum'), ground = waterSite(w, 'well'); assert.ok(ground.homes > 0 && ground.cells.includes(ground.tile));
  for (const id of ground.cells) { const t = w.map.tiles[id]; assert.ok(siteCheck(w, 'well', id).ok && !t.road && Math.max(Math.abs(t.x - forum.x), Math.abs(t.y - forum.y)) > 2, String(id)); }
});

test('nothing but a road, a gate or an arch may be placed on a street', () => {
  const w = freeTown('colony'), defs = getBuildings(w), street = w.map.tiles.find(t => t.road && t.owner === 'public' && !t.building && able(w, { type: 'build', building: 'well', tile: t.id }));
  assert.ok(street, 'the rules by themselves would allow it');
  for (const [key, d] of Object.entries(defs)) if (d.placeable && !['road', 'bridge', 'wall', 'arch'].includes(key)) assert.equal(siteCheck(w, key, street.id).code, 'STREET', key);
  assert.notEqual(siteCheck(w, 'wall', street.id).code, 'STREET');
});

test('progress survives damage, and what was learnt in a guided year is still known', () => {
  assert.deepEqual(readProgress(null), { lessons: {}, campaigns: {}, learnt: [] }); assert.deepEqual(readProgress('{"learnt":["door",3,"nonsense","door"]}').learnt, ['door']); assert.deepEqual(readProgress('nonsense').learnt, []); assert.deepEqual(readProgress('null').learnt, []);
  assert.deepEqual(readProgress(JSON.stringify({ guides: { a: { done: ['door/signs', 'door/answer', 'day/page-day', 3] }, b: null, c: { done: 'x' }, d: { done: ['hands/charge'] } }, lessons: { 'lesson-1': true } })), { lessons: { 'lesson-1': true }, campaigns: {}, learnt: ['door', 'day', 'hands'] });
});

test('the list of what there is to know, and the choice of how much is explained', () => {
  const w = startCampaign('cosa-218', { era: 1 }), html = courseHTML(w, { learnt: ['door'], practised: { 'lesson-1': true }, shown: ['land'] });
  assert.equal(html.match(/<strong>/g).length, CHAPTERS.length); assert.equal(html.match(/class="done"/g).length, 1); assert.equal(html.match(/data-action="hint-show"/g).length, 1); assert.equal(html.match(/data-action="lesson"/g).length, LESSONS.length); assert.doesNotMatch(html, /undefined|NaN|\[object/); assert.doesNotMatch(courseHTML(null), /class="done"|hint-show|undefined/);
  assert.equal(levelOf({}), 'goal', 'whoever has not been asked gets no hints'); for (const id of Object.keys(LEVELS)) assert.equal(levelOf({ hints: id }), id); assert.equal(levelOf({ hints: 'toString' }), 'goal');
  assert.match(levelsHTML('Narbo, 118 BCE'), /data-level="full".*data-level="short".*data-level="goal".*Go to Narbo, 118 BCE at once/s); assert.match(levelsHTML(''), /Not now/); assert.doesNotMatch(levelsHTML('<b>'), /at once<\/b>|<b> at once/);
});

test('the briefing says who you are and who decides; what brings settlers follows the rules', () => {
  assert.match(stakesLines(startCampaign('cosa-218', { era: 1 })).join(' '), /quaestor in his first year.*You may bring before the council: public money.*You can only ask for these.*special levies/s);
  assert.match(stakesLines(startCampaign('tarraco-218')).join(' '), /Gnaeus|commander|general/i); assert.match(stakesLines(startCampaign('colony')).join(' '), /no office|Rome/i);
  const w = startCampaign('cosa-218', { era: 1 }); validateWorld(w); assert.ok(settlerConditions(w).some(c => c.id === 'harvest' && !c.met)); assert.ok(ownerPlots(w).length > 0);
  assert.match(settlersHTML(w), /of 5 still missing.*What is said of the town decides how many come/s); assert.doesNotMatch(settlersHTML(w), /ration|goodwill/i);
});
