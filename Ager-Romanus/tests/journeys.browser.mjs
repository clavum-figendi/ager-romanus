// The wider world met in person: a journey to a neighbour from the register to the square and home again, a bargain, envoys, and an
// hour on the wall with thumbs.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true }), url = process.env.GAME_URL || 'http://127.0.0.1:4173', wait = { timeout: 120000 };
const begin = async options => {
  const context = await browser.newContext(options), page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(url); await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter / }).click(); await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0, null, wait); return { page, errors };
};
const inside = page => page.evaluate(() => [...document.querySelectorAll('.stage button, .stage-plan[open] button')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect()).every(r => r.left >= -1 && r.right <= innerWidth + 1));
try {
  {
    const { page, errors } = await begin({ viewport: { width: 1280, height: 800 } }), peers = () => page.evaluate(() => __AGER__.snapshot().peers.visit);
    await page.evaluate(() => __AGER__.open('region')); await page.locator('.peers [data-go="1"]').click(); assert.equal((await peers()).to, 1);
    assert.match(await page.locator('.peers').innerText(), /On the way to Lavinium/); await page.keyboard.press('Escape');
    // Let the days run; whatever stops the calendar is let go on.
    for (let i = 0; i < 90 && await page.evaluate(() => { const w = __AGER__.snapshot(); return w.day < w.peers.visit.arrive; }); i++) {
      if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
      if (await page.evaluate(() => document.querySelector('#time-status').textContent === 'Paused')) await page.locator('#pause').click();
      await page.waitForTimeout(1000);
    }
    await page.evaluate(() => { const w = __AGER__.snapshot(); if (w.day < w.peers.visit.arrive) throw Error('the days did not run'); });
    await page.locator('#goals-card [data-action="abroad"]').click(); await page.waitForFunction(() => window.__AGER_ABROAD__, null, wait);
    assert.ok(await page.evaluate(() => __AGER_ABROAD__.scene.stats().triangles > 5e4 && __AGER_ABROAD__.scene.folk > 20));
    const z = await page.evaluate(() => __AGER_ABROAD__.scene.me.z); await page.keyboard.down('ArrowUp'); await page.waitForTimeout(2500); await page.keyboard.up('ArrowUp'); assert.ok(await page.evaluate(() => __AGER_ABROAD__.scene.me.z) < z - .5, 'he walks');
    await page.evaluate(() => { const { plan, scene } = __AGER_ABROAD__, s = plan.sights.find(s => s.id === 'curia'); Object.assign(scene.me, { x: s.x, z: s.z }); });
    const trust = await page.evaluate(() => __AGER__.snapshot().neighbors[1].trust); await page.locator('.abroad-sight [data-act="council"]').click(wait); await page.waitForFunction(() => /heard you out/.test(document.querySelector('.abroad-sight').innerText), null, wait);
    assert.equal(await page.evaluate(() => __AGER__.snapshot().neighbors[1].trust), trust + 9); assert.ok(await page.locator('[data-aim="council"].done').count()); await page.screenshot({ path: 'artifacts/journey-square.png' });
    await page.locator('.abroad [data-do="home"]').click(); await page.waitForFunction(() => !document.querySelector('.stage'), null, wait); assert.ok((await peers()).home > 0); assert.deepEqual(errors, []); await page.close();
  }
  {
    const { page, errors } = await begin({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    // A dealer and an envoy are set before him on a copy of the campaign, so that the test does not wait for the one to come.
    await page.evaluate(async () => {
      const G = await import('./src/gate-ui.js'), C = await import('./src/callers.js'), W = await import('./src/wall-ui.js'), w = structuredClone(__AGER__.snapshot());
      for (w.day = 5; !C.callers(w).length; w.day++);
      window.__meet = { w, G, C, W, sent: [], tools: { issue: c => { __meet.sent.push(c); w.journal.push({ day: w.day, command: c }); return { ok: true }; }, sound: { stage() {}, cue() {} }, settings: { graphicsQuality: 'low' } } }; G.bargain(w, C.callers(w)[0].k, __meet.tools);
    });
    await page.locator('.bargain input').fill('100'); await page.locator('.bargain [data-offer]').click(); assert.ok(await inside(page)); assert.match(await page.locator('.haggle').innerText(), /coins/); await page.locator('.bargain [data-x]').first().click();
    assert.equal(await page.evaluate(() => __meet.sent[0].type), 'caller.deal');
    await page.evaluate(() => { const { w, W, tools } = __meet; w.settlement.world.threats = [{ id: 1, kind: 'brigands', from: 0, strength: 45, arrives: w.day + 2, prepared: null, target: 'town', site: null, sally: 0 }]; W.runWall(w, tools); });
    await page.locator('.siege [data-do="begin"]').click(wait); await page.waitForFunction(() => window.__AGER_WALL__.siege.time > .2, null, wait); assert.ok(await inside(page), 'every order is under a thumb');
    await page.locator('[data-order="volley"]').click(); assert.ok(await page.evaluate(() => __AGER_WALL__.siege.rest.volley > 0)); await page.screenshot({ path: 'artifacts/journey-wall.png' });
    await page.evaluate(async () => { const M = await import('./src/siege-model.js'), { siege } = __AGER_WALL__; while (!siege.over) M.step(siege, M.officer(siege)); });
    await page.locator('.siege [data-do="done"]').click(wait); await page.waitForFunction(() => !document.querySelector('.stage'), null, wait);
    const last = await page.evaluate(() => __meet.sent.at(-1)); assert.equal(last.type, 'wall.stand'); assert.ok(last.score >= 0 && last.score <= 4); assert.deepEqual(errors, []);
  }
  console.log('The wider world: a journey, a bargain and the wall pass.');
} finally { await browser.close(); }
