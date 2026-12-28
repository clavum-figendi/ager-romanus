// Every opening as it is drawn: the town from above, from the street and from within a house, on the lightest and on a full level
// of detail, in fair weather and in the rains, without a fault on the page. AGER_TOWNS=cosa-218,colony looks at those alone.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';

const names = process.env.AGER_TOWNS?.split(',') ?? scenarios, browser = await chromium.launch(), wait = { timeout: 180000 }, faults = [];
const eras = name => { const list = []; for (let era = 0; era < 9; era++) try { startCampaign(name, { era, seed: 240 }); list.push(era); } catch { break; } return list; };
try {
  for (const quality of ['low', 'high']) {
    const page = await browser.newPage({ viewport: { width: 640, height: 400 } }); let where = '';
    page.on('pageerror', e => faults.push(`${where}: ${e.message}`)); page.on('console', m => { if (/GL_INVALID|Shader Error/.test(m.text())) faults.push(`${where}: ${m.text().slice(0, 200)}`); });
    await page.addInitScript(q => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ audio: false, guide: false, graphicsQuality: q })), quality);
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173'); await page.waitForFunction(() => window.__PLAY__, null, wait);
    for (const name of names) for (const era of eras(name)) {
      where = `${name}, opening ${era + 1}, ${quality}`;
      const drawn = await page.evaluate(async ([name, era, wet]) => {
        const [{ startCampaign }, { skyOf }] = await Promise.all(['new-campaign', 'scene-model'].map(m => import(`./src/${m}.js`))), w = startCampaign(name, { seed: 240, era });
        for (let d = 0; d < 90 && /rain|storm/.test(skyOf(w)) !== wet; d++) w.day++;
        const { snapshot } = __AGER__; window.__was = __RENDERER__.frames; __PLAY__.start(w); return snapshot().population > 0;
      }, [name, era, quality === 'low']); assert.ok(drawn, where);
      const picture = () => page.waitForFunction(() => !document.querySelector('#opening-vista') && __RENDERER__.frames > window.__was + 1, null, wait).catch(() => faults.push(`${where}: no picture`)); await picture();
      await page.evaluate(() => { window.__was = __RENDERER__.frames; __RENDERER__.setView({ span: 150 }); }); await picture();
      await page.evaluate(() => { window.__was = __RENDERER__.frames; document.querySelector('.scales [data-action="walk"]').click(); }); await page.waitForFunction(() => __RENDERER__.walkInfo?.(), null, wait).catch(() => faults.push(`${where}: no street`)); await picture();
      const home = await page.evaluate(async () => { const [{ interiorPlan, ownHouse }, { BUILDINGS }] = await Promise.all(['interior-plan', 'settlement-catalog'].map(m => import(`./src/${m}.js`))), w = __RENDERER__.world, tile = ownHouse(w, BUILDINGS); if (tile === null) return false; window.__was = __RENDERER__.frames; return !!__RENDERER__.enterInterior(interiorPlan(w, BUILDINGS, tile, { hour: 3, visitors: [] })); }); if (!home) faults.push(`${where}: no house of one’s own`); else await picture();
      if (process.env.AGER_VERBOSE) console.log(where, faults.length);
    }
    await page.close();
  }
  // The packaged page fetches what the sources have at hand: begun as a player begins, its first town comes into view.
  {
    const page = await browser.newPage({ viewport: { width: 640, height: 400 } }); page.on('pageerror', e => faults.push(`packaged: ${e.message}`));
    await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ audio: false, guide: false, graphicsQuality: 'low' })));
    await openOffline(page, pathToFileURL(resolve('dist/Ager Romanus.html')).href); await page.waitForFunction(() => window.__AGER__ && !document.querySelector('#boot'), null, wait);
    await page.locator('[data-action="new"]').first().click(); await page.getByRole('button', { name: /^Enter / }).click();
    await page.waitForFunction(() => !document.querySelector('#opening-vista') && __AGER__.graphics()?.frames > 0, null, wait).catch(async () => faults.push(`packaged: no picture, ${await page.locator('#opening-vista button').textContent().catch(() => 'and no word')}`));
  }
  assert.deepEqual([...new Set(faults)], []); console.log(`PASS every town is drawn: ${names.length} towns`);
} finally { await browser.close(); }
