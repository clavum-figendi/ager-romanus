// The recorded score, with plucked strings while a piece loads. Music only: the game ships without sound
// effects or ambience. Nothing here is an oscillator: every sound is a recording or a noise-excited string,
// so no pure tone (a whistle) can be produced.
import {RecordedScore} from './recorded-score.js';
const SCORES={
 title:{beat:.88,notes:[0,7,12,15,12,7,5,3],bass:[0,-5,-7,-2]},
 city:{beat:.62,notes:[0,7,12,10,7,3,5,7,0,7,15,12,10,7,5,3],bass:[0,-5,-2,-7]},
 hinterland:{beat:.88,notes:[0,12,7,5,3,7,10,7,0,5,12,15,12,7,3,5],bass:[0,-7,-5,-7]},
 world:{beat:.76,notes:[0,7,10,12,7,5,3,0,5,12,14,10,7,5,2,7],bass:[0,-2,-5,-7]}
};
export class Soundscape {
 constructor(){
  this.ctx=null;this.enabled=false;this.timer=null;this.master=null;this.music=null;this.generation=0;
  this.mix={master:.7,music:.48};this.view='city';
  this.voices=new Set();this.buffers=new Map();this.beat=0;this.nextBeat=0;this.destroyed=false;this.score=null;
 }
 setMix(values){
  if(!values||typeof values!=='object'||Array.isArray(values))throw new Error('Invalid audio mix');
  for(const [key,value] of Object.entries(values))if(!Object.hasOwn(this.mix,key)||!Number.isFinite(value)||value<0||value>1)throw new Error('Audio levels must be between zero and one');
  this.mix={...this.mix,...values};this.applyMix();
 }
 applyMix(){
  if(!this.ctx)return;const now=this.ctx.currentTime;
  this.master.gain.setTargetAtTime(this.mix.master*.65,now,.04);this.music.gain.setTargetAtTime(this.mix.music,now,.04);
  this.syncScore();
 }
 syncScore(){return this.score?.setActive(this.enabled&&this.mix.music>0&&!globalThis.document?.hidden&&this.ctx?.state==='running'&&!this.destroyed);}
 /** The view on screen chooses the piece: title, city, hinterland or world. */
 setScene(view){
  if(!Object.hasOwn(SCORES,view)||view===this.view)return;
  this.view=view;
  if(this.ctx){this.beat=0;this.nextBeat=this.ctx.currentTime+.2;this.score?.select(view);}
 }
 initialize(){
  if(this.destroyed)return false;
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return false;
  const c=this.ctx=new Audio();this.master=c.createGain();this.music=c.createGain();
  const limiter=c.createDynamicsCompressor();limiter.threshold.value=-14;limiter.knee.value=18;limiter.ratio.value=4;
  this.master.connect(limiter);limiter.connect(c.destination);this.music.connect(this.master);
  const reverb=c.createConvolver(),impulse=c.createBuffer(2,Math.floor(c.sampleRate*1.15),c.sampleRate);
  for(let channel=0;channel<2;channel++){const a=impulse.getChannelData(channel);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,3)*.35;}
  reverb.buffer=impulse;const wet=c.createGain();wet.gain.value=.16;this.music.connect(reverb);reverb.connect(wet);wet.connect(this.master);
  this.score=new RecordedScore(c,this.music);this.score.select(this.view);this.visibilityHandler=()=>this.syncScore();globalThis.document?.addEventListener('visibilitychange',this.visibilityHandler);c.addEventListener('statechange',this.visibilityHandler);
  this.applyMix();return true;
 }
 async setEnabled(value){
  if(this.destroyed)return;
  const token=++this.generation;this.enabled=Boolean(value);clearInterval(this.timer);this.timer=null;
  if(!this.enabled){this.score?.setActive(false);for(const voice of this.voices)try{voice.stop();}catch{}if(this.ctx?.state==='running')await this.ctx.suspend();return;}
  if(!this.ctx&&!this.initialize()){this.enabled=false;return;}
  const ctx=this.ctx;await ctx.resume();if(token!==this.generation||!this.enabled||this.destroyed){if(!this.enabled&&ctx.state==='running')await ctx.suspend();return;}
  this.nextBeat=this.ctx.currentTime+.15;this.beat=0;
  this.syncScore();this.timer=setInterval(()=>this.tick(),160);this.tick();
 }
 ready(){return this.enabled&&this.ctx?.state==='running'&&!globalThis.document?.hidden&&this.voices.size<80;}
 pluck(frequency,delay=0,volume=.24,pan=0){
  if(!this.ready())return;const c=this.ctx,key=frequency.toFixed(2);let buffer=this.buffers.get(key);
  if(!buffer){
   buffer=c.createBuffer(1,Math.floor(c.sampleRate*3),c.sampleRate);const a=buffer.getChannelData(0),ring=new Float32Array(Math.max(2,Math.round(c.sampleRate/frequency)));
   for(let i=0;i<ring.length;i++)ring[i]=(Math.random()*2-1)*.8;
   for(let i=0;i<a.length;i++){const j=i%ring.length;a[i]=ring[j];ring[j]=.497*(ring[j]+ring[(j+1)%ring.length]);}
   if(this.buffers.size>=32)this.buffers.delete(this.buffers.keys().next().value);this.buffers.set(key,buffer);
  }
  const source=c.createBufferSource(),g=c.createGain(),panner=c.createStereoPanner(),start=c.currentTime+Math.max(0,delay);source.buffer=buffer;g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(volume,start+.005);g.gain.exponentialRampToValueAtTime(.0001,start+2.9);
  panner.pan.value=Math.max(-1,Math.min(1,pan));source.connect(g);g.connect(panner);panner.connect(this.music);this.voices.add(source);
  source.onended=()=>{source.disconnect();g.disconnect();panner.disconnect();this.voices.delete(source);};
  source.start(start);source.stop(start+3);
 }
 tick(){
  if(!this.ready())return;const now=this.ctx.currentTime,score=SCORES[this.view];
  if(this.nextBeat<now-.5)this.nextBeat=now;
  while(this.nextBeat<now+.3){
   const step=this.beat%score.notes.length,delay=this.nextBeat-now,f=146.83*Math.pow(2,score.notes[step]/12);
   if(this.mix.music>0&&!this.score?.playing){
    this.pluck(f,delay,step%4===0?.31:.2,Math.sin(this.beat*.7)*.38);
    if(step%4===0)this.pluck(73.415*Math.pow(2,score.bass[Math.floor(step/4)]/12),delay,.26,-.2);
   }
   this.beat++;this.nextBeat+=score.beat;
  }
 }
 async destroy(){if(this.destroyed)return;this.destroyed=true;this.generation++;this.enabled=false;clearInterval(this.timer);this.timer=null;globalThis.document?.removeEventListener('visibilitychange',this.visibilityHandler);this.ctx?.removeEventListener('statechange',this.visibilityHandler);this.score?.dispose();for(const voice of this.voices)try{voice.stop();}catch{}if(this.ctx&&this.ctx.state!=='closed')await this.ctx.close();this.voices.clear();this.buffers.clear();}
}
