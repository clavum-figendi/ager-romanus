import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';
import { openingList } from '../tools/start-campaign.mjs';
import { answerTo, enter, waitFor } from './helpers/welcome.mjs';

const file = new URL('../dist/Ager Romanus.html', import.meta.url).href;
const catalogue = openingList();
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
    const year = page.locator('.openings input');
    const results = page.locator('.life-list button');
    await click('#show-years');
    assert.equal(await results.count(), catalogue.length);
    await fits('dialog.openings');
    await year.fill('no people here');
    assert.ok(await page.locator('.openings [data-lot]').isDisabled());
    await year.fill('Greek city 60');
    assert.equal(await results.count(), 1);
    await click('.openings [data-choose]');
    await click('[data-action=new]');
    const preset = name => page.locator('.founding input[name=' + name + ']:checked').inputValue();
    assert.equal(await preset('charter'), 'greek');
    assert.equal(await preset('year'), '60');
    await click('dialog.founding [data-x]');
    await click('#show-years');
    await year.fill('Agyrium 73');
    assert.equal(await results.count(), 1);
    await click('.openings [data-choose]');
    await click('[data-action=new]');
    await page.waitForSelector('dialog.arrival');
    await fits('dialog.arrival');
    assert.equal(await page.evaluate(() => __AGER__.snapshot().constitution.id), 'agyrium-73');
    const state = () => page.evaluate(() => __AGER__.hash());
    await enter(page);
    // The dispute that belongs to this opening is brought to the desk within the first weeks, and the first answer leads on to the hearing.
    const came = await waitFor(page, 'two-stories', 40), before = await state();
    assert.match(await page.locator('#modal-body').innerText(), /Seven measures for eight/);
    await answerTo(page, 'first').click();
    await page.waitForSelector('dialog.hearing[open]');
    await fits('dialog.hearing');
    assert.match(await page.locator('dialog.hearing').innerText(), /Agyrium/);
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
    assert.equal(await page.evaluate(() => __AGER__.snapshot().day), came + 8);
    assert.equal(await page.locator('dialog.hearing [aria-current]').textContent(), 'Return');
    await click('[data-hear="2"]');
    await click('.hearing-book summary');
    assert.match(await page.locator('.hearing-book').innerText(), /Seven measures for eight/);
    await fits('dialog.hearing');
    await click('.hearing [data-leave]');
    // Others come in their season. The archive survives the change, and an independent witness can open a fourth way.
    let ways = 0;
    for (let n = 1; ways < 4; n++) {
      assert.ok(n < 7, 'some dispute can be reconciled');
      await waitFor(page, 'two-stories', 260);
      await answerTo(page, 'second').click();
      await page.waitForSelector('dialog.hearing[open]');
      assert.notEqual(await page.locator('#hearing-title').textContent(), 'Seven measures for eight', 'nobody comes twice');
      const tomorrow = page.locator('.hearing [data-clock=next]');
      await click('[data-hear="1"]');
      ways = await page.locator('[data-hear]').count();
      await fits('dialog.hearing');
      await click(`[data-hear="${ways - 1}"]`);
      const { due, plea } = await page.evaluate(() => __AGER__.snapshot().constitution.hearings.at(-1)), day = await page.evaluate(() => __AGER__.snapshot().day);
      assert.equal(plea, ways === 4 ? 'accord' : 'split');
      for (let d = day; d < due; d++) await tomorrow.evaluate(b => b.click());
      await click('[data-hear="2"]');
      assert.equal(await page.locator('.hearing-book summary').count(), n + 1);
      assert.match(await page.locator('.hearing-book').innerText(), /Seven measures for eight/);
      if (ways < 4) await click('.hearing [data-leave]');
    }
    assert.match(await page.locator('.hearing-book').innerText(), /Agreement/);
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog.hearing', {state:'detached'});
    await page.close();
    console.log('PASS Year, charter, hearing, evidence and return at', width);
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
