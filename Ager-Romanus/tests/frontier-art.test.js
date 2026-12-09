import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createWorld,stateHash} from '../src/sim.js';
import {bundledContent} from '../src/bundled-content.js';
import {frontierContent} from '../src/frontier-cities.js';
import {campaignBriefing} from '../src/campaign-briefing.js';
import {hinterlandModel} from '../src/hinterland-model.js';
import {inspectorHTML} from '../src/hinterland-ui.js';
import {ruralAsset} from '../src/hinterland-art.js';
import {frontierPanorama,FRONTIER_ART_LICENSE} from '../src/frontier-art.js';
const content=frontierContent(bundledContent());
for(const [scenario,id] of [['cosa-218','cosa'],['fregellae-209','fregellae']]){
 test(`${id}: distinct offline artwork and rural geography preserve authoritative world`,()=>{
  const w=createWorld(240,{content,scenario,rules:'living'}),hash=stateHash(w),brief=campaignBriefing(w),model=hinterlandModel(w),html=inspectorHTML(w,{kind:'estate',id:w.estates[0].id});
  assert.equal(brief.cards.length,3);assert.equal(model.region.id,id);assert.doesNotMatch(model.region.name,/Latium · lowland/);assert.match(brief.provenance.provenance,/schematic scenery/);assert.equal(FRONTIER_ART_LICENSE.license,'CC0-1.0');
  assert.ok(model.hamlets.every(h=>model.region.clusters.includes(h.name)));assert.ok(brief.source.url.startsWith('https://'));assert.ok(html.includes(model.region.source.url));assert.match(html,/rural-landscape/);
  assert.match(brief.illustration,/data-layer="cultivation"/);assert.match(brief.illustration,/data-piece="agricultural-work"/);assert.match(brief.illustration,/<title/);assert.doesNotMatch(brief.illustration,/<image|<script|<foreignObject|href=/);
  if(id==='cosa'){assert.match(brief.illustration,/coastal-ship/);assert.match(brief.cards.join(' '),/Etruria/);}else{assert.doesNotMatch(brief.illustration,/coastal-ship/);assert.match(brief.illustration,/river-confluence/);assert.match(brief.cards.join(' '),/Liris and Sacco/);}
  const asset=decodeURIComponent(ruralAsset('estate',id).split(',')[1]);assert.match(asset,new RegExp(id==='cosa'?'Etrurian coastal':'Liris valley'));assert.notEqual(ruralAsset('estate',id),ruralAsset('estate','latium'));
  assert.notEqual(frontierPanorama(scenario),frontierPanorama(scenario,'inspector'));assert.equal(stateHash(w),hash);
 });
}
test('frontier art has explicit redistribution provenance and license',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../ASSET-MANIFEST.json',import.meta.url))),entry=manifest.assets.find(a=>a.id==='art.frontier-landscapes');
 assert.equal(entry.license,'CC0-1.0');assert.equal(entry.redistributionPermission,true);assert.match(readFileSync(new URL('../'+entry.licenseFile,import.meta.url),'utf8'),/not georeferenced/);
});
