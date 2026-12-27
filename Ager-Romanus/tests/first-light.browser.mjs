import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';
import { openingsFor } from '../src/campaign-years.js';
import { scenarios } from '../tools/start-campaign.mjs';

const file = new URL('../dist/Ager Romanus.html', import.meta.url).href;
const catalogue = openingsFor(scenarios);
const browser = await chromium.launch();
const errors = [];
try {
  for (const [width, height] of [[1280,800],[390,844]]) {
    const page = await browser.newPage({viewport:{width,height}, hasTouch: width < 600});
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1',
      JSON.stringify({ graphicsQuality:'canvas', guide:false, audio:false })));
    if (process.env.GAME_URL) await page.goto(process.env.GAME_URL);
    else await openOffline(page, file);
    const click = selector => page.locator(selector).first().click();
    const fits = async selector => {
      const ok = await page.locator(selector).evaluate(el => {
        const r = el.getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && el.scrollWidth <= el.clientWidth + 1;
      });
      assert.ok(ok, selector + ' fits at ' + width);
    };
    const year = page.locator('#campaign-years input');
    const results = page.locator('.year-results button');
    await click('#show-years');
    assert.equal(await results.count(), catalogue.length);
    await fits('#campaign-years');
    await year.fill('no people here');
    assert.ok(await page.locator('#campaign-years [data-lots]').isDisabled());
    await year.fill('Greek city 60');
    assert.equal(await results.count(), 1);
    await click('#campaign-years [data-lots]');
    await click('[data-action=new]');
    const preset = name => page.locator('.founding input[name=' + name + ']:checked').inputValue();
    assert.equal(await preset('charter'), 'greek');
    assert.equal(await preset('year'), '60');
    await click('[data-found=cancel]');
    await click('#show-years');
    await year.fill('Agyrium 73');
    assert.equal(await results.count(), 1);
    await results.click();
    await click('[data-action=new]');
    await page.waitForSelector('dialog.arrival');
    await fits('dialog.arrival');
    assert.equal(await page.evaluate(() => __AGER__.snapshot().constitution.id), 'agyrium-73');
    const state = () => page.evaluate(() => __AGER__.hash());
    const before = await state();
    await click('.arrival .hearing-link');
    await fits('dialog.hearing');
    assert.match(await page.locator('dialog.hearing').innerText(), /Agyrium/);
    assert.equal(await state(), before, 'looking is free');
    await click('[data-hear="0"]');
    const witness = await state();
    assert.notEqual(witness, before);
    await click('.hearing [data-leave]');
    await page.keyboard.press('d');
    await click('.day-scenes .hearing-link');
    assert.equal(await state(), witness, 'a hearing resumes where the player left it');
    assert.equal(await page.locator('dialog.hearing [aria-current]').textContent(), 'Inquiry');
    await click('[data-hear="0"]');
    assert.equal(await page.locator('.hearing-leaf dd').count(), 2);
    await fits('dialog.hearing');
    await click('[data-hear="0"]');
    await click('[data-wait]');
    await page.waitForSelector('dialog.hearing[open] [data-hear]');
    assert.equal(await page.evaluate(() => __AGER__.snapshot().day), 8);
    assert.equal(await page.locator('dialog.hearing [aria-current]').textContent(), 'Return');
    await click('[data-hear="2"]');
    await click('.hearing-book summary');
    assert.match(await page.locator('.hearing-book').innerText(), /Seven measures for eight/);
    await fits('dialog.hearing');
    // Let the next family arrive without leaving the hearing. The archive
    // survives the change, and an independent witness can open a fourth offer.
    const tomorrow = page.locator('.hearing [data-clock=next]');
    for (let day = 0; day < 29; day++) await tomorrow.evaluate(b => b.click());
    assert.equal(await page.locator('#hearing-title').textContent(), 'Seven measures for eight');
    await tomorrow.click();
    assert.equal(await page.locator('#hearing-title').textContent(), 'The tenth behind the door');
    await click('[data-hear="0"]');
    await click('[data-hear="1"]');
    assert.equal(await page.locator('[data-hear]').count(), 4);
    await fits('dialog.hearing');
    await click('[data-hear="3"]');
    const cases = await page.evaluate(() => __AGER__.snapshot().constitution.hearings);
    assert.equal(cases[0].closed, 8);
    assert.equal(cases[1].plea, 'accord');
    assert.equal(cases[1].kind, 'tithe');
    for (let day = 38; day < cases[1].due; day++) await tomorrow.evaluate(b => b.click());
    await click('[data-hear="2"]');
    assert.equal(await page.locator('.hearing-book summary').count(), 2);
    assert.match(await page.locator('.hearing-book').innerText(), /Agreement/);
    assert.match(await page.locator('.hearing-book').innerText(), /Seven measures for eight/);
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog.hearing', {state:'detached'});
    await page.close();
    console.log('PASS Year, charter, hearing, evidence and return at', width);
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
