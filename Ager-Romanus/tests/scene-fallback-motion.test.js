import test from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../src/scene-renderer.js';

// Only the DOM/RAF boundary is synthetic; exercise the real fallback wrapper
// and the real legacy frame loop without requiring WebGL or a Node canvas.
function fallback(t){
 const frames=new Map(),saved=new Map();let next=0;
 for(const [key,value] of Object.entries({window:{addEventListener(){},removeEventListener(){},devicePixelRatio:1},requestAnimationFrame:fn=>{frames.set(++next,fn);return next;},cancelAnimationFrame:id=>frames.delete(id)})){
  saved.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
 }
 const canvas={style:{},getContext:()=>({}),addEventListener(){},removeEventListener(){},getBoundingClientRect:()=>({width:640,height:480})};
 const r=new Renderer(canvas,{graphics:'canvas'}),draws=[];
 // Observe what time the real RAF loop supplies to its drawing boundary.
 r.draw=time=>{draws.push(time);r.dirty=false;};r.world={};
 const tick=time=>{const pending=[...frames];frames.clear();for(const [,fn] of pending)fn(time);};
 t.after(()=>{try{r.destroy();assert.equal(frames.size,0);}finally{for(const [key,descriptor] of saved)descriptor?Object.defineProperty(globalThis,key,descriptor):delete globalThis[key];}});
 return {r,draws,tick};
}

test('Canvas pause survives hide/show until explicitly resumed',t=>{
 const {r,draws,tick}=fallback(t);r.setReducedMotion(false);r.setActivity({paused:true});tick(100);
 for(let cycle=0;cycle<5;cycle++){
  r.setVisible(false);r.setActivity({paused:true});r.setVisible(true);assert.equal(r.reducedMotion,true);tick(200+cycle*100);assert.equal(draws.at(-1),0);
 }
 r.setActivity({paused:false});assert.equal(r.reducedMotion,false);tick(800);assert.ok(draws.at(-1)>0);
});

test('Canvas hidden preference changes cannot resume animation',t=>{
 const {r,draws,tick}=fallback(t);tick(100);r.setVisible(false);
 for(const paused of [false,true,false]){
  r.setActivity({paused});
  for(const preference of [true,false,true,false]){
   r.setReducedMotion(preference);assert.equal(r.reducedMotion,true,'Hidden remains reduced independently of preference and pause');tick(200+draws.length*100);assert.equal(draws.at(-1),0);
  }
 }
 r.setVisible(true);assert.equal(r.reducedMotion,false);tick(2000);assert.ok(draws.at(-1)>0);
});

test('Canvas paused preference changes cannot resume animation',t=>{
 const {r,draws,tick}=fallback(t);tick(100);r.setActivity({paused:true});
 for(const visible of [true,false,true]){
  r.setVisible(visible);
  for(const preference of [true,false]){
   r.setReducedMotion(preference);assert.equal(r.reducedMotion,true);tick(200+draws.length*100);assert.equal(draws.at(-1),0);
  }
 }
 r.setVisible(false);r.setActivity({paused:false});assert.equal(r.reducedMotion,true,'Resuming a hidden city cannot animate it');tick(1500);assert.equal(draws.at(-1),0);
 r.setVisible(true);assert.equal(r.reducedMotion,false);tick(1600);assert.ok(draws.at(-1)>0);
});

test('Canvas explicit reduced preference survives repeated visibility/pause changes',t=>{
 const {r,draws,tick}=fallback(t);r.setReducedMotion(true);tick(100);
 for(let cycle=0;cycle<5;cycle++){
  for(const visible of [false,true])for(const paused of [true,false]){
   r.setVisible(visible);r.setActivity({paused});assert.equal(r.reducedMotion,true);tick(200+draws.length*100);assert.equal(draws.at(-1),0);
  }
 }
 r.setReducedMotion(false);assert.equal(r.reducedMotion,false);tick(5000);assert.ok(draws.at(-1)>0);
});

test('Canvas latest hidden preference is retained when returning to City',t=>{
 const {r}=fallback(t);
 for(const paused of [false,true]){
  r.setActivity({paused});r.setReducedMotion(false);r.setVisible(false);r.setReducedMotion(true);r.setVisible(true);assert.equal(r.reducedMotion,true);
  r.setVisible(false);r.setReducedMotion(false);r.setVisible(true);assert.equal(r.reducedMotion,paused);
 }
});

test('Canvas City/atlas cycles restore animation with motion preference off',t=>{
 const {r,draws,tick}=fallback(t);r.setReducedMotion(false);r.setActivity({paused:false});tick(100);tick(200);assert.ok(draws.at(-1)>0);
 for(let cycle=0;cycle<5;cycle++){
  r.setVisible(false);r.setActivity({paused:false});assert.equal(r.reducedMotion,true);tick(300+cycle*300);assert.equal(draws.at(-1),0);
  r.setVisible(true);r.setActivity({paused:false});assert.equal(r.reducedMotion,false,'Returning to City restores the user preference');tick(400+cycle*300);assert.ok(draws.at(-1)>0);
 }
});
