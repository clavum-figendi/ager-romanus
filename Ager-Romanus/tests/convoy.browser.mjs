import { oldTown } from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(30000);
  await page.addInitScript(quality => localStorage.setItem('ager-romanus.settings.v1',
    JSON.stringify({graphicsQuality: quality, reducedMotion:true})), 'canvas');
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.log(e.message); });
  page.on('console', m => {
    if (m.type() === 'error' && m.text().includes('Shader Error')) errors.push(m.text().slice(0,500));
  });
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173');
  await oldTown(page);await page.locator('[data-action="new"]').click();
  await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  await page.evaluate(()=>__AGER__.open('region'));
  const click=selector=>page.locator('.itinerary '+selector).click();
  await click('[data-stop="1"]');
  await page.fill('[data-target]','750');
  await click('[data-fill="days"]');
  await page.screenshot({path:'artifacts/convoy.png'});
  await page.fill('[data-limit]','1');
  const hash=await page.evaluate(()=>__AGER__.hash());
  await click('[data-hire]');
  assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
  await page.fill('[data-limit]','1200');
  const before=await page.evaluate(()=>__AGER__.snapshot());
  await click('[data-hire]');
  const after=await page.evaluate(()=>__AGER__.snapshot());
  assert.equal(after.shipments.slice(before.shipments.length).reduce((a,s)=>a+s.quantity,0),750);
  await page.locator('.it-receipts').waitFor();
  await page.screenshot({path:'artifacts/manifest.png'});
  await page.setViewportSize({width:390,height:844});
  await click('[data-stop="2"]');
  await page.screenshot({path:'artifacts/convoy-phone.png'});
  assert.ok(await page.locator('.itinerary').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.deepEqual(errors,[]);
  console.log('Carriers dispatched and mobile map checked.');
} finally { await browser.close(); }
