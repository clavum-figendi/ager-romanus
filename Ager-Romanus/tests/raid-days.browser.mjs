// Cosa in 218 with seed 240, played in the built page from the first day past its first raid: saved a week before the
// Carthaginians land, the page loaded again, and played on. Then a campaign that 4.3.0 saved on such a day, and
// a fault put into the drawing on purpose: the player is told, and time goes on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';
import { pickCampaign } from './helpers/welcome.mjs';

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), context = await browser.newContext({ viewport: { width: 1366, height: 800 } }), page = await context.newPage(), faults = [];
page.on('pageerror', e => faults.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) faults.push(m.text()); });
await page.addInitScript(() => localStorage.getItem('ager-romanus.settings.v1') || localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, graphicsQuality: 'low', reducedMotion: true })));
const address = new URL('../dist/Ager Romanus.html', import.meta.url).href, day = () => page.evaluate(() => __AGER__.snapshot().day);
const load = async () => { await openOffline(page, address); await page.waitForSelector('#welcome:not([hidden])', { timeout: 120000 }); await page.waitForTimeout(2500); };
/** Lets time run until a day has come, closing whatever opens and leaving every fight to the captains, as somebody in a hurry would. */
async function until(goal) {
  const alarms = new Set(), end = Date.now() + 240000;
  for (;;) {
    const now = await page.evaluate(goal => {
      const at = __AGER__.snapshot().day, q = s => document.querySelector(s), shown = e => e && !e.closest('[hidden]') && e.offsetParent !== null, war = q('#war-alert');
      if (at < goal) {
        const captains = q('.battle [data-do="captains"]'), done = q('.battle [data-do="close"], .battle [data-do="done"]');
        if (captains) captains.click(); else if (done) done.click(); else if (!q('#modal-backdrop').hidden) q('[data-action="close"]').click(); else { q('[data-speed="5"]')?.click(); if (/Paused/.test(q('#time-status').textContent)) q('#pause').click(); }
      } else if (!/Paused/.test(q('#time-status').textContent)) q('#pause').click();
      return { at, alarm: shown(war) ? war.textContent.trim() : '', note: !!q('#fault-note') };
    }, goal);
    assert.ok(!now.note, `nothing failed to be drawn by day ${now.at}`); if (now.alarm) alarms.add(now.alarm); if (now.at >= goal) return alarms;
    assert.ok(Date.now() < end, `the clock stood still on day ${now.at}`); await page.waitForTimeout(120);
  }
}
try {
  await load(); await pickCampaign(page, 'cosa-218'); await page.evaluate(() => document.querySelector('[data-action="new"]').click()); await page.waitForSelector('dialog.campaign-briefing', { timeout: 120000 });
  await page.evaluate(() => document.querySelector('dialog.campaign-briefing .cta').click()); await page.waitForTimeout(1500);
  const alarms = await until(113); assert.ok([...alarms].some(a => /Enemy ships offshore · \d+ d/.test(a)), [...alarms].join('; ')); const saved = await day(); assert.ok(saved < 120, `saved on day ${saved}`);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.action = 'save'; document.body.append(b); b.click(); b.remove(); }); await page.waitForTimeout(4000);
  await load(); await page.evaluate(() => document.querySelector('[data-action="continue"]').click()); await page.waitForTimeout(3000);
  assert.equal(await day(), saved, 'the same day after loading again'); assert.ok(await page.evaluate(() => document.querySelector('#welcome').hidden && document.querySelector('#scenario-name').textContent.includes('Cosa') && Number(document.querySelector('#treasury').textContent.replace(/\D/g, '')) > 0));
  assert.match(await page.locator('#war-alert').textContent(), /Enemy ships offshore/); await until(130);
  // What 4.3.0 saved on the day it froze.
  await page.setInputFiles('#import-file', { name: 'frozen.rsave', mimeType: 'application/json', buffer: gunzipSync(readFileSync(new URL('./fixtures/cosa-197-day-113-v4.3.0.rsave.gz', import.meta.url))) });
  await page.waitForFunction(() => __AGER__.snapshot().day === 113, null, { timeout: 60000 }); assert.match(await page.locator('#war-alert').textContent(), /Pirates offshore · 7 d/); await until(116); assert.deepEqual(faults, []);
  // A fault in the drawing: told once, with a way to take the campaign along, and the days go on.
  await page.evaluate(() => { document.querySelector('#treasury').remove(); }); const before = await day();
  await page.evaluate(() => document.querySelector('[data-speed="5"]').click());
  await page.waitForFunction(d => __AGER__.snapshot().day > d, before, { timeout: 60000 }); assert.equal(await page.locator('#fault-note').count(), 1); assert.match(await page.locator('#fault-note').textContent(), /The town goes on.*Download the campaign/s);
  await page.evaluate(() => document.querySelector('[data-action="fault-close"]').click()); assert.equal(await page.locator('#fault-note').count(), 0);
  console.log('Raid days PASS');
} finally { await browser.close(); }
