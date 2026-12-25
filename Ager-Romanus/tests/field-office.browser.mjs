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
  const hash=await page.evaluate(()=>__AGER__.hash());
  await page.locator('[data-view-level="hinterland"]').first().click();
  await page.locator('.rural-finder [data-action="survey-fields"]').click();
  const office=page.locator('.fo');
  await office.waitFor();
  await page.screenshot({path:'artifacts/field-office.png'});
  const selected=await office.locator('select').inputValue();
  // Northern holding in the Ostia survey. CSS pixels and backing pixels differ.
  const bounds=await office.locator('canvas').boundingBox();
  await page.mouse.click(bounds.x+bounds.width*.54,bounds.y+bounds.height*.317);
  assert.notEqual(await office.locator('select').inputValue(),selected);
  await office.locator('select').selectOption(selected);
  for(const layer of ['work','access','crops','soil'])await office.locator('[data-layer="'+layer+'"]').click();
  assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
  await office.locator('[data-task="manure"]').click();
  const job=await page.evaluate(()=>__AGER__.snapshot().queue.find(e=>e.type==='field'));
  assert.equal(job.data.estate,+selected);
  await page.setViewportSize({width:390,height:844});
  await office.locator('[data-layer="access"]').click();
  await page.screenshot({path:'artifacts/field-phone.png'});
  assert.ok(await office.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await office.locator('[data-visit]').click();
  await page.locator('#rural-inspector').waitFor();
  await page.locator('#rural-inspector [data-action="survey-fields"]').click();
  assert.equal(await office.locator('select').inputValue(),selected);
  assert.deepEqual(errors,[]);
  console.log('Field survey, hiring, phone layout and map round trip passed.');
} finally { await browser.close(); }
