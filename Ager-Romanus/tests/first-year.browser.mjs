import { oldTown } from './helpers/free-page.mjs';
import {openOffline} from './helpers/offline.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';

const browser = await chromium.launch({ args: ['--disable-gpu'] });
const errors = [];
mkdirSync('artifacts', { recursive: true });
try {
  const page = await browser.newPage({ offline: true, hasTouch: true, viewport: { width: 1440, height: 900 } });
  page.on('pageerror', err => errors.push(err.message));
  await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: true, audio: false, graphicsQuality: 'canvas' })));
  const open = () => openOffline(page,pathToFileURL('dist/Ager Romanus.html').href);
  await open();
  await oldTown(page);await page.locator('[data-action=new]').click();
  await page.getByRole('button', { name: /^Enter / }).click();
  await page.locator('#guide').waitFor();
  const hash = () => page.evaluate(() => __AGER__.hash());
  const initial = await hash();
  assert.match(await page.locator('[data-flow=grain]').innerText(), /Harvest/);
  assert.ok(await page.locator('[data-flow=population] .outlook').isVisible());
  assert.ok(await page.locator('#office-chip .vote-outlook').isVisible());
  await page.screenshot({ path: 'artifacts/seasonal-outlook.png' });
  await page.locator('[data-hub=records]:visible').first().click();
  // A report carries a priority label only when it is more than routine.
  assert.ok(await page.locator('#modal .log-entry').count());
  assert.equal(await page.locator('#modal .log-entry .notice-label[data-priority=routine]').count(), 0);
  assert.equal(await hash(), initial);
  await page.reload();
  await page.locator('.lesson-ladder summary').click();
  await page.locator('[data-lesson=lesson-1]').click();
  await page.locator('#modal .lane-link').first().waitFor();
  const lesson = await hash();
  assert.equal(await page.locator('#modal .lane-link').count(), 6);
  await page.locator('#modal .lane-link').first().click();
  await page.locator('#inspector').waitFor();
  assert.equal(await page.locator('#modal-backdrop').isVisible(), false);
  assert.equal(await hash(), lesson);
  await page.screenshot({ path: 'artifacts/lesson-location.png' });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
