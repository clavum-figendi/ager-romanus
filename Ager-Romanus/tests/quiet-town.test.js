import test from 'node:test';
import assert from 'node:assert/strict';
import {FERIAE} from '../src/house.js';
import {Soundscape} from '../src/audio.js';
import {dayRate,FestivalDiary} from '../src/quiet-town.js';

test('first notch is adjustable and ten times slower; fast forward unchanged',()=>{
 assert.equal(dayRate(1),.2); assert.equal(dayRate(1,10),.1); assert.equal(dayRate(1,0),.2);
 assert.equal(dayRate(5),10);assert.equal(dayRate(80),160);
});
test('annual feast illustrations, with a real time rest',()=>{
 const diary=new FestivalDiary(), [a,b]=FERIAE;
 assert.ok(diary.admit(a[2],0));assert.ok(!diary.admit(b[2],4000));
 assert.ok(!diary.admit(a[2],50000));assert.ok(diary.admit(b[2],50000));
 assert.ok(diary.admit(a[2],100000,197));
 assert.ok(!diary.admit(a[2],150000,197));
 assert.ok(diary.admit(a[2],150000,196));
});
test('closely spaced interface actions share a breathing interval; alerts still sound',()=>{
 const s=new Soundscape();s.ctx={currentTime:1};s.ready=()=>true;s.sample=()=>true;
 assert.equal(s.cue('open'),true);assert.equal(s.cue('close'),false);assert.equal(s.cue('alarm'),true);
});
test('loading a recording does not add electronic plucks; failed score still has a fallback',()=>{
 const s=new Soundscape();s.ctx={currentTime:1};s.ready=()=>true;s.score={Audio:class {},playing:false,status:'loading'};
 const struck=[];s.pluck=hz=>struck.push(hz);s.tick();assert.deepEqual(struck,[]);
 s.score.status='failed';s.ctx.currentTime=2;s.tick();assert.ok(struck.length);
});
