// The border peoples as a player meets them: their villages in the country, by name on a desk and at the edge of a phone's narrow
// picture, from the finder and on the plan of the farms, and the visitors that come to market, on their three pages.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), url = process.env.GAME_URL || 'http://127.0.0.1:4173';
const names = page => page.evaluate(() => [...document.querySelectorAll('.land-name.people:not([hidden])')].map(b => ({ text: b.firstChild.data, note: b.querySelector('small').textContent, aside: b.classList.contains('aside'), key: b.dataset.name })));
const settled = page => page.waitForFunction(() => !__RENDERER__.rig.flight);
try {
  for (const size of [{ width: 1366, height: 768 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: size, hasTouch: size.width < 800, isMobile: size.width < 800 }), faults = []; page.on('pageerror', e => faults.push(e.message)); page.setDefaultTimeout(90000);
    await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, coram: false, reducedMotion: true })));
    await page.goto(url); await page.waitForFunction(() => window.__PLAY__);
    // Nyon on its first market day with visitors.
    await page.evaluate(async () => { const [{ startCampaign }, { advance }, { atMarket }] = await Promise.all(['new-campaign', 'sim', 'border-trade'].map(m => import(`/src/${m}.js`))); let w = startCampaign('equestris-45', { seed: 240 }); while (!atMarket(w).length) w = advance(w, 1); __PLAY__.start(w); });
    await page.waitForFunction(() => !document.querySelector('#opening-vista')); await page.waitForTimeout(1500);
    await page.locator('.scales [data-view-level="hinterland"]').click(); await settled(page); await page.waitForFunction(() => document.querySelectorAll('.land-name.people:not([hidden])').length === 5);
    const seen = await names(page), guests = await page.evaluate(async () => (await import('/src/border-trade.js')).atMarket(__PLAY__.world).map(g => g.def.name)); assert.deepEqual(seen.map(n => n.text).sort(), ['Allobroges', 'Helvetii', 'Raeti', 'Sequani', 'Veragri']);
    for (const n of seen) assert.equal(n.note, guests.includes(n.text) ? 'at your market today' : ['Raeti', 'Veragri'].includes(n.text) ? 'at war' : 'at peace', n.text);
    if (size.width < 800) assert.ok(seen.some(n => n.aside), 'on a phone some lie outside the picture');
    // A pointer at the edge leads to the village, whose name then opens the page of the peoples.
    const pointer = seen.find(n => n.aside);
    if (pointer) { await page.locator(`[data-name="${pointer.key}"]`).click(); await settled(page); const [gap, near] = await page.evaluate(key => { const s = __RENDERER__.villages.seats.find(s => `people/${s.id}` === key), r = __RENDERER__.rig.state; return [Math.hypot(s.x - r.x, s.y - r.z), r.span]; }, pointer.key); assert.ok(gap < .5 && near < 58); }
    else { await page.selectOption('#rural-location', { label: 'Helvetii' }); await settled(page); }
    const key = pointer?.key ?? 'people/0'; await page.waitForFunction(k => { const b = document.querySelector(`[data-name="${k}"]`); return b && !b.hidden && !b.classList.contains('aside'); }, key); await page.locator(`[data-name="${key}"]`).click();
    await page.locator('.rl-peoples').waitFor(); const cards = await page.locator('.rl-people').allTextContents(); assert.equal(cards.length, 5);
    assert.ok(cards.filter(c => /They look for .+, and bring .+/.test(c)).length === 5); assert.ok(cards.some(c => /Last there on /.test(c))); assert.ok(cards.some(c => /before there is peace/.test(c))); await page.keyboard.press('Escape');
    // Back over the country, and to the plan of the farms.
    await page.locator('.scales [data-view-level="hinterland"]').click(); await settled(page); await page.locator('[data-action="farm-plan"]').click(); await page.locator('canvas#hinterland').waitFor(); await page.selectOption('#rural-location', 'people:1'); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => __AGER__.view()), 'hinterland');
    // Who is in town is told where one looks for it.
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.panel = 'region'; document.body.append(b); b.click(); b.remove(); }); const today = await page.locator('.peers').innerText(); for (const g of guests) assert.ok(today.includes(`The ${g} brought `), g);
    assert.deepEqual(faults, []); await page.close();
  }
  console.log('border villages: named, reached and told of, on a desk and on a phone');
} finally { await browser.close(); }
