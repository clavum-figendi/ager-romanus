// Two matters may wait at one place. Their faces stand side by side, wherever the view puts them: the page used to look for
// room without end when a rounding left the one a hair over the other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WorldMatters } from '../src/world-matters.js';
import { overlaps } from '../src/map-chrome.js';

test('faces that meet stand beside each other at every place on the screen', () => {
  const face = () => ({ hidden: false, classList: { toggle() {} }, style: {} }); let at = 0;
  const matters = new WorldMatters({ hidden: false, addEventListener() {} }, { renderer: { span: 20, width: 4000, height: 844, screenForPoint: x => ({ x: at + x, y: 400, z: 0 }) } });
  matters.marks = [0, 9, 30].map((x, id) => ({ id, x, z: 0, el: face() }));
  for (let n = 1; n <= 20000; n++) {
    at = 60 + n * Math.SQRT2 / 10; matters.place(true, `${n}`); const { boxes } = matters;
    assert.equal(boxes.length, 3); for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) assert.equal(overlaps(a, b), false, `at ${at}`);
  }
});
