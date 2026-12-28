import test from 'node:test';
import assert from 'node:assert/strict';
import { seaParcels } from '../src/water-bodies.js';

test('a cove and a broad arm belong to the sea, a stream that reaches it stays a river', () => {
  // The sea along the right, a cove of one parcel, a stream one parcel wide and a harbour arm three wide.
  const rows = ['........~~', '.......w~~', '........~~', 'wwwwwwww~~', '........~~', '...wwwww~~', '...wwwww~~', '...wwwww~~', '........~~'], width = 10;
  const tiles = rows.flatMap((row, y) => [...row].map((c, x) => ({ id: y * width + x, x, y, terrain: c === '.' ? 'grass' : 'water', ...c === '~' ? { ground: 'sea' } : {} })));
  const sea = seaParcels({ width, height: rows.length, tiles }), has = (x, y) => sea.has(y * width + x);
  assert.ok(has(8, 0) && has(7, 1), 'the cove'); assert.ok(!has(7, 3) && !has(0, 3), 'the stream');
  assert.ok(has(3, 5) && has(5, 6) && has(7, 7), 'the arm'); assert.ok(!has(0, 0));
});
