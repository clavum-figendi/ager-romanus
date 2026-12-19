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
  await page.locator('[data-action="new"]').click();
  await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  await page.locator('#date').click();
  const root=page.locator('.wf'),click=s=>root.locator(s).click();
  const hash=await page.evaluate(()=>__AGER__.hash());
  await page.screenshot({path:'artifacts/weather-fields.png'});
  await click('[data-play]');
  await page.waitForFunction(()=>Number(document.querySelector('.wf input').value)>0);
  await click('[data-play]');
  await root.locator('input').fill('3');
  await page.screenshot({path:'artifacts/weather-storm.png'});
  await click('[data-delay="3"]');
  await root.locator('select').selectOption({index:2});
  await click('[data-best]');
  assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'artifacts/weather-phone.png'});
  await root.locator('[data-do]:enabled').first().click();
  await root.locator('.fo-active').waitFor();
  assert.notEqual(await page.evaluate(()=>__AGER__.hash()),hash);
  await click('[data-overlay="wetness"]');
  assert.equal(await page.locator('#overlay').inputValue(),'wetness');
  await page.screenshot({path:'artifacts/weather-map.png'});
  assert.deepEqual(errors,[]);
  console.log('Weather fields passed');
}finally{await browser.close();}
