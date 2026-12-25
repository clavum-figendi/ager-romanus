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
  await page.evaluate(()=>__AGER__.open('realm:arms'));
  await page.locator('#hub-tabs [data-panel="signals"]').click();
  const root=page.locator('.sf'),click=s=>root.locator(s).click();
  const hash=await page.evaluate(()=>__AGER__.hash());
  const ready=()=>page.waitForFunction(()=>document.querySelector('.sf canvas')?.onclick!=null);
  await ready();
  await page.screenshot({path:'artifacts/signals.png'});
  await click('[data-cycle="1"]');
  await click('[data-best]');
  await root.locator('[data-focus]').selectOption({index:1});
  await click('[data-wide]');
  await ready();
  await page.screenshot({path:'artifacts/signals-wide.png'});
  assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
  await click('[data-closeview]');
  await root.locator('[data-focus]').selectOption({index:0});
  await page.setViewportSize({width:390,height:844});
  await ready();
  await page.screenshot({path:'artifacts/signals-phone.png'});
  await click('[data-light]');
  await root.getByText(/1\/3 posts/).waitFor();
  assert.notEqual(await page.evaluate(()=>__AGER__.hash()),hash);
  await click('[data-overlay="signals"]');
  assert.equal(await page.locator('#overlay').inputValue(),'signals');
  await page.screenshot({path:'artifacts/signals-overlay.png'});
  assert.deepEqual(errors,[]);
  console.log('Signals passed');
}finally{await browser.close();}
