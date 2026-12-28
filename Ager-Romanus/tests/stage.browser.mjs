// The great scenes, played as a player would: a race from the title page with keys, the games of a campaign on a phone with
// thumbs, a speech in five parts, and what each leaves in the town's books.
import { oldTown } from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true }), url = process.env.GAME_URL || 'http://127.0.0.1:4173';
const wait = { timeout: 120000 };
async function town(page) {
  await oldTown(page);await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter / }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0, null, wait);
}
const read = page => page.evaluate(() => { const w = __AGER__.snapshot(); return { orders: w.journal.map(e => e.command), support: w.factions.map(f => f.support), treasury: w.treasury }; });
try {
  // ── A race for its own sake ──
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(url); await page.locator('#pastimes').click(); await page.locator('[data-pastime="race"]').click(); await page.locator('.stage-plan input[value="apulia"]').check({ force: true }); await page.locator('.stage-plan [data-go]').click();
    await page.waitForFunction(() => window.__AGER_RACE__?.race.time > .5, null, wait);
    assert.equal(await page.evaluate(() => __AGER_RACE__.race.cars[0].breed), 'apulia');
    assert.ok(await page.evaluate(() => __AGER_RACE__.scene.stats().triangles > 5e4), 'the field is drawn');
    // Keys reach the reins and nothing behind the scene.
    await page.keyboard.down('ArrowUp'); await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1500);
    assert.deepEqual(await page.evaluate(() => { const c = __AGER_RACE__.race.cars[0]; return [c.urge, c.line > 1.5]; }), [1, true]);
    await page.keyboard.up('ArrowUp'); await page.keyboard.up('ArrowRight');
    await page.keyboard.press('Escape'); await page.getByRole('heading', { name: 'The race is held' }).waitFor();
    const held = await page.evaluate(() => __AGER_RACE__.race.time); await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => __AGER_RACE__.race.time), held, 'nothing moves while the race is held');
    await page.screenshot({ path: 'artifacts/stage-race.png' });
    await page.getByRole('button', { name: 'Give up the race' }).click();
    await page.locator('.stage-plan').waitFor(wait); assert.equal(await page.locator('.stage').count(), 0);
    await page.locator('.stage-plan [data-x]').click();
    assert.deepEqual(errors, []); await page.close();
  }
  // ── The games of a term, on a phone ──
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(url); await town(page);
    assert.match(await page.locator('#goals-card').innerText(), /The games are owed/);
    const before = await read(page);
    await page.evaluate(() => __AGER__.open('stage')); await page.locator('#modal-body [data-action="games"]').click();
    const plan = page.locator('.stage-plan'); assert.ok(await plan.evaluate(d => d.scrollWidth <= d.clientWidth + 1), 'the programme fits a phone');
    await plan.locator('[data-go="ride"]').click(); await page.waitForFunction(() => window.__AGER_RACE__?.race.count <= 0, null, wait);
    const pads = await page.locator('.pad').evaluateAll(bs => bs.map(b => b.getBoundingClientRect()).map(r => [r.left, r.right, r.width]));
    assert.ok(pads.every(([l, r, w]) => l >= 0 && r <= 390 && w >= 44), 'every control is under a thumb'); pads.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < pads.length; i++) assert.ok(pads[i][0] >= pads[i - 1][1], 'and none covers another');
    // Run the rest of it at the driver's hands, faster than the clock.
    await page.evaluate(async () => { const { step } = await import('./src/race-model.js').catch(() => ({})); const { race } = __AGER_RACE__; if (step) while (!race.over) step(race, { auto: true }); });
    await page.locator('.stage-card [data-do="done"]').click(wait); await page.waitForFunction(() => !document.querySelector('.stage'), null, wait);
    const after = await read(page), [open, close] = after.orders;
    assert.equal(open.type, 'games.open'); assert.equal(close.type, 'games.close'); assert.ok(close.place >= 0 && close.place <= 4);
    assert.equal(after.treasury, before.treasury - 200); assert.ok(after.support[2] > before.support[2]);
    assert.doesNotMatch(await page.locator('#goals-card').innerText(), /games are owed/);

    // ── The speech ──
    await page.evaluate(() => __AGER__.open('stage')); await page.locator('#modal-body [data-action="contio"]').click();
    await page.waitForFunction(() => window.__AGER_CONTIO__, null, wait);
    assert.ok(await page.locator('.contio-page').evaluate(d => d.scrollWidth <= d.clientWidth + 1));
    // The first part is spoken by holding; the words come out one by one.
    await page.locator('[data-line="0"]').click(); await page.locator('[data-voice="1"]').click();
    await page.evaluate(() => __AGER_CONTIO__.held.add('space')); await page.waitForFunction(() => document.querySelectorAll('.spoken .ok').length > 2, null, wait);
    await page.screenshot({ path: 'artifacts/stage-speech.png' });
    await page.waitForFunction(() => __AGER_CONTIO__.stage === 'heard', null, wait); await page.evaluate(() => __AGER_CONTIO__.held.clear());
    for (const voice of [0, 1, 1, 2]) {
      await page.locator('[data-next]').click(); if (voice === 1 && await page.locator('.charge').count()) assert.match(await page.locator('.charge').innerText(), /\w/);
      await page.locator(`[data-voice="${voice}"]`).click(); await page.evaluate(() => __AGER_CONTIO__.held.add('space')); await page.waitForFunction(() => __AGER_CONTIO__.stage === 'heard', null, wait); await page.evaluate(() => __AGER_CONTIO__.held.clear());
    }
    await page.locator('[data-next]').click(); await page.locator('[data-end]').click();
    const spoke = (await read(page)).orders.at(-1);
    assert.equal(spoke.type, 'civic.speech'); assert.match(spoke.heard, /^\d{5}$/);
    await page.evaluate(() => __AGER__.open('stage')); assert.match(await page.locator('#modal-body').innerText(), /You have promised.*Wait \d+ days/s);
    assert.deepEqual(errors, []); await context.close();
  }
  console.log('Stage browser PASS');
} finally { await browser.close(); }
