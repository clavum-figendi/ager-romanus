import {townDrawn} from './browser-fixture-navigation.mjs';
import { oldTown } from './helpers/free-page.mjs';
import {openOffline} from './helpers/offline.mjs';
// Towns & trades in the packaged game: a new campaign opts in, the trades group builds a kiln,
// houses report their comfort step, the comfort lens and the trades register render, and the
// export policy is a real command.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { validateCommand, validateWorld } from '../src/sim.js';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.getItem('tt')) { sessionStorage.setItem('tt', '1'); localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false })); } });
  await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
  assert.equal(await page.locator('#towns-trades').isChecked(), true, 'on by default');
  await oldTown(page);await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  let w = await page.evaluate(() => __AGER__.snapshot());
  assert.equal(w.options.settlementRevision, 'settlement-v6');
  await townDrawn(page);
  // Build a potter's kiln through the Trades & crafts group, as a player would.
  await page.locator('[data-category="trades"]').click();
  assert.ok(await page.locator('#build-tray [data-tool="winepress"]').count(), 'trades group lists the presses');
  const houses = w.map.tiles.filter(t => t.building?.type === 'housing' && t.x >= 16 && t.x < 80 && t.y >= 16 && t.y < 80);
  const sites = w.map.tiles.filter(t => validateCommand(w, { type: 'build', building: 'pottery', tile: t.id }).ok)
    .sort((a, b) => houses.reduce((n, h) => n + Math.abs(h.x - a.x) + Math.abs(h.y - a.y), 0) - houses.reduce((n, h) => n + Math.abs(h.x - b.x) + Math.abs(h.y - b.y), 0));
  let built = null;
  for (const t of sites.slice(0, 20)) {
    await page.locator('#build-tray [data-tool="pottery"]').click();
    const p = await page.evaluate(id => __AGER__.screenForTile(id), t.id);
    if (!p || p.x < 260 || p.y < 130 || p.y > 760 || p.x > 1380) continue;
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(120);
    if ((await page.evaluate(id => __AGER__.snapshot().map.tiles[id].building?.type, t.id)) === 'pottery') { built = t.id; break; }
  }
  assert.notEqual(built, null, 'a kiln was commissioned on the map');
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  // The house inspector names the comfort step and what the next one needs.
  const home = houses[0], p = await page.evaluate(id => __AGER__.screenForTile(id), home.id);
  await page.mouse.click(p.x, p.y);
  await page.waitForFunction(() => document.querySelector('#inspector .comfort'));
  assert.match(await page.locator('#inspector h3').textContent(), /house/i);
  assert.match(await page.locator('#inspector .comfort').textContent(), /Room for 16/);
  // Comfort lens.
  await page.locator('#inspector [data-action="deselect"]').click();
  await page.locator('#lens-toggle').click(); await page.locator('#lens-list [data-overlay="comfort"]').click();
  assert.match(await page.locator('#overlay-legend').textContent(), /Simple.*Comfortable.*Prosperous.*Elegant/);
  await page.locator('#lens-list [data-overlay="none"]').click();
  // Trades register and the export policy command.
  await page.locator('.stat[data-flow="timber"]').click(); await page.locator('#flow-pop [data-panel="resources"]').click();
  await page.waitForFunction(() => document.querySelector('#modal-body .trades'));
  await page.locator('#modal-body [data-action="trade-exports"]').click();
  await page.waitForFunction(() => __AGER__.snapshot().settlement.exports === false);
  w = await page.evaluate(() => __AGER__.snapshot());
  assert.deepEqual(w.journal.at(-1).command, { type: 'settlement.exports', enabled: false });
  assert.equal(validateWorld(w), true);
  assert.deepEqual(errors, []);
  console.log('Towns & trades browser PASS: opt-in campaign, kiln built from the trades group, house comfort card, comfort lens, trades register and export command.');
} finally { await browser.close(); }
