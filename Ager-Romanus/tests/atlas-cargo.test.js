import test from 'node:test';import assert from 'node:assert/strict';
import {createWorld,command,advance,stateHash} from '../src/sim.js';import {immersiveContent} from '../src/immersive-campaign.js';import{atlasCargoMarkers}from'../src/atlas-cargo.js';
test('atlas cargo uses actual current road/river legs without mutating the campaign',()=>{
 const w=createWorld(240,{content:immersiveContent(),scenario:'harbor'});w.routes.find(r=>r.id===7).travelDays=2;assert.ok(command(w,{type:'import',neighbor:0,quantity:50}).ok);const modes=new Set();
 for(let i=0;i<25;i++){const hash=stateHash(w),markers=atlasCargoMarkers(w);assert.equal(stateHash(w),hash);for(const m of markers){assert.ok(Number.isFinite(m.lon)&&Number.isFinite(m.lat));modes.add(m.mode);}advance(w,1);}
 assert.ok(modes.has('cart'));assert.ok(modes.has('ship'));assert.equal(atlasCargoMarkers(w).length,0);
 assert.deepEqual(atlasCargoMarkers(createWorld(240)),[]);
});
