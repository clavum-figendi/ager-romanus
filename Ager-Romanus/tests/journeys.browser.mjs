// The wider world met in person: a journey to a neighbour from the register to the square and home again, a bargain, envoys, and a
// raid fought on the map with thumbs.
import { oldTown } from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true }), url = process.env.GAME_URL || 'http://127.0.0.1:4173', wait = { timeout: 120000 };
const begin = async options => {
  const context = await browser.newContext(options), page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(url); await oldTown(page);await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter / }).click(); await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0, null, wait); return { page, errors };
};
const inside = page => page.evaluate(() => [...document.querySelectorAll('.stage button, .stage-plan[open] button')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect()).every(r => r.left >= -1 && r.right <= innerWidth + 1));
try {
  {
    const { page, errors } = await begin({ viewport: { width: 1280, height: 800 } }), peers = () => page.evaluate(() => __AGER__.snapshot().peers.visit);
    await page.evaluate(() => __AGER__.open('region')); await page.locator('.peers [data-go="1"]').click(); assert.equal((await peers()).to, 1);
    // Whoever sets out sees the map; the page tells the days that are left.
    await page.locator('#modal').waitFor({ state: 'hidden' }); await page.evaluate(() => __AGER__.open('region')); assert.match(await page.locator('.peers').innerText(), /On the way to Lavinium/); await page.keyboard.press('Escape');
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
      const G = await import('./src/gate-ui.js'), C = await import('./src/callers.js'), w = structuredClone(__AGER__.snapshot());
      for (w.day = 5; !C.callers(w).length; w.day++);
      window.__meet = { w, G, C, sent: [], tools: { issue: c => { __meet.sent.push(c); w.journal.push({ day: w.day, command: c }); return { ok: true }; }, sound: { stage() {}, cue() {} }, settings: { graphicsQuality: 'low' } } }; G.bargain(w, C.callers(w)[0].k, __meet.tools);
    });
    await page.locator('.bargain input').fill('100'); await page.locator('.bargain [data-offer]').click(); assert.ok(await inside(page)); assert.match(await page.locator('.haggle').innerText(), /coins/); await page.locator('.bargain [data-x]').first().click();
    assert.equal(await page.evaluate(() => __meet.sent[0].type), 'caller.deal');
    // Raiders a day away, put into a save of the running campaign: the fight is played on its own map and enters its journal.
    const save = await page.evaluate(async () => { const S = await import('./src/sim.js'), w = structuredClone(__AGER__.snapshot()), s = w.settlement.world; s.threats = [{ id: s.nextThreat++, kind: 'brigands', from: 0, strength: 30, arrives: w.day + 1, prepared: 'muster', target: 'town', site: 0, sally: 0 }]; return S.saveWorld(w); });
    await page.locator('#import-file').setInputFiles({ name: 'raid.rsave', mimeType: 'application/json', buffer: Buffer.from(save) }); await page.waitForFunction(() => __AGER__.snapshot().settlement.world.threats.length, null, wait);
    if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
    await page.evaluate(() => document.querySelector('[data-action="battle"]')?.click()); await page.waitForSelector('.battle [data-do="lead"]', wait); await page.locator('.battle [data-do="lead"]').click(wait); await page.waitForFunction(() => __AGER_BATTLE__.fight?.tick > 2, null, wait);
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('.battle button')].map(b => b.getBoundingClientRect()).every(r => r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.height >= 43)), 'every order is under a thumb'); await page.screenshot({ path: 'artifacts/journey-battle.png' });
    await page.locator('.battle [data-group="militia"]').click(wait); await page.locator('.battle [data-order="charge"]').click(wait); assert.equal(await page.evaluate(() => __AGER_BATTLE__.orders[0][2]), 'charge');
    await page.locator('.battle [data-order="stand"]').click(wait); await page.touchscreen.tap(195, 300); await page.waitForFunction(() => __AGER_BATTLE__.orders.some(o => o[2] === 'stand'), null, wait);
    await page.locator('.battle [data-do="finish"]').click(wait); const { foe, orders } = await page.evaluate(async () => { const C = await import('./src/combat.js'); return { foe: C.outcome(__AGER_BATTLE__.fight).foeDead, orders: __AGER_BATTLE__.orders }; }); await page.locator('.battle [data-do="done"]').click(wait); await page.waitForFunction(() => !document.querySelector('.battle'), null, wait);
    const after = await page.evaluate(() => { const w = __AGER__.snapshot(); return { last: w.battles.last, threats: w.settlement.world.threats.length, order: w.journal.at(-1).command }; }); assert.equal(after.threats, 0); assert.equal(after.order.type, 'battle.fight'); assert.deepEqual(after.order.orders, orders); assert.equal(after.last.foe, foe, 'the fight that was seen is the fight that counts'); assert.deepEqual(errors, []);
  }
  console.log('The wider world: a journey, a bargain and a fight on the map pass.');
} finally { await browser.close(); }
