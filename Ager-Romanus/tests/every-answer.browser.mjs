// Nothing pressed may pass in silence: an accepted order is confirmed, a shut button says why, and what is said can be seen
// whatever lies open, on a desk and on a phone.
import assert from 'node:assert/strict'; import { chromium } from 'playwright'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
import { openOffline } from './helpers/offline.mjs'; import { pickCampaign } from './helpers/welcome.mjs';
const file = pathToFileURL(resolve(process.env.OFFLINE_CANDIDATE || 'dist/Ager Romanus.html')).href, browser = await chromium.launch();
try {
  for (const phone of [false, true]) {
    const context = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, hasTouch: phone, isMobile: phone }), page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ audio: false, coram: false, graphicsQuality: 'canvas', guide: false, reducedMotion: true })));
    await openOffline(page, file, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => !!window.__AGER__); await pickCampaign(page, 'cosa-218'); await page.locator('[data-action="new"]').first().click(); await page.getByRole('button', { name: /^Enter / }).click();
    /** What can be read of a message, and only if nothing covers it. */
    const said = () => page.evaluate(() => { const seen = el => { const r = el.getBoundingClientRect(); if (!r.width) return false; const x = Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), y = r.top + r.height / 2; const kept = el.style.pointerEvents; el.style.pointerEvents = 'auto'; const top = document.elementFromPoint(x, y); el.style.pointerEvents = kept; return el.contains(top) || document.querySelector('#toasts').matches(':popover-open') && !!el.closest('#toasts'); }; return [...document.querySelectorAll('.modal-notice:not([hidden]), #toasts .toast, #answer-card')].filter(seen).map(el => el.innerText.replace(/\s+/g, ' ').trim()).join(' | '); });
    const wait = async re => { for (let i = 0; i < 40; i++) { const t = await said(); if (re.test(t)) return t; await page.waitForTimeout(100); } assert.fail(`${phone ? 'phone' : 'desk'}: expected ${re}, heard “${await said()}”`); };
    const press = async l => phone ? l.tap() : l.click(), open = n => page.evaluate(n => { document.querySelector('.modal-notice').hidden = true; document.querySelector('#toasts').replaceChildren(); document.querySelector('#answer-card')?.remove(); __AGER__.open(n); }, n);
    // An order that moves no figure and brings no report.
    await open('resources'); await press(page.locator('#modal-body [data-action="trade-exports"]')); await wait(/surplus/);
    // Saving and downloading.
    await open('settings'); await press(page.locator('#modal-body [data-action="save"]')); await wait(/Saved/);
    await open('settings'); const got = page.waitForEvent('download'); await press(page.locator('#modal-body [data-action="download-save"]')); await got; await wait(/Downloaded: .+\.rsave/);
    // A shut button: pressed where it stands, it gives its reason.
    for (const [panel, button, why] of [['realm:house', 'button:disabled[title*="grown men"]', /grown men/], ['editor', '[data-editor-action="undo"]', /Nothing has been painted/], ['settings', '[data-listen="effects"]', /Turn on sound/]]) {
      await open(panel); const b = page.locator(`#modal-body ${button}`).first(); if (!await b.count()) continue; await b.scrollIntoViewIfNeeded(); const box = await b.boundingBox(); if (phone) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await wait(why);
    }
    // No button is shut without a word, on any page of the town. What is chosen already is marked as chosen.
    const pages = await page.evaluate(() => { const s = new Set(); document.querySelectorAll('[data-hub]').forEach(b => { b.click(); document.querySelectorAll('#hub-tabs [data-panel], #hub-pick option').forEach(t => s.add(t.dataset.panel ?? t.value)); }); return [...s]; }); assert.ok(pages.length > 30);
    for (const name of pages) {
      await open(name); const mute = await page.evaluate(() => { document.querySelectorAll('#modal-body details').forEach(d => { d.open = true; }); return [...document.querySelectorAll('#modal-body button:is(:disabled, [aria-disabled="true"]):not([aria-pressed="true"])')].filter(b => b.getClientRects().length && !(b.title || b.dataset.tip || b.dataset.refused || b.hasAttribute('aria-describedby') || b.querySelector('small,em') || b.nextElementSibling?.matches('small,.pl-why,.refused'))).map(b => b.innerText); });
      assert.deepEqual(mute, [], `${name}: shut without a reason`);
      const wide = await page.evaluate(() => { const b = document.querySelector('#modal-body'); return b.scrollWidth - b.clientWidth; }); assert.ok(wide <= 1, `${name} runs ${wide} px over the side`);
    }
    // What is said in the moment a page closes is still to be read afterwards; and over an open sheet of the phone.
    await page.keyboard.press('Escape'); if (phone) { await page.locator('[data-mobile-tray] [data-sheet="build"]').tap(); assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#toasts')).display !== 'none'), true, 'messages show over a sheet'); }
    assert.deepEqual(errors, []); await context.close(); console.log('PASS', phone ? 'phone' : 'desk', pages.length, 'pages');
  }
} finally { await browser.close(); }
