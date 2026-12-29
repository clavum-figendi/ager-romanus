import test from 'node:test';
import assert from 'node:assert/strict';
import { WorldMatters } from '../src/world-matters.js';
import { overlaps } from '../src/map-chrome.js';

test('those who wait at one spot stand beside one another wherever the view is, and the page never hangs over it', () => {
  const at = { x: 0, y: 400, z: 0 }, faces = new WorldMatters({ addEventListener() {}, hidden: false }, { renderer: { span: 20, width: 1366, height: 768, screenForPoint: () => at } });
  faces.marks = ['a', 'b', 'c'].map(id => ({ id, x: 0, z: 0, el: { hidden: false, style: {}, classList: { toggle() {} } } }));
  for (let i = 0; i < 6000; i++) {
    at.x = 100 + i * .1737; faces.place(true, String(i)); const [a, b, c] = faces.boxes;
    assert.ok(c && !overlaps(a, b) && !overlaps(b, c) && !overlaps(a, c), `at ${at.x}`);
  }
});
