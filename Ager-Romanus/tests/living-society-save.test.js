import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,command,validateWorld,saveWorld,loadWorld,exportReplay,playReplay,stateHash,advance} from '../src/sim.js';
import {immersiveContent} from '../src/immersive-campaign.js';

test('public charity preserves the Living labour pool and can be saved immediately',()=>{
 const w=createWorld(240,{content:immersiveContent(),rules:'living',historyMode:'chronology'});
 const before=w.baseLabor;
 assert.equal(command(w,{type:'society.charity',source:'public',group:'g0',quantity:50}).ok,true);
 assert.equal(w.baseLabor,before);
 assert.equal(validateWorld(w),true);
 const restored=loadWorld(saveWorld(w));assert.equal(stateHash(restored),stateHash(w));
 advance(w,30);advance(restored,30);
 assert.equal(stateHash(restored),stateHash(w));assert.equal(stateHash(playReplay(exportReplay(w))),stateHash(w));
});
