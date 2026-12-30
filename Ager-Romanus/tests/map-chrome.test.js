// What is pinned to a map stands side by side, wherever the view may be.
import test from 'node:test';
import assert from 'node:assert/strict';
import { beside, footed, overlaps } from '../src/map-chrome.js';

test('faces that would lie over one another stand side by side, at every fraction of a pixel', () => {
  // Near a power of two the sum of an edge and half a width is rounded: worked out from the middle, a face came to lie a hair over its neighbour again and again, and the page stood still.
  let seed = 1; const next = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  for (let i = 0; i < 20000; i++) {
    const at = 2 ** (6 + i % 6) - 60 * next(), boxes = []; for (let k = 0; k < 4; k++) { const box = beside(footed(at + next(), 300 + next(), 52, 60), boxes); assert.ok(!boxes.some(b => overlaps(b, box))); boxes.push(box); }
    assert.ok(boxes.every(b => Math.abs(b[2] - b[0] - 52) < 1e-9 && Math.abs(b[3] - b[1] - 60) < 1e-9), 'and keep their size');
  }
  const alone = footed(10, 10, 4, 4); assert.equal(beside(alone, []), alone);
});
