// The town drawn without WebGL: whoever waits stands over his place there too, moves with the map, and is heard before a
// painting of the place.
import assert from 'node:assert/strict'; import { chromium } from 'playwright'; import { firstCaller } from './helpers/welcome.mjs';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ audio: false, guide: false, reducedMotion: true, graphicsQuality: 'canvas' })));
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173'); await page.waitForFunction(() => !!window.__AGER__);
  await page.evaluate(() => { const s = document.querySelector('#scenario'); s.value = 'cosa-218'; s.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('[data-action="new"]').click(); });
  await page.waitForFunction(() => document.querySelector('#welcome').hidden && __AGER__.snapshot()); await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => __AGER__.graphics().mode), 'canvas');
  // It opens on the forum. From the whole of the town's land the same button goes back there.
  const forumAt = () => page.evaluate(() => { const f = __AGER__.snapshot().map.tiles.find(t => t.building?.type === 'forum'), p = __AGER__.screenForTile(f.id); return Math.hypot(p.x - innerWidth / 2, p.y - innerHeight / 2); }); assert.ok(await forumAt() < 40, 'the forum is in the middle at first');
  await page.locator('[data-action="home"]').first().click(); assert.ok(await forumAt() > 40); await page.locator('[data-action="civic"]').first().click(); assert.ok(await forumAt() < 40, 'and again at a press'); await page.locator('[data-action="home"]').first().click(); await page.waitForTimeout(400); // names and faces follow with the next picture
  await firstCaller(page); const face = page.locator('#matter-marks [data-matter]:not([hidden])').first(); await face.waitFor();
  // Which places are named goes by the room there is on the map: one that is named before and after is followed.
  const middles = () => page.evaluate(() => { const middle = el => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }; return [middle(document.querySelector('#matter-marks [data-matter]:not([hidden])')), Object.fromEntries([...document.querySelectorAll('#city-landmarks [data-landmark]:not([hidden])')].map(el => [el.dataset.landmark, middle(el)]))]; });
  await page.waitForFunction(() => { const r = document.querySelector('#matter-marks [data-matter]:not([hidden])').getBoundingClientRect(); return r.x > 60 && r.y > 60; }); const [a, named] = await middles();
  await page.mouse.move(860, 600); await page.mouse.down(); await page.mouse.move(800, 570, { steps: 4 }); await page.mouse.move(760, 550, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(400); const [b, still] = await middles(), place = Object.keys(still).find(id => named[id]); assert.ok(place, 'one place keeps its name'); const from = named[place], to = still[place];
  assert.ok(Math.hypot(to[0] - from[0], to[1] - from[1]) > 60, 'the map was dragged'); assert.ok(Math.hypot(b[0] - a[0] - to[0] + from[0], b[1] - a[1] - to[1] + from[1]) < 3, 'his mark went along with the map');
  const rest = await face.locator('.face').boundingBox(); await face.locator('.face').hover(); await page.waitForTimeout(350); const pointed = await face.locator('.face').boundingBox(); assert.ok(Math.abs(pointed.x + pointed.width / 2 - rest.x - rest.width / 2) < 2, 'he keeps his place under the pointer');
  await page.locator('[data-view-level="world"]').first().click(); await page.locator('#atlas').waitFor(); assert.equal(await page.locator('.matter:visible').count(), 0, 'no face of the town over the map of the region'); await page.locator('[data-view-level="city"]').first().click(); await face.waitFor();
  await face.evaluate(e => e.click()); await page.waitForFunction(() => ['tell', 'choose'].includes(window.__AGER_CORAM__?.stage)); while (await page.evaluate(() => __AGER_CORAM__.stage === 'tell')) { await page.locator('.coram [data-on]').first().click(); await page.waitForTimeout(60); } const plain = page.locator('.coram.plain'); assert.match(await plain.evaluate(e => getComputedStyle(e).backgroundImage), /^url\("data:image/, 'a painting of the place');
  await page.keyboard.press('Escape'); await page.waitForFunction(() => !window.__AGER_CORAM__); await plain.waitFor({ state: 'detached' }); assert.deepEqual(errors, []); console.log('PASS drawn-town');
} finally { await browser.close(); }
