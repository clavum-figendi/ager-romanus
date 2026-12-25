import { ungoverned } from './helpers/free-page.mjs';
import {openOffline} from './helpers/offline.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { pickCampaign } from './helpers/welcome.mjs';

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: {width:1366,height:768} });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({guide:false,audio:false,reducedMotion:false})));
  await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
  await pickCampaign(page,'colony');
  await ungoverned(page);await page.locator('[data-action="new"]').click();
  await page.getByRole('button',{name:/^Enter /}).click();
  const before = await page.evaluate(() => __AGER__.snapshot().grain);
  await page.evaluate(() => __AGER__.open('economy'));
  await page.locator('#modal-body [data-action="release"]').first().click();
  const pin = page.locator('.town-pin.in-transit', {hasText:'grain distributed'});
  await pin.waitFor();
  const rect = await pin.boundingBox();
  assert.ok(rect.height >= 30 && rect.y > 0 && rect.x > 0);
  const after = await page.evaluate(() => __AGER__.snapshot().grain);
  assert.ok(after < before);
  assert.equal(await pin.innerText(), (before - after) + ' grain distributed');
  if (process.env.AGER_SHOT) await page.screenshot({path:process.env.AGER_SHOT});
  await page.locator('#pause').click();
  await page.waitForFunction(x => {
    const r = document.querySelector('.town-pin.in-transit')?.getBoundingClientRect();
    return r && Math.abs(r.left - x) > 3;
  },rect.x);
  assert.deepEqual(errors,[]);
  console.log('PASS: the distribution label matches the real transfer and moves along its street.');
} finally { await browser.close(); }
