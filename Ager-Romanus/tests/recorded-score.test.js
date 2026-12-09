import test from 'node:test';
import assert from 'node:assert/strict';
import {RecordedScore} from '../src/recorded-score.js';
const node=()=>({gain:{setTargetAtTime(){},cancelScheduledValues(){},setValueAtTime(){}},connect(){},disconnect(){}});
test('late recorded-music play cannot revive muted or destroyed audio; streams stay bounded',async()=>{
 const gates=[],media=[];class Audio {constructor(){this.paused=true;this.currentTime=0;media.push(this);}pause(){this.paused=true;}load(){}play(){return new Promise(resolve=>gates.push(()=>{this.paused=false;resolve();}));}}
 const ctx={currentTime:0,state:'running',createGain:node,createMediaElementSource:node},score=new RecordedScore(ctx,node(),{Audio});
 const playing=score.setActive(true);assert.equal(media.length,1);score.setActive(false);gates.shift()();await playing;assert.equal(media[0].paused,true);assert.equal(score.playing,false);
 const resumed=score.setActive(true);score.dispose();gates.shift()();await resumed;assert.equal(media[0].paused,true);assert.equal(score.playing,false);assert.equal(score.status,'destroyed');
 await score.setActive(true);assert.equal(media.length,1);assert.equal(gates.length,0);
});
test('recorded music has a synthesis fallback when HTML media is unavailable',async()=>{
 const score=new RecordedScore({currentTime:0},node(),{Audio:null});assert.equal(await score.setActive(true),false);assert.equal(score.playing,false);score.dispose();
});
