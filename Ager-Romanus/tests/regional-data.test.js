import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';

test('regional terrain and road sources regenerate byte-identically offline',()=>{
 const result=spawnSync(process.env.PYTHON||'python3',['tools/build-regional-data.py','--check'],{cwd:new URL('..',import.meta.url),encoding:'utf8'});
 assert.equal(result.status,0,result.stderr||result.stdout);
 const receipt=JSON.parse(result.stdout.trim());
 assert.equal(receipt.terrainTiles,9);
 assert.equal(receipt.terrainSamples,257*257);
 assert.equal(receipt.sourceRoadRecords,122);
 assert.equal(receipt.checked,true);
});
