// Both routes into the new foundations. Include the two later starts on the
// same map pin so that a change to the selector cannot hide either campaign.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { enter, pickCampaign } from './helpers/welcome.mjs';
import { openOffline } from './helpers/offline.mjs';

const browser = await chromium.launch({ args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
try {
  for (const [id, town, year] of [['tarracina-329', 'Tarracina', 329], ['fregellae-328', 'Fregellae', 328]]) {
    const page = await browser.newPage({ viewport: { width: 1380, height: 848 } });
    page.setDefaultTimeout(105000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (/GL_INVALID_|Shader Error/.test(m.text())) errors.push(m.text()); });
    await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false })));
    const click = sel => page.locator(sel).first().click();
    const picture = async key => {
      if (process.env.VIEWS) await page.screenshot({ path: `${process.env.VIEWS}/${id}-${key}.jpg`, quality: 92 });
    };
    try {
      if (process.env.GAME_URL) await page.goto(process.env.GAME_URL);
      else await openOffline(page, new URL('../dist/Ager Romanus.html', import.meta.url).href);
      await page.waitForFunction(() => !!window.__AGER__);
      await pickCampaign(page, id);
      assert.equal(await page.locator('#scenario').inputValue(), id);
      if (year === 328) {
        await click('.office-picker summary');
        await click('.office-picker [data-era="1"]');
        assert.equal(await page.locator('#scenario').inputValue(), 'fregellae-209');
        assert.match(await page.locator('#place-card .province').innerText(), /177 BCE/);
      }
      await click('#show-years');
      const input = page.locator('.openings input');
      await input.fill(town);
      if (year === 328) assert.deepEqual(await page.locator('.life-list button').filter({ hasText: /Fregellae/ }).locator('time').allTextContents(), ['328 BCE', '209 BCE', '177 BCE']);
      await input.fill(town + ' ' + year);
      await page.locator('.life-land img').evaluate(img => img.decode());
      await page.setViewportSize({ width: 375, height: 740 });
      const fits = await page.locator('[data-choose]').evaluate(async el => {
        const d = el.closest('dialog');
        await Promise.all(d.getAnimations().map(a => a.finished.catch(() => {})));
        const r = el.getBoundingClientRect();
        return d.scrollWidth <= d.clientWidth + 1 && r.bottom <= innerHeight + 1 && r.top >= 0;
      });
      assert.ok(fits);
      await picture('mobile');
      await click('[data-choose]');
      await page.setViewportSize({ width: 1380, height: 848 });
      assert.equal(await page.locator('#scenario').inputValue(), id);
      await click('[data-action=new]');
      await page.locator('dialog.arrival').waitFor();
      await page.locator('dialog.arrival').evaluate(async d => {
        await Promise.all([...d.querySelectorAll('img')].map(i => i.decode()));
        await Promise.all(d.getAnimations().map(a => a.finished.catch(() => {})));
      });
      await picture('arrival');
      await enter(page);
      const s = await page.evaluate(() => {
        const w = __AGER__.snapshot();
        return [w.constitution.id, w.constitution.phase, w.startYearBCE, w.population, w.map.width];
      });
      assert.deepEqual(s, [id, 'founding', year, year === 329 ? 280 : 320, 96]);
      console.log('Founded', ...s);
      await page.waitForFunction(() => __AGER__.graphics().frames && __AGER__.graphics().artReady);
      const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))));
      await settle();
      await picture('town');
      await click('.scales [data-action=walk]');
      await page.waitForFunction(() => __AGER__.walk() !== null);
      await settle();
      await picture('street');
      const before = await page.evaluate(() => __AGER__.walk().heading);
      await page.mouse.move(650, 417);
      await page.mouse.down({ button: 'right' });
      await page.mouse.move(756, 417, { steps: 5 });
      await page.mouse.up({ button: 'right' });
      await settle();
      assert.ok(Math.abs((await page.evaluate(() => __AGER__.walk().heading)) - before) > .1);
      await picture('court');
      assert.deepEqual(errors, []);
      console.log(id, 'map, chronology, phone, arrival, 3D town, street and camera passed');
    } catch (err) {
      await picture('failure');
      console.error(errors, (await page.locator('body').innerText()).slice(0, 510));
      throw err;
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
