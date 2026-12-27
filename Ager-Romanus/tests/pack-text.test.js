import test from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack } from '../src/pack-text.js';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { enlargedContent } from '../src/enlarged-content.js';

test('packed text round-trips, including repeats that outrun the table and text never packed', () => {
  for (const text of ['', 'a', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'abababababababab', Array.from({ length: 400000 }, (_, i) => String.fromCharCode((i * 7919 + (i >> 5)) % 256)).join(''), '{"plain":"never packed"}'])
    assert.equal(unpack(pack(text)), text);
  assert.equal(unpack('{"plain":true}'), '{"plain":true}'); assert.equal(unpack(null), null);
  assert.ok([...pack('x'.repeat(5000))].every(c => c.charCodeAt(0) < 0xd800), 'no surrogate code units');
});

test('three packed copies of a 96 by 96 save fit well inside local storage', () => {
  const content = enlargedContent(expandedContent(frontierContent(bundledContent())));
  const w = sim.createWorld(11, { scenario: 'sicily-agyrium', content, rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' });
  sim.advance(w, 120);
  const text = sim.saveWorld(w).replace(/[^\x00-\xff]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`), packed = pack(text);
  assert.equal(unpack(packed), text);
  assert.ok(packed.length * 2 * 3 < 2_500_000, `three copies take ${packed.length * 6} bytes`);
});

test('Wasm codes preserve the published dictionary, resets and split phrases', () => {
  const mark = '\u0001lzw\u0001';
  assert.equal(pack('ABABABA'), mark + String.fromCharCode(65+32,66+32,256+32,258+32));
  let seed = 240;
  const noisy = Array.from({length:200000}, () => {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0;
    return String.fromCharCode(seed>>>24);
  }).join('');
  const text = noisy + 'a'.repeat(500000);
  assert.equal(unpack(pack(text)), text);
  assert.throws(()=>unpack(mark + 'A' + String.fromCharCode(400)), /Invalid packed/);
  assert.equal(unpack(pack('after corruption')), 'after corruption');
});
