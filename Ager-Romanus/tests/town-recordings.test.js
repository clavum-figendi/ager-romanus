import test from 'node:test';
import assert from 'node:assert/strict';
import {TOWN_RECORDINGS} from '../src/town-recordings.js';
import {CITY_MEDIA} from '../src/city-media.js';
import {CLIPS,SOUNDS} from '../src/city-sounds.js';
import {leanMedia} from '../tools/lean-media.mjs';
import {resolve} from 'node:path';
import {build} from 'esbuild';

import {FIELD_RECORDINGS} from '../src/field-recordings.js';

test('four original compositions and historical recordings remain; all 34 legacy effects are retired',()=>{
 const effects=Object.keys(TOWN_RECORDINGS).filter(k=>!(k in SOUNDS));
 assert.equal(effects.length,34);
 for(const id of effects)assert.ok(CLIPS[id]?.()!==TOWN_RECORDINGS[id],id);
 const scores=Object.keys(TOWN_RECORDINGS).filter(k=>k in SOUNDS);
 assert.equal(scores.length,4);
 for(const key of scores)assert.equal(SOUNDS[key].url,TOWN_RECORDINGS[key]);
 for(const key of Object.keys(FIELD_RECORDINGS))assert.equal(CLIPS[key](),FIELD_RECORDINGS[key]);
 assert.equal(SOUNDS['seikilos-sung'].url,CITY_MEDIA['seikilos-sung']);
});

test('standalone manifest retains only active takes; no legacy effects or duplicate scores',async()=>{
 const root=resolve(import.meta.dirname,'..');
 const {media,plugin}=leanMedia({root,full:true});
 await build({entryPoints:[resolve(root,'src/city-sounds.js')],bundle:true,write:false,plugins:[plugin]});
 const uses=[...media.values()].flatMap(m=>m.uses);
 for(const key of new Set([...Object.keys(TOWN_RECORDINGS),...Object.keys(FIELD_RECORDINGS)])){
  const active=key in SOUNDS ? 'town-recordings' : key in FIELD_RECORDINGS ? 'field-recordings' : null;
  assert.deepEqual(uses.filter(u=>u.endsWith('#'+key)),active?[`src/${active}.js#${key}`]:[]);
 }
});
