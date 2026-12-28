import test from 'node:test';
import assert from 'node:assert/strict';
import {Soundscape} from '../src/audio.js';
import {SOUNDS,MUSIC,MUSIC_PLACES,BEDS,CLIPS,CUES,eventCue,districtClip,countryClip,musicFor} from '../src/city-sounds.js';
import {RecordedScore} from '../src/recorded-score.js';

test('the mix is four bounded levels, set without starting audio',()=>{
 const sound=new Soundscape();
 sound.setMix({master:.6,music:.2});
 assert.deepEqual(sound.mix,{master:.6,music:.2,effects:.55,ambience:.35});
 sound.setMix({effects:0,ambience:1});assert.equal(sound.mix.effects,0);
 assert.equal(sound.ctx,null);
 assert.throws(()=>sound.setMix({music:NaN}));
 assert.throws(()=>sound.setMix({music:2}));
 assert.throws(()=>sound.setMix({voices:1}),'unknown levels are refused');
 assert.equal(sound.mix.music,.2);
});

test('the view on screen chooses the piece and unknown views are ignored',()=>{
 const sound=new Soundscape();
 sound.setScene('hinterland');assert.equal(sound.view,'hinterland');
 sound.setScene('nowhere');assert.equal(sound.view,'hinterland');
 assert.equal(sound.ctx,null);
});

test('every track and every event clip is shipped',()=>{
 assert.equal(MUSIC.length,24);
 assert.ok(Object.values(SOUNDS).every(s=>s.bus==='music'&&typeof s.title==='string'));
 for(const [name,[clip,level,rest]] of Object.entries(CUES)){assert.ok(Object.hasOwn(CLIPS,clip),name);assert.match(CLIPS[clip](),/^data:audio\/ogg;base64,T2dnUw/,clip);assert.ok(level>0&&level<=1&&rest>0,name);}
 assert.ok(MUSIC.every(key=>!Object.hasOwn(CLIPS,key)),'the score is streamed, never decoded as a clip');
});

test('a country’s music is heard in its own towns and on the title screen, and nowhere else',()=>{
 for(const [key,places] of Object.entries(MUSIC_PLACES)){assert.ok(MUSIC.includes(key),key);assert.ok(places.length>0,key);}
 assert.deepEqual(musicFor(null),MUSIC);
 assert.ok(musicFor('lugdunum').includes('celtica'));assert.ok(!musicFor('ostia').includes('celtica'));assert.ok(!musicFor('lugdunum').includes('helen'));
 assert.ok(musicFor('corinth').includes('seikilos'));assert.ok(musicFor('carthage').includes('atlas'));assert.ok(musicFor('ostia').includes('juno'));
 assert.ok(musicFor('ostia').includes('alba-longa'));assert.ok(musicFor('cosa').includes('etruscan-hills'));assert.ok(musicFor('alba-fucens').includes('mountain-idyll'));
 for(const place of ['ostia','cosa','lugdunum','sinope','carthage'])assert.ok(musicFor(place).length>=6,place);
 const score=new RecordedScore(null,null,{Audio:null,random:()=>.5});score.setPlace('ostia');const heard=new Set();for(let i=0;i<40;i++)heard.add(score.nextTrack());
 assert.deepEqual([...heard].sort(),[...musicFor('ostia')].sort());
});

test('open country has its own beds of sound, one of each at a time',()=>{
 assert.equal(countryClip('water',true),'waves');assert.equal(countryClip('water',false),'river');assert.equal(countryClip('forest',true),'leaves');assert.equal(countryClip('field',false),'birds');assert.equal(countryClip('grass',false),null);assert.equal(countryClip('hill',true),null);
 for(const key of BEDS)assert.ok(Object.hasOwn(CLIPS,key),key);
});

test('a chronicle entry is heard for what it is',()=>{
 const cue=(title,extra={})=>eventCue({title,category:'politics',severity:'significant',...extra});
 assert.equal(cue('Brigands in the hills'),'alarm');assert.equal(cue('Fire in a courtyard'),'alarm');assert.equal(cue('Pirates strike the landing'),'alarm');
 assert.equal(cue('Office transferred'),'vote');assert.equal(cue('Second of the two magistrates'),'vote');
 assert.equal(cue('A feast for the community'),'feast');assert.equal(cue('Games at Sora'),'feast');
 assert.equal(cue('A recruitment demand from Rome'),'levy');assert.equal(cue('War with Perseus'),'levy');
 assert.equal(cue('Pestilence in the town'),'death');assert.equal(cue('The pestilence passes'),'news');assert.equal(cue('Catastrophe at Cannae'),'death');
 assert.equal(cue('A prodigy is reported'),'omen');assert.equal(cue('The earth shakes'),'omen');
 assert.equal(cue('Harvest gathered',{category:'agriculture'}),'harvest');
 assert.equal(cue('Street fountain completed',{category:'construction',severity:'info'}),'finished');
 assert.equal(cue('A foreign ship in port'),'coins');
 assert.equal(cue('The old granary collapses'),'ruin');assert.equal(cue('The fleet sails for Africa'),'sail');assert.equal(cue('The gates are shut'),'gate');
 assert.equal(cue('Boundary stones moved'),'news');assert.equal(cue('A daughter is born to the house',{severity:'info'}),null);
 assert.equal(eventCue(null),null);
 for(const title of ['Brigands in the hills','Office transferred','Harvest gathered','x'])assert.ok(cue(title)===null||Object.hasOwn(CUES,cue(title)));
});

test('works near the camera give the street its sounds',()=>{
 assert.equal(districtClip('market','market'),'market');assert.equal(districtClip('street-fountain','well'),'fountain');assert.equal(districtClip('landing','landing'),'port');
 assert.equal(districtClip('smithy','smithy'),'forge');assert.equal(districtClip('emporium','emporium'),'trade');assert.equal(districtClip('farm','farm'),'farmyard');assert.equal(districtClip('shipyard','shipyard'),'ship');assert.equal(districtClip('housing','housing'),'hearth');assert.equal(districtClip('road','road'),null);assert.equal(districtClip('wall','wall'),null);assert.equal(districtClip(undefined,undefined),null);
 for(const type of ['market','well','landing','smithy','pottery','granary','pasture','forester','housing'])assert.ok(Object.hasOwn(CLIPS,districtClip(type,type)),type);
 for(const type of ['temple','capitolium','clinic','firewatch','tower','barracks','armoury','claypit','winepress','oilpress','weaver','tannery','dyeworks','garum','necropolis','compitum','comitium'])assert.ok(Object.hasOwn(CLIPS,districtClip(type,type)),type);
});

// A stand-in for WebAudio that records what was started.
function fakeContext(){
 const started=[],node=()=>({gain:{value:1,setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){}},pan:{value:0},threshold:{},knee:{},ratio:{},connect(){},disconnect(){}});
 return {started,ctx:{currentTime:0,state:'running',sampleRate:8000,destination:{},createGain:node,createStereoPanner:node,createDynamicsCompressor:node,createConvolver:node,
  createBuffer:(channels,length)=>({getChannelData:()=>new Float32Array(length)}),decodeAudioData:async bytes=>({duration:2,bytes:bytes.byteLength}),
  createBufferSource(){const s={...node(),buffer:null,loop:false,start(){started.push(s);},stop(){}};return s;},addEventListener(){},removeEventListener(){},resume:async()=>{},suspend:async()=>{},close:async()=>{}}};
}
function sounding(){
 const fake=fakeContext(),sound=new Soundscape();sound.ctx=fake.ctx;sound.enabled=true;
 for(const bus of ['master','music','effects','ambience'])sound[bus]=fake.ctx.createGain();
 return {sound,fake};
}
const settle=()=>new Promise(resolve=>setTimeout(resolve,20));

test('a cue sounds once, rests, and is silent with effects at nothing or sound off',async()=>{
 const {sound,fake}=sounding();
 assert.equal(sound.cue('alarm'),true);assert.equal(sound.cue('alarm'),false,'not repeated at once');assert.equal(sound.cue('nonsense'),false);
 await settle();assert.equal(fake.started.length,1);assert.ok(fake.started[0].buffer.bytes>1000,'decoded from the shipped clip');
 fake.ctx.currentTime=60;assert.equal(sound.cue('alarm'),true);await settle();assert.equal(fake.started.length,2);
 sound.setMix({effects:0});fake.ctx.currentTime=120;assert.equal(sound.cue('alarm'),false);
 sound.setMix({effects:.5});sound.enabled=false;assert.equal(sound.cue('alarm'),false);
});

test('title effects can be silenced without changing the mix or swallowing the next town cue',async()=>{
 const {sound,fake}=sounding();const mix={...sound.mix};
 sound.setScene('title');
 assert.equal(sound.cue('open'),true);await settle();assert.equal(fake.started.length,1);
 sound.setMenuEffects(false);
 fake.ctx.currentTime=2;
 assert.equal(sound.cue('close'),false);
 assert.equal(await sound.sample('alarm'),false);
 assert.deepEqual(sound.mix,mix);assert.equal(sound.enabled,true);
 sound.setScene('city');assert.equal(sound.cue('close'),true);await settle();assert.equal(fake.started.length,2);
 sound.setScene('title');assert.equal(sound.cue('alarm'),false);
 sound.setMenuEffects(true);assert.equal(sound.cue('alarm'),true);
 sound.setMix({effects:0});assert.equal(sound.cue('vote'),false);
});

test('returning to the title stops town sounds but not music, even after a late decode',async()=>{
 const {sound,fake}=sounding();
 sound.setMenuEffects(false);
 sound.setAmbience({paused:false,weather:'rain'});
 await sound.sample('alarm');await settle();
 const active=fake.started.filter(s=>!s.loop);assert.equal(active.length,1);
 assert.ok(sound.rain?.source?.loop);
 let stopped=false;active[0].stop=()=>{stopped=true;};
 let resolve;const pending=new Promise(r=>{resolve=r;});
 sound.clips.set('market',pending);
 const late=sound.sample('market',{bus:'ambience'});
 sound.setScene('title');
 const rain=sound.rain;sound.stopRain();
 sound.setScene('city');resolve({duration:2});
 assert.equal(await late,false,'a delayed street clip must not follow the user into a new town');
 assert.equal(rain,null);assert.equal(stopped,true);
 assert.equal(await sound.sample('market',{bus:'ambience'}),true);
});

test('silencing then restoring menu effects does not revive a delayed latch',async()=>{
 const {sound,fake}=sounding();sound.setScene('title');
 let resolve;sound.clips.set('latch',new Promise(r=>{resolve=r;}));
 const late=sound.sample('latch');sound.setMenuEffects(false);sound.setMenuEffects(true);
 resolve({duration:1});assert.equal(await late,false);assert.equal(fake.started.length,0);
 assert.equal(await sound.sample('latch'),true);
});

test('the street is heard only while time runs in the town view, and rain only in rain',async()=>{
 const {sound,fake}=sounding();sound.random=()=>.5;
 const district=[{clip:'market',pan:-.4,near:.8},{clip:'nonsense',pan:0,near:1},{clip:'fountain',pan:NaN,near:.2}];
 sound.setAmbience({paused:true,weather:'fair',district});assert.deepEqual(sound.district.map(d=>d.clip),['market']);
 sound.street(1);await settle();assert.equal(fake.started.length,0,'paused');
 sound.setAmbience({paused:false});sound.street(1);await settle();assert.equal(fake.started.length,1);
 sound.street(1.5);await settle();assert.equal(fake.started.length,1,'rests between sounds');
 sound.view='world';sound.street(100);await settle();assert.equal(fake.started.length,1,'no street on the map of the region');
 sound.view='city';assert.equal(sound.rain,null);
 sound.setAmbience({weather:'rain'});await settle();assert.ok(sound.rain?.source?.loop,'rain loops');assert.equal(fake.started.length,2);
 sound.setAmbience({weather:'fair'});assert.ok(sound.rain.ending,'rain fades out');sound.stopRain();assert.equal(sound.rain,null);
 sound.setMix({ambience:0});sound.setAmbience({weather:'storm'});assert.equal(sound.rain,null);sound.street(500);await settle();assert.equal(fake.started.length,2);
});

test('a single country bed leaves room for nearby activity and storm silences the street',async()=>{
 const {sound,fake}=sounding();
 sound.random=()=>.5;
 sound.setAmbience({paused:false,district:[{clip:'river',near:1,pan:0}]});
 sound.street(1);await settle();
 assert.equal(fake.started.length,1);
 assert.equal(sound.nextStreet,16);
 sound.setAmbience({district:[{clip:'birds',near:1,pan:0}]});
 sound.street(17);await settle();
 assert.equal(fake.started.length,1);
 sound.setAmbience({district:[{clip:'market',near:1,pan:0}],weather:'storm'});
 sound.street(40);await settle();
 assert.equal(fake.started.filter(s=>!s.loop).length,1);
 sound.setAmbience({weather:'fair'});
 sound.street(42);await settle();
 assert.equal(fake.started.filter(s=>!s.loop).length,2);
});
for(const transition of ['pause','switch','mute'])test(`${transition} releases field ambience and invalidates deferred decodes without muting alerts`,async()=>{
 const {sound,fake}=sounding();sound.setAmbience({paused:false});
 let finish;sound.clips.set('field-calls',new Promise(r=>{finish=r;}));
 const playing=await sound.sample('hearth',{bus:'ambience'});assert.equal(playing,true);
 let stopped=false;fake.started[0].stop=()=>{stopped=true;};
 const pending=sound.sample('field-calls',{bus:'ambience'});
 assert.equal(await sound.sample('tablet'),true);
 if(transition==='pause'){sound.setAmbience({paused:true});sound.setAmbience({paused:false});}
 if(transition==='switch'){sound.setScene('hinterland');sound.setScene('city');}
 if(transition==='mute'){sound.setMix({ambience:0});sound.setMix({ambience:.32});}
 finish({duration:2});assert.equal(await pending,false,'a departed scene must not play after decode');
 assert.ok(stopped);assert.equal(sound.samples.size,1);assert.ok(sound.samples.has(fake.started[1]));
 assert.ok(await sound.sample('field-calls',{bus:'ambience'}));
});
test('a rain decode released after clearing skies cannot start a silent loop',async()=>{
 const {sound,fake}=sounding();let finish;sound.clips.set('rain-recorded',new Promise(r=>{finish=r;}));
 sound.setAmbience({paused:false,weather:'rain'});sound.setAmbience({weather:'fair'});
 finish({duration:3});await settle();const started=fake.started.length;sound.stopRain();assert.equal(started,0);
});
test('deliberate mixer auditions replace one another and respect every relevant mute',async()=>{
 const {sound,fake}=sounding();sound.setScene('title');
 assert.ok(await sound.audition?.('effects'),'preview gesture while the mixer is open');
 assert.equal(fake.started.length,1);let stopped=false;fake.started[0].stop=()=>{stopped=true;};
 assert.ok(await sound.audition('ambience'));assert.equal(stopped,true);
 assert.equal(sound.samples.size,1);sound.stopAudition();assert.equal(sound.samples.size,0);
 sound.setMenuEffects(false);assert.equal(await sound.audition('effects'),false);assert.equal(await sound.audition('ambience'),false);
 sound.setScene('city');sound.setMix({effects:0});assert.equal(await sound.audition('effects'),false);
 assert.ok(await sound.audition('ambience'));sound.setMix({ambience:0});assert.equal(sound.samples.size,0);
 sound.setMix({master:0,effects:.4});assert.equal(await sound.audition('effects'),false);
 assert.equal(await sound.audition('bogus'),false);assert.equal(fake.started.length,3);
});
test('closing the sound panel before a preview decodes leaves no late playback',async()=>{
 const {sound,fake}=sounding();let finish;sound.clip=()=>new Promise(r=>{finish=r;});
 const pending=sound.audition?.('effects');assert.ok(pending);sound.stopAudition();finish({duration:.5});
 assert.equal(await pending,false);assert.equal(fake.started.length,0);
});

test('each new colony has its own playable score',()=>{
 for(const [place,key] of Object.entries({luna:'macra',copia:'five-beat-paean',turris:'three-pipes',aleria:'two-horns',buthrotum:'pelodes'})){
  assert.ok(musicFor(place).includes(key));
  assert.ok(!musicFor('ostia').includes(key));
  assert.ok(SOUNDS[key].url.startsWith('data:audio/ogg;base64,T2dnUw'));
 }
 assert.ok(musicFor('buthrotum').includes('five-beat-paean'));
});
