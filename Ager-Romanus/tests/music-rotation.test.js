import test from 'node:test';
import assert from 'node:assert/strict';
import {RecordedScore} from '../src/recorded-score.js';
const node=()=>({gain:{setTargetAtTime(){},cancelScheduledValues(){},setValueAtTime(){}},connect(){},disconnect(){}});
test('menu and campaign shuffle six licensed tracks without immediate repeats or authority randomness',async()=>{
 const media=[];class Audio{constructor(){media.push(this);}pause(){}load(){}async play(){}}
 let draws=0;const score=new RecordedScore({currentTime:0,createGain:node,createMediaElementSource:node},node(),{Audio,random:()=>{draws++;return .37;}});
 score.select('title');await score.setActive(true);const seen=[score.key];
 for(let i=0;i<11;i++){media[0].onended();await score.pending;assert.notEqual(score.key,seen.at(-1));seen.push(score.key);}
 assert.equal(new Set(seen.slice(0,6)).size,6);assert.ok(draws>0);assert.equal(media.length,1);score.dispose();
});
