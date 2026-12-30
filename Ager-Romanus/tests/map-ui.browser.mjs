import { ungoverned } from './helpers/free-page.mjs';
import {openOffline} from './helpers/offline.mjs';
// Map units and fact sheets in the packaged game: the moored boat at Cosa's river landing is a
// real figure that opens a unit card, a public work opens a fact sheet with live figures, the
// advisors explain the reserve, and the region and world maps draw without errors.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { pickCampaign } from './helpers/welcome.mjs';
import { townDrawn } from './browser-fixture-navigation.mjs';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), errors = [];
  page.setDefaultTimeout(90000);
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.getItem('map-ui')) { sessionStorage.setItem('map-ui', '1'); localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, graphicsQuality: 'high' })); } });
  await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
  await pickCampaign(page, 'cosa-218');
  await ungoverned(page);await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  assert.equal((await page.evaluate(() => __AGER__.graphics())).mode, 'webgl');
  await townDrawn(page);

  // Go up until the moored boat is on screen, pan to it, then click it. A thrown map glides on for a moment.
  await page.locator('.scales [data-view-level="hinterland"]').click(); await page.waitForTimeout(3000);
  const boat = () => page.evaluate(() => __AGER__.unitScreens('boat')[0]);
  assert.ok(await boat(), 'the river landing has a moored boat');
  for (let i = 0; i < 8; i++) {
    const u = await boat(); if (u.x > 300 && u.x < 1050 && u.y > 150 && u.y < 780) break;
    await page.mouse.move(720, 600); await page.mouse.down();
    await page.mouse.move(720 + Math.max(-300, Math.min(300, 720 - u.x)) * .8, 600 + Math.max(-300, Math.min(300, 450 - u.y)) * .8, { steps: 8 }); await page.mouse.up();
    await page.waitForTimeout(1500);
  }
  const u = await boat(); await page.mouse.click(u.x, u.y);
  const card = page.locator('#inspector');
  await card.locator('h3', { hasText: 'Moored boat' }).waitFor();
  assert.match(await card.textContent(), /Tied up at\s*River landing/);
  await page.keyboard.press('Escape'); await card.waitFor({ state: 'hidden' }); await page.mouse.click(u.x, u.y); await card.locator('h3', { hasText: 'Moored boat' }).waitFor(); // Escape closes the card of whoever moves, too
  await card.locator('[data-action="unit-place"]').click();
  await card.locator('h3', { hasText: 'River landing' }).waitFor();
  assert.match(await card.locator('.facts .lead').textContent(), /Boats load and unload/);

  // A public work: the granary's sheet carries the live reserve and the spoilage rule.
  const granary = await page.evaluate(() => __AGER__.snapshot().map.tiles.find(t => t.building?.type === 'granary').id);
  await page.keyboard.press('Home'); await page.waitForTimeout(300);
  const g = await page.evaluate(id => __AGER__.screenForTile(id), granary); await page.mouse.click(g.x, g.y);
  await card.locator('.facts li', { hasText: 'spoils each month' }).waitFor();
  assert.match(await card.locator('.facts').textContent(), /Serves \d+ houses? within 8 parcels/);

  // Advisors read the figures.
  await page.locator('[data-panel="advisors"]').first().click();
  await page.locator('.vnote-card strong', { hasText: /reserve/ }).first().waitFor();
  await page.locator('#modal [data-action="close"]').first().click();

  // Region and world maps draw.
  await page.locator('.scales [data-view-level="world"]').click(); await page.waitForTimeout(800);
  assert.equal(await page.evaluate(() => __AGER__.view()), 'world');
  await page.locator('.scales [data-action="scale-world"]').click();
  assert.equal(await page.evaluate(()=>__AGER__.regional().level),'world');
  assert.deepEqual(errors, []);
  console.log('Map units, fact sheets, advisors and maps: OK');
} finally { await browser.close(); }
