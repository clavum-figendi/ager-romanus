import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_CONTENT,deepFreeze,validateContent} from '../src/content.js';
import {canonicalHash} from '../src/kernel.js';
import {createWorld,command,advance,validateWorld,saveWorld,loadWorld,stateHash,exportReplay,playReplay} from '../src/sim.js';
import {exportWorld,loadWorldPackage,exportObject,loadObject,placeObject} from '../src/portable.js';
import {createDraft,updateDraft} from '../src/world-editor.js';
import {immersiveContent} from '../src/immersive-campaign.js';
import {logisticsGraph} from '../src/logistics.js';
import {validateGraph} from '../src/transport-graph.js';
const db=immersiveContent(DEFAULT_CONTENT);
const world=()=>createWorld(240,{content:db});
function rehash(d){delete d.hash;d.hash=canonicalHash(d);return d;}
function seal(w){return JSON.stringify({format:'ager-romanus-save',version:3,state:w,checksum:stateHash(w)});}

test('large editor drafts preserve size/geography and support outer parcel packages and authored replay',()=>{
 const original=world(),before=stateHash(original);let d=createDraft(original);
 d=updateDraft(d,{parcel:{tile:4095,terrain:'grass',owner:'public',road:false,building:'well'}});
 d=updateDraft(d,{settings:{name:'My Ostia',grain:6000}});assert.equal(d.preview.map.width,64);assert.equal(d.preview.map.tiles[4095].building.type,'well');assert.equal(stateHash(original),before);
 const loaded=loadWorldPackage(exportWorld(d.preview));assert.equal(loaded.map.tiles[4095].building.type,'well');advance(loaded,365);assert.equal(validateWorld(loaded),true);assert.equal(stateHash(loadWorld(saveWorld(loaded))),stateHash(loaded));assert.equal(stateHash(playReplay(exportReplay(loaded))),stateHash(loaded));
 const many=structuredClone(db);many.scenarios.colony.initial.parcels=Array.from({length:1024},(_,tile)=>({tile,terrain:'forest',owner:'public',road:false,building:null}));rehash(many);assert.equal(validateContent(many),true);
 const dense=createWorld(240,{content:many});assert.ok(dense.logistics.stores.length>400);assert.equal(validateWorld(dense),true);assert.equal(validateGraph(logisticsGraph(dense)),true);
});

test('blueprints span expanded coordinates and place atomically without edge wrapping',()=>{
 const w=world();assert.equal(command(w,{type:'build',tile:64*32,building:'well'}).ok,true);assert.equal(command(w,{type:'build',tile:4095,building:'well'}).ok,true);
 const object=loadObject(exportObject(w,[64*32,4095]),w);assert.equal(object.items[1].dx,63);assert.equal(placeObject(w,object,64*30).ok,true);assert.equal(w.map.tiles[64*61+63].building.type,'well');
 const before=stateHash(w);assert.equal(placeObject(w,object,64*30+1).ok,false);assert.equal(stateHash(w),before);assert.equal(validateWorld(w),true);
 assert.throws(()=>loadObject(exportObject(w,[64*32,4095]),createWorld()));
});

test('native hostile maps cannot detach size, geography or parcel IDs from embedded scenarios',()=>{
 const mutations=[w=>w.map.width=28,w=>w.map.height=65,w=>w.map.tiles.pop(),w=>w.map.tiles[4095].x=62,w=>w.map.tiles[4095].id=4094,w=>delete w.geography,w=>w.geography.extra=true,w=>w.geography.placeId='roma',w=>w.geography.atlasId='unknown',w=>w.map.tiles[4095].estateId=0,w=>w.logistics.deposits[0].tile=4096,w=>w.logistics.workers[4096]=8,w=>w.logistics.grazing[0].tile=4096,w=>w.routes[4].type='river',w=>w.routes[3].type='sea',w=>w.routes[4].from=3];
 for(const mutate of mutations){const w=structuredClone(world());mutate(w);assert.throws(()=>loadWorld(seal(w)));}
 const old=createWorld();old.geography={atlasId:'ostia-castrum',placeId:'ostia'};assert.throws(()=>loadWorld(seal(old)));
 for(const initial of [{mapSize:64},{mapSize:28,atlasId:'ostia-castrum'},{mapSize:65,atlasId:'ostia-castrum'},{mapSize:64,atlasId:'invented'}]){const c=structuredClone(DEFAULT_CONTENT);c.scenarios.colony.initial=initial;rehash(c);assert.throws(()=>validateContent(c));}
 for(const content of [DEFAULT_CONTENT,db]){const c=structuredClone(content),limit=content===db?4096:784;c.scenarios.colony.initial.parcels=[{tile:limit,terrain:'grass',owner:'public',road:false,building:null}];rehash(c);assert.throws(()=>validateContent(c));}
});

test('edge adjacency uses geometry, not row wrap, on both parcel command families',()=>{
 const w=world();const c=structuredClone(db);c.scenarios.colony.initial.parcels=[{tile:63,terrain:'water',owner:'public',road:false,building:null},{tile:64,terrain:'grass',owner:'public',road:false,building:null},{tile:127,terrain:'grass',owner:'public',road:false,building:null},{tile:4095,terrain:'grass',owner:'private',road:false,building:null}];rehash(c);
 const edge=createWorld(240,{content:c});assert.equal(command(edge,{type:'build',building:'landing',tile:64}).ok,false);assert.equal(command(edge,{type:'build',building:'landing',tile:127}).ok,true);
 assert.equal(command(edge,{type:'purchase',tile:4095}).ok,true);assert.equal(command(edge,{type:'build',building:'well',tile:4095}).ok,true);assert.equal(validateWorld(edge),true);
 const before=stateHash(w);assert.equal(command(w,{type:'logistics.extract',tile:4095,workers:8}).ok,false);assert.equal(stateHash(w),before);
});

test('scenario-authored atlas opt-in gets safe default routes even without the presentation helper',()=>{
 const c=structuredClone(DEFAULT_CONTENT);c.scenarios.colony.initial={mapSize:64,atlasId:'ostia-castrum'};rehash(c);const w=createWorld(240,{content:c});assert.equal(validateWorld(w),true);
 assert.ok(w.routes.filter(r=>r.from!==3).every(r=>r.type==='road'));assert.equal(w.routes[7].type,'river');
 for(const [id,type] of [[0,'river'],[1,'sea'],[6,'river'],[3,'sea']]){const bad=structuredClone(c);bad.scenarios.colony.initial.routes=[{id,type,capacity:100,travelDays:6,closedUntil:0}];rehash(bad);assert.throws(()=>validateContent(bad));}
});

test('legacy native v3 hashes and default content fingerprint stay byte-for-byte stable',()=>{
 assert.equal(DEFAULT_CONTENT.hash,'98de2016a7f99e90');
 const expected={colony:['53259c19b127655d','df9798bd4fe290bf'],harbor:['3ffb9121cd0b24b1','296a0723559a41f5'],'wartime-218':['9f7681491e5ff28b','d451ed00944a451a']};
 for(const [scenario,hashes] of Object.entries(expected)){const w=createWorld(240,{scenario});assert.equal(w.map.width,28);assert.equal(Object.hasOwn(w,'geography'),false);assert.equal(stateHash(w),hashes[0]);advance(w,360);assert.equal(stateHash(w),hashes[1]);assert.equal(stateHash(loadWorld(saveWorld(w))),hashes[1]);assert.equal(stateHash(playReplay(exportReplay(w))),hashes[1]);}
});
