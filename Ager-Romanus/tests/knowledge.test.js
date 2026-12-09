import test from 'node:test';import assert from 'node:assert/strict';
const m=await import('../src/knowledge.js').catch(()=>({}));
test('historical corpus gives every claim classified chronology, geography, source provenance and bias',()=>{
 assert.equal(typeof m.validateKnowledge,'function');assert.equal(m.validateKnowledge(),true);
 for(const claim of m.HISTORICAL_CLAIMS){assert.ok(claim.chronology);assert.ok(claim.geography);assert.ok(claim.classification);for(const ref of claim.sources){const s=m.SOURCE_RECORDS[ref.id];assert.ok(s.url.startsWith('https://'));assert.ok(s.bias);assert.ok(ref.passage);}}
 const claims=structuredClone(m.HISTORICAL_CLAIMS);claims[0].sources[0].id='missing';assert.throws(()=>m.validateKnowledge(claims),/source/);
});
