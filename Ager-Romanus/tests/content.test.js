import test from 'node:test';import assert from 'node:assert/strict';
const m=await import('../tools/validate.mjs').catch(()=>({}));
test('asset validation rejects missing license and redistribution rights',()=>{
 assert.equal(typeof m.validateAssets,'function');
 assert.throws(()=>m.validateAssets({assets:[{id:'unlicensed'}]}),/license|metadata/i);
 assert.throws(()=>m.validateAssets({assets:[{id:'blocked',license:'MIT',source:'original',author:'a',acquisitionDate:'2026-11-15',originalLocation:'x',modifications:'none',redistributionPermission:false,attributionRequired:true}]}),/redistribution/i);
});
