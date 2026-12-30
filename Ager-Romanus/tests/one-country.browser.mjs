// One country: from the town up over the land and down again, names, the plan of the farms, a matter answered where it stands,
// and the round of the forum before a vote, on a desk and on a phone.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { farmPlan } from './helpers/free-page.mjs';

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), url = process.env.GAME_URL || 'http://127.0.0.1:4173';
/** Cosa in 197, played on to within four months of a vote and until somebody waits, in a source build. */
const begin = page => page.evaluate(async () => {
  const [{ startCampaign }, sim, { nextPoll }, { onTheMap }] = await Promise.all(['new-campaign', 'sim', 'polity/government', 'world-matters'].map(m => import(`/src/${m}.js`))), w = startCampaign('cosa-218', { seed: 240, era: 1 });
  while (nextPoll(w).day - w.day > 120 || !onTheMap(w).some(m => m.mine && m.at.kind && !['own', 'market'].includes(m.at.where))) sim.advance(w); __PLAY__.start(w);
});
/** A press as a finger makes it: the button must be the topmost thing at its middle. */
const press = async (page, target) => { const box = await target.boundingBox(); assert.ok(box, 'a button to press'); const own = await target.evaluate(b => { const r = b.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return top === b || b.contains(top); }); assert.ok(own, `something lies over ${await target.innerText()}`); await target.click(); };
try {
  for (const size of [{ width: 1366, height: 768 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: size }), faults = []; page.on('pageerror', e => faults.push(e.message)); page.setDefaultTimeout(60000);
    await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, coram: false })));
    await page.goto(url); await page.waitForFunction(() => window.__PLAY__); await begin(page); await page.waitForTimeout(2500);
    const span = () => page.evaluate(() => __RENDERER__.span), low = await span(), view = () => page.evaluate(() => __AGER__.view());

    // Up, and the names of the land; the plan of the farms can be reached; and down to where one stood.
    await press(page, page.locator('.scales [data-view-level="hinterland"]')); await page.waitForFunction(() => __RENDERER__.span > 90); assert.equal(await view(), 'hinterland');
    await page.waitForFunction(() => document.querySelectorAll('.land-name:not([hidden])').length >= 3); assert.ok(await page.evaluate(() => __RENDERER__.land.coastal));
    await press(page, page.locator('[data-action="farm-plan"]')); await page.locator('canvas#hinterland').waitFor(); await page.locator('.scales [data-view-level="world"]').first().click(); await page.locator('#atlas').waitFor();
    assert.equal(await page.locator('.land-name:visible, .matter:visible').count(), 0, 'no name or face of the town over another map'); await page.locator('.scales [data-view-level="city"]').click(); await page.waitForTimeout(2600);
    assert.equal(await view(), 'city'); assert.ok(Math.abs(await span() - low) < .05, 'back where one stood');
    await page.locator('.scales [data-action="walk"]').click(); await page.waitForFunction(() => __AGER__.walk()); await page.evaluate(() => document.querySelector('.scales [data-view-level="hinterland"]').click()); assert.equal(await page.evaluate(() => __AGER__.walk()), null, 'the street is left on the way up');
    await page.waitForTimeout(400); await page.locator('.scales [data-view-level="city"]').click(); await page.waitForTimeout(2600);

    // Somebody waits; his matter is heard and can be put off where he stands, or from the card at the door if that lies over his place.
    await page.evaluate(() => { __RENDERER__.rig.set({ span: 34 }); __RENDERER__.updateCamera(); }); // the whole town, also on a narrow screen
    const face = page.locator('#matter-marks button:not([hidden])[data-matter], #knock:not([hidden])[data-case]').first(); await face.waitFor(); await face.evaluate(b => b.click()); const card = page.locator('#talk-card'); await card.waitFor(); assert.ok((await card.innerText()).length > 60);
    assert.ok(await card.locator('button:visible').count() >= 2); await page.keyboard.press('Escape'); await card.waitFor({ state: 'detached' }).catch(async () => assert.ok(!await card.isVisible()));

    // The round of the forum: every other man is called by a wrong name.
    const before = await page.evaluate(() => __AGER__.snapshot().agenda.length); await page.evaluate(() => document.querySelector('[data-action="walk-forum"]').click()); await page.locator('#walkabout [data-walkabout="go"]').click();
    const list = await page.evaluate(async () => { const { passersBy } = await import('/src/polity/walkabout.js'); return passersBy(__AGER__.snapshot()).map(p => p.id); }); assert.equal(list.length, 6);
    for (const [i, id] of list.entries()) {
      const right = page.locator(`#walkabout [data-walkabout="name"][data-id="${id}"]`), wrong = page.locator(`#walkabout [data-walkabout="name"]:not([data-id="${id}"])`).first(); await (i % 2 ? wrong : right).click();
      if (!(i % 2)) await page.locator('#walkabout [data-walkabout="word"]').first().click(); await page.locator('#walkabout [data-walkabout="on"]').click();
    }
    await page.locator('#walkabout').waitFor({ state: 'detached' }); await page.waitForFunction(n => __AGER__.snapshot().agenda.length > n, before); assert.ok(await page.evaluate(() => { const w = __AGER__.snapshot(); return w.constitution.walked === w.day + 1; }));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false); assert.deepEqual(faults, []); await page.close();
  }
  console.log('One country PASS: up and down again, names, the plan, a matter where it stands, the round of the forum, on a desk and on a phone.');
} finally { await browser.close(); }
