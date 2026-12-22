import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { LESSONS, lessonOf, lessonContent, goalStatus, CAMPAIGN_GOALS, standing } from '../src/lessons.js';
import { readProgress, goalsFor } from '../src/lessons-ui.js';
import { bundledContent } from '../src/bundled-content.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';

const content = lessonContent(bundledContent()), at = (x, y) => y * 28 + x;
const lessonWorld = l => sim.createWorld(240, { scenario: l.id, content, ...(l.options ?? {}) });
const site = (w, building, near) => w.map.tiles.filter(t => sim.validateCommand(w, { type: 'build', building, tile: t.id }).ok).sort((a, b) => Math.hypot(a.x - near[0], a.y - near[1]) - Math.hypot(b.x - near[0], b.y - near[1]))[0].id;
const build = (w, building, near) => { const tile = site(w, building, near); assert.ok(sim.command(w, { type: 'build', building, tile }).ok, building); return tile; };
// What a player following each briefing does; the rest is waiting.
const PLAY = {
  'lesson-1': w => { build(w, 'well', [13, 16]); for (const [x, y] of [[13, 17], [13, 18], [13, 19], [13, 20], [12, 17], [11, 17], [10, 17], [9, 17], [14, 17], [15, 17], [16, 17]]) assert.ok(sim.command(w, { type: 'build', building: 'road', tile: at(x, y) }).ok); },
  'lesson-2': w => { build(w, 'granary', [11, 14]); assert.ok(sim.command(w, { type: 'release', quantity: 200 }).ok); },
  'lesson-3': w => { const q = build(w, 'quarry', [5, 8]); build(w, 'forester', [2, 13]); sim.advance(w, 40); assert.ok(sim.command(w, { type: 'logistics.extract', tile: q, workers: 12 }).ok); },
  'lesson-4': w => { let n = 0; for (const t of w.map.tiles) if (n < 10 && t.x > 8 && t.x < 19 && t.y > 6 && t.y < 21 && sim.validateCommand(w, { type: 'build', building: 'road', tile: t.id }).ok) { sim.command(w, { type: 'build', building: 'road', tile: t.id }); n++; } assert.ok(sim.command(w, { type: 'purchase', tile: w.map.tiles.find(t => t.owner === 'private' && !t.building && t.terrain !== 'field').id }).ok); },
  'lesson-5': w => { build(w, 'landing', [23, 13]); sim.advance(w, 30); assert.ok(sim.command(w, { type: 'import', neighbor: 0, quantity: 500 }).ok); },
  'lesson-6': w => { for (let i = 0; i < 12; i++) { sim.advance(w, 15); for (const d of [...w.decisions]) sim.command(w, { type: 'decide', id: d.id, choice: d.choices[0].id }); } },
  'lesson-7': w => { build(w, 'firewatch', [13, 15]); build(w, 'clinic', [12, 11]); },
};

test('every lesson starts with nothing done and can be finished by following its briefing within a year', () => {
  for (const l of LESSONS) {
    const w = lessonWorld(l), ui = { seen: new Set(['view:world']) };
    assert.equal(lessonOf(w), l);
    assert.ok(goalStatus(w, l.goals, { seen: new Set() }).every(g => !g.met), `${l.id} starts open`);
    assert.ok(l.tools.every(k => Object.hasOwn(sim.getBuildings(w), k)), `${l.id} tools exist`);
    PLAY[l.id](w);
    let day = 0;
    while (day < 420 && !goalStatus(w, l.goals, ui).every(g => g.met)) { sim.advance(w, 5); day += 5; }
    assert.ok(goalStatus(w, l.goals, ui).every(g => g.met), `${l.id}: ${goalStatus(w, l.goals, ui).filter(g => !g.met).map(g => g.id)}`);
    assert.doesNotThrow(() => sim.loadWorld(sim.saveWorld(w)));
  }
});

test('lessons live in their own content layer and leave the campaign catalogue untouched', () => {
  const base = bundledContent();
  assert.equal(lessonContent(base), content);
  assert.ok(!Object.keys(base.scenarios).some(id => id.startsWith('lesson-')));
  assert.notEqual(content.hash, base.hash);
  assert.equal(lessonOf(sim.createWorld(240)), null);
  const w = lessonWorld(LESSONS[0]);
  assert.equal(w.map.tiles[at(14, 14)].building, null, 'lesson 1 starts without its well');
  assert.ok([[13, 17], [13, 20], [10, 17]].every(([x, y]) => !w.map.tiles[at(x, y)].road), 'the southern lane is gone');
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
