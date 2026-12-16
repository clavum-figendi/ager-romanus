import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { enlargedContent } from '../src/enlarged-content.js';
import { militaryPicture } from '../src/military-picture.js';

const content = enlargedContent(expandedContent(frontierContent(bundledContent())));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
import {makeFrontierMap, ATLAS_IDS} from '../src/frontier-maps.js';
import {connectedRoads,hasRoadAccess} from '../src/transport-graph.js';
const layouts=['ridge','vale','headland','plain'];
for(const layout of layouts)test(layout+': the whole settlement is on the forum road network',()=>{
 const atlas='survey-'+layout;
 assert.ok(ATLAS_IDS.includes(atlas), 'missing survey '+layout);
 const shapes=new Set();
 for(const seed of [...Array.from({length:64},(_,i)=>i),2147483647]){
  const w={seed};makeFrontierMap(w,atlas);
  const {tiles,width}=w.map,roads=connectedRoads(w.map);
  const sites=k=>tiles.filter(t=>t.building?.type===k);
  const beside=(t,k)=>[-1,1,width,-width].some(d=>tiles[t.id+d]?.terrain===k);
  assert.equal(roads.size,tiles.filter(t=>t.road).length);
  for(const t of tiles){
   if(t.road)assert.ok(!t.building&&t.terrain!=='water');
   if(t.building)assert.ok(t.terrain!=='water'&&hasRoadAccess(w.map,t.id,roads),`${seed}: ${t.building.type} ${t.id}`);
  }
  for(const k of ['forum','well','temple','market','granary'])assert.equal(sites(k).length,1);
  assert.equal(tiles.filter(t=>t.estateId!==undefined).length,20);
  assert.equal(sites('farm').length,6);assert.ok(sites('housing').length>=30);
  if(['vale','headland'].includes(layout))assert.ok(beside(sites('landing')[0],'water'));
  if(layout==='headland')assert.ok(beside(sites('forester')[0],'forest'));
  if(layout==='ridge')for(const k of ['mine','quarry'])assert.equal(sites(k)[0].terrain,'hill');
  if(layout==='plain')assert.equal(sites('smithy').length,1);
  if(['plain','vale'].includes(layout))assert.equal(sites('pasture').length,1);
  shapes.add(sites('housing').map(t=>t.id-sites('forum')[0].id).join(':'));
 }
 assert.ok(shapes.size>=50);
});import * as site from '../src/survey-content.js';
test('founding retains charter, correct freight modes, terrain and replay for a full year',()=>{
 const founding={charter:'citizen',rite:'terrain',auspices:'proceed'};
 assert.equal(typeof site.surveyContent,'function');
 for(const layout of layouts){
  const db=site.surveyContent(content,layout),w=sim.createWorld(21,{...RULES,founding,scenario:'generated-colony',content:db});
  assert.equal(w.geography.atlasId,'survey-'+layout);
  assert.deepEqual(w.options.founding,founding);
  const mode=layout==='headland'?'sea':layout==='vale'?'river':'road';
  assert.deepEqual(new Set(w.routes.map(r=>r.type)),new Set(['road',mode]));
  const reach=connectedRoads(w.map);
  assert.ok(w.map.tiles.filter(t=>t.building).every(t=>hasRoadAccess(w.map,t.id,reach)));
  sim.advance(w,400);
  assert.equal(sim.stateHash(w),sim.stateHash(sim.loadWorld(sim.saveWorld(w))));
  assert.equal(sim.stateHash(w),sim.stateHash(sim.playReplay(sim.exportReplay(w))));
 }
 assert.equal(site.surveyContent(content,'classic'),content);
});
import * as danger from '../src/settlement-world.js';
test('dry surveys and valley rivers cannot spawn sea raids under the classic generated-colony label',()=>{
 for(const name of layouts){
  const w={geography:{atlasId:'survey-'+name},options:{scenario:'generated-colony'},routes:[]};
  assert.equal(danger.coastalRisk(w),name==='headland');
 }
});
import {hinterlandModel} from '../src/hinterland-model.js';
test('country view matches the survey; water traffic stays on its own channel outside the fields',()=>{
 for(const layout of layouts){
  const db=site.surveyContent(content,layout),w=sim.createWorld(15,{...RULES,scenario:'generated-colony',content:db});
  const h=hinterlandModel(w);assert.match(h.region.name,/fictional/i);
  assert.equal(h.region.id,'survey-'+layout);
  if(['ridge','plain'].includes(layout))assert.equal(h.waterway,null);
  else {
   assert.equal(h.waterway.mode,layout==='vale'?'river':'sea');
   assert.ok(h.waterway.route.length>10);
   for(const [x,y] of h.waterway.route)assert.ok(y+25<Math.min(...h.estates.flatMap(e=>e.polygon.map(pt=>pt[1]))));
  }
 }
});
