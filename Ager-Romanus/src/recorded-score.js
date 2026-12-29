// Stream the separately licensed score; do not decode multi-minute tracks into PCM buffers.
import {SOUNDS,MUSIC,musicFor} from './city-sounds.js';
const HOLD_FADE=1.1;
export class RecordedScore {
 constructor(ctx,bus,{Audio=globalThis.Audio,random=Math.random,onStatus}={}){
  this.onStatus=onStatus;
  this.random=random;this.bag=[];this.place=null;
  this.ctx=ctx;this.bus=bus;this.Audio=Audio;this.media=null;this.source=null;this.level=null;this.active=false;this.held=false;this.playing=false;this.disposed=false;this.generation=0;this.timer=null;this.key=MUSIC[Math.floor(random()*MUSIC.length)];this.loadedKey=null;this.view='city';this.status='idle';
 }
 setStatus(status){
  this.status=status;this.playing=status==='playing';
  this.onStatus?.();
 }
 // A piece plays to its end across views; changing view no longer cuts it off.
 select(view){this.view=view;if(view==='title'&&!this.loadedKey)this.key='salt-road';}
 /** The town being governed (null on the title screen): its country's pieces join the rotation, other countries' leave it. The piece playing is left to finish. */
 setPlace(place){place=place||null;if(place===this.place)return;this.place=place;this.bag=[];}
 /** Plays a chosen piece now (the soundtrack menu). */
 choose(key){if(this.disposed||SOUNDS[key]?.bus!=='music')return;clearTimeout(this.timer);this.key=key;this.bag=this.bag.filter(k=>k!==key);if(this.active)this.play();}
 setActive(value){
  if(this.disposed)return Promise.resolve(false);value=Boolean(value);
  if(this.active===value)return this.pending??Promise.resolve(this.playing);
  this.active=value;
  if(!value){this.generation++;clearTimeout(this.timer);this.timer=null;this.media?.pause();this.setStatus('paused');return Promise.resolve(false);}
  return this.play();
 }
 /** A situation has music of its own: this score fades out and waits at the place it had reached. */
 hold(){
  if(this.held||this.disposed)return;this.held=true;this.generation++;clearTimeout(this.timer);
  if(!this.active||!this.media)return;
  const now=this.ctx.currentTime;this.level.gain.cancelScheduledValues(now);this.level.gain.setTargetAtTime(0,now,HOLD_FADE/4);
  this.timer=setTimeout(()=>{this.timer=null;this.media.pause();},HOLD_FADE*1000);this.setStatus('paused');
 }
 release(){
  if(!this.held||this.disposed)return;this.held=false;clearTimeout(this.timer);this.timer=null;
  if(this.active)this.play();
 }
 play(){this.pending=this.start();return this.pending;}
 nextTrack(){
  if(!this.bag.length){
   this.bag=[...musicFor(this.place)];
   for(let i=this.bag.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[this.bag[i],this.bag[j]]=[this.bag[j],this.bag[i]];}
   if(this.bag.at(-1)===this.key&&this.bag.length>1)[this.bag[0],this.bag[this.bag.length-1]]=[this.bag.at(-1),this.bag[0]];
  }
  return this.bag.pop();
 }
 async start(){
  if(this.disposed||!this.active||this.held||!this.Audio)return false;const token=++this.generation;
  try{
   if(!this.media){this.media=new this.Audio();this.media.preload='metadata';this.source=this.ctx.createMediaElementSource(this.media);this.level=this.ctx.createGain();this.level.gain.setValueAtTime(0,this.ctx.currentTime);this.source.connect(this.level);this.level.connect(this.bus);this.media.onended=()=>{this.playing=false;if(this.active&&!this.disposed){this.key=this.nextTrack();this.play();}};}
   if(this.loadedKey!==this.key){
    // A piece kept beside the page has first to be fetched, and may not be there: then another of the town’s takes its place.
    const key=this.key,url=SOUNDS[key].url,address=typeof url==='string'?url:await url.catch(()=>null);
    if(token!==this.generation||!this.active||this.disposed)return false;
    if(!address){this.key=this.nextTrack();if(this.missing===key||this.key===key)throw new Error('No piece can be had');this.missing??=key;return this.start();}
    this.missing=null;this.media.src=address;this.loadedKey=key;this.media.load();
   }
   this.setStatus('loading');this.level.gain.cancelScheduledValues(this.ctx.currentTime);this.level.gain.setValueAtTime(0,this.ctx.currentTime);await this.media.play();
   if(token!==this.generation||!this.active||this.disposed){if(!this.active||this.held||this.disposed)this.media.pause();return false;}
   this.level.gain.setTargetAtTime(.5,this.ctx.currentTime,.5);this.setStatus('playing');return true;
  }catch{if(token===this.generation&&!this.disposed){this.setStatus('failed');this.media?.pause();}return false;}
 }
 dispose(){
  if(this.disposed)return;this.disposed=true;this.active=false;this.setStatus('destroyed');this.generation++;clearTimeout(this.timer);this.timer=null;
  if(this.media){this.media.pause();this.media.onended=null;this.media.src='';this.media.load();}this.source?.disconnect();this.level?.disconnect();
 }
}
