import test from 'node:test';
import assert from 'node:assert/strict';
import {TOWN_RECORDINGS} from '../src/town-recordings.js';
import {CITY_MEDIA} from '../src/city-media.js';
import {CLIPS,SOUNDS} from '../src/city-sounds.js';
import {leanMedia} from '../tools/lean-media.mjs';
import {resolve} from 'node:path';
import {build} from 'esbuild';

test('original town bank replaces 34 effects and four scores and retains historical recordings',()=>{
 const keys=Object.keys(TOWN_RECORDINGS);
 assert.equal(keys.filter(k=>k in CLIPS).length,34);
 assert.equal(keys.filter(k=>k in SOUNDS).length,4);
 for(const key of keys){
  const data=CLIPS[key]?.()??SOUNDS[key].url;
  assert.match(data,/^data:audio\/ogg;base64,T2dnUw/);
  assert.equal(data,TOWN_RECORDINGS[key]);
  assert.ok(data!==CITY_MEDIA[key]);
 }
 assert.equal(SOUNDS['seikilos-sung'].url,CITY_MEDIA['seikilos-sung']);
});

test('standalone media manifest contains exactly one source for each new recording',async()=>{
 const root=resolve(import.meta.dirname,'..');
 const {media,plugin}=leanMedia({root,full:true});
 await build({entryPoints:[resolve(root,'src/city-sounds.js')],bundle:true,write:false,plugins:[plugin]});
 const uses=[...media.values()].flatMap(m=>m.uses);
 for(const key of Object.keys(TOWN_RECORDINGS)){
  assert.deepEqual(uses.filter(u=>u.endsWith('#'+key)),['src/town-recordings.js#'+key]);
 }
});
