import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { firstCaller, pickCampaign, waitFor } from './helpers/welcome.mjs';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
  await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ audio: false, guide: false })));
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173');
  await pickCampaign(page, 'cosa-218');
  await page.locator('[data-action="new"]').first().click();
  await page.getByRole('button', { name: /^Enter / }).click();
  await page.locator('dialog.arrival, dialog.campaign-briefing').waitFor({ state: 'detached' }); await firstCaller(page);
  if (await page.evaluate(() => __AGER__.graphics()?.mode !== 'webgl')) {
    console.log('Street rounds SKIP: no WebGL in this browser.');
  } else {
    const click = selector => page.locator(selector).first().click();
    const position = () => page.evaluate(() => { const { x, z } = __AGER__.walk(); return [x, z]; });
    const visit = async id => {
      await click(`#rounds [data-stop^="${id}"]`);
      assert.equal(await page.locator('[data-round="arrive"]').count(), 0);
      await page.locator('#rounds [data-round="pace"]').evaluateAll(buttons => buttons[0]?.click());
      await page.waitForSelector('#rounds [data-order]', { timeout: 90000 });
    };
    const answer = async () => {
      await click('#rounds [data-order]:not([aria-disabled])');
      await click('#answer-card [data-action="answer-close"]');
      await page.waitForSelector('#rounds [data-round="choose"]');
    };
    const hash = () => page.evaluate(() => __AGER__.hash());
    const before = await hash();
    await click('.scales [data-action="walk"]');
    await click('#street-business [data-action="rounds"]');
    const start = await position();
    await visit('case-');
    const door = await position();
    assert.notDeepEqual(door, start);
    assert.equal(await hash(), before, 'walking up to a speaker is free');
    await click('#rounds [data-order]');
    await page.waitForSelector('#rounds .round-find');
    assert.deepEqual(await position(), door);
    assert.equal(await page.locator('#visit-card').count(), 0, 'the visit stays in first person');
    const seen = await hash();
    assert.notEqual(seen, before);
    for (const [width, height] of [[390,844],[844,390],[320,568]]) {
      await page.setViewportSize({ width, height });
      const good = await page.locator('#rounds').evaluate(el => {
        const box = el.getBoundingClientRect();
        return box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight && el.scrollWidth <= el.clientWidth;
      });
      assert.ok(good, `the encounter fits at ${width} × ${height}`);
    }
    await answer();
    assert.notEqual(await hash(), seen);
    assert.ok(await page.evaluate(() => __AGER__.walk() && __AGER__.snapshot().desk.cases.some(c => c.outcome?.option)));
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#rounds').count(), 0);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => __AGER__.walk()), null);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.evaluate(() => __AGER__.open('day'));
    await click('#modal-body [data-action="rounds"]');
    assert.deepEqual(await position(), door, 'back on foot at the same address');
    await visit('bring-feast'); await answer();
    await visit('vote-');
    await click('#rounds [data-round="against"]');
    const appeal = JSON.parse(await page.locator('#rounds [data-order]').first().getAttribute('data-order'));
    assert.equal(appeal.against, true);
    await answer();
    assert.ok(await page.evaluate(c => __AGER__.snapshot().constitution.motions.find(m => m.id === c.motion).pledges[c.person] < 0, appeal));
    const voter = await position();
    const day = await page.evaluate(() => __AGER__.snapshot().day);
    assert.equal(await page.locator('#rounds [data-clock="toggle"]').count(), 0, 'the clock of the town stands beside the card: one button stops the time');
    for (const selector of ['#pause', '#pause', '#rounds [data-clock="next"]']) {
      await click(selector);
      if (selector !== '#pause') { await page.waitForFunction(d => __AGER__.snapshot().day > d, day); const told = page.locator('#answer-card [data-action="answer-close"]'); await page.waitForTimeout(300); if (await told.count()) await told.click(); } // how the vote went
      await page.waitForFunction(s => document.activeElement.matches(s), selector);
      assert.deepEqual(await position(), voter, 'the clock leaves the player at the last stop');
    }
    // Two households have been heard at the desk, and wait where the thing can be seen.
    assert.ok(await page.evaluate(async () => { const { hearingList } = await import('/src/polity/local-testimony.js'); return __PLAY__.issue({ type: 'polity.hearing', kind: hearingList(__PLAY__.world)[0], act: 'brief', revision: 2 }).ok; }));
    await click('#rounds [data-stop="private-hearing"]');
    await page.locator('#rounds [data-round="pace"]').evaluateAll(buttons => buttons[0]?.click());
    await page.waitForSelector('dialog.hearing[open] .hearing-here', { timeout: 90000 });
    const meeting = await position();
    await click('dialog.hearing [data-leave]');
    await page.waitForSelector('#rounds [data-round="hear"]');
    assert.deepEqual(await position(), meeting, 'closing the hearing leaves the player in place');
    await click('#rounds [data-round="hear"]');
    await page.waitForSelector('dialog.hearing[open] .hearing-here');
    assert.deepEqual(await position(), meeting, 'return to the same hearing without moving');
    await click('dialog.hearing [data-leave]');
    await click('#rounds [data-round="close"]');
    await page.keyboard.press('Escape');
    await waitFor(page, null, 120, 'go');
    const inspection = await page.evaluate(() => {
      const order = [...document.querySelectorAll('#modal-body [data-order]:not([aria-disabled])')]
        .find(b => JSON.parse(b.dataset.order).way === 'go');
      const id = JSON.parse(order.dataset.order).case;
      order.click();
      const { x, z } = __AGER__.walk();
      const seen = __AGER__.snapshot().desk.cases.find(c => c.id === id).seen;
      document.querySelector('#rounds [data-round="pace"]').click();
      return { x, z, seen, id };
    });
    assert.deepEqual([inspection.x, inspection.z], meeting, 'a new desk inspection sets off from the last meeting');
    assert.ok(!inspection.seen, 'no evidence is gathered at the start of the walk');
    await page.waitForSelector('#rounds .round-find', { timeout: 90000 });
    assert.notDeepEqual(await position(), meeting);
    assert.ok(await page.evaluate(id => __AGER__.snapshot().desk.cases.find(c => c.id === id).seen, inspection.id));
    assert.equal(await page.locator('#visit-card').count(), 0, 'the inspection stays on the street');
    assert.deepEqual(errors, []);
    console.log('PASS Caller, proposal, canvassing, calendar, private hearing and desk inspection on foot.');
  }
} finally { await browser.close(); }
