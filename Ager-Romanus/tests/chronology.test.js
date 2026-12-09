import test from 'node:test';import assert from 'node:assert/strict';
const m=await import('../src/chronology.js').catch(()=>({}));
test('historical mode keeps researched years; grounded timing is keyed and counterfactual names stay hypothetical',()=>{
 assert.equal(typeof m.scheduleTimeline,'function');
 const a=m.scheduleTimeline(240,218,'chronology');assert.equal(a[0].yearBCE,218);assert.equal(Math.floor(a[1].day/360),1);assert.equal(a[0].claim,'claim.hannibal-218');
 assert.deepEqual(m.scheduleTimeline(9,218,'grounded'),m.scheduleTimeline(9,218,'grounded'));
 assert.ok(m.scheduleTimeline(9,218,'counterfactual').every(e=>e.claim===null&&!e.title.includes('Hannibal')));
 assert.ok(m.scheduleTimeline(9,210,'chronology').every(e=>e.day>=0));
});
