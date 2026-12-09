import test from 'node:test';
import assert from 'node:assert/strict';
const m=await import('../tools/headless.mjs').catch(()=>({}));
test('headless baseline runs deterministically and reports real ending state',()=>{
 assert.equal(typeof m.runCampaign,'function');const a=m.runCampaign(240,1),b=m.runCampaign(240,1);
 assert.deepEqual(a,b);assert.equal(a.days,360);assert.ok(a.population>0);assert.ok(a.hash);assert.ok(a.commands>0);
});
