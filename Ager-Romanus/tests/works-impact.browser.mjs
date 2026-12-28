import {townDrawn} from './browser-fixture-navigation.mjs';
import {openOffline} from './helpers/offline.mjs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { createWorld, saveWorld, validateCommand } from '../src/sim.js';
import { DEFAULT_CONTENT } from '../src/content.js';
import { settlementContent } from '../src/settlement.js';
import { selectOverlay } from './browser-fixture-navigation.mjs';

const base = pathToFileURL(resolve('dist/Ager Romanus.html')).href;
const shots = process.env.AR_SHOTS || 'artifacts/works-impact';
mkdirSync(shots,{recursive:true});
const fixture = createWorld(73, { rules: 'living', contractRevision: 'contracts-v1', settlementRevision: 'settlement-v6', content: settlementContent(DEFAULT_CONTENT, 6) });
const validIds = fixture.map.tiles.filter(t => validateCommand(fixture, { type: 'build', building: 'well', tile: t.id }).ok).map(t => t.id);
let browser;
before(async () => { browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] }); });
after(async () => { await browser?.close(); });

async function chooseWell(page) {
  const sheet = page.locator('[data-mobile-tray] [data-sheet="build"]');
  if (await sheet.isVisible() && await sheet.getAttribute('aria-expanded') !== 'true') await sheet.tap();
  if (await page.locator('[data-category="water"]').getAttribute('aria-expanded') !== 'true') await page.locator('[data-category="water"]').tap();
  await page.locator('#build-tray [data-tool="well"]').tap();
}
async function openLot(page) {
  return page.evaluate(ids => {
    const w = __AGER__.snapshot();
    return ids.map(id => ({ id, p: __AGER__.screenForTile(id) }))
      .find(({ id, p }) => !w.map.tiles[id].building && p && p.x > 40 && p.x < innerWidth - 40 && p.y > 190 && p.y < innerHeight - 190 && document.elementFromPoint(p.x, p.y)?.id === 'world');
  }, validIds);
}

for (const [width, height, graphicsQuality] of [[390, 844, 'canvas'], [1440, 900, 'auto']]) {
  test(`${width}px ${graphicsQuality}: real touch previews, cancel is free, confirm is one-shot and mouse remains direct`, async t => {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, offline: true });

    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(settings => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify(settings)), { graphicsQuality, audio: false, guide: false, reducedMotion: true });
    t.after(async()=>{await page.screenshot({path:`${shots}/${width}-end.png`}).catch(()=>{});await context.close();});
    await openOffline(page,base);
    page.setDefaultTimeout(15000);
    await page.waitForFunction(()=>window.__AGER__?.snapshot()?.day===0,null,{timeout:45000});
    await page.locator('#import-file').setInputFiles({ name: 'works-preview.rsave', mimeType: 'application/json', buffer: Buffer.from(saveWorld(fixture)) });
    await page.locator('body.playing').waitFor({state:'attached',timeout:45000});
    const mode=await page.evaluate(()=>__AGER__.graphics()?.mode);
    console.log('Renderer',width,mode);
    assert.equal(mode,graphicsQuality==='canvas'?'canvas':'webgl');
    assert.equal(await page.evaluate(()=>__AGER__.snapshot().options.settlementRevision),'settlement-v6');
    if (graphicsQuality !== 'canvas') await townDrawn(page);
    await chooseWell(page);
    const lot = await openLot(page); assert.ok(lot, 'fixture has an unobstructed real map parcel');
    const before = await page.evaluate(() => ({ hash: __AGER__.hash(), w: __AGER__.snapshot() }));
    await page.touchscreen.tap(lot.p.x, lot.p.y);
    await page.locator('.works-confirm').waitFor();
    await page.screenshot({path:`${shots}/${width}-placement.png`});
    assert.equal(await page.evaluate(() => __AGER__.hash()), before.hash, 'first tap is read-only');
    assert.equal(await page.getByRole('button', { name: 'Confirm', exact: true }).isEnabled(), true);
    assert.match(await page.locator('#placement').textContent(), /homes newly reached.*already served/s);
    assert.match(await page.locator('#placement').textContent(), /not a health or growth forecast/);
    const confirm = await page.getByRole('button', { name: 'Confirm', exact: true }).boundingBox();
    assert.ok(confirm.width >= 44 && confirm.height >= 44, 'explicit confirm is touch-sized');
    const hit = await page.evaluate(({ x, y, width, height }) => document.elementFromPoint(x + width / 2, y + height / 2)?.closest('[data-action]')?.dataset.action, confirm);
    assert.equal(hit, 'confirm-work', 'no HUD, inspector or catalogue covers confirmation');
    await page.getByRole('button', { name: 'Cancel placement' }).tap();
    assert.equal(await page.evaluate(() => __AGER__.hash()), before.hash, 'cancel spends nothing');
    await chooseWell(page);
    await page.touchscreen.tap(lot.p.x, lot.p.y);
    await page.locator('.works-confirm').waitFor();
    const ready = await page.getByRole('button', { name: 'Confirm', exact: true }).boundingBox();
    await page.touchscreen.tap(ready.x + ready.width / 2, ready.y + ready.height / 2);
    await page.touchscreen.tap(ready.x + ready.width / 2, ready.y + ready.height / 2);
    const built = await page.evaluate(() => __AGER__.snapshot());
    assert.equal(built.map.tiles[lot.id].building?.type, 'well');
    assert.equal(built.map.tiles.filter(t => t.building?.type === 'well').length, before.w.map.tiles.filter(t => t.building?.type === 'well').length + 1, 'double tap cannot build twice');
    assert.equal(built.treasury, before.w.treasury - before.w.content.buildings.well.cost);
    const accessible = selector => page.locator(selector).evaluate(el=>{
      const r=el.getBoundingClientRect();return r.height>=44&&r.width>=44&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&[.25,.7].every(y=>el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height*y)));
    });
    assert.ok(await accessible('#road-undo'), 'undo remains within the viewport after confirming work');
    await chooseWell(page);
    const next = await openLot(page); assert.ok(next);
    await page.mouse.click(next.p.x, next.p.y);
    assert.equal(await page.evaluate(id => __AGER__.snapshot().map.tiles[id].building?.type, next.id), 'well', 'normal mouse click remains direct on hybrid devices');
    assert.ok(await accessible('.works-cancel'),'inspector never hides cancel on hybrid devices');
    await page.getByRole('button', { name: 'Cancel placement' }).click();
    await selectOverlay(page, 'risk');
    await chooseWell(page);
    const overlayLot = await openLot(page); assert.ok(overlayLot);
    await page.touchscreen.tap(overlayLot.p.x, overlayLot.p.y);
    assert.match(await page.locator('#placement').textContent(), /Active map overlay: reach colors are hidden/);
    assert.equal(await page.locator('#overlay').inputValue(), 'risk');
    assert.equal(await page.locator('#lens-list').isVisible(), false, 'choosing a work closes the lens palette without clearing the overlay');
    assert.ok(await accessible('.works-cancel') && await accessible('.works-confirm'), 'both actions remain accessible with a lens selected');
    await page.screenshot({ path: `${shots}/${width}-${graphicsQuality}.png` });
    assert.deepEqual(errors, []);
  });
}