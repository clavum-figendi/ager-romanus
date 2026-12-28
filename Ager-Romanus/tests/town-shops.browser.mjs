// Shops of the townspeople in the running game: the page of works and trades, the card on the map, and one of your own people set up in a trade.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, saveWorld } from '../src/sim.js';
import { chances } from '../src/polity/shops.js';
import { keepers } from '../src/polity/estate.js';

const shots = process.env.AGER_SHOTS, w = startCampaign('corinth-44', { seed: 240 }); while (w.day < 300) advance(w, 30);
const { shops } = w.constitution, open = shops.find(s => w.map.tiles[s.tile].building.progress === 100), wish = chances(w)[0], man = keepers(w)[0]; assert.ok(open && wish && man, 'the town has a shop, a gap and somebody for it');
const browser = await chromium.launch();
try {
  for (const [name, viewport] of [['desk', { width: 1366, height: 768 }], ['phone', { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport }), faults = []; page.setDefaultTimeout(120000); page.on('pageerror', e => faults.push(e.message));
    await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, coram: false, graphicsQuality: 'canvas', reducedMotion: true })));
    const shot = async what => { if (shots) await page.screenshot({ path: `${shots}/${name}-${what}.png` }); };
    await page.goto('http://127.0.0.1:4173'); await page.locator('#import-file').setInputFiles({ name: 'corinth.rsave', mimeType: 'application/json', buffer: Buffer.from(saveWorld(w)) }); await page.waitForFunction(() => globalThis.__AGER__?.world?.()?.day === 300 || document.querySelector('#title-screen')?.hidden || document.body.classList.contains('playing') || !!document.querySelector('#hub-tabs'));
    const go = panel => page.evaluate(p => { const b = document.createElement('button'); b.dataset.panel = p; document.body.append(b); b.click(); b.remove(); }, panel);
    await go('resources'); const list = page.locator('section.trades').first(); await list.waitFor(); await list.locator('h3', { hasText: 'Shops of the townspeople' }).waitFor();
    assert.equal(await list.locator('.pl-list').first().locator('> li').count(), shops.length); assert.ok(await list.locator('.pl-list').nth(1).locator('> li').count(), 'what is missing is named with its reason'); await shot('works');
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(wide <= 1, `no page wider than the screen (${wide})`);
    await list.locator(`[data-tile="${open.tile}"]`).first().click(); const card = page.locator('#inspector'); await card.locator('.comfort', { hasText: 'Kept by' }).waitFor(); await shot('card');
    await go('estate'); const block = page.locator('.pl-block', { hasText: 'Shops run by your freed people' }); await block.scrollIntoViewIfNeeded(); await shot('estate');
    const button = block.locator(`[data-order*='"plot:${wish.type}"'][data-order*='"${man.id}"']`); assert.equal(await button.count(), 1); assert.equal(await button.getAttribute('aria-disabled'), null);
    if (name === 'desk') { await button.click(); await page.locator('.pl-block', { hasText: 'Shops run by your freed people' }).locator('.pl-people > li', { hasText: man.name }).waitFor(); await shot('opened'); }
    assert.deepEqual(faults, []); await page.close();
  }
  console.log('Shops of the townspeople PASS');
} finally { await browser.close(); }
