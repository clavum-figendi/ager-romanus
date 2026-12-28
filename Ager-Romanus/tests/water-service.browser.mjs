import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pickCampaign } from './helpers/welcome.mjs';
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
  await pickCampaign(page, 'cosa-218');
  await page.locator('[data-action="new"]').click();
  await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  await page.evaluate(()=>__AGER__.open('advisors'));
  await page.locator('#hub-tabs [data-panel="water"]').click();
  const root=page.locator('.ws'),click=s=>root.locator(s).click();
  const hash=await page.evaluate(()=>__AGER__.hash());
  const ready=()=>page.waitForFunction(()=>document.querySelector('.ws canvas')?.onclick!=null);
  await ready();
  await page.screenshot({path:'artifacts/water-supply.png'});
  await click('[data-mode="well"]');
  await click('[data-next="1"]');
  await click('[data-mode="cistern"]');
  await click('[data-wide]');
  await ready();
  await page.screenshot({path:'artifacts/water-wide.png'});
  await click('[data-mode="round"]');
  await click('[data-wide]');
  assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
  await page.setViewportSize({width:390,height:844});
  await ready();
  await page.screenshot({path:'artifacts/water-phone.png'});
  await click('[data-water-order]');
  await root.getByText(/1 \/ 2 teams/).waitFor();
  assert.notEqual(await page.evaluate(()=>__AGER__.hash()),hash);
  assert.deepEqual(errors,[]);
  console.log('Water supply passed');
}finally{await browser.close();}
