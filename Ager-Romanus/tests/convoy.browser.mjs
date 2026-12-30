import { oldTown } from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';
import { TOWNS } from '../src/towns.js';
/** Every neighbour that any opening has. */
const neighbours = [...new Set(scenarios.flatMap(id => Array.from({ length: 1 + (TOWNS[id]?.eras?.length ?? 0) }, (_, era) => startCampaign(id, { seed: 1, era }).neighbors.map(n => n.name)).flat()))];
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(30000);
  await page.addInitScript(quality => localStorage.setItem('ager-romanus.settings.v1',
    JSON.stringify({graphicsQuality: quality, reducedMotion:true})), 'canvas');
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.log(e.message); });
  page.on('console', m => {
    if (m.type() === 'error' && m.text().includes('Shader Error')) errors.push(m.text().slice(0,500));
  });
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173');
  await oldTown(page);await page.locator('[data-action="new"]').click();
  await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  await page.evaluate(()=>__AGER__.open('region'));
  const click=selector=>page.locator('.itinerary '+selector).click();
  await click('[data-stop="1"]');
  await page.fill('[data-target]','750');
  await click('[data-fill="days"]');
  await page.screenshot({path:'artifacts/convoy.png'});
  await page.fill('[data-limit]','1');
  const hash=await page.evaluate(()=>__AGER__.hash());
  await click('[data-hire]');
  assert.equal(await page.evaluate(()=>__AGER__.hash()),hash);
  await page.fill('[data-limit]','1200');
  const before=await page.evaluate(()=>__AGER__.snapshot());
  await click('[data-hire]');
  const after=await page.evaluate(()=>__AGER__.snapshot());
  assert.equal(after.shipments.slice(before.shipments.length).reduce((a,s)=>a+s.quantity,0),750);
  await page.locator('.it-receipts').waitFor();
  await page.screenshot({path:'artifacts/manifest.png'});
  await page.setViewportSize({width:390,height:844});
  await click('[data-stop="2"]');
  await page.screenshot({path:'artifacts/convoy-phone.png'});
  assert.ok(await page.locator('.itinerary').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  // Each name stays whole on its button, and each button on the map: “Grumentum” had lost its last letter to a second line, and “Hippo Diarrhytus” hung over the edge.
  const spoilt = await page.evaluate(names => {
    const chart = document.querySelector('.it-chart'), box = chart.getBoundingClientRect(), out = [];
    for (const button of chart.querySelectorAll('[data-stop]')) {
      const text = button.firstChild, own = text.data;
      for (const name of names) {
        text.data = name; const at = button.getBoundingClientRect(); if (at.left < box.left - 1 || at.right > box.right + 1) out.push(`${name} leaves the map`);
        for (const word of name.matchAll(/\S+/g)) { const range = document.createRange(); range.setStart(text, word.index); range.setEnd(text, word.index + word[0].length); const own = range.getBoundingClientRect(); if (new Set([...range.getClientRects()].map(r => Math.round(r.top))).size > 1) out.push(`${name} is broken`); if (own.left < at.left || own.right > at.right) out.push(`${name} sticks out of its button`); }
      }
      text.data = own;
    }
    return out;
  }, neighbours);
  assert.ok(neighbours.length > 80); assert.deepEqual(spoilt, []);
  assert.deepEqual(errors,[]);
  console.log('Carriers dispatched and mobile map checked.');
} finally { await browser.close(); }
