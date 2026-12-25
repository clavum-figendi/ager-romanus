import { oldTown } from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser = await chromium.launch({headless:true});
try {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({
    graphicsQuality:'canvas', guide:false, audio:false, reducedMotion:true
  })));
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173');
  await oldTown(page);await page.click('[data-action="new"]');
  await page.getByRole('button',{name:/^Enter /}).click();
  const press = key => page.keyboard.press(key);
  const search = async text => {
    await press('Control+k');
    await page.fill('#palette-input', text);
    await press('Enter');
  };
  await search('Water supply');
  await page.click('#hub-tabs [data-panel="advisors"]');
  await press('End');
  assert.equal(await page.locator('#hub-tabs button').count(), 4);
  assert.equal(await page.locator('#hub-tabs :focus').getAttribute('aria-label'), 'Farming');
  for (const view of ['weather','almanac','provisions']) {
    await page.click(`#farm-switch [data-panel="${view}"]`);
    assert.equal(await page.locator('#hub-tabs [aria-selected=true]').getAttribute('data-panel'),view);
  }
  await page.locator('#hub-tabs [aria-selected=true]').focus();
  await press('ArrowRight');
  assert.equal(await page.locator('#hub-tabs :focus').getAttribute('data-panel'), 'advisors');
  await press('Escape');
  await search('Build: Water');
  await page.locator('#build-tray [data-tool="well"]').waitFor();
  await press('Escape');
  await search('Fire risk');
  assert.equal(await page.locator('[data-overlay="risk"]').getAttribute('aria-pressed'), 'true');
  await search('Landscape');
  await search('Build well');
  await page.locator('#placement:not([hidden])').waitFor();
  const before = await page.evaluate(() => __AGER__.hash());
  await press('p');
  await page.locator('#photo-save').waitFor();
  await page.mouse.click(180,420);
  assert.equal(await page.evaluate(() => __AGER__.hash()), before);
  for (const view of ['city','hinterland','world']) {
    if (view !== 'city') {
      await page.click(`.scales [data-view-level="${view}"]`);
      await search('Picture mode');
    }
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#photo-save')]);
    assert.ok(download.suggestedFilename().endsWith(`-${view}-day-0.png`));
    const data = [];
    for await (const chunk of await download.createReadStream()) data.push(chunk);
    const png = Buffer.concat(data);
    assert.equal(png.toString('ascii', 1, 4), 'PNG');
    assert.ok(png.length > 10000, 'expected a rendered map');
    await press('Escape');
    assert.ok(await page.locator('#photo-save').isHidden());
  }
  await page.click('.scales [data-view-level="city"]');
  for (const width of [320,390,1280]) {
    await page.setViewportSize({width,height:800});
    for (const hub of ['town','people','council','trade','records']) {
      await page.click(`.rail [data-hub="${hub}"]`);
      const tabs = page.locator('#hub-tabs button');
      for (let i=0; i<await tabs.count(); i++) {
        const tab = tabs.nth(i);
        await tab.click();
        assert.equal(await tab.getAttribute('aria-selected'), 'true');
        assert.ok(await tab.locator('span').isVisible());
        const overflow = await page.locator('#modal-body').evaluate(el => el.scrollWidth-el.clientWidth);
        assert.ok(overflow <= 1, `${width} ${await tab.innerText()} overflows by ${overflow}px`);
      }
      await press('Escape');
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
