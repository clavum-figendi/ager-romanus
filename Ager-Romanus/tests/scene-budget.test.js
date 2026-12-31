import test from 'node:test';import assert from 'node:assert/strict';import * as scene from '../src/scene-model.js';
test('renderer budget retains rich hardware detail without overriding software safety limits',()=>{assert.equal(typeof scene.renderBudget,'function');const software=true;assert.equal(scene.renderBudget('auto',{software}),'economy');assert.equal(scene.renderBudget('auto'),'high');assert.equal(scene.renderBudget('low'),'economy');assert.equal(scene.renderBudget('high',{software}),'economy');assert.equal(scene.renderBudget('invalid',{software}),'economy');assert.equal(scene.renderBudget('ultra',{software}),'high');});
test('a phone browser that builds programs one by one gets the simple town unless the rich one is asked for, and one that allows too little gets it in any case',()=>{
 assert.equal(scene.renderBudget('auto',{serial:true}),'economy');assert.equal(scene.renderBudget('ultra',{serial:true}),'high');
 assert.ok(scene.isNarrow({maxVaryings:8,maxTextures:8})&&scene.isNarrow({maxVaryings:30,maxTextures:8})&&!scene.isNarrow({maxVaryings:15,maxTextures:16}));
 for(const quality of ['auto','ultra','low'])assert.equal(scene.renderBudget(quality,{narrow:true}),'economy',quality);
});
