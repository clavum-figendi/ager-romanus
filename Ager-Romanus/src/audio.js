// The recorded score, with a plucked fallback only when playback is unavailable; short clips for what happens in the town (a vote,
// an alarm, a feast, a finished work); and the street and the weather near the camera. Nothing here is an
// oscillator: every sound is a recording or a modelled instrument, so no pure tone (a whistle) can be produced.
// Effects and ambience have their own levels, and either can be turned to nothing.
import {RecordedScore} from './recorded-score.js';
import {CLIPS,CUES,BEDS} from './city-sounds.js';
import {DETAIL,IN_TOWN_BED,KEPT,SELECT,TOWN,CloseLook,detailKey,localBed,selectKey,townKey} from './sound-routing.js';
import {SituationScore} from './situation-score.js';
import {TownBed} from './town-bed.js';
import {CALLS,callKey} from './street-calls.js';
const alternatives=typeof AGER_AUDIO_ALTERNATIVES==='undefined'?{}:AGER_AUDIO_ALTERNATIVES;

/** Whether this browser says outright that it cannot play what most sounds are kept in. */
export const lacksVorbis=()=>globalThis.document?.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"')==='';
// The Pages build serves individual files. Keep the offline data URI path independent of fetch.
export async function loadClip(ctx,primary,mp3){
 let url;
 try{url=await primary();}catch{return null;}
 if(url.startsWith('data:')){
  try{
   const raw=atob(url.slice(url.indexOf(',')+1)),bytes=new Uint8Array(raw.length);
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   return await ctx.decodeAudioData(bytes.buffer);
  }catch{return null;}
 }
 const preferMp3=mp3&&lacksVorbis();
 for(const path of preferMp3?[mp3,url]:[url,mp3]){
  if(!path)continue;
  try{
   const response=await fetch(path);
   if(response.ok)return await ctx.decodeAudioData(await response.arrayBuffer());
  }catch{ /* Try the other format if a request or decoder failed. */ }
 }
 return null;
}
const RAIN={rain:.27,storm:.43};
const STEPS={earth:'sandals-earth',stone:'sandals-stone',grass:'sandals-grass',boards:'sandals-boards'};
const STEP_DURATION=.4, STEP_TAKES=6;
const SCORES={
 title:{beat:.88,notes:[0,7,12,15,12,7,5,3],bass:[0,-5,-7,-2]},
 city:{beat:.62,notes:[0,7,12,10,7,3,5,7,0,7,15,12,10,7,5,3],bass:[0,-5,-2,-7]},
 hinterland:{beat:.88,notes:[0,12,7,5,3,7,10,7,0,5,12,15,12,7,3,5],bass:[0,-7,-5,-7]},
 world:{beat:.76,notes:[0,7,10,12,7,5,3,0,5,12,14,10,7,5,2,7],bass:[0,-2,-5,-7]}
};
// The town by the hour. After dark the markets, workshops and field hands are silent: what carries is water, wind in
// the leaves, the watch, and in the warm half of the year the insects. At first light the birds begin before the people.
const NIGHT_CLIPS=new Set(['waves','river','leaves','fountain','street-watch','summer-insects','sanctuary']);
export function hourly(district,hour,view='city'){
 if(!hour||!['city','hinterland'].includes(view))return district;
 if(hour.night>.6)return [...district.filter(d=>NIGHT_CLIPS.has(d.clip)),...(hour.warm?[{clip:'summer-insects',pan:0,near:.62}]:[{clip:'leaves',pan:0,near:.4}])];
 if(hour.dawn)return [...district.map(d=>NIGHT_CLIPS.has(d.clip)?d:{...d,near:d.near*.55}),{clip:'songbirds',pan:0,near:.8}];
 return district;
}
export class Soundscape {
 constructor({onScoreStatus,heard=[],onHeard}={}){
  this.onScoreStatus=onScoreStatus;this.heard=heard;this.onHeard=onHeard;this.whereabouts=['title',null];this.visits=new Map();
  this.ctx=null;this.enabled=false;this.timer=null;this.master=null;this.music=null;this.effects=null;this.ambience=null;this.generation=0;
  this.mix={master:.7,music:.48,effects:.55,ambience:.35};this.view='city';this.menuEffects=true;
  this.sampleEpoch=0;this.samples=new Set();this.secondTake=new Set();
  this.preview=null;this.ambienceEpoch=0;this.ambientVoices=new Map();
  this.clips=new Map();this.lastCue=new Map();this.lastTake=new Map();this.paused=true;this.weather='fair';this.district=[];this.lastStreet=null;this.nextStreet=0;this.nextThunder=0;this.rain=null;this.random=Math.random;
  this.voices=new Set();this.beds=new Set();this.place=null;this.buffers=new Map();this.beat=0;this.nextBeat=0;this.destroyed=false;this.score=null;
  const bank={load:key=>this.clip(key),drop:key=>this.clips.delete(key),random:()=>this.random()};
  this.town=new TownBed(bank);this.situations=new SituationScore(bank);
  this.local=new TownBed({...bank,crossfade:1.15});this.foreground=null;this.foot=1;
  this.inTown=false;this.fighting=false;this.roofed=false;this.closeLook=new CloseLook();this.nearby=[];this.detail=null;this.detailAfter=0;this.lastStreetTurn=-Infinity;
 }
 setMix(values){
  if(!values||typeof values!=='object'||Array.isArray(values))throw new Error('Invalid audio mix');
  for(const [key,value] of Object.entries(values))if(!Object.hasOwn(this.mix,key)||!Number.isFinite(value)||value<0||value>1)throw new Error('Audio levels must be between zero and one');
  if(values.ambience===0&&this.mix.ambience!==0){this.stopAmbience();this.stopRain();this.town.stop();}
  this.mix={...this.mix,...values};
  if(this.preview&&!this.canAudition(this.preview.bus))this.stopAudition();
  this.applyMix();
 }
 applyMix(){
  if(!this.ctx)return;const now=this.ctx.currentTime;
  // End a mute at true zero. Interrupt a pending ramp if the slider moves again.
  for(const bus of ['master','music','effects','ambience']){
   const gain=this[bus].gain,target=this.mix[bus]*(bus==='master'?.65:1);
   const current=gain.value;
   gain.cancelScheduledValues?.(now);
   if(target===0&&gain.linearRampToValueAtTime){
    gain.setValueAtTime(current,now);
    gain.linearRampToValueAtTime(0,now+.025);
   }else gain.setTargetAtTime(target,now,.04);
  }
  this.syncScore();
 }
 // A title-screen preference is not a change to the player's four mixer levels.
 setMenuEffects(value){
  this.menuEffects=!!value;
  if(this.view==='title'&&!this.menuEffects)this.stopSamples();
 }
 // Clear short clips (including pending decodes), never the score or its playback timer.
 stopSamples(){
  this.stopAudition();this.sampleEpoch++;
  this.local.stop();this.foreground=null;
  for(const source of this.samples){try{source.stop();}catch{}this.voices.delete(source);}
  this.samples.clear();this.beds.clear();this.ambientVoices.clear();this.detail=null;
 }
 // An excursion, pause or muted bus also cancels clips still waiting for the decoder.
 // Do not swallow a confirmation or a warning on the effects bus.
 stopAmbience(){
  this.ambienceEpoch++;
  this.local.stop();this.foreground=null;
  for(const [source,gain] of this.ambientVoices){
   const t=this.ctx.currentTime;
   try{
    gain.cancelScheduledValues(t);gain.setTargetAtTime(0,t,.012);source.stop(t+.06);
   }catch{try{source.stop();}catch{}}
   this.samples.delete(source);this.voices.delete(source);
  }
  this.ambientVoices.clear();this.beds.clear();this.detail=null;
 }
 get effectsEnabled(){return this.mix.effects>0&&(this.view!=='title'||this.menuEffects);}
 /** The town governed, or null on the title screen: decides which town's own bed of sounds lies under the rest. */
 setPlace(place){
  place=place||null;
  if(place!==this.place){this.situations.forget();this.closeLook.clear();this.local.stop();this.foreground=null;}
  this.place=place;this.syncTown();
 }
 /** Where the player is, for the music: a kind of place (music-plan.js SCENES) and the town it belongs to. */
 setMusic(scene,town=null){this.whereabouts=[scene,town];this.moveMusic();}
 /** A scene that fills the screen is a place of its own while it lasts. Returns what ends it. */
 visit(scene){
  const token=Symbol(scene);this.visits.set(token,scene);this.moveMusic();
  return()=>{if(this.visits.delete(token))this.moveMusic();};
 }
 moveMusic(){const [scene,town]=this.whereabouts;this.score?.enter([...this.visits.values()].at(-1)??scene,town);}
 syncScore(){return this.score?.setActive(this.enabled&&this.mix.music>0&&!globalThis.document?.hidden&&this.ctx?.state==='running'&&!this.destroyed);}
 /** The view on screen: title, city, hinterland or world. It decides which beds and clips are heard. */
 setScene(view){
  if(!Object.hasOwn(SCORES,view)||view===this.view)return;
  if(view==='title'||this.view==='title'){this.stopSamples();this.stopRain();}
  else {this.stopAudition();this.stopAmbience();}
  this.district=[];this.nearby=[];this.nextStreet=0;this.view=view;this.closeLook.clear();
  if(view==='title')this.situations.forget();
  if(this.ctx){this.beat=0;this.nextBeat=this.ctx.currentTime+.2;}
 }
 initialize(){
  if(this.destroyed)return false;
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return false;
  const c=this.ctx=new Audio();this.master=c.createGain();this.music=c.createGain();this.effects=c.createGain();this.ambience=c.createGain();
  const limiter=c.createDynamicsCompressor();limiter.threshold.value=-14;limiter.knee.value=18;limiter.ratio.value=4;
  this.master.connect(limiter);limiter.connect(c.destination);this.music.connect(this.master);this.effects.connect(this.master);this.ambience.connect(this.master);
  const reverb=c.createConvolver(),impulse=c.createBuffer(2,Math.floor(c.sampleRate*1.15),c.sampleRate);
  for(let channel=0;channel<2;channel++){const a=impulse.getChannelData(channel);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,3)*.35;}
  reverb.buffer=impulse;const wet=c.createGain();wet.gain.value=.16;this.music.connect(reverb);reverb.connect(wet);wet.connect(this.master);
  // The same stone room for the town's sounds, drier than for the score.
  const room=c.createGain();room.gain.value=.26;this.effects.connect(room);this.ambience.connect(room);room.connect(reverb);
  this.score=new RecordedScore(c,this.music,{onStatus:this.onScoreStatus,heard:this.heard,onHeard:this.onHeard});this.moveMusic();this.visibilityHandler=()=>this.syncScore();globalThis.document?.addEventListener('visibilitychange',this.visibilityHandler);c.addEventListener('statechange',this.visibilityHandler);
  this.applyMix();return true;
 }
 async setEnabled(value){
  if(this.destroyed)return;
  const token=++this.generation;this.enabled=Boolean(value);clearInterval(this.timer);this.timer=null;
  if(!this.enabled){if(this.ctx)this.situations.stop(this.ctx);this.town.stop();this.score?.setActive(false);this.stopRain();this.stopSamples();for(const voice of this.voices)try{voice.stop();}catch{}if(this.ctx?.state==='running')await this.ctx.suspend();return;}
  if(!this.ctx&&!this.initialize()){this.enabled=false;return;}
  const ctx=this.ctx;await ctx.resume();if(token!==this.generation||!this.enabled||this.destroyed){if(!this.enabled&&ctx.state==='running')await ctx.suspend();return;}
  this.nextBeat=this.ctx.currentTime+.15;this.beat=0;
  this.syncScore();this.timer=setInterval(()=>this.tick(),160);this.tick();
 }
 ready(){return this.enabled&&this.ctx?.state==='running'&&!globalThis.document?.hidden&&this.voices.size<80;}
 pluck(frequency,delay=0,volume=.24,pan=0){
  if(!this.ready())return;const c=this.ctx,key=frequency.toFixed(2);let buffer=this.buffers.get(key);
  if(!buffer){
   // Two slightly detuned courses. Sample a short damped response
   // once per pitch, including the missing harmonics at the pluck point.
   buffer=c.createBuffer(1,Math.floor(c.sampleRate*2),c.sampleRate);
   const a=buffer.getChannelData(0);
   for(let h=1;h<=7&&frequency*h<c.sampleRate*.45;h++){
    const w=2*Math.PI*frequency*h*(1+.000033*h*h)/c.sampleRate;
    const decay=Math.exp(-(1.55+.56*h)/c.sampleRate);
    let gain=.48*Math.sin(.71*h)/h;
    for(let i=0;i<a.length;i++){
     a[i]+=gain*(Math.sin(i*w)+.42*Math.sin(i*w*1.0022));
     gain*=decay;
    }
   }
   if(this.buffers.size>=32)this.buffers.delete(this.buffers.keys().next().value);this.buffers.set(key,buffer);
  }
  const source=c.createBufferSource(),g=c.createGain(),panner=c.createStereoPanner(),start=c.currentTime+Math.max(0,delay);source.buffer=buffer;g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(volume,start+.005);g.gain.exponentialRampToValueAtTime(.0001,start+2.9);
  panner.pan.value=Math.max(-1,Math.min(1,pan));source.connect(g);g.connect(panner);panner.connect(this.music);this.voices.add(source);
  source.onended=()=>{source.disconnect();g.disconnect();panner.disconnect();this.voices.delete(source);this.beds.delete(key);};
  source.start(start);source.stop(start+3);
 }

 /** Decodes a clip once; null when it cannot be had. */
 clip(key){
  if(!this.ctx||!Object.hasOwn(CLIPS,key))return Promise.resolve(null);
  if(!this.clips.has(key)){
   const pending=loadClip(this.ctx,CLIPS[key],alternatives[key==='market'?'ar-detail-market':key]);
   this.clips.set(key,pending);
   pending.then(buffer=>{if(!buffer&&this.clips.get(key)===pending)this.clips.delete(key);});
  }
  // Long recordings are let go again, the oldest first: what is playing holds its own.
  const promise=this.clips.get(key),kind=Object.keys(KEPT).find(k=>key.startsWith(k));
  if(kind){const others=[...this.clips.keys()].filter(k=>k!==key&&k.startsWith(kind));for(const old of others.slice(0,Math.max(0,others.length-KEPT[kind]+1)))this.clips.delete(old);}
  return promise;
 }
 /** Where a staged scene may send its own noise: the context and the effects bus, or null while sound is off. */
 stage(){return this.ready()&&this.mix.effects>0?{ctx:this.ctx,out:this.effects}:null;}
 // Mixer previews are explicit gestures, not street events. They may play during
 // a pause, but never override a muted bus, the master or title preference.
 canAudition(bus){
  return (bus==='effects'||bus==='ambience')&&this.enabled&&this.mix.master>0&&this.mix[bus]>0&&
   (this.view!=='title'||this.menuEffects);
 }
 stopAudition(){
  const source=this.preview?.source;this.preview=null;
  if(!source)return;
  try{source.stop();}catch{}
  this.samples.delete(source);this.voices.delete(source);
 }
 async audition(bus){
  if(!this.canAudition(bus)||!this.ready())return false;
  this.stopAudition();
  const preview=this.preview={bus,source:null},hand=bus==='effects';
  const ok=await this.sample(hand?'mallet':'songbirds',{bus,tactile:hand,level:hand?.32:.24,preview});
  if(!ok&&this.preview===preview)this.preview=null;
  return ok;
 }
 /** Plays a clip once on a bus ('effects' or 'ambience'); returns whether it was started. */
 async sample(key,{bus='effects',level=1,pan=0,near=1,tactile=false,preview=null,detail=null,delay=0,step=null}={}){
  const bed=!preview&&BEDS.has(key);
  // A player can still walk while the calendar stands. Never replay a late step after a slow download.
  const deadline=step===null?0:this.ctx.currentTime+.12;
  const allowed=()=>preview ? this.preview===preview&&this.ready()&&this.canAudition(bus) : this.ready()&&(!bed||!this.beds.size)&&(!detail||this.detail===detail)&&
   (bus==='effects'?this.effectsEnabled:bus==='ambience'&&this.mix.ambience>0&&this.view!=='title'&&(step===null?!this.paused:this.view==='city'&&this.ctx.currentTime<=deadline));
  if(!allowed())return false;
  const generation=this.generation,epoch=this.sampleEpoch,ambient=this.ambienceEpoch,buffer=await this.clip(key);
  if(!preview&&bus==='ambience'&&ambient!==this.ambienceEpoch)return false;
  if(!buffer||generation!==this.generation||epoch!==this.sampleEpoch||!allowed())return false;
  const c=this.ctx,source=c.createBufferSource(),g=c.createGain(),panner=c.createStereoPanner();source.buffer=buffer;level=Math.max(0,Math.min(1,level));g.gain.value=level;panner.pan.value=Math.max(-1,Math.min(1,pan));
  if(bed)this.beds.add(key);
  const duration=step!==null?STEP_DURATION:preview?Math.min(buffer.duration,2.4):buffer.duration;
  // Air absorbs brightness with distance. Gentle clip edges keep incidental sound unobtrusive.
  const filter=(bus==='ambience'||tactile)&&c.createBiquadFilter?c.createBiquadFilter():null;
  if(filter){
   filter.type='lowpass';filter.frequency.value=tactile?5400:900+Math.max(0,Math.min(1,near))**2*7100;filter.Q.value=.5;
   const start=c.currentTime+delay,end=start+duration/(source.playbackRate?.value||1),fade=Math.min(BEDS.has(key)?1.5:tactile?.005:.12,(end-start)/4),gain=g.gain.value;
   g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(gain,start+fade);g.gain.setValueAtTime(gain,end-fade);g.gain.linearRampToValueAtTime(0,end);
   source.connect(filter);filter.connect(g);
  }else source.connect(g);
  g.connect(panner);panner.connect(this[bus]);this.voices.add(source);this.samples.add(source);
  if(preview)preview.source=source;
  else if(bus==='ambience')this.ambientVoices.set(source,g.gain);
  if(detail){detail.source=source;detail.gain=g.gain;detail.pan=panner.pan;}
  source.onended=()=>{
   source.disconnect();filter?.disconnect();g.disconnect();panner.disconnect();this.voices.delete(source);
   this.ambientVoices.delete(source);
   if(preview&&this.preview===preview)this.preview=null;
   if(detail&&this.detail===detail)this.detail=null;
   if(this.samples.delete(source)&&bed)this.beds.delete(key);
  };
  if(step!==null)source.start(0,step*duration,duration);else if(preview)source.start(0,0,duration);else if(delay)source.start(c.currentTime+delay);else source.start();
  return true;
 }
 /** Pick from all other takes without rejection sampling. */
 nextTake(name,count){
  if(count===1)return 0;
  const last=this.lastTake.get(name),take=last===undefined?Math.floor(this.random()*count):(last+1+Math.floor(this.random()*(count-1)))%count;
  this.lastTake.set(name,take);return take;
 }
 /** A clip once, or a family of single sounds in its own time: the strokes of a saw, a ewe and another that answers. No take follows itself. */
 strokes(name,options){
  const family=CALLS[name];if(!family)return this.sample(name,options);
  const [least,most]=family.run??[1,1],[gap,wide]=family.gap??[0,0],strokes=least+Math.floor(this.random()*(most-least+1)),begun=[];
  for(let i=0,at=0;i<strokes;i++,at+=gap+this.random()*(wide-gap)){
   const take=this.nextTake(name,family.takes);
   begun.push(this.sample(callKey(name,take),{...options,level:options.level*family.trim*(.82+.18*this.random()),delay:at}));
  }
  return begun[0];
 }
 /** What a passer-by says when he is stopped: `voice` is a family of CALLS (greeting in street-calls.js), or null. */
 greet(voice,pan=0,level=.5){return voice&&this.ready()&&this.effectsEnabled?this.strokes(voice,{level,pan}):Promise.resolve(false);}
 // Many tiny, irregular impacts on wood. A larger scoop runs for longer.
 pour(sextarii){
  if(!this.ready() || !this.effectsEnabled)return;
  const c=this.ctx, rate=c.sampleRate, duration=.17+.042*(sextarii||8);
  const buffer=c.createBuffer(1,Math.ceil(rate*duration),rate), samples=buffer.getChannelData(0);
  for(let i=0;i<duration*1300;i++){
   const at=Math.floor(this.random()*(samples.length-rate*.014));
   const pitch=(800+this.random()*3000)*Math.PI*2/rate;
   const gain=.032*this.random()*Math.sin(Math.PI*at/samples.length);
   for(let j=0;j<rate*.012;j++) samples[at+j]+=gain*Math.sin(j*pitch)*Math.exp(-520*j/rate);
  }
  const source=c.createBufferSource();
  source.buffer=buffer; source.connect(this.effects); source.start();
 }
 /** Something happened (see CUES). A cue that has just sounded is not repeated at once. */
 cue(name){
  const cue=CUES[name];if(!cue||!this.ready()||!this.effectsEnabled)return false;const now=this.ctx.currentTime,last=this.lastCue.get(name);
  const tactile=['open','close','time','build','order','coins'].includes(name);
  if(last!==undefined&&now-last<cue[2])return false;
  if(tactile && now<(this.nextTouch??0))return false;
  if(tactile)this.nextTouch=now+.45;
  this.lastCue.set(name,now);
  if(name==='alarm'){this.dropDetail();this.detailAfter=now+SELECT.alarm;}
  // Alternate distinct physical takes rather than pitch-shifting a single impact.
  let key=cue[0];
  if(tactile){
   if(this.secondTake.delete(name))key+='-2';else this.secondTake.add(name);
  }
  this.sample(key,{level:cue[1]*(tactile?.46:name==='alarm'?.9:.58),tactile});return true;
 }
 /** A building chosen by the player: one quiet touch of what it is made of or for, by the clip its trade gives the street. */
 select(clip){
  if(!this.ready())return false;const now=this.ctx.currentTime;
  this.dropDetail();this.detailAfter=Math.max(this.detailAfter,now+SELECT.quiet);
  if(!this.effectsEnabled||now<(this.nextTouch??0)||now-(this.lastCue.get('alarm')??-Infinity)<SELECT.alarm)return false;
  const key=selectKey(clip);this.nextTouch=now+SELECT.debounce;this.lastCue.set(key,now);
  this.sample(key,{level:SELECT.gain,tactile:true});return true;
 }
 /** A scene the player has entered (sound-routing.js SCORE). Returns what ends it. */
 enterScene(name){return this.situations.enter(name);}
 /** The other situations the town is in (situations.js). */
 setSituations(found){this.situations.setWorld(found);}
 /** The player's own choice of music ends what a situation is playing; no choice lets the music follow the place again. */
 chooseScore(key){if(!this.score)return;this.situations.stop(this.ctx);this.score.choose(key);this.score.release();}
 /** One sample bank per surface, with six individual impacts and a slight shift of weight from foot to foot. */
 footfall(surface='earth',level=1){
  if(!this.ready()||this.mix.ambience<=0||this.view!=='city')return false;
  const key=Object.hasOwn(STEPS,surface)?STEPS[surface]:STEPS.earth;
  const step=this.nextTake(key,STEP_TAKES);this.foot=-this.foot;
  this.sample(key,{bus:'ambience',step,tactile:true,pan:.12*this.foot,level:level*(.47+.08*this.random())});
  return true;
 }
 /** The town as it is heard: whether time runs, the weather, and the buildings near the camera as [{clip,pan,near}] (near 0..1). */
 setAmbience({paused=this.paused,weather=this.weather,district=this.district,hour=this.hour,inTown=this.inTown,fighting=this.fighting,roofed=this.roofed,camera=null,inside=null,works=[],nearby=[]}={}){
  if(paused&&!this.paused)this.stopAmbience();
  // The hour of the town's light, when it turns: {night 0..1, dawn, warm}. Null under the fixed afternoon.
  this.hour=hour&&Number.isFinite(hour.night)?{night:hour.night,dawn:!!hour.dawn,warm:!!hour.warm}:null;
  this.paused=!!paused;this.weather=typeof weather==='string'?weather:'fair';this.district=Array.isArray(district)?district.filter(d=>d&&(Object.hasOwn(CLIPS,d.clip)||Object.hasOwn(CALLS,d.clip))&&Number.isFinite(d.pan)&&Number.isFinite(d.near)).slice(0,8):[];
  // `inTown`: the town governed is before the player, not a neighbour's. A fight is heard though the calendar stands.
  this.inTown=!!inTown;this.fighting=!!fighting;this.roofed=!!roofed;
  this.foreground=this.paused?null:localBed(this,camera,inside,this.local.key);
  this.nearby=camera?.afoot&&!this.paused&&!this.night&&!roofed&&!fighting&&this.weather!=='storm'?nearby:[];
  if(this.ctx){
   const now=this.ctx.currentTime;
   this.closeLook.look(now,this.view==='city'&&!this.paused?camera:null,works);
   if(this.detail?.street){
    const at=this.nearby.find(d=>d.id===this.detail.street.id&&d.clip===this.detail.street.clip);
    if(!at||at.near<.08)this.dropDetail();
    else this.detail.pan?.setTargetAtTime(at.pan,now,.13);
   }else if(this.detail&&this.detail.tile!==this.closeLook.at?.tile)this.dropDetail();
  }
  this.syncRain();this.syncTown();
 }
 get night(){return (this.hour?.night??0)>.6;}
 /** The bed of the town: silent while time stands, lower by night, in rain and under a scene, and all but gone in a storm. */
 syncTown(){
  if(!this.ready())return;
  const local=this.mix.ambience>0&&!this.situations.inScene?this.foreground:null;
  if(local||this.local.key)this.local.play(this.ctx,this.ambience,local?.key??null,local?.level??0,local?.pan??0);
  const key=this.inTown&&this.view==='city'&&this.mix.ambience>0?townKey(this.place):null;if(!key&&!this.town.key)return;
  const level=!key||this.paused&&!this.fighting?0:(this.night?TOWN.night:1)*(this.situations.inScene?TOWN.scene:1)*(TOWN[this.weather]??1)*(this.roofed?TOWN.roofed:1);
  this.town.play(this.ctx,this.ambience,key,level*(this.local.sounding ? .63 : 1));
 }
 /** Leaves off the close-up, sounding or still being decoded. */
 dropDetail(){
  const detail=this.detail;this.detail=null;if(!detail?.source)return;
  const now=this.ctx.currentTime,{source,gain}=detail;
  gain.cancelScheduledValues(now);gain.setValueAtTime(gain.value,now);gain.linearRampToValueAtTime(0,now+DETAIL.fadeOut);
  try{source.stop(now+DETAIL.fadeOut+.05);}catch{}
 }
 /** The work the camera has settled on takes the street's turn: one short glimpse, and nothing again until it is approached afresh. */
 cameraMoved(){
  if(this.ctx)this.closeLook.since=this.ctx.currentTime;
 }
 lookClosely(now){
  const at=this.view==='city'&&!this.roofed&&now>=this.detailAfter&&now>=this.lastStreetTurn+DETAIL.interval[0]&&!this.detail?this.closeLook.settled(now):null;
  if(!at||this.night&&!DETAIL.night.includes(at.clip)||BEDS.has(at.clip)&&this.beds.size||(this.lastCue.get('street:'+at.clip)??-Infinity)>now-DETAIL.cooldown)return false;
  this.closeLook.heard.add(at.tile);this.lastStreet=at.clip;this.lastCue.set('street:'+at.clip,now);this.lastCue.set(detailKey(at.clip),now);
  const [least,most]=DETAIL.interval;this.lastStreetTurn=now;this.nextStreet=now+least+this.random()*(most-least);
  const near=Math.min(1,at.close),level=DETAIL.gain*(DETAIL.trim[at.clip]??1)*near*near*(this.weather==='rain'?DETAIL.rain:1);
  const detail=this.detail={tile:at.tile,source:null,gain:null};
  this.sample(detailKey(at.clip),{bus:'ambience',level,near,pan:Math.max(-DETAIL.pan,Math.min(DETAIL.pan,at.pan)),detail}).then(ok=>{if(!ok&&this.detail===detail)this.detail=null;});
  return true;
 }
 syncRain(){
  const level=this.ready()&&!this.paused&&this.view!=='title'&&this.mix.ambience>0?(RAIN[this.weather]??0)*(this.roofed ? .25 : 1):0;
  if(!level&&this.rain&&!this.rain.source){this.stopRain();return;}
  if(!level){if(this.rain){this.rain.level.gain.setTargetAtTime(0,this.ctx.currentTime,.6);if(!this.rain.ending)this.rain.ending=setTimeout(()=>this.stopRain(),2500);}return;}
  if(this.rain){clearTimeout(this.rain.ending);this.rain.ending=null;this.rain.level.gain.setTargetAtTime(level,this.ctx.currentTime,1.2);return;}
  const rain=this.rain={level:this.ctx.createGain(),source:null,ending:null};rain.level.gain.value=0;rain.level.connect(this.ambience);rain.level.gain.setTargetAtTime(level,this.ctx.currentTime,1.2);
  this.clip('rain-recorded').then(buffer=>{if(this.rain!==rain)return;if(!buffer||!this.ready()||this.paused||!RAIN[this.weather]||!this.mix.ambience){this.stopRain();return;}rain.source=this.ctx.createBufferSource();rain.source.buffer=buffer;rain.source.loop=true;rain.source.loopStart=.1;rain.source.loopEnd=buffer.duration-.1;rain.source.connect(rain.level);rain.source.start();});
 }
 stopRain(){const rain=this.rain;if(!rain)return;this.rain=null;clearTimeout(rain.ending);try{rain.source?.stop();}catch{}rain.source?.disconnect();rain.level.disconnect();}
 /** Now and then a sound of the street nearest the camera, and thunder in a storm. Silent while time stands still. */
 // A passing wagon has a short window. Leave room for it between calls
 // without playing over a close-up, a warning, or a full sound scene.
 listenOnFoot(now){
  if(!this.nearby.length||this.view!=='city'||this.detail||now<this.detailAfter||this.situations.inScene||now<this.lastStreetTurn+5)return false;
  const eligible=d=>d.near>.21&&(this.lastCue.get('street:'+d.clip)??-Infinity)<=now-28;
  const at=this.nearby.find(d=>d.clip==='street-cart'&&eligible(d))??this.nearby.find(eligible);
  if(!at)return false;
  const single=Object.hasOwn(CALLS,at.clip),detail=single?null:this.detail={street:at,source:null}, near=at.near;
  this.lastStreetTurn=now;this.lastStreet=at.clip;this.lastCue.set('street:'+at.clip,now);
  this.nextStreet=now+9+this.random()*7;
  const level=(.1+.32*near*near)*(this.weather==='rain'?.52:1);
  this.strokes(at.clip,{bus:'ambience',level,near,pan:at.pan,detail}).then(ok=>{if(!ok&&detail&&this.detail===detail)this.detail=null;});
  return true;
 }
 street(now){
  if(this.paused||this.view==='title'||this.mix.ambience<=0)return;
  if(this.weather==='storm'){
   if(now>=this.nextThunder){
    if(this.nextThunder)this.sample('thunderclap',{bus:'ambience',level:.23+this.random()*.15,pan:this.random()*.7-.35});
    this.nextThunder=now+21+this.random()*33;
   }
   return;
  }
  this.nextThunder=0;
  if(this.listenOnFoot(now)||this.lookClosely(now))return;
  if(now<this.nextStreet||!['city','hinterland'].includes(this.view)||!this.district.length)return;
  this.nextStreet=now+(this.view==='hinterland'?13:9)+this.random()*12;this.lastStreetTurn=now;
  // Let the rain fill the distance. Leave space between calls from a solitary source.
  const bedPlaying=this.beds.size||this.local.sounding;
  const audible=hourly(this.district,this.hour,this.view).filter(d=>d.near>0&&!(this.town.sounding&&IN_TOWN_BED.has(d.clip))&&(this.lastCue.get('street:'+d.clip)??-Infinity)<=now-24&&(!bedPlaying||!BEDS.has(d.clip))&&
   (this.weather!=='rain'||(!BEDS.has(d.clip)&&d.near>.55)));
  if(!audible.length)return;
  const others=audible.filter(d=>d.clip!==this.lastStreet);
  if(!others.length&&this.random()<.55)return;
  const pool=others.length?others:audible;
  let pick=this.random()*pool.reduce((sum,d)=>sum+d.near*d.near,0),chosen=pool[0];
  for(const d of pool){pick-=d.near*d.near;if(pick<=0){chosen=d;break;}}
  this.lastStreet=chosen.clip;this.lastCue.set('street:'+chosen.clip,now);
  const near=Math.min(1,chosen.near);
  const level=((this.view==='hinterland'?.24:.32)*near*near)*(this.weather==='rain'?.48:1)*(.86+.14*this.random());
  this.strokes(chosen.clip,{bus:'ambience',level,near,pan:chosen.pan*.7});
 }
 tick(){
  if(!this.ready())return;const now=this.ctx.currentTime,score=SCORES[this.view];
  this.syncRain();this.syncTown();this.street(now);
  this.situations.tick(now,{ctx:this.ctx,out:this.mix.music>0&&this.mix.master>0?this.music:null,score:this.score,running:!this.paused});
  if(this.nextBeat<now-.5)this.nextBeat=now;
  while(this.nextBeat<now+.3){
   const step=this.beat%score.notes.length,delay=this.nextBeat-now,f=146.83*Math.pow(2,score.notes[step]/12);
   if(this.mix.music>0&&!this.score?.held&&!this.score?.playing && (!this.score?.Audio||(this.view!=='title'&&this.score.status==='failed'))){
    this.pluck(f,delay,step%4===0?.31:.2,Math.sin(this.beat*.7)*.38);
    if(step%4===0)this.pluck(73.415*Math.pow(2,score.bass[Math.floor(step/4)]/12),delay,.26,-.2);
   }
   this.beat++;this.nextBeat+=score.beat;
  }
 }
 async destroy(){if(this.destroyed)return;this.destroyed=true;this.generation++;this.enabled=false;clearInterval(this.timer);this.timer=null;globalThis.document?.removeEventListener('visibilitychange',this.visibilityHandler);this.ctx?.removeEventListener('statechange',this.visibilityHandler);if(this.ctx)this.situations.stop(this.ctx);this.town.stop();this.score?.dispose();this.stopRain();this.stopSamples();this.clips.clear();for(const voice of this.voices)try{voice.stop();}catch{}if(this.ctx&&this.ctx.state!=='closed')await this.ctx.close();this.voices.clear();this.buffers.clear();}
}
