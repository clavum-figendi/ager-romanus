// Every opening of the title screen, begun as a player begins it: the town, its year or its charter, and the government with it.
// Each must be the same world, to the last figure, as the one the unit tests and audits play.
import assert from 'node:assert/strict'; import { chromium } from 'playwright'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
import { openOffline } from './helpers/offline.mjs'; import { pickCampaign } from './helpers/welcome.mjs'; import { stateHash } from '../src/sim.js'; import { scenarios, startCampaign } from '../tools/start-campaign.mjs'; import { TOWNS } from '../src/towns.js'; import { CHARTERS } from '../src/founding.js';
const file = pathToFileURL(resolve(process.env.OFFLINE_CANDIDATE || 'dist/Ager Romanus.html')).href, browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 900 } }), errors = [];
page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ audio: false, graphicsQuality: 'canvas', guide: false })));
const failed = [], fail = m => { failed.push(m); console.log('NOT', m); };
try {
  for (const id of scenarios) for (const [era, charter] of id === 'generated-colony' ? Object.keys(CHARTERS).map(c => [0, c]) : [[0], ...(TOWNS[id]?.eras ?? []).map((_, i) => [i + 1])]) {
    await openOffline(page, file, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => !!window.__AGER__);
    await pickCampaign(page, id);
    if (era) await page.evaluate(n => document.querySelector(`[data-era="${n}"]`).click(), era);
    const seed = Number(await page.locator('#seed').inputValue());
    await page.locator('[data-action="new"]').first().click();
    if (charter) { const d = page.locator('dialog.founding'); await d.waitFor(); await d.locator(`input[value="${charter}"]`).check(); while (await page.locator('[data-found="lots"]').count()) await page.locator('[data-found="lots"]').click(); await page.locator('[data-found="found"]').click(); }
    const got = await page.waitForFunction(() => { const toast = document.querySelector('.toast.error')?.textContent.trim(); if (toast) return { toast }; const w = document.querySelector('#welcome').hidden && __AGER__.snapshot(); return w && { constitution: w.constitution?.id ?? null, scenario: w.options.scenario, year: w.startYearBCE, hash: __AGER__.hash() }; }, null, { timeout: 60000 }).then(h => h.jsonValue(), e => ({ toast: e.message.slice(0, 80) }));
    const year = era ? TOWNS[id].eras[era - 1].start : null;
    if (got.toast || !got.constitution || got.scenario !== id || year && got.year !== year) fail(`${id}${era ? ` ${year}` : ''}: ${JSON.stringify(got)}`); else if (id !== 'generated-colony' && got.hash !== stateHash(startCampaign(id, { seed, era }))) fail(`${id}${era ? ` ${year}` : ''}: another world than the tests play (${got.year}, ${got.constitution})`); else console.log('ok', id, charter ?? '', got.year, got.constitution);
  }
  assert.deepEqual(failed, []); assert.deepEqual(errors, []); console.log('PASS every opening begins with its government');
} finally { await browser.close(); }
