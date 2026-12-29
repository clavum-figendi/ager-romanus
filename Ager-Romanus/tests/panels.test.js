import test from 'node:test';
import assert from 'node:assert/strict';
import {civilopediaPanel} from '../src/civilopedia-ui.js';
import {HISTORY,PARTS,historyFor} from '../src/history.js';
import {HISTORICAL_CLAIMS} from '../src/knowledge.js';
import {panelContent} from '../src/panels.js';
import {startCampaign} from '../src/new-campaign.js';
import {quotesFor} from '../src/ancient-excerpts.js';
test('the Compendium lists every entry once, part by part, with its evidence, its rule and its source',()=>{
 const index=civilopediaPanel();
 for(const h of HISTORY){assert.equal(index.split(`data-history="${h.id}"`).length,2,h.id);const page=civilopediaPanel(h.id);assert.ok(page.includes(h.evidence.replace(/&/g,'&amp;'))&&/In the game\./.test(page),h.id);assert.ok(PARTS.some(([part])=>part===h.part));if(h.source)assert.ok(page.includes(h.source.url),h.id);}
 for(const c of HISTORICAL_CLAIMS)assert.ok(index.includes(`data-claim-id="${c.id}"`)&&c.mechanics.every(m=>historyFor(m).id===m),c.id);
});
test('an entry opens the page it speaks of, in a governed town only',()=>{
 const w=startCampaign('cosa-218',{era:1});
 for(const h of HISTORY.filter(h=>h.panel)){assert.match(civilopediaPanel(h.id,w),new RegExp(`data-panel="${h.panel}"`));assert.doesNotMatch(civilopediaPanel(h.id),/data-panel/);}
 assert.match(civilopediaPanel('road'),/claim.farm-access.*Directly attested.*1.2–1.3/s);assert.match(civilopediaPanel('road'),/flourishing town/);assert.ok(quotesFor('road').length);
});
test('How to play speaks of the town at hand: offices and decrees in a governed one, and the older rules in an older campaign',()=>{
 const w=startCampaign('cosa-218',{era:1}),old=startCampaign('cosa-218',{era:1,constitution:false}),now=panelContent(w,'howto',{started:true}),then=panelContent(old,'howto',{started:true}),before=panelContent(w,'howto',{started:false});
 assert.match(now,/Who decides/);assert.match(now,/Money waits for a decree/);assert.match(now,/data-panel="estate"/);assert.match(now,/The signs/);assert.match(now,/data-about="decree:water"/);assert.match(now,/data-lesson="lesson-2"/);assert.doesNotMatch(now,/ration|taxes|goodwill/i);
 assert.match(then,/Keep your office/);assert.match(before,/Somebody at your door/);assert.match(before,/Going yourself/);assert.doesNotMatch(before,/data-panel/);
});
