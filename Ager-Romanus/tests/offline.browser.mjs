import {openOffline} from './helpers/offline.mjs';
import {setToggle} from './browser-fixture-navigation.mjs';
import {selectOverlay} from './browser-fixture-navigation.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';
const browser=await chromium.launch();try{
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),page=await context.newPage(),external=[],errors=[];
 await page.route(/^https?:/,route=>{external.push(route.request().url());route.abort();});page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const Native=window.AudioContext;window.__audio=[];
  // Observe the actual output edge, including the immersive limiter; do not assume
  // the final node is a GainNode or replace the app's destination connection.
  window.AudioContext=class extends Native{constructor(...args){super(...args);window.__audio.push(this);this.probe=this.createAnalyser();this.probe.fftSize=256;this.probeConnected=false;for(const method of ['createGain','createDynamicsCompressor']){const original=this[method].bind(this);this[method]=()=>{const node=original(),connect=node.connect.bind(node);node.connect=(target,...rest)=>{if(target===this.destination){connect(this.probe);this.probeConnected=true;}return connect(target,...rest);};return node;};}}};
 });
 await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);await page.waitForFunction(()=>!!window.__AGER__);
 await page.screenshot({path:'artifacts/title-screen.png'});
 await page.locator('[data-action=new]').click();await page.getByRole('button',{name:/^Enter /,exact:true}).click();await page.locator('[data-panel=settings]').first().click();
 assert.equal(await page.locator('#motion-setting').isChecked(),true);
 await setToggle(page,'#audio-setting',true);
 await page.waitForFunction(()=>window.__audio.length&&window.__audio[0].state==='running');
 assert.equal(await page.evaluate(()=>__audio[0].probeConnected),true,'Offline audio probe must observe the real destination edge');
 await page.waitForFunction(()=>{const c=__audio[0],data=new Float32Array(c.probe.fftSize);c.probe.getFloatTimeDomainData(data);return data.some(v=>Math.abs(v)>.00001);});
 await setToggle(page,'#audio-setting',false);await page.waitForFunction(()=>__audio[0].state==='suspended');
 const before=await page.evaluate(()=>__AGER__.hash());
 await page.locator('#import-file').setInputFiles({name:'corrupt.rsave',mimeType:'application/json',buffer:Buffer.from('{"bad":true}')});
 await page.waitForFunction(()=>document.querySelector('.modal-notice').textContent.includes('Could not load'));
 assert.equal(await page.evaluate(()=>__AGER__.hash()),before);
 const downloadEvent=page.waitForEvent('download');await page.locator('[data-action=download-save]').click();const download=await downloadEvent;assert.match(download.suggestedFilename(),/\.rsave$/);await download.saveAs('artifacts/browser-export.rsave');
 await page.keyboard.press('Escape');
 for(const overlay of ['ownership','food','access','resources','density','none'])await selectOverlay(page,overlay);
 await page.locator('#world').focus();
 await page.keyboard.press('r');assert.equal(await page.locator('#modal-title').textContent(),'Neighbours & supply');await page.keyboard.press('Escape');
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 console.log('Offline packaged build PASS: packaged launch, zero external requests, reduced-motion preference, real WebAudio nonzero signal and suspension, corrupted-save rejection without state change, downloadable save, overlays and keyboard navigation.');
}finally{await browser.close();}
