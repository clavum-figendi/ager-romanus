import assert from 'node:assert/strict';
import test from 'node:test';
import {complete,inTurns} from '../src/scene-preparation.js';
import {Renderer} from '../src/scene-renderer.js';

test('preparing in turns keeps order and releases abandoned work',async()=>{
 const calls=[];
 function* build(){
  try{
   for(let i=0;i<4;i++){calls.push(i);yield;}
   return 'ready';
  }finally{calls.push('closed');}
 }
 assert.equal(complete(build()),'ready');
 const expected=calls.splice(0);
 assert.equal(await inTurns(build(),()=>true),'ready');
 assert.deepEqual(calls,expected);
 calls.length=0;
 assert.equal(await inTurns(build(),()=>calls.length<2),undefined);
 assert.deepEqual(calls,[0,1,'closed']);
});

test('the civic clock honours motion preferences and the photograph hour',()=>{
 const clock={lightStart:.16,animationTime:0,hourOverride:null,livingLight:true,reducedMotion:false};
 const phase=()=>Renderer.prototype.lightPhase.call(clock);
 assert.equal(phase(),.16);
 clock.civicPhase=0;
 assert.equal(phase(),0);
 clock.civicPhase=.72;
 assert.equal(phase(),.72);
 clock.reducedMotion=true;
 assert.equal(phase(),null);
 clock.hourOverride=.45;
 assert.equal(phase(),.45);
 clock.hourOverride=null;
 clock.reducedMotion=false;
 clock.livingLight=false;
 assert.equal(phase(),null);
});
