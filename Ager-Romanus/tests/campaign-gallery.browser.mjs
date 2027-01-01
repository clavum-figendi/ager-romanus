// The gallery uses the source server, just like tests/soundscape-immersion.browser.mjs.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1330, height: 830 } });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/');
  await page.waitForFunction(() => !!window.__AGER__);
  const open = () => page.locator('#show-years').click();
  const input = page.locator('.openings input'), result = page.locator('.life-view h3');
  await open();
  const count = await page.evaluate(async () => {
    const options = document.querySelectorAll('.openings [data-life]');
    for (const option of options) {
      option.click();
      const picture = document.querySelector('.life-land img');
      if (!picture) throw Error('No view for ' + option.innerText);
      await picture.decode();
    }
    return options.length;
  });
  assert.ok(count >= 40);
  await input.fill('équ');
  assert.match(await result.innerText(), /Equestris/i);
  await input.press('ArrowDown');
  assert.equal(await page.locator('[data-life][aria-pressed=true]:focus').count(), 1);
  await input.fill('44');
  const years = await page.locator('.life-list time').allTextContents();
  assert.ok(years.length && years.every(y => y === '44 BCE'));
  await input.fill('MuRanUm');
  assert.ok(await page.locator('[data-lot]').isDisabled());
  assert.match(await result.innerText(), /Muranum/i);
  for (const [width, height] of [[1330,830],[375,740],[740,375],[320,570]]) {
    await page.setViewportSize({ width, height });
    assert.ok(await page.locator('[data-choose]').evaluate(async el => {
      const dialog = el.closest('dialog');
      await Promise.all(dialog.getAnimations().map(a => a.finished.catch(() => {})));
      const r = el.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight + 1 && r.height >= 43 &&
        dialog.scrollWidth <= dialog.clientWidth + 1 &&
        el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
    }), 'Choose is reachable at ' + width);
  }
  await input.press('Escape');
  await page.locator('.openings').waitFor({state: 'detached'});
  await page.evaluate(async () => {
    const { speakerOf } = await import('/src/languages.js');
    const { setLanguage } = await import('/src/localization.js');
    setLanguage('fr', await speakerOf('fr'), false);
  });
  await open();
  await input.fill('Corinthe');
  assert.match(await result.innerText(), /Corinthe/i);
  await input.fill('Corinth');
  assert.match(await result.innerText(), /Corinthe/i);
  const decoded = await page.evaluate(async () => {
    const { CITY_MEDIA } = await import('/src/city-media.js');
    const ctx = new OfflineAudioContext(1, 1, 44100);
    const lengths = [];
    for (const key of ['lyre-at-dusk', 'colonnade', 'foley-clay']) {
      const buffer = await ctx.decodeAudioData(await (await fetch(CITY_MEDIA[key])).arrayBuffer());
      lengths.push(buffer.duration);
    }
    return lengths;
  });
  assert.ok(decoded[0] > 50 && decoded[1] > 15 && decoded[2] > .2);
  assert.deepEqual(errors, []);
  console.log('PASS', count, 'opening pictures, search, four viewports, keyboard and three new clips', decoded);
} finally {
  await browser.close();
}
