import { ungoverned } from './helpers/free-page.mjs';
import {openOffline} from './helpers/offline.mjs';
// Geography & maps in the packaged game: a generated colony founded through the ceremony on the title screen, marsh drained
// from the inspector, the elevation lens and the centuriated countryside.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { pickCampaign } from './helpers/welcome.mjs';
import { validateWorld } from '../src/sim.js';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.getItem('geo')) { sessionStorage.setItem('geo', '1'); localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false })); } });
  await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
  await pickCampaign(page, 'generated-colony');
  await ungoverned(page);await page.locator('[data-action="new"]').click();
  // The founding ceremony: a Latin charter, the original marsh survey and auspices, then the lots and the furrow.
  const ceremony = page.locator('dialog.founding');
  await ceremony.waitFor();
  await ceremony.locator('#survey-site').selectOption('classic');
  await ceremony.locator('input[value="latin"]').check();
  await ceremony.locator('[data-found="lots"]').click();
  assert.equal(await ceremony.locator('.found-lots li.landed').count(), 5, 'one lot in four goes to a richer colonist');
  await ceremony.locator('[data-found="found"]').click();
  await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  let w = await page.evaluate(() => __AGER__.snapshot());
  assert.equal(w.options.scenario, 'generated-colony'); assert.equal(w.options.settlementRevision, 'settlement-v6');
  assert.deepEqual(w.options.founding, { charter: 'latin', year: 194, rite: 'terrain', auspices: 'proceed' }); assert.equal(w.cohorts[3].count, 50);
  assert.equal(w.geography.atlasId, 'generated'); assert.ok(w.map.tiles.every(t => Number.isSafeInteger(t.elevation)));
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  // Drain the marsh nearest the forum from its inspector, as a player would.
  const forum = w.map.tiles.find(t => t.building?.type === 'forum');
  const marsh = w.map.tiles.filter(t => t.ground === 'marsh' && t.owner === 'public').sort((a, b) => Math.hypot(a.x - forum.x, a.y - forum.y) - Math.hypot(b.x - forum.x, b.y - forum.y))[0];
  assert.ok(marsh, 'a generated colony has marsh');
  const mm = await page.locator('#city-minimap').boundingBox();
  await page.mouse.click(mm.x + mm.width * (marsh.x + .5) / w.map.width, mm.y + mm.height * (marsh.y + .5) / w.map.height);
  await page.waitForFunction(id => document.querySelector('#inspector h3')?.textContent === 'Marsh', marsh.id);
  assert.match(await page.locator('#inspector .ground-notes').textContent(), /Summer fever/);
  await page.locator('#inspector [data-action="drain-marsh"]').click();
  await page.waitForFunction(id => !Object.hasOwn(__AGER__.snapshot().map.tiles[id], 'ground'), marsh.id);
  w = await page.evaluate(() => __AGER__.snapshot());
  assert.deepEqual(w.journal.at(-1).command, { type: 'settlement.drain', tile: marsh.id });
  // Elevation lens and centuriated countryside.
  await page.locator('#inspector [data-action="deselect"]').click();
  await page.locator('#lens-toggle').click(); await page.locator('#lens-list [data-overlay="ground"]').click();
  assert.match(await page.locator('#overlay-legend').textContent(), /Low.*Middle.*High.*Marsh/);
  await page.locator('#lens-list [data-overlay="none"]').click(); await page.locator('#lens-toggle').click();
  await page.locator('[data-view-level="hinterland"]').click();
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => __AGER__.view()), 'hinterland');
  assert.equal(validateWorld(w), true);
  assert.deepEqual(errors, []);
  console.log('Geography browser PASS: generated colony from the title screen, marsh drained from the inspector, elevation lens, countryside view.');
} finally { await browser.close(); }
