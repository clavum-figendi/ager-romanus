import test from 'node:test';
import assert from 'node:assert/strict';
import {parseServerArgs,loadServerCampaign} from '../src/server.js';
import {bundledContent} from '../src/bundled-content.js';
import {CONTENT_HASH} from '../src/content.js';
test('operator can explicitly host the same immersive content selected by the browser',async()=>{
 const options=parseServerArgs(['--immersive','--slots','2','--scenario','harbor']);assert.equal(options.immersive,true);
 const server=await loadServerCampaign(options);assert.equal(server.compatibility().contentHash,bundledContent().hash);
 const legacy=await loadServerCampaign(parseServerArgs([]));assert.equal(legacy.compatibility().contentHash,CONTENT_HASH);
});
test('immersive flag cannot rewrite the embedded content of a restored region',async()=>{
 await assert.rejects(loadServerCampaign(parseServerArgs(['--load','unused.rregion','--immersive'])),/embedded definitions/);
});
