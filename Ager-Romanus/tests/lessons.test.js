import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { LESSONS, lessonOf, nextLesson, goalStatus, CAMPAIGN_GOALS, standing } from '../src/lessons.js';
import { LESSON_SEEDS } from '../src/lesson-seeds.js';
import { lessonWorld } from '../src/lesson-worlds.js';
import { readProgress, goalsFor, goalsPanel } from '../src/lessons-ui.js';
import { sceneArtURL } from '../src/city-sprites.js';
import { bundledContent } from '../src/bundled-content.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { agents, isYours, openCases, view } from '../src/polity/desk.js';
import { HOUSE, holdersOf, officesOf, you } from '../src/polity/state.js';
import { nextPoll, prospects } from '../src/polity/government.js';
import { siteCheck } from '../src/works-impact.js';
import { harvestDay } from '../src/polity/fields.js';

const give = (w, order) => { const r = sim.command(w, order); assert.ok(r.ok, `${order.type}: ${r.message}`); return r; };
const able = (w, order) => sim.validateCommand(w, order).ok;
const settle = (w, c, way = 'decide', option = view(w, c).options.find(o => able(w, { type: 'polity.case', case: c.id, way: 'decide', option: o.id, person: '' }))?.id ?? '') => give(w, { type: 'polity.case', case: c.id, way, option: way === 'go' ? '' : option, person: '' });
const mine = w => openCases(w).filter(c => isYours(w, c));
const until = (w, test, limit = 200) => { for (let i = 0; i < limit && !test(w); i++) sim.advance(w, 1); assert.ok(test(w), `not within ${limit} days`); };
/** What a player who follows each briefing does; the rest is waiting. */
const PLAY = {
  'lesson-1': w => {
    const chest = () => openCases(w).find(c => c.kind === 'chest-short');
    settle(w, chest(), 'go'); sim.advance(w, 1); settle(w, chest()); until(w, () => w.day >= 9);
  },
  'lesson-2': w => {
    give(w, { type: 'polity.propose', purpose: 'store', budget: 60, limit: 300, fund: 'public' });
    const motion = w.constitution.motions.at(-1), council = w.people.filter(p => p.roles.includes('council') && p.household !== HOUSE);
    let spoken = 0; for (const p of council) { const order = { type: 'polity.persuade', motion: motion.id, person: p.id, how: 'reason', against: false }; if (spoken < 2 && able(w, order)) { give(w, order); spoken++; } }
    assert.equal(spoken, 2);
    const decree = () => w.constitution.decrees.find(d => d.proposer === you(w) && d.terms.purpose === 'store'); until(w, decree, 10);
    give(w, { type: 'polity.carry', decree: decree().id, quantity: 50 });
  },
  'lesson-3': w => {
    const tile = w.map.tiles.find(t => t.owner === 'public' && siteCheck(w, 'well', t.id).ok && able(w, { type: 'build', building: 'well', tile: t.id })); give(w, { type: 'build', building: 'well', tile: tile.id });
    let laid = 0; for (const t of w.map.tiles) if (laid < 5 && able(w, { type: 'build', building: 'road', tile: t.id })) { give(w, { type: 'build', building: 'road', tile: t.id }); laid++; }
    assert.equal(laid, 5);
    for (let i = 0; i < 200 && !w.constitution.contracts.some(x => x.building === 'well' && x.state === 'done'); i++) { for (const c of mine(w)) if (['letting', 'approval'].includes(c.kind)) settle(w, c); sim.advance(w, 1); }
  },
  'lesson-4': w => {
    give(w, { type: 'polity.inspect', district: 1 });
    const store = () => w.constitution.decrees.find(d => d.terms.purpose === 'store' && !d.closed && d.proposer === you(w));
    for (let i = 0; i < 60; i++) { const d = store(), order = d && { type: 'polity.carry', decree: d.id, quantity: 60 }; if (i % 8 === 1 && order && able(w, order)) give(w, order); sim.advance(w, 1); }
  },
  'lesson-5': w => {
    const [district, field] = w.country.flatMap(d => d.fields.map((f, i) => [d, i, f])).find(([, , f]) => f.tenure === 'yours');
    give(w, { type: 'polity.field', district: district.id, field, plan: 'rest' }); give(w, { type: 'polity.estate', act: 'use', what: 'grain:hold', person: '' });
    give(w, { type: 'polity.mandate', to: agents(w)[0].id, scope: 'estate', ceiling: 40, reserve: 0, report: 'after' });
    until(w, () => w.day > harvestDay(w));
  },
  'lesson-6': w => {
    give(w, { type: 'polity.stand', office: 'chief-magistrate', person: you(w) });
    const mate = w.people.find(p => able(w, { type: 'polity.pair', office: 'chief-magistrate', person: p.id })); give(w, { type: 'polity.pair', office: 'chief-magistrate', person: mate.id });
    let met = 0; for (let i = 0; i < 20 && met < 3; i++) { const p = w.people.find(x => x.household !== HOUSE && able(w, { type: 'polity.canvass', person: x.id, office: 'chief-magistrate', how: 'greet' })); if (p) { give(w, { type: 'polity.canvass', person: p.id, office: 'chief-magistrate', how: 'greet' }); met++; } sim.advance(w, 1); }
    until(w, () => w.constitution.polls.some(r => r.office === 'chief-magistrate'), 60);
  },
  'lesson-7': w => {
    give(w, { type: 'realm.garrison', size: 20 });
    const street = w.map.tiles.find(t => t.road && able(w, { type: 'quarter', duty: 'fire', tile: t.id })); give(w, { type: 'quarter', duty: 'fire', tile: street.id });
    until(w, () => w.day > 20 && !w.settlement.world.threats.length, 90);
  },
  'lesson-8': w => {
    const at = w.neighbors.findIndex((n, i) => able(w, { type: 'polity.neighbour', neighbor: i, act: 'learn' })); give(w, { type: 'polity.neighbour', neighbor: at, act: 'learn' }); sim.advance(w, 1); give(w, { type: 'polity.neighbour', neighbor: at, act: 'promise' });
    give(w, { type: 'polity.stake', merchant: w.constitution.merchants[0].person, coins: 40 }); sim.advance(w, 1); give(w, { type: 'visit.go', to: at });
    until(w, () => w.peers.visit === null, 60);
  },
};

test('the seeds by which the rules know a prepared morning are those of the lessons', () => { assert.deepEqual(LESSONS.map(l => l.seed), [...LESSON_SEEDS]); });
test('every lesson opens with nothing done and is finished by doing what it says', () => {
  for (const l of LESSONS) {
    const w = lessonWorld(l), ui = { seen: new Set(l.panels.map(k => `panel:${k}`)) };
    assert.equal(lessonOf(w), l); sim.validateWorld(w);
    assert.ok(goalStatus(w, l.goals, { seen: new Set() }).every(g => !g.met), `${l.id} opens with everything to do`);
    PLAY[l.id](w); sim.validateWorld(w);
    assert.deepEqual(goalStatus(w, l.goals, ui).filter(g => !g.met).map(g => g.id), [], l.id);
    assert.equal(sim.stateHash(sim.loadWorld(sim.saveWorld(w))), sim.stateHash(w));
  }
});

test('a lesson shows only pages and tools that exist, has a painting, and leads on to the next', () => {
  const pages = new Set(['day', 'desk', 'government', 'faces', 'water', 'books', 'country', 'estate', 'weather', 'almanac', 'familia', 'realm:house', 'posts', 'realm:arms', 'quarter', 'region', 'realm:trade', 'journeys']);
  for (const [i, l] of LESSONS.entries()) {
    const w = lessonWorld(l);
    assert.ok(l.tools.every(k => Object.hasOwn(sim.getBuildings(w), k)) && l.panels.every(k => pages.has(k)), l.id);
    assert.ok(sceneArtURL(l.art), `${l.id} painting`);
    assert.equal(nextLesson(l), LESSONS[i + 1] ?? null);
    assert.match(goalsPanel(w, { seen: new Set() }, { lessons: {}, campaigns: {} }), /<h3>Goals<\/h3>/);
  }
  assert.equal(lessonOf(sim.createWorld(LESSONS[0].seed)), null, 'an older world with the seed of a lesson is no lesson');
});

test('campaign goals start open, judge the term, and standing is a bounded read-only score', () => {
  const catalogue = expandedContent(frontierContent(bundledContent()));
  for (const id of Object.keys(CAMPAIGN_GOALS)) {
    const w = sim.createWorld(5, { scenario: id, content: catalogue }), hash = sim.stateHash(w);
    const set = goalsFor(w, { seen: new Set() }, { lessons: {}, campaigns: {} });
    assert.ok(set.goals.every(g => g.state === 'open'), id);
    const s = standing(w);
    assert.ok(s.score >= 0 && s.score <= 100 && s.parts.reduce((n, p) => n + p.weight, 0) === 100);
    assert.equal(sim.stateHash(w), hash);
  }
  const w = sim.createWorld(5, { scenario: 'colony', content: catalogue });
  w.day = 5 * 360 + 1;
  assert.ok(goalsFor(w, { seen: new Set() }, { lessons: {}, campaigns: {} }).goals.some(g => g.state === 'missed'));
  assert.equal(goalsFor(w, { seen: new Set() }, { lessons: {}, campaigns: { [`5:colony`]: { residents: 300 } } }).goals.find(g => g.id === 'residents').state, 'done');
  w.grain = 0; w.treasury = 0; for (const c of w.cohorts) { c.food = 0; c.health = 10; }
  assert.equal(standing(w).rank, 'Disgraced');
});

test('stored progress tolerates absence and damage', () => {
  assert.deepEqual(readProgress(null), { lessons: {}, campaigns: {}, guides: {} });
  assert.deepEqual(readProgress('{oops'), { lessons: {}, campaigns: {}, guides: {} });
  assert.deepEqual(readProgress('{"lessons":{"lesson-1":true}}').lessons, { 'lesson-1': true });
});
