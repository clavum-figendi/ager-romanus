// The first morning at Cosa as a player meets it: the briefing says what a quaestor may do, the pages open on today, the
// guide speaks at the head of the page, a visit is a scene that adds something, and every answer has a face and a voice.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), shots = process.env.AGER_SHOTS;
/** How much of a page stands before its first fold, in heights of the screen: what needs you today, with what comes of every answer. */
const TODAY = phone => phone ? 1.6 : 1.2, PAGES = ['day', 'position', 'desk', 'government', 'books', 'estate'];
try {
  for (const [width, height] of [[390, 844], [1366, 800]]) {
    const phone = width < 600, page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone }), faults = []; page.on('pageerror', e => faults.push(e.message));
    await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ audio: false, coram: false, graphicsQuality: 'low' })));
    const click = s => page.evaluate(q => { const el = document.querySelector(q); if (!el) throw Error('missing ' + q); el.click(); }, s), text = s => page.evaluate(q => document.querySelector(q)?.innerText ?? '', s), shot = n => shots ? page.screenshot({ path: `${shots}/${width}-${n}.png` }) : null;
    const open = async key => { await page.evaluate(k => { const b = document.createElement('button'); b.dataset.panel = k; document.body.append(b); b.click(); b.remove(); }, key); await page.waitForTimeout(350); };
    await openOffline(page, new URL('../dist/Ager Romanus.html', import.meta.url).href); await page.waitForSelector('#welcome:not([hidden])', { timeout: 120000 }); await page.waitForTimeout(3000);
    await click('[data-action="new"]'); await page.waitForSelector('dialog.campaign-briefing', { timeout: 120000 }); await page.evaluate(() => document.querySelectorAll('dialog.campaign-briefing details').forEach(d => { d.open = true; })); const briefing = await text('dialog.campaign-briefing');
    assert.match(briefing, /You may bring before the council: public money/); assert.match(briefing, /You can only ask for these, and carry them out once they are decided: market and dealers/); assert.doesNotMatch(briefing, /In your hands/); await shot('briefing'); await click('dialog.campaign-briefing .cta'); await page.waitForTimeout(1500);
    // The guide says its line at the head of the page that it speaks of, and leaves the building tray free.
    await open('day'); assert.ok((await text('#guide-strip')).length > 30, 'the guide speaks on the page'); await shot('day'); await click('[data-action="close"]');
    if (!phone) { await click('#construction-categories button:not(:disabled)'); await page.waitForTimeout(500); const over = await page.evaluate(() => { const a = document.querySelector('#guide').getBoundingClientRect(), b = document.querySelector('#build-flyout').getBoundingClientRect(); return b.width > 0 && a.width > 0 && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }); await shot('tray'); assert.ok(!over, 'the guide covers the building tray'); await click('[data-action="close-catalogue"]'); }
    for (const key of PAGES) {
      await open(key); const seen = await page.evaluate(() => { const m = document.querySelector('#modal-body'), f = m.querySelector('.pl-fold'); return { today: (f ? f.getBoundingClientRect().top - m.getBoundingClientRect().top : m.scrollHeight) / innerHeight, wide: m.scrollWidth > m.clientWidth + 1, text: m.innerText }; });
      assert.ok(seen.today <= TODAY(phone), `${key} at ${width}: ${seen.today.toFixed(2)} screens before the first fold`); assert.ok(!seen.wide, `${key} at ${width} is too wide`); assert.doesNotMatch(seen.text, /\bin 1 days\b/);
    }
    // The guide uses the report path. Unguided trips from the desk are checked in street-rounds.browser.mjs.
    await open('desk'); await click('#modal-body [data-order*=\'"way":"go"\']:not([aria-disabled])'); await page.waitForSelector('#visit-card'); await page.waitForTimeout(1600); await shot('visit');
    assert.ok(await page.evaluate(() => document.querySelector('#modal-backdrop').hidden), 'the page is closed');
    assert.equal(await page.evaluate(() => __AGER__.walk()), null, 'the report keeps the map view');
    assert.match(await text('#visit-card'), /You saw it:/); await click('[data-action="visit-leave"]'); await page.waitForTimeout(400);
    assert.ok(!await page.evaluate(() => document.querySelector('#modal-backdrop').hidden), 'the page is there again'); assert.doesNotMatch(await page.evaluate(() => document.querySelector('#modal-body').textContent), /Nobody has looked into it/); assert.match(await page.evaluate(() => document.querySelector('#modal-body').textContent), /You saw it/);
    // An answer: a name, a face, a sentence, and the page stays where it was.
    await page.evaluate(() => { document.querySelector('#modal-body').scrollTop = 60; }); const line = await page.evaluate(() => document.querySelector('#modal-body').scrollTop); await click('#modal-body [data-order*=\'"way":"decide"\']:not([aria-disabled])'); await page.waitForSelector('#answer-card');
    await page.waitForFunction(() => document.querySelector('#answer-card .face.drawn'), null, { timeout: 60000 }); await shot('answer'); assert.ok((await text('#answer-card .said p')).length > 12); assert.ok((await text('#answer-card .said b')).length > 3); await page.keyboard.press('Escape'); assert.equal(await page.locator('#answer-card').count(), 0);
    const room = await page.evaluate(() => { const m = document.querySelector('#modal-body'); return [m.scrollTop, m.scrollHeight - m.clientHeight]; }); assert.equal(room[0], Math.min(line, room[1]), 'the page has not jumped');
    // A round in the forum has its price beside it, and is answered too.
    await open('faces'); await click('#modal-body .pl-people [data-face]'); await page.locator('.pl-face .pl-do.opt .pl-terms', { hasText: 'part of the day' }).first().waitFor(); await page.locator('.pl-face .pl-terms', { hasText: '40 coins from your purse' }).first().waitFor();
    // Whoever points at an answer is told all that comes of it. On a phone the mark at its right does the same.
    const answer = page.locator('.pl-face .pl-do.opt').first(); await answer.scrollIntoViewIfNeeded(); await answer.locator('.pl-tell').waitFor({ state: 'attached' }); if (phone) await answer.locator('.pl-tell').tap(); else await answer.hover();
    await page.locator('.about-card').waitFor(); assert.match(await text('.about-card'), /What comes of it/); await page.keyboard.press('Escape'); assert.equal(await page.locator('.about-card').count(), 0); await click('.pl-face [data-order*="greet"]:not([aria-disabled])'); await page.waitForSelector('#answer-card'); assert.ok((await text('#answer-card .said p')).length > 12); await shot('greet');
    assert.deepEqual(faults, []); await page.close();
  }
  console.log('PASS: pages open on today, guided field reports stay in place, answers have a face');
} finally { await browser.close(); }
