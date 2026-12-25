import { ungoverned } from './helpers/free-page.mjs';
import {openOffline} from './helpers/offline.mjs';
// Explained numbers, undo and cancellation in the packaged game: the treasury popover itemises
// a new work, Ctrl+Z takes a placement back while the day is unchanged, the inspector cancels an
// unfinished project for its unspent share, and honours sit in the Goals panel.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { pickCampaign } from './helpers/welcome.mjs';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.getItem('flows')) { sessionStorage.setItem('flows', '1'); localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, graphicsQuality: 'canvas' })); } });
  await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
  await pickCampaign(page, 'colony'); await ungoverned(page);await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  const snap = () => page.evaluate(() => __AGER__.snapshot());
  const start = await snap(), W = start.map.width, target = start.map.tiles.filter(t => !t.building && !t.road && t.owner === 'public' && t.terrain === 'grass' && [1, -1, W, -W].some(o => start.map.tiles[t.id + o]?.road)).sort((a, b) => Math.hypot(a.x - W / 2, a.y - W / 2) - Math.hypot(b.x - W / 2, b.y - W / 2))[0].id;
  // The parcel is brought to the middle of the view first: the opening camera no longer shows every central lot.
  const click = async id => { const p = await page.evaluate(i => { const t = __AGER__.snapshot().map.tiles[i]; __AGER__.focus(t.x + .5, t.y + .5); return __AGER__.screenForTile(i); }, id); await page.waitForTimeout(250); const q = await page.evaluate(i => __AGER__.screenForTile(i), id); await page.mouse.click(q.x, q.y); };
  const pick = async tool => { for (const c of await page.locator('[data-category]').all()) { await c.click(); const b = page.locator(`#build-tray [data-tool="${tool}"]`); if (await b.count()) { await b.click(); return; } } throw new Error(`no ${tool}`); };

  // Build a well, see it itemised, take it back with Ctrl+Z.
  const before = await snap();
  await pick('well'); await click(target); await page.keyboard.press('Escape');
  assert.equal((await snap()).map.tiles[target].building?.type, 'well');
  await page.locator('.stat[data-flow="treasury"]').click();
  await page.locator('#flow-pop .flow-table', { hasText: 'New public works' }).waitFor();
  assert.match(await page.locator('#flow-pop tr.net').textContent(), /Change\s*−\d+/);
  await page.locator('#flow-pop [data-action="close-flow"]').click();
  assert.equal(await page.locator('#road-undo').isVisible(), true);
  await page.keyboard.press('Control+z');
  await page.waitForFunction(id => __AGER__.snapshot().map.tiles[id].building === null, target);
  assert.equal((await snap()).treasury, before.treasury, 'undo restores the treasury');

  // Order a care house, let builders start, then cancel it from the inspector.
  await pick('clinic'); await click(target); await page.keyboard.press('Escape');
  await page.locator('[data-speed="1"]').click(); if ((await page.locator('#pause').getAttribute('aria-label')) === 'Resume') await page.locator('#pause').click();
  await page.waitForFunction(id => __AGER__.snapshot().map.tiles[id].building?.progress > 0, target, { timeout: 60000 });
  await page.locator('#pause').click();
  const mid = await snap(), progress = mid.map.tiles[target].building.progress;
  await click(target);
  const cancel = page.locator('#inspector [data-action="cancel-project"]');
  await cancel.waitFor();
  await cancel.click();
  const after = await snap(), cost = after.content.buildings.clinic.cost;
  assert.equal(after.map.tiles[target].building, null);
  assert.ok(after.treasury - mid.treasury >= Math.floor(cost * (100 - progress - 5) / 100), 'the unspent share returns');

  // Honours and deeds live in the Goals panel.
  await page.locator('.rail [data-panel="goals"]').click();
  await page.locator('#modal-body h3.goals-honours').waitFor();
  assert.equal(await page.locator('.rail [data-panel="honours"]').count(), 0);
  assert.deepEqual(errors, []);
  console.log('Explained numbers, Ctrl+Z, project cancellation and goals with honours: OK');
} finally { await browser.close(); }
