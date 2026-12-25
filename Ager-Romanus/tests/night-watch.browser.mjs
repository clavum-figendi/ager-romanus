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
  await page.evaluate(()=>__AGER__.open('council'));
  await page.locator('#hub-tabs button[data-panel="quarter"]').click();
  const root=page.locator('.nw'),click=s=>root.locator(s).click();
  const hash=await page.evaluate(()=>__AGER__.hash());
  await click('[data-wide]');
  await page.screenshot({path:'artifacts/watch-overview.png'});
  await click('[data-wide]');
  await click('[data-duty="flood"]');
  await click('[data-duty="fever"]');
  await click('[data-duty="fire"]');
  await click('[data-next="1"]');
  await click('[data-best]');
  await page.screenshot({path:'artifacts/night-watch.png'});
  await click('[data-zoom]');
  await page.screenshot({path:'artifacts/watch-street.png'});
  await click('[data-zoom]');
  assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
  const post=await root.locator('select').inputValue();
  await click('[data-hire-watch]');
  assert.equal(await page.evaluate(()=>__AGER__.snapshot().queue.find(e=>e.type==='quarter').data.tile),+post);
  await page.setViewportSize({width:390,height:844});
  await click('[data-post]');
  await page.screenshot({path:'artifacts/watch-phone.png'});
  assert.ok(await root.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await click('[data-tile]');
  await page.locator('[data-action="night-watch"][data-station="'+post+'"]').click();
  assert.equal(await root.locator('select').inputValue(),post);
  assert.deepEqual(errors,[]);
  console.log('Night watch, crew posting, mobile layout and inspector round trip passed.');
} finally { await browser.close(); }
