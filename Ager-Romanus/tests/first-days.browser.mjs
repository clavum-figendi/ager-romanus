// The first days at Cosa, played by somebody who presses only what is lit: with every step explained at a desk, with few words on a phone. Before them comes the
// question how much is to be explained, after them the way on. The other way in leads straight to the town that was chosen: there nobody stands at the door on the
// first morning, and nothing is lit.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { STATIONS } from '../src/first-days.js';
import { pickCampaign } from './helpers/welcome.mjs';

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), errors = [], url = process.env.GAME_URL || 'http://127.0.0.1:4173', only = process.env.ONLY;
mkdirSync('artifacts', { recursive: true });
const stored = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k) ?? '{}'), `ager-romanus.${key}.v1`);
async function open(name, viewport, more = {}, settings = {}) {
  const page = await browser.newPage({ viewport, ...more }); page.on('pageerror', err => errors.push(`${name}: ${err.message}`));
  await page.addInitScript(s => localStorage.getItem('ager-romanus.settings.v1') ?? localStorage.setItem('ager-romanus.settings.v1', JSON.stringify(s)), { audio: false, reducedMotion: true, graphicsQuality: 'low', ...settings });
  await page.goto(url); await page.waitForFunction(() => !document.querySelector('#boot') && !!window.__AGER__, null, { timeout: 120000 }); return page;
}
/** What the card says and where the light lies: null while nothing is shown. */
const glance = page => page.evaluate(() => {
  const s = document.querySelector('.spot'); if (!s?.matches(':popover-open')) return null; const ring = s.querySelector('.spot-ring'), box = ring.hidden ? null : ring.getBoundingClientRect();
  return { title: s.querySelector('header b')?.textContent ?? '', why: s.querySelector('p:not(.spot-press)')?.textContent ?? '', press: s.querySelector('.spot-press')?.textContent ?? '', read: !!s.querySelector('[data-spot=seen]'), ring: box && { x: box.left, y: box.top, w: box.width, h: box.height } };
});
/** Presses what is lit until the last page of the story. Gives the titles in the order in which they came. */
async function play(page, name) {
  const titles = [], pressed = []; let before = '', still = 0;
  while (!await page.locator('dialog.levels.ending').count()) {
    const now = await glance(page), same = JSON.stringify([now, await page.evaluate(() => __AGER__.snapshot()?.day)]); still = same === before ? still + 1 : 0; before = same;
    if (process.env.TRACE && !still) console.log(name, same); assert.ok(still < 120, `${name}: stuck at ${same}; pressed: ${pressed.slice(-4).join(' · ')}`);
    if (now?.title && titles.at(-1) !== now.title) { titles.push(now.title); await page.screenshot({ path: `artifacts/first-days-${name}-${titles.length}.png` }); }
    // One press for each thing said. If nothing comes of it within some seconds, he presses again.
    if (now && still % 24 === 1) {
      if (now.read) { pressed.push('Go on'); await page.locator('[data-spot=seen]').click(); }
      else if (now.press && now.ring) {
        pressed.push(now.press); const list = page.locator('#hub-pick select');
        if (/^Choose “/.test(now.press) && await list.isVisible()) await list.selectOption(await list.locator('option').evaluateAll((all, page) => all.find(o => o.textContent.startsWith(page)).value, now.press.match(/“(.+?)”/)[1]));
        else { const { x, y, w, h } = now.ring, at = [x + w / 2, y + Math.min(h / 2, 40)]; await (name === 'phone' ? page.touchscreen.tap(...at) : page.mouse.click(...at)); }
      }
    }
    await page.waitForTimeout(250);
  }
  return titles;
}
try {
  for (const [name, viewport, more, level] of [['desktop', { width: 1280, height: 800 }, {}, 'full'], ['phone', { width: 390, height: 844 }, { hasTouch: true, isMobile: true }, 'short']]) {
    if (only && only !== name) continue; const page = await open(name, viewport, more);
    await page.locator('#lesson-ladder summary').first().click(); await page.locator('#lesson-ladder [data-action="first-days"]').click(); const ask = page.locator('dialog.levels'); await ask.waitFor();
    assert.equal(await ask.locator('.lv-card').count(), 3); assert.ok(await ask.locator('.lv-card').evaluateAll(cards => cards.every(c => c.getBoundingClientRect().height >= 44)));
    await ask.locator(`[data-level="${level}"]`).click(); await page.waitForFunction(() => document.querySelector('#welcome').hidden && document.querySelector('.spot')?.matches(':popover-open'), null, { timeout: 120000 });
    if (name === 'desktop') {
      // Only what the story needs is open. Whoever puts the card away is told no more than the aim, and may have it back.
      assert.ok(await page.locator('.rail .not-yet').count() > 0); await page.locator('[data-spot=hide]').click(); await page.waitForFunction(wish => document.querySelector('.spot-card').textContent.includes(wish), STATIONS[0].wish);
      assert.equal((await glance(page)).ring, null); assert.equal((await stored(page, 'settings')).hints, 'goal'); await page.locator('[data-spot=show]').click(); await page.waitForFunction(() => !document.querySelector('.spot-ring').hidden);
    }
    assert.deepEqual(await play(page, name), STATIONS.map(s => s.title), name); assert.equal((await stored(page, 'settings')).hints, level);
    const end = page.locator('dialog.levels.ending'); await page.screenshot({ path: `artifacts/first-days-${name}-end.png` }); assert.ok(await end.locator('.lv-left li').count() > 0, 'what is left behind');
    const { learnt } = await stored(page, 'progress'); for (const id of ['door', 'decide', 'works', 'beyond']) assert.ok(learnt.includes(id), `${name}: ${id} is known`);
    await end.locator('[data-level="stay"]').click(); await end.waitFor({ state: 'detached' }); assert.equal(await page.locator('.not-yet').count(), 0, 'the whole page is open'); assert.equal(await glance(page), null, 'nothing is lit any more');
    const { types, paused } = await page.evaluate(() => ({ types: [...new Set(__AGER__.snapshot().journal.map(j => j.command?.type))], paused: __AGER__.clock().paused })); assert.ok(paused); for (const t of ['polity.case', 'polity.propose', 'polity.persuade']) assert.ok(types.includes(t), `${name}: ${t} among ${types}`);
    await page.close();
  }
  if (!only || only === 'newcomer') {
    const page = await open('newcomer', { width: 1280, height: 800 }); await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false })); await page.reload(); await page.waitForFunction(() => !document.querySelector('#boot') && !!window.__AGER__, null, { timeout: 120000 });
    await pickCampaign(page, 'aquileia-181'); await page.locator('[data-action="new"]').click(); const ask = page.locator('dialog.levels'); await ask.waitFor(); assert.match(await ask.locator('[data-level="none"]').innerText(), /^Go to Aquileia at once$/);
    await ask.locator('[data-level="none"]').click(); await page.locator('dialog.campaign-briefing .cta').click(); await page.waitForFunction(() => document.querySelector('#welcome').hidden, null, { timeout: 60000 }); await page.waitForTimeout(1500);
    assert.equal((await stored(page, 'settings')).hints, 'short'); assert.deepEqual(await page.evaluate(() => [__AGER__.snapshot().day, __AGER__.snapshot().desk.cases.length]), [0, 0], 'nobody at the door'); assert.equal(await glance(page), null, 'nothing is lit'); await page.close();
  }
  assert.deepEqual(errors, []); console.log('The first days: played by the light alone at a desk and on a phone, and passed by: OK');
} finally { await browser.close(); }
