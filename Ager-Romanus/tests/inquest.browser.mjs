import { oldTown } from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(120000);
  await page.addInitScript(quality => localStorage.setItem('ager-romanus.settings.v1',
    JSON.stringify({graphicsQuality: quality, reducedMotion:true})), process.env.CASE_GRAPHICS || 'low');
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.log(e.message); });
  page.on('console', m => {
    if (m.type() === 'error' && m.text().includes('Shader Error')) errors.push(m.text().slice(0,500));
  });
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173');
  await oldTown(page);await page.locator('[data-action="new"]').click();
  await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  const hash = await page.evaluate(() => __AGER__.hash());
  await page.evaluate(() => __AGER__.open('council'));
  const click = cmd => page.locator('[data-inquest="' + cmd + '"]').click();
  const shot = name => page.screenshot({path:'artifacts/' + name + '.png'});
  await page.waitForTimeout(500);
  await shot('council');
  await page.locator('#modal .grain-banner').click();
  await shot('file');
  const mode = await page.evaluate(() => __AGER__.graphics()?.mode);
  console.log('Casebook renderer', mode);
  if (mode === 'webgl') {
    await click('visit');
    await page.locator('#rounds [data-round="pace"]').evaluateAll(bs => bs[0]?.click());
    await page.waitForFunction(() => __AGER__.interior()?.type === 'horreum');
    // The panel has opened, but the last street frame may still be on the GPU.
    // Wait for the room itself so the first raycast sees its furnishings.
    const frame = await page.evaluate(() => {
      __AGER__.walk({ x: 0, z: 1, heading: 0, pitch: .12 });
      return __AGER__.graphics().frames;
    });
    await page.waitForFunction(f => __AGER__.graphics().frames > f && !__AGER__.graphics().gpuFramesInFlight, frame);
    await shot('search');
    await page.mouse.move(640,430); await page.mouse.move(642,432);
    await page.waitForFunction(() => /Trutina/.test(document.querySelector('#walk-seen').textContent));
    await page.mouse.click(642,432);
    await page.waitForSelector('#inquest[open]');
    assert.equal(await page.locator('[data-inquest="read-0"]').isDisabled(), true);
  } else await click('read-0');
  await click('pour-8');
  await click('pour-8');
  await page.locator('#inquest [data-about="case:laurels"]').click(); assert.match(await page.locator('#inquest .about-card').innerText(), /two pieces of evidence/); await page.keyboard.press('Escape'); assert.equal(await page.locator('.about-card').count(), 0);
  await shot('measure');
  assert.match(await page.locator('.grain-test').innerText(),/fourteen|sixteen/i);
  await click('find-0');
  await click('amount-16');
  await page.locator('[data-inquest^="judge-"]').first().click();
  await shot('judgment');
  await click('next');
  await page.setViewportSize({width:390,height:844});
  await shot('case-phone');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#inquest[open]', { state:'detached' });
  assert.equal(await page.evaluate(() => __AGER__.hash()),hash);
  assert.deepEqual(errors,[]);
  console.log('Casebook passed');
} finally { await browser.close(); }
