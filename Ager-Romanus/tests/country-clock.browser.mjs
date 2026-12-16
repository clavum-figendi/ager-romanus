import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { pickCampaign } from './helpers/welcome.mjs';
const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({ offline:true,viewport: { width: 1440, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(processQuality => { if (!sessionStorage.getItem('flows')) { sessionStorage.setItem('flows', '1'); localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ daySeconds:5,guide: false, audio: false, graphicsQuality: processQuality })); } }, process.env.AGER_QUALITY || 'canvas');
  await page.goto(pathToFileURL(resolve('dist/Ager Romanus.html')).href);
  await pickCampaign(page, 'colony'); await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  const snap = () => page.evaluate(() => __AGER__.snapshot());
  await page.locator('[data-view-level="hinterland"]').click();
  const rural=()=>page.evaluate(()=>__AGER__.countryside?.());
  const before=await rural();assert.ok(before?.visible,'countryside clock unavailable');
  assert.equal(before.georeferenced,true,'Ostia uses its atlas coastline');
  await page.locator('#pause').click();
  await page.waitForFunction(()=>{const t=__AGER__.countryside();return t.presentationDay%1>.02&&t.presentationDay%1<.93&&!t.paused;});
  await page.locator('#pause').click();await page.waitForFunction(()=>__AGER__.countryside().paused);
  const stopped=await rural(),hash=await page.evaluate(()=>__AGER__.hash());
  await page.waitForTimeout(500);assert.deepEqual(await rural(),stopped);
  assert.equal(hash,await page.evaluate(()=>__AGER__.hash()));
  if(process.env.AR_SHOTS)await page.screenshot({path:resolve(process.env.AR_SHOTS,'country-clock.png')});
  assert.deepEqual(errors,[]);console.log('PASS offline rural interpolation and pause',stopped);
}finally{await browser.close()}
