import test from 'node:test';
import assert from 'node:assert/strict';
import {Soundscape} from '../src/audio.js';

test('street ambience leaves breathing room and attenuates distant sources',()=>{
 const s=new Soundscape();s.paused=false;s.random=()=>0;s.district=[{clip:'market',near:0,pan:1}];
 const calls=[];s.sample=(...args)=>calls.push(args);s.street(1);
 assert.equal(calls.length,0,'zero proximity is inaudible');
 s.nextStreet=0;s.district=[{clip:'market',near:1,pan:1}];s.street(2);
 assert.equal(calls.length,1);assert.ok(calls[0][1].level<=.35,'nearby ambience stays in background');
 assert.ok(s.nextStreet>=10,'at least eight seconds of breathing room');
 s.nextStreet=0;s.street(3);assert.equal(calls.length,1,'same recording cannot repeat immediately');
});
