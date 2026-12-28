// The course at Cosa played through by somebody who presses only what is lit, and “Go on” when he has read: eleven chapters, at a desk and on a phone. On the
// way: the page opens part by part, the days rest with every new thing to do and run when one lets them, and the card can be
// folded and put away.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { pickCampaign } from './helpers/welcome.mjs';

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), errors = [];
mkdirSync('artifacts', { recursive: true });
const CHAPTERS = ['Somebody at your door', 'Your day', 'Your people', 'Who decides', 'Bread and money', 'Your own land', 'Right and wrong', 'A work by contract', 'Street, country, neighbours', 'The alarm', 'The vote'];
/** What the player sees at a glance: the chapter, what the guide says, the day, and everything he has ordered. */
const glance = page => page.evaluate(() => {
  const w = __AGER__.snapshot(), open = !document.querySelector('#modal-backdrop').hidden, said = open && document.querySelector('#guide-strip p') || document.querySelector('#guide .fy-say p');
  return { chapter: document.querySelector('#guide .fy-head strong')?.textContent ?? '', says: said?.textContent ?? '', day: w.day, orders: w.journal.length, types: [...new Set(w.journal.map(j => j.command?.type))], page: open ? document.querySelector('#modal').dataset.panel : '' };
});
/** Where the light lies: the middle of the first thing in it that can be pressed. */
const lit = page => page.evaluate(() => {
  const ring = document.querySelector('.spot'); if (!ring?.matches(':popover-open')) return null;
  const box = ring.querySelector('b').getBoundingClientRect(), inside = [...document.querySelectorAll('button, summary, [role="button"]')].map(el => ({ el, r: el.getBoundingClientRect() })).filter(({ el, r }) => {
    const x = r.left + r.width / 2, y = r.top + r.height / 2; if (!r.width || x < box.left || x > box.right || y < box.top || y > box.bottom || el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
    const top = document.elementFromPoint(x, y); return !!top && el.contains(top);
  }), pick = inside.find(({ el }) => el.dataset.order || el.type === 'submit') ?? inside[0];
  return pick ? { x: pick.r.left + pick.r.width / 2, y: pick.r.top + pick.r.height / 2, name: (pick.el.innerText.trim() || pick.el.getAttribute('aria-label') || pick.el.dataset.panel || pick.el.dataset.hub || 'a sign').replace(/\s+/g, ' ').slice(0, 60) } : null;
});
try {
  for (const [name, viewport, more] of [['desktop', { width: 1280, height: 800 }, {}], ['phone', { width: 390, height: 844 }, { hasTouch: true, isMobile: true }]]) {
    if (process.env.ONLY && process.env.ONLY !== name) continue;
    const page = await browser.newPage({ viewport, ...more }), shown = selector => page.locator(selector).filter({ visible: true }); page.on('pageerror', err => errors.push(`${name}: ${err.message}`));
    await page.addInitScript(() => localStorage.getItem('ager-romanus.settings.v1') ?? localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ audio: false, reducedMotion: true, comitia: false, yearCards: false, feastCards: false, graphicsQuality: 'low' })));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173'); await page.waitForFunction(() => !document.querySelector('#boot') && !!window.__AGER__, null, { timeout: 120000 });
    await pickCampaign(page, 'cosa-218'); await page.locator('[data-action="new"]').click();
    assert.match(await page.locator('.briefing-stakes').textContent(), /You may bring before the council/); await page.getByRole('button', { name: 'Begin your guided first year' }).click();
    await page.waitForFunction(() => document.querySelector('#guide .fy-head'), null, { timeout: 60000 }); await page.waitForTimeout(1500);
    const press = async ({ x, y }) => { await (name === 'phone' ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)); await page.waitForTimeout(500); };
    if (name === 'desktop') {
      // Only the council's register stands open on the first morning. The days rest, and nothing keeps one from letting them run.
      assert.deepEqual(await page.locator('.rail [data-hub]:not(.not-yet)').evaluateAll(els => els.map(el => el.dataset.hub)), ['council']);
      for (const label of ['Resume', 'Pause']) { assert.equal(await page.locator('#pause').getAttribute('aria-label'), label); await page.locator('#pause').click(); await page.waitForTimeout(100); }
    }
    const chapters = [], pressed = []; let before = null, still = 0;
    for (;;) {
      const now = await glance(page), same = JSON.stringify(now);
      if (now.chapter && chapters.at(-1) !== now.chapter) { chapters.push(now.chapter); await page.screenshot({ path: `artifacts/guided-${name}-${chapters.length}.png` }); }
      if (now.chapter === CHAPTERS.at(-1) && /The town votes in/.test(now.says)) break;
      still = same === before ? still + 1 : 0; before = same; if (still === 5) await page.screenshot({ path: `artifacts/guided-${name}-waiting.png` }); if (process.env.TRACE) console.log(name, now.day, now.page || 'map', '|', now.chapter, '|', now.says, '|', pressed.at(-1)); assert.ok(still < 14, `${name}: stuck at “${now.says}” (${now.chapter}); last pressed: ${pressed.slice(-5).join(' · ')}`);
      if (await page.locator('#inquest[open]').count()) {
        // The missing sack: one looks, pours, says what happened and how much is missing, and rules.
        for (const act of ['read-0', 'pour-8', 'pour-8', 'find-0', 'amount-16']) { const b = page.locator(`[data-inquest="${act}"]:enabled`); if (await b.count()) await b.first().click(); await page.waitForTimeout(150); }
        await page.locator('[data-inquest^="judge-"]:enabled').first().click(); await page.waitForTimeout(300); pressed.push('a ruling'); await page.keyboard.press('Escape'); await page.waitForTimeout(400); continue;
      }
      if (await page.locator('.stage').count()) {
        const end = shown('.stage [data-end]'), answer = shown('.coram-answer:not([aria-disabled="true"])');
        if (await end.count()) await end.first().click(); else if (await answer.count()) { pressed.push(`answered: ${(await answer.first().innerText()).split('\n')[0]}`); await answer.first().click(); } else await page.keyboard.press('Space');
        await page.waitForTimeout(500); continue;
      }
      if (await shown('#answer-card [data-action="answer-close"]').count()) { await shown('#answer-card [data-action="answer-close"]').first().click(); await page.waitForTimeout(300); continue; }
      if (/Time is running/.test(await page.locator('#guide').textContent())) { await page.waitForTimeout(500); still = 0; continue; }
      const read = shown('[data-action="guide-seen"]'); if (await read.count()) { pressed.push('Go on'); await read.first().click(); await page.waitForTimeout(300); continue; }
      const at = await lit(page); if (at) { pressed.push(at.name); await press(at); } else await page.waitForTimeout(400);
    }
    assert.deepEqual(chapters, CHAPTERS, name);
    const { types } = await glance(page); for (const t of ['polity.case', 'polity.inspect', 'polity.mandate', 'polity.ask', 'polity.persuade', 'polity.inquest', 'polity.neighbour']) assert.ok(types.includes(t), `${name}: ${t}`);
    assert.equal(await page.locator('.not-yet').count(), 0, 'by the last chapter the whole page is open');
    if (name === 'desktop') {
      // Folded and put away: the guide keeps its place.
      for (let i = 0; i < 6 && await page.locator('#modal-backdrop').isVisible(); i++) await page.keyboard.press('Escape');
      const guide = page.locator('#guide'); await page.locator('[data-action="guide-fold"]').click(); assert.equal(await guide.locator('.fy-flow').count(), 0); await page.locator('[data-action="guide-fold"]').click();
      await page.locator('.rail [data-panel="goals"]').click(); assert.equal(await page.locator('#modal-body .fy-course li.done').count(), CHAPTERS.length - 1); assert.equal(await page.locator('#modal-body .fy-course li.now').count(), 1); await page.keyboard.press('Escape');
      await page.locator('#guide [data-action="guide-end"]').click(); await page.waitForTimeout(300); assert.match(await page.locator('#toasts').innerText(), /guide is put away/);
    }
    await page.close();
  }
  assert.deepEqual(errors, []); console.log('Guided year: eleven chapters played by the light alone, at a desk and on a phone: OK');
} finally { await browser.close(); }
