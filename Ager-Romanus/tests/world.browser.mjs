import { ungoverned } from './helpers/free-page.mjs';
import {openOffline} from './helpers/offline.mjs';
// The wider world in the packaged game: Harsh difficulty and strict information chosen on the title
// screen, estimated figures in the top bar, the neighbours read, mules bought and summer
// pastures turned on from the Region & trade panel, and the year's armies on the region map.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { pickCampaign, openCompat } from './helpers/welcome.mjs';
import { validateWorld } from '../src/sim.js';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.getItem('world')) { sessionStorage.setItem('world', '1'); localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, graphicsQuality: 'canvas' })); } });
  await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
  await openCompat(page);
  await page.locator('#difficulty').selectOption('hard'); await page.locator('#information').selectOption('strict');
  await page.locator('#towns-trades').uncheck();
  assert.equal(await page.locator('#difficulty').isDisabled(), true, 'difficulty needs Towns & trades');
  await page.locator('#towns-trades').check();
  await pickCampaign(page, 'fregellae-209');
  await ungoverned(page);await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  let w = await page.evaluate(() => __AGER__.snapshot());
  assert.equal(w.options.settlementRevision, 'settlement-v6');
  assert.equal(w.options.difficulty, 'hard'); assert.equal(w.options.information, 'strict');
  for (const id of ['treasury', 'grain', 'population']) assert.match(await page.locator('#' + id).textContent(), /^≈/, `${id} is an estimate`);
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  await page.locator('.rail [data-hub="trade"]').click();if(await page.locator('#hub-tabs [data-panel="region"]').count())await page.locator('#hub-tabs [data-panel="region"]').click();
  // Each neighbour has one card: how it fares and what it thinks of the town.
  const peers = page.locator('#modal-body .peers');
  await peers.waitFor();
  const text = await peers.textContent();
  for (const s of ['Harsh difficulty', 'strict information', 'Fears you']) assert.ok(text.includes(s), `panel shows ${s}`);
  assert.equal(await peers.locator('.peer-list > article').count(), w.neighbors.length);
  assert.match(await peers.locator('.peer-gauges dd').first().textContent(), /none|slight|some|strong|intense/, 'feelings in words under strict information');
  // Health and labour are read under Households, herds and mules under Works & trades.
  await page.evaluate(() => __AGER__.open('people'));
  const people = await page.locator('#modal-body .world').textContent();
  for (const s of ['Enslaved workers', 'Latin colonies']) assert.ok(people.includes(s), `households show ${s}`);
  await page.evaluate(() => __AGER__.open('resources'));
  const animals = page.locator('#modal-body details', { has: page.locator('.world') });
  await animals.locator('summary').first().click();
  assert.match(await animals.textContent(), /Pigs/);
  await animals.locator('[data-action="buy-mules"]').click();
  await page.waitForFunction(() => __AGER__.snapshot().settlement.world.mules === 5);
  await page.locator('#modal-body .world [data-action="transhumance"]').click();
  await page.waitForFunction(() => __AGER__.snapshot().settlement.world.transhumance === true);
  w = await page.evaluate(() => __AGER__.snapshot());
  assert.deepEqual(w.journal.slice(-2).map(j => j.command), [{ type: 'settlement.mules', count: 5 }, { type: 'settlement.transhumance', enabled: true }]);
  assert.match(await page.locator('#modal-body .world').textContent(), /Public mules: 5 of 60/);
  await page.keyboard.press('Escape');
  // The region map draws the year's armies (Hannibal in 209 BCE, last reported under strict information).
  await page.locator('[data-view-level="world"]').click();
  await page.waitForTimeout(800);
  assert.equal((await page.evaluate(() => __AGER__.regional())).level, 'region');
  assert.equal(validateWorld(await page.evaluate(() => __AGER__.snapshot())), true);
  if (process.env.WORLD_SHOT) { await page.locator('.scales [data-action="scale-world"]').click(); await page.waitForTimeout(800); await page.screenshot({ path: process.env.WORLD_SHOT }); }
  assert.deepEqual(errors, []);
  console.log('World browser PASS: Harsh + strict options, estimated top bar, neighbours, mules and summer pastures journaled, region map.');
} finally { await browser.close(); }
