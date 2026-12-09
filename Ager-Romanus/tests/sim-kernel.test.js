import test from 'node:test';
import assert from 'node:assert/strict';

test('heap orders by day, phase, priority and stable sequence', async () => {
  const {pushEvent, popEvent, keyedRandom, canonicalHash} = await import('../src/kernel.js');
  const heap=[];
  for (const e of [{day:2,phase:0,priority:0,seq:0},{day:1,phase:2,priority:0,seq:1},{day:1,phase:1,priority:2,seq:2},{day:1,phase:1,priority:1,seq:4},{day:1,phase:1,priority:1,seq:3}]) pushEvent(heap,e);
  assert.deepEqual(Array.from({length:5},()=>popEvent(heap).seq),[3,4,2,1,0]);
  assert.equal(popEvent(heap),null);
  assert.equal(keyedRandom(240,'weather',1),keyedRandom(240,'weather',1));
  assert.notEqual(keyedRandom(240,'weather',1),keyedRandom(240,'merchant',1));
  assert.equal(canonicalHash({b:2,a:1}),canonicalHash({a:1,b:2}));
  assert.throws(()=>canonicalHash({a:NaN}));
});
