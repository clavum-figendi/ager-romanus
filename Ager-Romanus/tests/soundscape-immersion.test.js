import test from 'node:test';
import assert from 'node:assert/strict';
import {Soundscape} from '../src/audio.js';
import {SOUNDS,MUSIC} from '../src/city-sounds.js';

test('the mix is a bounded master and music level, set without starting audio',()=>{
 const sound=new Soundscape();
 sound.setMix({master:.6,music:.2});
 assert.deepEqual(sound.mix,{master:.6,music:.2});
 assert.equal(sound.ctx,null);
 assert.throws(()=>sound.setMix({music:NaN}));
 assert.throws(()=>sound.setMix({music:2}));
 assert.throws(()=>sound.setMix({effects:1}),'there are no sound effects to mix');
 assert.equal(sound.mix.music,.2);
});

test('the view on screen chooses the piece and unknown views are ignored',()=>{
 const sound=new Soundscape();
 sound.setScene('hinterland');assert.equal(sound.view,'hinterland');
 sound.setScene('nowhere');assert.equal(sound.view,'hinterland');
 assert.equal(sound.ctx,null);
});

test('the game ships music only: no effect or ambience recordings and no methods to play them',()=>{
 assert.equal(MUSIC.length,6);
 assert.ok(Object.values(SOUNDS).every(s=>s.bus==='music'&&typeof s.title==='string'));
 const sound=new Soundscape();
 for(const method of ['sample','select','build','error','trade','event','interface','selectBuilding','setDistrict'])assert.equal(sound[method],undefined,method);
});
