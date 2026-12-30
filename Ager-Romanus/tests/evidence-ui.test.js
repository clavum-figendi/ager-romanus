import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld, advance, stateHash, saveWorld, loadWorld, exportReplay, playReplay, validateWorld} from '../src/sim.js';
import {calendarDisclosure, chronicleDisclosure, campaignEvidence} from '../src/evidence-ui.js';
import {panelHero} from '../src/panel-visuals.js';
import {panelContent} from '../src/panels.js';
import {civilopediaPanel} from '../src/civilopedia-ui.js';

test('public new-profile campaign evidence views are detached, escaped and stable-ID based', () => {
 const w=createWorld(240,{rules:'living',evidenceProfile:'mediterranean-v1',historyMode:'grounded',scenario:'wartime-218'});
 advance(w,90);validateWorld(w);
 const event=w.events.find(e=>e.provenance?.eventId==='punic-war');assert.ok(event);
 const before=stateHash(w),html=chronicleDisclosure({...event,title:'Translated title'});
 assert.match(html,/chronicle:punic-war:v1/);assert.match(html,/Livy/);assert.match(html,/21.18/);
 assert.match(html,/class="sure partly"[^>]*data-about="sure:partly"/);assert.match(html,/<template>[\s\S]*day within the year is invented/,'the words stand behind the mark');assert.doesNotMatch(html,/attested-event|save hashes/);
 assert.match(panelContent(w,'chronicle'),/data-chronicle-claim/);
 assert.match(civilopediaPanel(null,w),/Claim register/);
 assert.match(panelHero(w,'almanac'),/Crop production/);
 assert.match(calendarDisclosure(w),/day 100/);
 assert.ok(!calendarDisclosure(w).includes('data-calendar-crop="olives"'),'No imaginary crops added to base content');
 assert.match(campaignEvidence(w),/grounded/);
 assert.equal(stateHash(w),before);
 assert.equal(stateHash(loadWorld(saveWorld(w))),before);
 assert.equal(stateHash(playReplay(exportReplay(w))),before);
 const poisoned={...w,content:{...w.content,crops:{...w.content.crops,grain:{...w.content.crops.grain,name:'<img src=x onerror=alert(1)>'}}}};
 assert.ok(!calendarDisclosure(poisoned).includes('<img src=x'));
 assert.match(calendarDisclosure(poisoned),/&lt;img/);
});

test('released campaigns retain missing profile and reports gain no invented metadata', () => {
 for(const options of [{},{rules:'living'},{rules:'living',historyMode:'counterfactual'}]){
  const w=createWorld(77,options);advance(w,90);const before=stateHash(w),keys=Object.keys(w.options);
  calendarDisclosure(w);campaignEvidence(w);panelHero(w,'almanac');civilopediaPanel(null,w);
  assert.equal(chronicleDisclosure(w.events[0]),'');
  assert.equal(stateHash(w),before);assert.deepEqual(Object.keys(w.options),keys);
  assert.ok(!Object.hasOwn(w.options,'evidenceProfile'));
 }
});
