import {openOffline} from './helpers/offline.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { pickCampaign } from './helpers/welcome.mjs';
import { playlist } from '../src/music-plan.js';
const browser = await chromium.launch({args:[process.env.AGER_BLOCK_AUDIO?'--autoplay-policy=user-gesture-required':'--autoplay-policy=no-user-gesture-required']});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(processQuality => { if (!sessionStorage.getItem('flows')) { sessionStorage.setItem('flows', '1'); localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: true, graphicsQuality: processQuality })); } }, process.env.AGER_QUALITY || 'canvas');
  await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
  if(process.env.AGER_BLOCK_AUDIO){
    await page.waitForFunction(()=>window.__AGER__ && __AGER__.audio().status!=='loading');
    if((await page.evaluate(()=>__AGER__.audio().status))!=='playing'){
      assert.equal(await page.locator('#title-score').getAttribute('aria-label'),'Play title music');
      await page.locator('#title-score').click();
    }
  }
  await page.waitForFunction(()=>window.__AGER__?.audio().status==='playing');
  assert.ok(playlist('title','cosa').includes(await page.evaluate(()=>__AGER__.audio().track)),'a piece of Cosa');
  await page.locator('#title-score').click();
  await page.waitForFunction(()=>!__AGER__.audio().enabled);
  await page.locator('#title-score').click();
  await page.waitForFunction(()=>__AGER__.audio().status==='playing');
  console.log('PASS: title playback, mute, resume');
  // The actual mixer can change after the welcome page's controls were painted.
  const score=page.locator('#title-score'), mixer=page.locator('#welcome [data-panel=settings]');
  await mixer.click();await page.locator('[data-audio-mix=music]').press('Home');
  await page.waitForFunction(()=>__AGER__.audio().status==='paused');
  assert.equal(await score.getAttribute('aria-pressed'),'false','silent music must not be presented as playing');
  assert.equal(await score.getAttribute('aria-label'),'Play title music');
  await page.locator('[data-audio-mix=music]').press('End');
  await page.waitForFunction(()=>__AGER__.audio().status==='playing');
  assert.equal(await score.getAttribute('aria-pressed'),'true');
  await page.locator('[data-audio-mix=master]').press('Home');
  assert.equal(await score.getAttribute('aria-pressed'),'false');
  await page.keyboard.press('Escape');await score.click();
  await page.waitForFunction(()=>__AGER__.audio().status==='playing'&&document.querySelector('#title-score').getAttribute('aria-pressed')==='true');
  console.log('PASS: title sound follows music and master levels');
  await pickCampaign(page, 'colony'); await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  const snap = () => page.evaluate(() => __AGER__.snapshot());
  await page.locator('#pause').click();
  assert.match(await page.locator('#time-status').textContent(),/5 s\/day/);
  await page.waitForTimeout(1400);assert.equal((await snap()).day,0);
  await page.waitForFunction(()=>__AGER__.snapshot().day===1);
  // Pause the simulation at the first notice, not after a slow software-rendered frame.
  await page.evaluate(()=>{
    const watch=new MutationObserver(()=>{
      if(document.querySelector('#feast-card')){watch.disconnect();const pause=document.querySelector('#pause');if(pause.getAttribute('aria-label')!=='Resume')pause.click();}
    });watch.observe(document.querySelector('#toasts'),{childList:true});
  });
  await page.locator('[data-speed="20"]').click();
  await page.locator('#feast-card').waitFor({timeout:90000});
  await page.locator('.feast-close').click();
  assert.equal(await page.locator('#feast-card').count(),0);
  assert.ok(!await page.locator('#modal').isVisible());
  await page.evaluate(()=>__AGER__.open('settings'));
  await page.locator('#day-seconds').selectOption('10');
  await page.locator('label:has(#feast-cards)').click();
  assert.equal(await page.locator('#feast-cards').isChecked(),false);
  const prefs=await page.evaluate(()=>JSON.parse(localStorage.getItem('ager-romanus.settings.v1')));
  assert.equal(prefs.daySeconds,10);assert.equal(prefs.feastCards,false);
  assert.deepEqual(errors,[]);
  console.log('PASS: slow calendar, dismissible festival and saved preferences');
} finally { await browser.close(); }
