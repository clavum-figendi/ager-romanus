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

test('Rust draws preserve JSON keys, UTF-16 chunks, unsigned IDs and seed changes', async () => {
  const {roll, keyedRandom} = await import('../src/kernel.js');
  function reference(...keys) {
    const text = JSON.stringify(keys);
    let h = 2166136261;
    for (let i=0; i<text.length; i++) h=Math.imul(h^text.charCodeAt(i),16777619);
    h=Math.imul(h^(h>>>16),0x7feb352d);
    h=Math.imul(h^(h>>>15),0x846ca68b);
    return (h^(h>>>16))>>>0;
  }
  for (const seed of [0, 240, 0xffffffff, 240]){
    for (const name of ['flood', 'a"b\\c', 'λ🏛', 'x'.repeat(247)+'🏺'.repeat(320)]){
      for (const id of [0, 9, 10, 102, 0xffffffff, 2**32, -1, 'actor', null]){
        assert.equal(roll({seed},name,id,100003),reference(seed,name,id)%100003);
        assert.equal(keyedRandom(seed,name,id,1),reference(seed,name,id,1));
      }
    }
    for(let i=0;i<200;i++)assert.equal(roll({seed},'x'+i,i,99),reference(seed,'x'+i,i)%99);
  }
});
