import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignBriefing} from '../src/campaign-briefing.js';
import {createWorld,stateHash} from '../src/sim.js';
import {bundledContent} from '../src/bundled-content.js';
test('every campaign has a truthful, read-only illustrated opening brief',()=>{
 const content=bundledContent();for(const scenario of ['colony','harbor','wartime-218','sicily-agyrium']){
  const w=createWorld(240,{content,scenario,rules:'living'}),hash=stateHash(w),brief=campaignBriefing(w);
  assert.ok(brief.title.length>5);assert.equal(brief.cards.length,3);assert.match(brief.illustration,/<svg/);assert.equal(stateHash(w),hash);
  if(scenario==='sicily-agyrium')assert.match(brief.cards.join(' '),/Syracuse/);
 }
});
