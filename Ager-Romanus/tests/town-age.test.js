import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { FOUNDED, foundedYearsBefore, townYears, buildingAge, wearStage, sceneSignature } from '../src/scene-model.js';
import { PALETTE, WEAR_STAGES, weathered } from '../src/art-palette.js';
import { AGEING, agedMaterial } from '../src/scene-materials.js';

const content = expandedContent(frontierContent(bundledContent()));
const town = (scenario, extra = {}) => sim.createWorld(7, { scenario, content, rules: 'living', contractRevision: 'contracts-v1', ...extra });

test('towns date from their recorded foundations', () => {
  assert.deepEqual(FOUNDED, { ostia: 300, agyrium: 339, cosa: 273, fregellae: 328, 'alba-fucens': 303, paestum: 273, placentia: 218, brundisium: 244, aquileia: 181, tarraco: 218, puteoli: 194, carteia: 171, narbo: 118, corinth: 44, carthage: 122, palma: 123, sinope: 45, lugdunum: 43, luna: 177, copia: 193, turris: 41, buthrotum: 44, aleria: 81, equestris: 45, muranum: 192, tarracina: 329 });
  assert.equal(foundedYearsBefore(town('colony')), 60, 'Ostia\'s castrum had stood sixty years in 240 BCE');
  assert.equal(foundedYearsBefore(town('cosa-218')), 55);
  assert.equal(foundedYearsBefore(town('fregellae-209')), 119);
  assert.equal(foundedYearsBefore(town('generated-colony', { settlementRevision: 'settlement-v4' })), 0, 'a new colony is new');
  const w = town('cosa-218'); sim.advance(w, 720);
  assert.equal(townYears(w), 57);
});

test('buildings weather with age and neglect', () => {
  const w = town('fregellae-209'), houses = w.map.tiles.filter(t => t.building?.type === 'housing');
  const temple = w.map.tiles.find(t => t.building?.type === 'temple');
  assert.ok(buildingAge(w, temple) >= 95, 'civic buildings date from near the foundation');
  assert.ok(houses.every(t => buildingAge(w, t) <= 119) && new Set(houses.map(t => buildingAge(w, t))).size > 3, 'houses were rebuilt at different times');
  const t = houses[0], b = t.building;
  b.started = w.day; assert.equal(wearStage(w, t), 0, 'just built');
  b.started = w.day - 20 * 360; assert.equal(wearStage(w, t), 2);
  b.condition = 40; assert.equal(wearStage(w, t), 3, 'neglect ages a house');
  b.condition = 10; b.started = w.day - 100 * 360; assert.equal(wearStage(w, t), 4, 'never beyond ancient');
});

test('the scene is rebuilt when a building reaches a new stage', () => {
  const w = town('colony'), t = w.map.tiles.find(x => x.building?.type === 'housing');
  t.building.started = w.day - 3 * 360;
  const before = sceneSignature(w);
  t.building.started = w.day - 5 * 360;
  assert.notEqual(sceneSignature(w), before);
});

test('one palette and one weathering curve serve every view', () => {
  assert.equal(WEAR_STAGES.length, 5);
  assert.equal(weathered(PALETTE.plaster, 1), PALETTE.plaster);
  const lum = h => [1, 3, 5].reduce((n, i) => n + parseInt(h.slice(i, i + 2), 16), 0);
  for (const hex of [PALETTE.plaster, PALETTE.roof, PALETTE.stone]) {
    const steps = [0, 1, 2, 3, 4].map(s => lum(weathered(hex, s)));
    assert.deepEqual([...steps].sort((a, b) => b - a), steps, `${hex} darkens with age`);
  }
  const roof = weathered(PALETTE.roof, 4, true), wall = weathered(PALETTE.roof, 4);
  assert.ok(parseInt(roof.slice(3, 5), 16) >= parseInt(wall.slice(3, 5), 16), 'old roofs gather lichen');
  assert.equal(weathered('rgba(1,2,3,.5)', 3), 'rgba(1,2,3,.5)', 'only solid colours weather');
  assert.equal(agedMaterial('plaster', 1), 'plaster');
  assert.equal(agedMaterial('plaster', 3), 'plaster~3');
  assert.equal(agedMaterial('leaf', 3), 'leaf', 'foliage does not weather');
  assert.ok(Object.keys(AGEING).every(k => Object.hasOwn(PALETTE, k)));
});

test('voters leave town by the road out', async () => {
  const { roadOut } = await import('../src/town-journeys.js');
  const w = town('colony'), path = roadOut(w);
  assert.ok(path.length >= 3);
  const start = path[0], end = path.at(-1);
  assert.ok(Math.hypot(end.x - start.x, end.z - start.z) > 5, 'it leads well away from the centre');
});
