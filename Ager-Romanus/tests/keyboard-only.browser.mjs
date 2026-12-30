// Played without a mouse at Tarraco: find a plot, read what it is, compare two ways to a neighbour, go to a hearing, and
// leave the defence of the post to somebody.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';
import { pickCampaign, waitFor } from './helpers/welcome.mjs';
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), faults = [];
page.on('pageerror', e => faults.push(e.message)); await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, coram: false, graphicsQuality: 'canvas' })));
const press = async (...keys) => { for (const k of keys) { await page.keyboard.press(k); await page.waitForTimeout(60); } }, focused = () => page.evaluate(() => { const a = document.activeElement; return { text: a?.textContent?.trim().slice(0, 80) ?? '', order: a?.dataset?.order ?? '', name: a?.getAttribute('name') ?? '', tag: a?.tagName ?? '', checked: !!a?.checked, charge: a?.closest('.duty')?.id ?? '' }; });
/** Tabs on until the focus rests on something that fits. */
const reach = async (test, limit = 160) => { for (let i = 0; i < limit; i++) { await press('Tab'); const at = await focused(); if (test(at)) return at; } throw new Error('Tab never reaches it'); };
const world = () => page.evaluate(() => { const w = __AGER__.snapshot(); return { mandates: w.desk.mandates.length, types: w.journal.map(j => j.command?.type), way: w.journal.map(j => j.command?.way).filter(Boolean) }; });
try {
  await openOffline(page, new URL('../dist/Ager Romanus.html', import.meta.url).href); await page.waitForFunction(() => !!window.__AGER__ && !document.querySelector('#boot'), null, { timeout: 120000 });
  await pickCampaign(page, 'tarraco-218'); await page.locator('[data-action="new"]').focus(); await press('Enter'); await page.waitForSelector('dialog.campaign-briefing', { timeout: 120000 }); await reach(a => /^Enter /.test(a.text), 20); await press('Enter'); await page.waitForTimeout(800);
  // A plot, chosen with the arrow keys, and what the ground is.
  await press('t', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'Enter'); assert.ok(await page.locator('#inspector').isVisible(), 'the parcel is described'); await press('Escape', 'Escape');
  // Two ways to the same neighbour stand side by side.
  await press('/'); await page.keyboard.type('Neighbours'); await press('Enter'); await page.waitForTimeout(400); assert.match(await page.locator('#modal-title').textContent(), /Neighbours/);
  const ways = await page.locator('#modal-body').textContent(); assert.match(ways, /Emporiae.*road.*Emporiae.*sea/s); await press('Escape');
  // A hearing: C opens the desk, and Go and see is an ordinary button.
  await waitFor(page, null, 120, 'go'); await press('Escape'); await page.waitForTimeout(300); await press('c'); await page.waitForTimeout(400); await reach(a => /"way":"go"/.test(a.order)); await press('Enter'); await page.waitForTimeout(400); assert.ok((await world()).way.includes('go'));
  // The defence is left to somebody: the page of one's people is found by its name, the charge unfolded and given to whoever does it best.
  await press('Escape', 'Escape', '/'); await page.keyboard.type('Your people'); await press('Enter'); await page.waitForTimeout(400); assert.match(await page.locator('#modal-title').textContent(), /Your people/);
  await reach(a => a.tag === 'SUMMARY' && a.charge === 'charge-alarm'); await press('Enter'); const who = await reach(a => a.name === 'to' && a.charge === 'charge-alarm'); assert.ok(who.checked, 'the one who does it best is proposed');
  await reach(a => /Give the charge/.test(a.text)); await press('Enter'); await page.waitForTimeout(400); assert.equal((await world()).mandates, 1); assert.ok((await world()).types.includes('polity.mandate'));
  // One Escape for what is said to it, one for the page.
  await press('Escape', 'Escape'); assert.equal(await page.locator('#modal-backdrop').isVisible(), false); await press('d'); await page.waitForTimeout(300); assert.match(await page.locator('#modal-title').textContent(), /The day/);
  assert.deepEqual(faults, []); console.log('Keyboard only: a plot, two routes, a hearing and a mandate for the defence: OK');
} finally { await browser.close(); }
