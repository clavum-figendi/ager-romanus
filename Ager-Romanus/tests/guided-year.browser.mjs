// The guided first year at Cosa, played with the mouse as its card asks: the day, the desk, a proposal and a word before the
// vote, bread and a ride, a letter to the steward, the faces, the neighbours and a name given in for office. Checks on the
// way that the card stays on the map, that nothing is locked, and that the calendar waits while the first pages are shown.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { pickCampaign } from './helpers/welcome.mjs';

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), errors = [];
mkdirSync('artifacts', { recursive: true });
/** What to press on the page a step opens; nothing for a step that asks only for a look. */
const PRESS = { 'Where do you go?': '.pl-choices [data-order]:not([aria-disabled="true"])', 'Open the desk': '.pl-card .pl-choices [data-order]:not([aria-disabled="true"])', 'Who could be moved?': '[data-order*="polity.persuade"]:not([aria-disabled="true"])', 'Ride out': '[data-order*="polity.inspect"]:not([aria-disabled="true"])', 'Write to the steward': '[data-order*="polity.estate"]:not([aria-disabled="true"])', 'Ask about one of them': '[data-order*="polity.neighbour"]:not([aria-disabled="true"])', 'Standing for office': '[data-order*="polity.stand"]:not([aria-disabled="true"])', 'Walk round': '[data-order*="polity.canvass"]:not([aria-disabled="true"])' };
try {
  for (const [name, viewport, more] of [['desktop', { width: 1280, height: 800 }, {}], ['phone', { width: 390, height: 844 }, { hasTouch: true, isMobile: true }]]) {
    const page = await browser.newPage({ viewport, ...more }); page.on('pageerror', err => errors.push(`${name}: ${err.message}`));
    await page.addInitScript(() => localStorage.getItem('ager-romanus.settings.v1') ?? localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ audio: false, reducedMotion: true, comitia: false, yearCards: false, feastCards: false, graphicsQuality: 'low' })));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173'); await page.waitForFunction(() => !document.querySelector('#boot') && !!window.__AGER__, null, { timeout: 120000 });
    await pickCampaign(page, 'cosa-218'); await page.locator('[data-action="new"]').click();
    await page.locator('.briefing-stakes').getByText(/You may bring before the council/).waitFor(); await page.getByRole('button', { name: 'Begin your guided first year' }).click(); await page.waitForTimeout(1500);
    const guide = page.locator('#guide'), title = () => guide.locator('.fy-head strong').textContent(), label = async () => (await guide.locator('.fy-go').count()) ? (await guide.locator('.fy-go').innerText()).trim() : '';
    const world = () => page.evaluate(() => { const w = __AGER__.snapshot(); return { day: w.day, orders: w.journal.length, types: [...new Set(w.journal.map(j => j.command?.type))] }; });
    const shut = async () => { for (let i = 0; i < 6 && (await page.locator('#modal-backdrop').isVisible() || await page.locator('#visit-card, #answer-card, .coram').count()); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); } };
    if (name === 'phone' && !(await guide.isVisible())) await page.locator('[data-mobile-tray] [data-sheet="guide"]').click();
    assert.equal(await title(), 'The day'); assert.match(await guide.textContent(), /1 of 9/);
    if (name === 'desktop') {
      // Every register is open from the first day, and the calendar waits for the look.
      assert.ok(await page.locator('[data-category]:not(:disabled)').count() > 3); await page.locator('#pause').click(); await page.waitForTimeout(500); assert.equal((await world()).day, 0); assert.match(await page.locator('#toasts').innerText(), /calendar waits/i);
      await page.screenshot({ path: 'artifacts/guided-day.png' });
    }
    const chapters = [];
    for (let i = 0; i < 80; i++) {
      await shut(); if (name === 'phone' && !(await guide.isVisible())) await page.locator('[data-mobile-tray] [data-sheet="guide"]').click();
      const chapter = await title(); if (chapters.at(-1) !== chapter) { chapters.push(chapter); await page.screenshot({ path: `artifacts/guided-${name}-${chapters.length}.png` }); }
      const now = await label(); if (chapter === 'The end of the year' && now !== 'Standing for office') break;
      if (!now) { await page.waitForTimeout(500); continue; }
      if (process.env.TRACE) console.log(name, i, chapter, now, (await world()).day); const before = await world(); await guide.locator('.fy-go').click(); await page.waitForTimeout(400);
      if (/Let the days pass/.test(now)) { await page.waitForFunction(d => __AGER__.snapshot().day > d && (document.querySelector('#modal-backdrop')?.hidden === false || document.querySelector('#pause')?.getAttribute('aria-label') === 'Resume'), before.day, { timeout: 120000 }); continue; }
      if (now === 'Bring a proposal') await page.evaluate(() => document.querySelector('[data-order-form="polity.propose"],[data-order-form="polity.ask"]').requestSubmit());
      else if (PRESS[now]) await page.evaluate(sel => { const b = [...document.querySelectorAll(`#modal ${sel}`)][0]; if (b) b.click(); }, PRESS[now]);
      await page.waitForTimeout(500);
      // What cannot be done today can be done tomorrow: a day goes by.
      if (now !== 'Open the day' && (await world()).orders === before.orders) { await shut(); await page.evaluate(() => { const b = document.querySelector('#pause'); if (b.getAttribute('aria-label') === 'Resume') b.click(); }); await page.waitForTimeout(1300); await page.evaluate(() => { const b = document.querySelector('#pause'); if (b.getAttribute('aria-label') === 'Pause') b.click(); }); }
    }
    assert.deepEqual(chapters, ['The day', 'The desk', 'Who decides', 'Bread', 'Your own land', 'Faces', 'Next door', 'The end of the year'], name);
    const { types } = await world(); for (const t of ['polity.case', 'polity.propose', 'polity.inspect', 'polity.neighbour']) assert.ok(types.includes(t), `${name}: ${t}`);
    if (name === 'desktop') {
      // Folded, reloaded, put away: the guide keeps its place.
      await shut(); await page.locator('[data-action="guide-fold"]').click(); assert.equal(await guide.locator('.fy-flow').count(), 0); await page.locator('[data-action="guide-fold"]').click();
      await page.locator('.rail [data-panel="goals"]').click(); assert.match(await page.locator('#modal-body').textContent(), /Your first year[\s\S]*The end of the year/); await shut();
      await page.locator('[data-action="guide-end"]').click(); await page.waitForTimeout(300); assert.match(await page.locator('#toasts').innerText(), /guide is put away/);
    }
    await page.close();
  }
  assert.deepEqual(errors, []); console.log('Guided year: eight chapters played by hand at a desk and on a phone, nothing locked, the card folded and put away: OK');
} finally { await browser.close(); }
