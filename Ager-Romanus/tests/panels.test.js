import test from 'node:test';
import assert from 'node:assert/strict';
const module=await import('../src/panels.js').catch(()=>({}));
test('history panel renders original commentary with evidence labels and source links',()=>{
 assert.equal(typeof module.panelContent,'function');
 const html=module.panelContent({},'history',{});
 assert.match(html,/Gameplay abstraction/);assert.match(html,/penelope.uchicago.edu/);assert.match(html,/240 BCE/);
});
test('expanded historical commentary shows individual claims, evidence and source limitations',()=>{
 const html=module.panelContent({},'history',{historyKey:'road',commentary:true});
 assert.match(html,/claim.farm-access/);assert.match(html,/Directly attested/);assert.match(html,/1.2–1.3/);assert.match(html,/Marcus Porcius Cato/);assert.match(html,/Second century BCE/);assert.doesNotMatch(html,/No translated text|original project summaries/);
});
