import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,getBuildings,stateHash} from '../src/sim.js';
import {immersiveContent} from '../src/immersive-campaign.js';
import {townJourneys,sampleJourney,localCargo} from '../src/town-journeys.js';
import * as journeys from '../src/town-journeys.js';

test('town journeys follow connected multi-edge roads between real building anchors without authority mutation',()=>{
 const w=createWorld(240,{content:immersiveContent()}),hash=stateHash(w),a=townJourneys(w,getBuildings(w),24);
 assert.ok(a.length>0);assert.ok(a.length<=24);assert.deepEqual(a,townJourneys(w,getBuildings(w),24));
 for(const j of a){assert.ok(j.path.length>=3);for(let i=1;i<j.path.length;i++){const p=w.map.tiles[j.path[i-1]],q=w.map.tiles[j.path[i]];assert.equal(Math.abs(p.x-q.x)+Math.abs(p.y-q.y),1);}if(j.origin!==null)assert.ok(w.map.tiles[j.origin].building);if(j.destination!==null)assert.ok(w.map.tiles[j.destination].building);}
 assert.equal(stateHash(w),hash);
});
test('journeys dwell at endpoints and traverse the complete road path rather than one-edge ping pong',()=>{
 const j={path:[0,1,2,3,4],points:[{x:.5,z:.5},{x:1.5,z:.5},{x:2.5,z:.5},{x:3.5,z:.5},{x:4.5,z:.5}],speed:1,dwell:2,phase:0,kind:'cart'};
 assert.equal(sampleJourney(j,1).state,'loading');assert.equal(sampleJourney(j,1).moving,false);
 const outbound=sampleJourney(j,4);assert.equal(outbound.x,2.5);assert.equal(outbound.loaded,true);assert.equal(outbound.state,'travel');
 const end=sampleJourney(j,7);assert.equal(end.x,4.5);assert.equal(end.state,'working');
 const back=sampleJourney(j,10);assert.equal(back.x,2.5);assert.equal(back.loaded,false);assert.equal(back.state,'return');
 assert.deepEqual(sampleJourney(j,13),sampleJourney(j,1));
});
test('unfinished roads do not connect visual commuters; empty or disconnected maps stay bounded',()=>{
 const tiles=Array.from({length:5},(_,id)=>({id,x:id,y:0,road:id!==2,building:id===2?{type:'road',progress:0}:null,terrain:'grass'}));
 assert.deepEqual(townJourneys({map:{width:5,height:1,tiles}},null,1000),[]);
 assert.deepEqual(townJourneys({map:{width:1,height:1,tiles:[{id:0,x:0,y:0,road:false}]}},null),[]);
 assert.deepEqual(localCargo({map:{width:1,height:1,tiles:[]}}),[]);
});
test('river traffic follows complete connected water paths, not one-cell oscillations',()=>{
 assert.equal(typeof journeys.waterJourneys,'function');
 const w=createWorld(240,{content:immersiveContent()}),before=stateHash(w),routes=journeys.waterJourneys(w,2);
 assert.equal(routes.length,2);
 for(const route of routes){assert.ok(route.path.length>=4);for(let i=0;i<route.path.length;i++){const t=w.map.tiles[route.path[i]];assert.equal(t.terrain,'water');if(i){const p=w.map.tiles[route.path[i-1]];assert.equal(Math.abs(p.x-t.x)+Math.abs(p.y-t.y),1);}}assert.ok(Number.isFinite(sampleJourney(route,30).x));}
 assert.equal(stateHash(w),before);
});
