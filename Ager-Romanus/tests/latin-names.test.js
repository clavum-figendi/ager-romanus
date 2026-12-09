import test from 'node:test';
import assert from 'node:assert/strict';
import {LATIN_NAMES,latinize} from '../src/latin-names.js';
import {civil,romanDay} from '../src/civil-calendar.js';

test('Latin names replace whole, capitalised names only, and never re-match their own output', () => {
  assert.equal(latinize('Public granary: 350 Grain; Stone quarry and Stone. Fish-salting works, the granary.'), 'Horreum publicum: 350 Frumentum; Lapicidinae and Lapis. Cetariae, the granary.');
  assert.equal(latinize('Ironworks and Stoneware stay as they are'), 'Ironworks and Stoneware stay as they are');
  for (const v of Object.values(LATIN_NAMES)) assert.equal(latinize(v), v, v);
});

test('Roman dates count to the next Kalends, Nones or Ides', () => {
  const at = day => romanDay(civil(day, 214));
  assert.equal(at(0), 'Kalendae Martiae');
  assert.equal(at(6), 'Nonae Martiae');
  assert.equal(at(5), 'pridie Non. Mart.');
  assert.equal(at(14), 'Idus Martiae');
  assert.equal(at(15), 'a.d. XVII Kal. Apr.');
});
