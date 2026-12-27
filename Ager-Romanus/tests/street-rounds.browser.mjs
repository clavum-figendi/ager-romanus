import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pickCampaign } from './helpers/welcome.mjs';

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
  if (await page.evaluate(() => __AGER__.graphics()?.mode !== 'webgl')) {
    console.log('Street rounds SKIP: no WebGL in this browser.');
  } else {
    const click = selector => page.locator(selector).first().click();
    const visit = async () => {
      await click('#rounds [data-round="choose"]');
      await page.waitForSelector('#rounds [data-round="arrive"], #rounds [data-order]');
      await page.locator('#rounds [data-round="arrive"]').evaluateAll(buttons => buttons[0]?.click());
      await page.waitForSelector('#rounds [data-order]');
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
    await visit();
    assert.equal(await hash(), before, 'walking up to a speaker is free');
    await click('#rounds [data-order]');
    await page.waitForSelector('#rounds .round-find');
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
    assert.ok(await page.evaluate(() => __AGER__.walk() && __AGER__.snapshot().desk.cases.some(c => c.kind === 'caller-boy' && c.outcome?.option)));
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#rounds').count(), 0);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => __AGER__.walk()), null);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.evaluate(() => __AGER__.open('day'));
    await click('#modal-body [data-action="rounds"]');
    await visit(); await answer(); // Ask somebody to put a festival before the council.
    await visit();
    await click('#rounds [data-round="against"]');
    const appeal = JSON.parse(await page.locator('#rounds [data-order]').first().getAttribute('data-order'));
    assert.equal(appeal.against, true);
    await answer();
    assert.ok(await page.evaluate(c => __AGER__.snapshot().constitution.motions.find(m => m.id === c.motion).pledges[c.person] < 0, appeal));
    assert.deepEqual(errors, []);
    console.log('PASS Hear a caller, answer, bring a proposal and lobby a voter on the rounds.');
  }
} finally { await browser.close(); }
