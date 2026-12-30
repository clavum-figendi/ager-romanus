import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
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
  await page.evaluate(()=>__AGER__.open('region'));
  const click=selector=>page.locator('.itinerary '+selector).click();
  const hash=await page.evaluate(()=>__AGER__.hash());
  await click('[data-look]');
  for(const id of [1,2,3,0])await click('[data-face="'+id+'"]');
  assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
  await click('.it-pact summary');
  await page.waitForFunction(()=>document.querySelector('.it-horizon canvas').getContext('2d').getImageData(0,0,1,1).data[3]);
  await page.screenshot({path:'artifacts/lookout.png'});
  await page.setViewportSize({width:390,height:844});
  await click('[data-face="2"]');
  await page.waitForFunction(()=>document.querySelector('.it-horizon canvas').getContext('2d').getImageData(0,0,1,1).data[3]);
  await page.screenshot({path:'artifacts/lookout-phone.png'});
  assert.ok(await page.locator('.itinerary').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  // What was laid open stays open when another road is looked at.
  assert.equal(await page.locator('.itinerary .it-pact[open]').count(),1);
  await page.locator('[data-retain]:enabled').first().click();
  assert.equal(await page.evaluate(()=>__AGER__.snapshot().queue.filter(e=>e.type==='retainer').length),1);
  assert.deepEqual(errors,[]);
  console.log('Lookout, mobile layout and carrier contract passed.');
} finally { await browser.close(); }
