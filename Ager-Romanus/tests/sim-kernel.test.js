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

test('block fingerprints match canonical UTF-16 even across nested or interrupted walks',async()=>{
  const {canonical,canonicalHash}=await import('../src/kernel.js');
  const reference=value=>{
    const text=canonical(value);
    let a=2166136261,b=2246822519;
    for(let i=0;i<text.length;i++){
      a=Math.imul(a^text.charCodeAt(i),16777619);
      b=Math.imul(b^text.charCodeAt(i),3266489917);
    }
    return [a,b].map(n=>(n>>>0).toString(16).padStart(8,'0')).join('');
  };
  const tile={id:48,x:0,y:1,terrain:'grass',owner:'public',road:false,building:null,fertility:100,elevation:2};
  const shore={...tile,ground:'shore'};
  const custom={...tile,estateId:1};
  const reversed=Object.fromEntries(Object.entries(shore).reverse());
  for(const n of [3900,3950,4000,4040,4070,4080,4084,4087,4092,4095]){
    const record=['x'.repeat(n),tile,shore,custom,reversed,{...tile,get owner(){return canonicalHash(shore);}}];
    assert.equal(canonicalHash(record),reference(record));
  }
  assert.throws(()=>canonicalHash({...tile,building:undefined}));
  assert.throws(()=>canonicalHash({...shore,elevation:NaN}));
  for(const n of [0,1,4091,4093,4094,4095,4096,8191,16000]){
    const long='x'.repeat(n);
    const record={a:long,get b(){return canonicalHash(long);},'λ🏛':'\u0000\ud800\\\n"',c:[-0,Number.MAX_SAFE_INTEGER,-1,true,false,null]};
    assert.equal(canonicalHash(record),reference(record));
    assert.equal(canonicalHash(long),reference(long));
    assert.throws(()=>canonicalHash([long,undefined]));
    for(const obj of [{a:1,b:2},{b:2,a:1},{z:2,a:1}])assert.equal(canonicalHash(obj),reference(obj));
  }
});

test('interleaved event insertions and removals preserve object identity and tie ordering',async()=>{
 const {pushEvent,popEvent}=await import('../src/kernel.js');
 const heap=[],reference=[];
 function take(){
  reference.sort((a,b)=>a.day-b.day||a.phase-b.phase||a.priority-b.priority||a.seq-b.seq);
  assert.equal(popEvent(heap),reference.shift());
 }
 for(let seq=0;seq<700;seq++){
  const event={day:seq*31%13,phase:seq%4,priority:seq%3-1,seq};
  pushEvent(heap,event);
  reference.push(event);
  if(seq%3)take();
 }
 while(reference.length)take();
 assert.equal(heap.length,0);
});
