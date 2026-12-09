import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {VECTORS,runVector} from '../tools/conformance.mjs';
import {exportReplay,playReplay,stateHash} from '../src/sim.js';
const pinned=JSON.parse(readFileSync(new URL('./fixtures/conformance-v1.json',import.meta.url)));
for(const v of VECTORS)test(`conformance vector ${v.id} reproduces every pinned monthly hash and replays`,()=>{
 const {world,checkpoints}=runVector(v);
 assert.deepEqual(checkpoints,pinned[v.id]);
 assert.equal(stateHash(playReplay(exportReplay(world))),checkpoints.at(-1)[1]);
});
