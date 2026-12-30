// What the pointer is told where nothing on the page says that there is more: whose consulship a Roman date belongs to and who was archon at
// Athens; and which road runs there, on the sheet of the region and on the plan of the farms. A finger asks the same with a tap.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startCampaign } from '../src/new-campaign.js';
import { advance } from '../src/sim.js';
import { dateLinesOf } from '../src/date-lines.js';

/** A point of a map at which the plate tells something in lines, found by asking along its rows as a finger does; the plate is put away again. */
const somewhere = id => {
  const canvas = document.getElementById(id), box = canvas.getBoundingClientRect(), tip = document.querySelector('.tip');
  for (let y = box.top + 9; y < box.bottom; y += 14) for (let x = box.left + 9; x < box.right; x += 6) {
    if (document.elementFromPoint(x, y) !== canvas) continue; canvas.dispatchEvent(new PointerEvent('click', { bubbles: true, clientX: x, clientY: y, pointerType: 'touch' }));
    if (!tip.hidden && tip.classList.contains('lines')) { tip.hidden = true; return [x, y]; }
  }
  return null;
};
const TOWN = 'cosa-218', DAYS = 60, there = startCampaign(TOWN, { seed: 240 }); advance(there, DAYS); const today = dateLinesOf(there).join('\n');
assert.match(today, /^Year 536 of the city, by Varro’s count\nConsuls at Rome: .+ and .+\n.*Athens.*\n.* 218 BCE in the Gregorian calendar$/);
const browser = await chromium.launch();
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({ viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 900 }, isMobile: touch, hasTouch: touch }), errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, graphicsQuality: 'canvas', reducedMotion: true })));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173'); await page.waitForFunction(() => window.__PLAY__);
    await page.evaluate(async ([id, days]) => { const [{ startCampaign }, { advance }] = await Promise.all(['new-campaign', 'sim'].map(m => import(`/src/${m}.js`))), w = startCampaign(id, { seed: 240 }); advance(w, days); __PLAY__.start(w); }, [TOWN, DAYS]);
    await page.waitForFunction(() => document.querySelector('#welcome').hidden); const told = () => page.locator('.tip').innerText();

    // ── The date: at the head of the page, and in the middle of a report ──
    if (!touch) { await page.locator('#date').hover(); await page.waitForFunction(() => /Consuls at Rome/.test(document.querySelector('.tip:not([hidden])')?.innerText ?? '')); assert.ok((await told()).startsWith(today), await told()); }
    await page.evaluate(() => __AGER__.open('chronicle')); const date = page.locator('#modal .log-entry').first().getByText(/AUC/).first(); await date.scrollIntoViewIfNeeded();
    const at = await date.evaluate(el => { const node = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode(), r = document.createRange(), from = node.data.search(/\S/); r.setStart(node, from); r.setEnd(node, from + 6); const b = r.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    if (touch) await page.touchscreen.tap(...at); else await page.mouse.move(...at);
    await page.waitForFunction(() => document.querySelector('.tip:not([hidden])')?.classList.contains('lines')); assert.match(await told(), /Consuls at Rome: /); await page.keyboard.press('Escape');

    // ── The roads: a name, what is known of it with its passage, and where the drawn line comes from ──
    for (const [level, id] of [['world', 'atlas'], ['hinterland', 'hinterland']]) {
      await page.locator(`.scales [data-view-level="${level}"]`).first().click(); await page.waitForFunction(id => document.getElementById(id)?.offsetParent, id); await page.waitForTimeout(1200);
      const at = await page.evaluate(somewhere, id); assert.ok(at, `no road tells its name on ${id}`); if (touch) await page.touchscreen.tap(...at); else { await page.mouse.move(3, 3); await page.mouse.move(...at); }
      await page.waitForFunction(() => document.querySelector('.tip:not([hidden])')?.classList.contains('lines')); const lines = (await told()).split('\n');
      assert.match(lines[0], /^(Via \S+|Road of|Diolkos)/); assert.match(lines[1], /\d/, 'a passage or an inscription stands with it'); assert.match(lines[2], /^Drawn /);
    }
    assert.deepEqual(errors, []); await page.close();
  }
  console.log('Pointer PASS: dates tell their consuls and archons, roads their names, to a mouse and to a finger.');
} finally { await browser.close(); }
