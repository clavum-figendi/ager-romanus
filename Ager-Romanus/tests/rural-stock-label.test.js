import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,command} from '../src/sim.js';
import {immersiveContent} from '../src/immersive-campaign.js';
import {inspectorHTML} from '../src/hinterland-ui.js';
test('planting barley does not relabel the existing grain reserve as harvested barley',()=>{
 const w=createWorld(240,{content:immersiveContent()});assert.ok(command(w,{type:'logistics.crop',estate:3,crop:'barley'}).ok);
 assert.equal(w.estates[3].grain,680);
 const html=inspectorHTML(w,{kind:'estate',id:3});
 assert.match(html,/<strong>680<\/strong><span>grain reserve/);
 assert.match(html,/<dt>Planting: barley<\/dt>/);
});
