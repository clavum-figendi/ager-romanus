import {openOffline} from './helpers/offline.mjs';
// Market days in the packaged game: the year line reads "Market day" every eighth day and the treasury
// explanation names the stall fees collected at the town's market.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { pickCampaign } from './helpers/welcome.mjs';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.getItem('markets')) { sessionStorage.setItem('markets', '1'); localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, graphicsQuality: 'canvas' })); } });
  await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
  await pickCampaign(page, 'colony'); await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  assert.match(await page.locator('#year-label').textContent(), /Market day/, 'the founding day is a market day');
  await page.locator('[data-speed="2"]').click(); if ((await page.locator('#pause').getAttribute('aria-label')) === 'Resume') await page.locator('#pause').click();
  await page.waitForFunction(() => __AGER__.snapshot().day >= 8, null, { timeout: 120000 });
  await page.locator('#pause').click();
  const day = (await page.evaluate(() => __AGER__.snapshot().day));
  assert.equal(/Market day/.test(await page.locator('#year-label').textContent()), day % 8 === 0, `year line on day ${day}`);
  assert.ok(await page.evaluate(() => __AGER__.snapshot().settlement.fees) > 0, 'fees collected on day 8');
  await page.locator('.stat[data-flow="treasury"]').click();
  await page.locator('#flow-pop .flow-table', { hasText: 'Market-day fees' }).waitFor();
  assert.deepEqual(errors, []);
  console.log('RESULT markets ok');
} finally { await browser.close(); }
