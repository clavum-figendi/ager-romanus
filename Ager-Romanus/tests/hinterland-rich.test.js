import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stateHash} from '../src/sim.js';
import {provincialContent} from '../src/provincial-scenario.js';
import {hinterlandModel} from '../src/hinterland-model.js';
test('regional rural projection is pure and calendar aware',()=>{
 for(const scenario of ['colony','sicily-agyrium']){
 const w=createWorld(240,{scenario,content:provincialContent()}),hash=stateHash(w),m=hinterlandModel(w);
 assert.equal(m.region.id,scenario==='colony'?'latium':'sicily');
 assert.match(m.region.sanctuary,/shrine/i);
 assert.ok(m.estates.every(e=>Number.isInteger(e.production.harvestDay)&&e.production.daysUntil>=0));
 assert.ok(m.estates.every(e=>e.production.commodity&&e.production.destination));
 assert.equal(stateHash(w),hash);
 }
});

test('original offline estate, hamlet, shrine and freight assets are distinct and credited',async()=>{
 const {ruralAsset,RURAL_ART_LICENSE}=await import('../src/hinterland-art.js');
 assert.equal(RURAL_ART_LICENSE.license,'CC0-1.0');
 const images=['estate','cottage','villa','hamlet','sanctuary','cart'].map(k=>ruralAsset(k,'sicily'));
 assert.equal(new Set(images).size,6);
 assert.ok(images.every(s=>s.startsWith('data:image/svg+xml,')&&!decodeURIComponent(s).includes('https://')));
 assert.notEqual(ruralAsset('estate','latium'),images[0]);
});

test('management compares real estate metrics and keeps reserve separate from planting',async()=>{
 const {inspectorHTML}=await import('../src/hinterland-ui.js');
 const w=createWorld(240),hash=stateHash(w);
 const html=inspectorHTML(w,{kind:'hamlet',id:'rural-0'});
 assert.match(html,/Estate comparison/);assert.match(html,/Soil/);assert.match(html,/Next harvest/);
 assert.match(inspectorHTML(w,{kind:'estate',id:3}),/Priority actions/);
 w.logistics.crops[3].crop='olives';
 const changed=inspectorHTML(w,{kind:'estate',id:3});
 assert.match(changed,/grain reserve/);assert.match(changed,/Planting: olives/);
 w.logistics.crops[3].crop='grain';assert.equal(stateHash(w),hash);
});

test('current contract calendar and planting restrictions remain authoritative',async()=>{
 const {hinterlandActions}=await import('../src/hinterland-ui.js');
 const w=createWorld(240,{rules:'living',contractRevision:'contracts-v1',evidenceProfile:'mediterranean-v1'});
 const e=hinterlandModel(w).estates[3];assert.equal(e.production.harvestDay,120);assert.equal(e.production.daysUntil,120);
 const a=hinterlandActions(w,{kind:'estate',id:3}).find(a=>a.picture==='crop');assert.equal(a.enabled,false);assert.match(a.reason,/establishment/);
});

test('local freight follows an actual haul edge and its illustrative lane, not unrelated traffic',async()=>{
 const {localFreight}=await import('../src/hinterland-model.js');
 const w=createWorld(240),m=hinterlandModel(w),e=m.estates[3];
 e.shipments=[{id:7,status:'transit',edge:'estate3:haul',quantity:10,commodity:'wool',due:w.day+1},{id:8,status:'transit',edge:'r7:b',quantity:10,commodity:'wool',due:w.day+1}];
 const items=localFreight(m,w.day);assert.equal(items.length,1);assert.equal(items[0].id,7);assert.ok(items[0].route.length>=4);assert.deepEqual(items[0].route[0],[e.x,e.y]);assert.deepEqual(items[0].route.at(-1),[m.city.x,m.city.y]);
});

test('offline injected stylesheet mirrors dedicated CSS source',async()=>{
 const {readFile}=await import('node:fs/promises');const {hinterlandCSS}=await import('../src/hinterland-styles.js');
 const css=await readFile(new URL('../src/hinterland.css',import.meta.url),'utf8');assert.equal(css.slice(css.indexOf('*/')+2).trim(),hinterlandCSS.trim());
});
