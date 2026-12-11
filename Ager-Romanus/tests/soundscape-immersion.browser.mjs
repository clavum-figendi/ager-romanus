import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173');
 await page.evaluate(async()=>{
  const {Soundscape}=await import('./src/audio.js');window.soundProbe=new Soundscape();
  const button=document.createElement('button');button.id='start-sound-probe';button.textContent='Listen';button.style='position:fixed;left:0;top:0;z-index:99999';
  button.onclick=async()=>{await soundProbe.setEnabled(true);window.soundReady=true;};document.body.append(button);
 });
 await page.locator('#start-sound-probe').click();await page.waitForFunction(()=>window.soundReady===true);
 const music=await page.evaluate(async()=>{
  const s=soundProbe;s.setMix({master:.7,music:1});s.setScene('world');
  const analyser=s.ctx.createAnalyser();analyser.fftSize=2048;s.master.connect(analyser);
  await new Promise(r=>setTimeout(r,1300));
  let peak=0,energy=0,n=0;const data=new Float32Array(2048);
  for(let i=0;i<25;i++){await new Promise(r=>setTimeout(r,25));analyser.getFloatTimeDomainData(data);for(const v of data){peak=Math.max(peak,Math.abs(v));energy+=v*v;n++;}}
  s.master.disconnect(analyser);analyser.disconnect();return {peak,rms:Math.sqrt(energy/n),voices:s.voices.size,beat:s.beat};
 });
 assert.ok(music.peak>.0001,'music produces audible signal');assert.ok(music.peak<1,'music is not clipped');assert.ok(music.voices<80);
 // Every shipped clip decodes in a real browser, and a cue is heard on the effects bus.
 const clips=await page.evaluate(async()=>{const {CLIPS}=await import('./src/city-sounds.js');const out={};for(const key of Object.keys(CLIPS)){const b=await soundProbe.clip(key);out[key]=b?b.duration:0;}return out;});
 for(const [key,duration] of Object.entries(clips))assert.ok(duration>.2,key+' decodes');
 const cue=await page.evaluate(async()=>{const s=soundProbe;s.setMix({music:0,effects:1});const a=s.ctx.createAnalyser();a.fftSize=2048;s.effects.connect(a);const played=s.cue('alarm'),again=s.cue('alarm');let peak=0;const d=new Float32Array(2048);for(let i=0;i<30;i++){await new Promise(r=>setTimeout(r,25));a.getFloatTimeDomainData(d);for(const v of d)peak=Math.max(peak,Math.abs(v));}s.effects.disconnect(a);return {played,again,peak};});
 assert.equal(cue.played,true);assert.equal(cue.again,false);assert.ok(cue.peak>.001&&cue.peak<1,'the alarm is heard and not clipped');
 const rain=await page.evaluate(async()=>{const s=soundProbe;s.setAmbience({paused:false,weather:'rain',district:[]});await new Promise(r=>setTimeout(r,600));const looping=!!s.rain?.source?.loop;s.setAmbience({paused:true});return {looping,ending:!!s.rain?.ending};});
 assert.deepEqual(rain,{looping:true,ending:true});
 const muted=await page.evaluate(async()=>{soundProbe.setMix({master:0});const a=soundProbe.ctx.createAnalyser();soundProbe.master.connect(a);await new Promise(r=>setTimeout(r,700));const b=new Float32Array(2048);a.getFloatTimeDomainData(b);soundProbe.master.disconnect(a);return Math.max(...b.map(Math.abs));});assert.ok(muted<.00001);
 const stopped=await page.evaluate(async()=>{await soundProbe.setEnabled(false);const state=soundProbe.ctx.state,timer=soundProbe.timer;await soundProbe.destroy();return {state,timer,closed:soundProbe.ctx.state,voices:soundProbe.voices.size};});
 assert.equal(stopped.state,'suspended');assert.equal(stopped.timer,null);assert.equal(stopped.closed,'closed');assert.equal(stopped.voices,0);assert.deepEqual(errors,[]);
 await page.evaluate(()=>document.getElementById('start-sound-probe').remove());
 await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.waitForFunction(()=>window.__AGER__);
 const hash=await page.evaluate(()=>__AGER__.hash());await page.locator('[data-panel="settings"]').first().click();
 assert.equal(await page.locator('[data-audio-mix]').count(),4);
 await page.locator('[data-audio-mix="music"]').evaluate(el=>{el.value='.4';el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ager-romanus.settings.v1')).audioMix.music),.4);
 assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
 await page.reload();await page.locator('[data-action="new"]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.locator('[data-panel="settings"]').first().click();
 assert.equal(Number(await page.locator('[data-audio-mix="music"]').inputValue()),.4);assert.deepEqual(errors,[]);
 console.log('Immersive audio PASS:',JSON.stringify({music,mutedPeak:muted,lifecycle:stopped}));
}finally{await browser.close();}
