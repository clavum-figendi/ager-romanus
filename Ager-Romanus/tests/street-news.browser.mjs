import {openOffline} from './helpers/offline.mjs';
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
  await pickCampaign(page, 'colony'); await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  const snap = () => page.evaluate(() => __AGER__.snapshot());
  const start = await snap(), W = start.map.width, target = start.map.tiles.filter(t => !t.building && !t.road && t.owner === 'public' && t.terrain === 'grass' && [1, -1, W, -W].some(o => start.map.tiles[t.id + o]?.road)).sort((a, b) => Math.hypot(a.x - W / 2, a.y - W / 2) - Math.hypot(b.x - W / 2, b.y - W / 2))[0].id;
  const click = async id => {
    await page.evaluate(id => {
      const t = __AGER__.snapshot().map.tiles[id];
      __AGER__.focus(t.x+.5,t.y+.5);
    },id);
    await page.waitForTimeout(300);
    const p = await page.evaluate(i => __AGER__.screenForTile(i), id); await page.mouse.click(p.x, p.y); };
  const pick = async tool => { for (const c of await page.locator('[data-category]').all()) { await c.click(); const b = page.locator(`#build-tray [data-tool="${tool}"]`); if (await b.count()) { await b.click(); return; } } throw new Error(`no ${tool}`); };
  await page.locator('#office-chip').click();
  await page.locator('.race').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.promise').click();
  await page.locator('[data-pledge="2"]').click();
  assert.match(await page.locator('.pledges').innerText(), /Feed the port/);
  await page.keyboard.press('Escape');
  await pick('well'); await click(target); await page.keyboard.press('Escape');
  assert.equal((await snap()).map.tiles[target].building?.type,'well');
  await page.locator('#town-signals [data-tile="' + target + '"]').first().waitFor();
  await page.locator('#dispatch').click();
  await page.locator('.news-row[data-tile="' + target + '"]').first().click();
  assert.equal(await page.locator('#inspector').getAttribute('data-tile'), String(target));
  await page.locator('[data-speed="5"]').click();
  await page.waitForFunction(id => __AGER__.snapshot().map.tiles[id].building?.progress === 100, target, {timeout:60000});
  await page.locator('#pause').click();
  await page.locator('#dispatch').click();
  await page.locator('.news-row[data-tile="' + target + '"]', { hasText:'completed' }).waitFor();
  await page.keyboard.press('Escape');
  await page.locator('[data-flow="treasury"]').click();
  await page.locator('#flow-pop .projection').waitFor();
  assert.deepEqual(errors, []);
  console.log('PASS: electoral overview, promise, mapped works, completion report and resource forecast.');
} finally { await browser.close(); }
