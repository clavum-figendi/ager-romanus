import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {FIELD_RECORDINGS} from '../src/field-recordings.js';
import {Soundscape} from '../src/audio.js';
import {TOWN_RECORDINGS} from '../src/town-recordings.js';
import {CLIPS,CUES,ruralSounds} from '../src/city-sounds.js';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const ogg = key => Buffer.from(CLIPS[key]().split(',')[1], 'base64');

test('all effects use actual encoded audio, not the resonator or the old synthetic bank', async () => {
 const s=new Soundscape();
 s.ctx={sampleRate:24000,createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)}),decodeAudioData:async bytes=>({hash:digest(Buffer.from(bytes))})};
 for (const key of new Set([...Object.values(CUES).map(([id])=>id),...Object.keys(CLIPS)])) {
  const clip=await s.clip(key);
  assert.equal(clip?.hash,digest(ogg(key)),key+' must decode the shipped Ogg');
  assert.ok(CLIPS[key]()!==TOWN_RECORDINGS[key],key+' still uses synthesised audio');
  assert.equal(await s.clip(key),clip);
 }
});

test('all six frequent hand actions alternate recorded takes, even with repeated RNG values',()=>{
 const s=new Soundscape();s.ctx={currentTime:0};s.ready=()=>true;s.random=()=>.2;
 const played=[];s.sample=k=>played.push(k);
 for(const name of ['open','close','time','build','order','coins']){
  const key=CUES[name][0];
  for(let i=0;i<3;i++){s.ctx.currentTime++;assert.ok(s.cue(name));}
  assert.deepEqual(played.splice(0),[key,key+'-2',key]);
 }
});

test('CC0 field recordings match the plan and all encoded cuts are distinct',()=>{
 const intake=JSON.parse(readFileSync(new URL('../assets/field-sounds/intake.json',import.meta.url)));
 assert.equal(intake.license,'CC0-1.0');
 assert.deepEqual(Object.keys(FIELD_RECORDINGS),Object.keys(intake.clips));
 assert.equal(new Set(Object.keys(FIELD_RECORDINGS).map(k=>digest(ogg(k)))).size,36);
 for(const [key,c] of Object.entries(intake.clips)) {
  const source=intake.sources[c.source];
  assert.ok(source.author && source.url.startsWith('https://') && source.page.startsWith('https://'));
  assert.match(source.sha256,/^[a-f0-9]{64}$/);
  assert.equal(ogg(key).subarray(0,4).toString(),'OggS');
 }
});
test('rural sounds follow visible holdings, season, sheep and work without changing the countryside',()=>{
 const estate={x:75,y:45,labor:3,grazing:[{species:'sheep',count:3}]};
 const model={region:{season:'Summer'},estates:[estate],hamlets:[{x:999,y:999}]};
 const view={width:100,height:100,model,originY:50,project:(x,y)=>({x,y})};
 const before=JSON.stringify(model);
 const clips=()=>ruralSounds(view);
 assert.ok(clips().some(s=>s.clip==='summer-insects'&&s.pan>0&&s.near>0));
 assert.ok(clips().some(s=>s.clip==='flock'));assert.ok(clips().some(s=>s.clip==='footfall'));
 assert.ok(!clips().some(s=>s.clip==='hearth'));assert.equal(JSON.stringify(model),before);
 estate.grazing[0].species='cattle';estate.labor=0;model.region.season='Spring';
 assert.deepEqual(clips().map(s=>s.clip),['songbirds','cattle'],'cattle low, and are no flock');
 estate.x=-18;assert.deepEqual(clips(),[]);
 estate.x=0;estate.grazing=[{species:'sheep',count:0}];model.region.season='Winter';
 assert.deepEqual(clips().map(s=>s.clip),['leaves']);
});

test('a rural bed plays in the countryside, never on a world map',()=>{
 const sound=new Soundscape(),played=[];sound.random=()=>.4;sound.sample=key=>played.push(key);
 for(const scene of ['world','hinterland']){
  sound.setScene(scene);sound.setAmbience({paused:false,district:[{clip:'songbirds',near:.85,pan:.1}]});
  sound.street(scene==='world'?20:80);
 }
 assert.deepEqual(played,['songbirds']);
});