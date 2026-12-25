// What is built between the houses, and what an open lot inside the walls is used for, follow the town's age and its houses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fabricOf, fencesOf, keptLot } from '../src/town-fabric.js';
import { annexe, BUILDING_WAYS, waysOf } from '../src/building-ways.js';
import { houseOf } from '../src/domus.js';
import { walkGround } from '../src/walk-path.js';
import { HEADS, standsOut, wholeHead } from '../src/stage/heads.js';
import { sculpt } from '../src/stage/sculpt.js';
import { headFor, mannersOf } from '../src/local-life.js';

const row = (x, y) => y === 5 ? 0 : null;                                              // a row of houses that all look south
const count = (years, kind) => Array.from({ length: 400 }, (_, i) => fabricOf({ id: i, x: i, y: 5 }, 0, row, years)).flat().filter(p => p[0] === kind).length;
test('an old town is closed up, a new one stands open', () => {
  assert.ok(count(200, 'infill') > count(0, 'infill') * 1.6); assert.ok(count(200, 'pentice') > count(0, 'pentice') * 2);
  assert.deepEqual(fabricOf({ id: 3, x: 3, y: 5 }, 0, () => null, 300).filter(p => p[0] !== 'pentice'), [], 'a house by itself shares no wall');
});
test('two yards that meet have one wall between them, drawn once', () => {
  const home = (x, y) => y === 5 ? 0 : y === 4 ? 2 : null; let walls = 0; for (const [y, front] of [[5, 0], [4, 2]]) walls += fabricOf({ id: y * 10, x: 1, y }, front, home, 100).filter(p => p[0] === 'bounds').length; assert.equal(walls, 1);
});
test('more lots are kept beside houses and in old towns; each looks to its street', () => {
  const kept = (home, years) => Array.from({ length: 400 }, (_, i) => keptLot({ id: i, x: i, y: 1 }, home, (x, y) => y === 2, years)).filter(f => f !== null);
  assert.ok(kept(() => 0, 100).length > kept(() => null, 0).length); assert.ok(kept(() => 0, 100).every(f => f === 0)); assert.ok(kept(() => 0, 100).length < 400, 'some ground lies waste');
});
test('a walker goes in at the front of a garden and not through its fence', () => {
  const map = { width: 9, height: 9, tiles: Array.from({ length: 81 }, (_, id) => ({ id, x: id % 9, y: Math.floor(id / 9), terrain: 'grass' })) }, ground = walkGround(map, {}, { fences: fencesOf(new Map([[40, { x: 4, y: 4, front: 1 }]])) });
  assert.equal(ground.blocked(4.96, 4.5), false, 'the way in, on the east'); for (const [x, y] of [[4.04, 4.5], [4.5, 4.04], [4.5, 4.96], [4.96, 4.2]]) assert.equal(ground.blocked(x, y), true, `${x}, ${y}`); assert.equal(ground.blocked(4.5, 4.5), false);
});
test('every place can draw every piece, within its parcel', () => {
  for (const place of Object.keys(BUILDING_WAYS)) for (const kind of ['infill', 'pentice', 'bounds', 'plot']) { const keys = new Set(); for (let id = 0; id < 40; id++) { const made = annexe(waysOf({ placeId: place }), kind, id); if (keys.has(made.key) || keys.size > (place === 'cosa' ? 9 : 1)) continue; keys.add(made.key); const g = houseOf(made.kind, made.style, made.seed), size = g.boundingBox.max.clone().sub(g.boundingBox.min); assert.ok(g.attributes.position.count > 0 && size.x < 1.16 && size.z < 1.16, `${place} ${made.key} ${size.x} ${size.z}`); } }
});
test('fourteen heads, all closed shapes; children have children’s heads and only men wear beards', () => {
  assert.equal(Object.keys(HEADS).length, 14);
  for (const name of Object.keys(HEADS)) { assert.ok(sculpt(wholeHead(name), .03).attributes.position.count > 100, name); if (HEADS[name].stands.length) assert.ok(sculpt(standsOut(name), .014).attributes.position.count > 20, name); }
  const m = mannersOf(null); for (let i = 0; i < 200; i++) { assert.match(headFor(m, 'tunica', 'child', i, false), /^(boy|girl)$/); assert.doesNotMatch(headFor(m, 'tunica', 'woman', i, i % 2 === 0), /beard|crop|lean|curls|heavy|fringe/); assert.match(headFor(m, 'senex', 'man', i, true), /^(greybeard|lean)$/); }
});
