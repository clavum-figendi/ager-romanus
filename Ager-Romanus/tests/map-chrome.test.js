// What is pinned to a map stands side by side, wherever the view may be.
import test from 'node:test';
import assert from 'node:assert/strict';
import { beside, footed, overlaps, spareLandmark, within } from '../src/map-chrome.js';

test('faces that would lie over one another stand side by side, at every fraction of a pixel', () => {
  // Near a power of two the sum of an edge and half a width is rounded: worked out from the middle, a face came to lie a hair over its neighbour again and again, and the page stood still.
  let seed = 1; const next = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  for (let i = 0; i < 20000; i++) {
    const at = 2 ** (6 + i % 6) - 60 * next(), boxes = []; for (let k = 0; k < 4; k++) { const box = beside(footed(at + next(), 300 + next(), 52, 60), boxes); assert.ok(!boxes.some(b => overlaps(b, box))); boxes.push(box); }
    assert.ok(boxes.every(b => Math.abs(b[2] - b[0] - 52) < 1e-9 && Math.abs(b[3] - b[1] - 60) < 1e-9), 'and keep their size');
  }
  const alone = footed(10, 10, 4, 4); assert.equal(beside(alone, []), alone);
});

test('a crowded landscape phone keeps a short pointer to the forum as the map moves', () => {
  // Canvas at Tarraco, with the scale switch and the caller at the door.
  const width = 667, height = 375, rise = 14 + Math.hypot(36, 18) * height / (36 * 12);
  const taken = [[0, 0, 667, 80], [83, 83, 357, 149], [83, 151, 309, 213]];
  const forum = { x: width / 2, y: height / 2 };
  assert.ok(taken.some(q => overlaps(q, footed(forum.x, forum.y - rise, 42, 42))));
  const shift = spareLandmark(forum, rise, width, height, taken);
  assert.ok(shift && Math.hypot(shift.dx, shift.dy) <= 84);
  assert.ok(within(shift.box, width, height) && !taken.some(q => overlaps(q, shift.box)));
  for (const point of [forum, { x: forum.x + 5, y: forum.y + 2 }]) {
    const x = point.x + shift.dx, y = point.y - rise + shift.dy - 21;
    const length = 21 + shift.stem;
    assert.ok(Math.abs(x - length * Math.sin(shift.angle) - point.x) < 1e-8);
    assert.ok(Math.abs(y + length * Math.cos(shift.angle) - point.y) < 1e-8);
  }
});

test('the spare civic marker cannot reach offscreen or escape to a distant gap', () => {
  const blocked = [[78, 0, 306, 844]];
  for (const p of [null, { x: -2, y: 320 }, { x: 190, y: 311, z: 2 }]) {
    assert.equal(spareLandmark(p, 56, 390, 844, []), null);
  }
  assert.equal(spareLandmark({ x: 195, y: 360 }, 56, 390, 844, blocked), null);
});
