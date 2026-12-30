import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--disable-gpu']});
const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.route('**/audio-pack-harness',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><button id="start">Start sound</button>'}));
 await page.goto('http://127.0.0.1:4173/audio-pack-harness');
 await page.evaluate(async()=>{const {Soundscape}=await import('/src/audio.js'),{SOUNDS,MUSIC}=await import('/src/city-sounds.js');window.s=new Soundscape();s.setScene('title');s.setMusic('title','cosa');document.querySelector('#start').onclick=()=>{window.started=s.setEnabled(true);};});
 await page.click('#start');await page.waitForFunction(()=>s.score?.playing,{},{timeout:20000});
 const streams=await page.evaluate(()=>({status:s.score.status,duration:s.score.media.duration,key:s.score.loadedKey,scene:s.score.scene}));assert.equal(streams.scene,'title');
 await page.waitForTimeout(2500);
 const measure=async()=>page.evaluate(async()=>{const a=s.ctx.createAnalyser();a.fftSize=2048;s.music.connect(a);const data=new Float32Array(a.fftSize);let peak=0,rms=0;for(let i=0;i<8;i++){await new Promise(r=>setTimeout(r,130));a.getFloatTimeDomainData(data);peak=Math.max(peak,...data.map(Math.abs));rms=Math.max(rms,Math.sqrt(data.reduce((n,x)=>n+x*x,0)/data.length));}s.music.disconnect(a);a.disconnect();return {peak,rms};});
 const music=await measure();assert.ok(music.rms>0.00001);assert.ok(music.peak<1);
 // Main's visibility handler suspends/resumes the context directly: the score must follow it.
 await page.evaluate(async()=>{await s.ctx.suspend();s.syncScore();});assert.equal(await page.evaluate(()=>s.score.media.paused),true);
 await page.evaluate(()=>s.ctx.resume());await page.waitForFunction(()=>s.score.playing,{},{timeout:3000});
 // Going somewhere else changes the piece, coming back brings the first one again; the soundtrack picker changes it too.
 await page.evaluate(()=>{s.setMix({music:1});s.setMusic('country','cosa');});await page.waitForFunction(previous=>s.score.loadedKey!==previous&&s.score.playing,streams.key,{timeout:15000});
 await page.waitForTimeout(1800);assert.equal(await page.evaluate(()=>s.score.decks.filter(d=>!d.media.paused).length),1,'the first piece has stopped once it has faded');
 await page.evaluate(()=>s.setMusic('title','cosa'));await page.waitForFunction(previous=>s.score.loadedKey===previous&&s.score.playing,streams.key,{timeout:15000});assert.ok(await page.evaluate(()=>s.score.media.currentTime>1),'it goes on where it was');
 await page.evaluate(async previous=>{const {MUSIC}=await import('/src/city-sounds.js');s.score.choose(MUSIC.find(k=>k!==previous));},streams.key);await page.waitForFunction(previous=>s.score.loadedKey!==previous&&s.score.playing,streams.key,{timeout:15000});
 assert.ok(await page.evaluate(()=>Number.isFinite(s.score.media.duration)&&s.score.media.duration>90));
 await page.waitForTimeout(2200);const regionalMusic=await measure();assert.ok(regionalMusic.rms>0.00001);
 const muted=await page.evaluate(async()=>{await s.setEnabled(false);return {state:s.ctx.state,timer:s.timer,paused:s.score.media.paused};});assert.equal(muted.state,'suspended');assert.equal(muted.timer,null);assert.equal(muted.paused,true);
 const destroyed=await page.evaluate(async()=>{await s.destroy();await s.setEnabled(true);return {state:s.ctx.state,voices:s.voices.size,score:s.score.status};});assert.equal(destroyed.state,'closed');assert.equal(destroyed.voices,0);assert.equal(destroyed.score,'destroyed');assert.deepEqual(errors,[]);
 const receipt={streams,music,regionalMusic,muted,destroyed,errors};await mkdir('artifacts',{recursive:true});await writeFile('artifacts/audio-pack-browser.json',JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt,null,2));
}finally{await browser.close();}
