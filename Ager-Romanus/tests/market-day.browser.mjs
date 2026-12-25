import { oldTown } from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  page.setDefaultTimeout(90000);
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
  await page.locator('#hub-tabs [data-panel="fair"]').click();
  const root=page.locator('.fair'),click=s=>root.locator(s).click();
  const hash=await page.evaluate(()=>__AGER__.hash());
  await click('[data-lot="1"]');
  await page.waitForFunction(()=>document.querySelector('.fair canvas')?.onclick!=null);
  await page.screenshot({path:'artifacts/market-day.png'});
  await click('[data-extent]');
  await click('[data-lot="0"]');
  assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'artifacts/fair-mobile.png'});
  await click('[data-pay="kind"]');
  await root.locator('.fo-active').waitFor();
  assert.notEqual(await page.evaluate(()=>__AGER__.hash()),hash);
  assert.deepEqual(errors,[]);
  console.log('Market day passed');
}finally{await browser.close();}
