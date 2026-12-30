import {openOffline} from './helpers/offline.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {pickCampaign} from './helpers/welcome.mjs';

// Observe the game graph in the real offline build, without replacing playback.
const browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
try {
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:840},hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const key='ager-romanus.settings.v1';
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({graphicsQuality:'canvas',audio:true,guide:false,audioMix:{effects:.37}}));
  const connect=AudioNode.prototype.connect;
  window.peaks={out:0,fx:0};window.starts=0;
  const seen=new Set();
  function tap(node,key){
   if(seen.has(node))return;seen.add(node);
   const meter=node.context.createAnalyser();meter.fftSize=4096;
   connect.call(node,meter);const data=new Float32Array(meter.fftSize);
   setInterval(()=>{meter.getFloatTimeDomainData(data);let peak=0;for(const x of data)peak=Math.max(peak,Math.abs(x));peaks[key]=Math.max(peaks[key],peak);},20);
  }
  AudioNode.prototype.connect=function(node,...rest){
   const result=connect.call(this,node,...rest);
   if(node===this.context.destination)tap(this,'out');
   // Only interface clips use a panner in the title scene, not streamed music.
   if(this instanceof StereoPannerNode){tap(node,'fx');window.starts++;}
   return result;
  };
 });
 await openOffline(page,pathToFileURL(resolve(process.env.AR_GAME||'dist/Ager Romanus.html')).href);
 const playing=()=>page.waitForFunction(()=>window.__AGER__?.audio().status==='playing'&&peaks.out>.0001);
 const prefs=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ager-romanus.settings.v1')));
 const fx=page.getByRole('button',{name:'Menu effects',exact:true});
 const settings=page.locator('#welcome [data-panel=settings]');
 const close=()=>page.keyboard.press('Escape');
 await playing();
 assert.equal(await fx.count(),1,'separate title menu effects switch');
 assert.equal(await fx.getAttribute('aria-pressed'),'true');
 const hash=await page.evaluate(()=>__AGER__.hash());
 await settings.click();await page.waitForFunction(()=>peaks.fx>.00001);
 const levels=await page.locator('[data-audio-mix]').evaluateAll(inputs=>inputs.map(el=>[
  el.dataset.audioMix,Math.round(el.valueAsNumber*100),Number(el.parentElement.querySelector('output').value)
 ]));
 assert.ok(levels.length===4&&levels.every(([,value,label])=>value===label),'sliders match their labels: '+JSON.stringify(levels));
 const baseline=await page.evaluate(()=>({...peaks}));assert.ok(baseline.fx<1&&baseline.out<1);
 // Whoever lets go of a slider hears a sound at the new volume.
 const slider=bus=>page.locator(`[data-audio-mix="${bus}"]`),set=(bus,value)=>slider(bus).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));},value);
 const handStarts=await page.evaluate(()=>starts);
 await set('effects',.37);await page.waitForFunction(n=>starts>n,handStarts);
 await page.setViewportSize({width:320,height:680});
 await slider('ambience').scrollIntoViewIfNeeded();
 const size=await page.locator('label',{has:slider('ambience')}).boundingBox();assert.ok(size.x>=0&&size.x+size.width<=320&&size.height>=44,JSON.stringify(size));
 assert.ok(await page.locator('.mix-section').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'phone mixer fits');
 await page.evaluate(()=>{peaks.fx=0;});await set('ambience',.6);
 await page.waitForFunction(()=>peaks.fx>.00001);
 if(process.env.AR_SHOTS)await page.screenshot({path:resolve(process.env.AR_SHOTS,'phone-mixer.png')});
 await page.setViewportSize({width:1280,height:840});
 await close();await fx.click();assert.equal(await fx.getAttribute('aria-pressed'),'false');
 assert.equal((await prefs()).audioMix.effects,.37);
 await page.waitForTimeout(6000); // Chrome writes what a page of a file keeps a moment later, on a busy machine a long one
 await page.reload();await playing();
 assert.equal(await fx.getAttribute('aria-pressed'),'false');
 await settings.click();assert.equal(await page.locator('#menu-effects-setting').isChecked(),false);
 await set('effects',.37);await set('ambience',.6);await page.waitForTimeout(400);
 await close();await page.locator('#modal').waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>starts),0,'no menu samples after reload');
 assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
 const muted=await page.evaluate(()=>({...peaks}));assert.ok(muted.out>.0001&&muted.fx===0);
 await page.setViewportSize({width:320,height:680});await fx.scrollIntoViewIfNeeded();
 const box=await fx.boundingBox();assert.ok(box.height>=44&&box.x>=0&&box.x+box.width<=320);
 await fx.tap();assert.equal(await fx.getAttribute('aria-pressed'),'true');
 await fx.press('Space');assert.equal(await fx.getAttribute('aria-pressed'),'false');
 await page.setViewportSize({width:1280,height:840});
 await pickCampaign(page,'colony');await page.locator('#welcome [data-action=new]').click();
 await page.getByRole('button',{name:/^Enter /}).click();await page.locator('#welcome').waitFor({state:'hidden'});
 if(await page.locator('#modal').isVisible())await close();
 await page.locator('[data-panel=settings]:visible').first().click();
 await page.waitForFunction(()=>peaks.fx>.00001);assert.equal((await prefs()).audioMix.effects,.37);
 await page.locator('#modal [data-action=menu]').click();await fx.waitFor();
 assert.equal(await fx.getAttribute('aria-pressed'),'false');
 await settings.click();await page.locator('label:has(#menu-effects-setting)').click();await close();
 assert.equal(await fx.getAttribute('aria-pressed'),'true');
 await page.locator('#title-score').click();await page.waitForFunction(()=>!__AGER__.audio().enabled);
 await fx.click();assert.equal((await prefs()).audio,false);assert.equal(await page.evaluate(()=>__AGER__.audio().enabled),false);
 assert.deepEqual(errors,[]);
 console.log('PASS menu effects: PCM peaks',JSON.stringify({baseline,muted}),'town cues restored, touch, keyboard, master mute and persistence');
} finally {await browser.close();}
