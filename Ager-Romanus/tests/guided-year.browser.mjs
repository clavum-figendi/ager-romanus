// The guided first year, played with the mouse as its card asks: the well, the street, the council, grain, the watch, the
// fields, the settlers and the vote. Checks on the way that nothing can stand on a street, that the card stays on the map,
// and that what a chapter has not opened yet cannot be used.
import { oldTown } from './helpers/free-page.mjs';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), errors = [];
mkdirSync('artifacts', { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', err => errors.push(err.message));
  await page.addInitScript(() => localStorage.getItem('ager-romanus.settings.v1') ?? localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ audio: false, reducedMotion: true, comitia: false, yearCards: false, feastCards: false })));
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173');
  const guide = page.locator('#guide'), go = page.locator('#guide .fy-go'), world = () => page.evaluate(() => __AGER__.snapshot()), shot = name => page.screenshot({ path: `artifacts/guided-${name}.png` });
  const chapter = title => page.waitForFunction(title => document.querySelector('#guide .fy-head strong')?.textContent === title, title, { timeout: 360000 });
  const step = text => page.waitForFunction(text => document.querySelector('#guide .fy-steps .now')?.textContent.includes(text), text, { timeout: 360000 });
  const shut = async () => { await page.keyboard.press('Escape'); await page.locator('#modal-backdrop').waitFor({ state: 'hidden' }); };
  const at = tile => page.evaluate(id => __AGER__.screenForTile(id), tile);
  /** Lets time run at the fastest speed until the card moves on. */
  const run = async () => { await page.keyboard.press('5'); await go.click(); };

  await oldTown(page);await page.locator('[data-action="new"]').click();
  await page.locator('.briefing-stakes').getByText(/Then the town votes/).waitFor();
  await page.getByRole('button', { name: 'Begin your guided first year' }).click();
  await chapter('Water'); await page.waitForTimeout(1500);
  // Only what the chapter needs is on offer, and the calendar waits for the order.
  assert.equal(await page.locator('[data-category]:not(:disabled)').count(), 1);
  assert.equal(await page.locator('.quick-road').count(), 0, 'roads are drawn from the Roads tray');
  assert.equal(await page.locator('#petition-count').isVisible(), false);
  await page.locator('#pause').click(); await page.waitForTimeout(300);
  assert.equal((await world()).day, 0); assert.match(await page.locator('#toasts').innerText(), /The calendar waits/);

  await go.click(); await page.waitForTimeout(800);
  assert.ok(await guide.isVisible(), 'the card stays while a work is placed');
  await shot('well');
  assert.ok(await page.locator('#city-landmarks [data-tip="Forum"], #city-landmarks button:not([hidden])').first().isVisible(), 'and so does the forum');
  const map = (await world()).map.tiles, before = (await world()).journal.length;
  const street = await page.evaluate(ids => ids.map(id => ({ id, ...__AGER__.screenForTile(id) })).find(p => p.x > 480 && p.x < 900 && p.y > 200 && p.y < 420), map.filter(t => t.road && !t.building).map(t => t.id));
  await page.mouse.move(street.x, street.y); await page.waitForTimeout(400);
  assert.match(await page.locator('#hover-card').innerText(), /A street runs here/); await shot('refused');
  await page.mouse.click(street.x, street.y); assert.equal((await world()).journal.length, before, 'no well on a street');
  const pin = await page.locator('#guide-pins span').first().boundingBox(), site = { x: pin.x + pin.width / 2, y: pin.y + pin.height * 1.4 };
  await page.mouse.move(site.x, site.y); await page.waitForTimeout(400);
  assert.match(await page.locator('#hover-card').innerText(), /may stand here/); await shot('allowed');
  await page.mouse.click(site.x, site.y); await step('built'); await page.keyboard.press('Escape');
  // A click on the map used to put the quest away.
  await page.mouse.click(640, 420); await page.waitForTimeout(300); assert.ok(await guide.isVisible(), 'the card stays while a parcel is inspected'); await shot('stays');
  await page.keyboard.press('Escape'); await run();

  await chapter('Streets'); await go.click(); await page.waitForTimeout(900);
  assert.equal(await page.locator('#guide-pins span:not([hidden])').count(), 2); await shot('street');
  await page.locator('[data-action="commission-road"]').click(); await step('The street is'); await run();

  await chapter('The council'); await run(); await step('Answer one'); await shot('council'); await go.click();
  await page.locator('#modal [data-decision]:not(:disabled)').first().click(); if (await page.locator('#modal-backdrop').isVisible()) await shut();

  await chapter('Grain'); await go.click(); await page.locator('#modal').getByText('Standing public ration').waitFor(); await shut();
  await step('Buy grain'); await go.click(); await shot('trade');
  await page.locator('#modal [data-action="settings"], #modal .itinerary').first().waitFor();
  await page.evaluate(() => { const input = document.querySelector('#modal .itinerary input[type="number"]'); input.value = 100; input.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.locator('#modal .itinerary').getByRole('button', { name: /hire|send|order|buy/i }).first().click(); if (await page.locator('#modal-backdrop').isVisible()) await shut();
  await step('on the road'); await run();
  await step('standing public ration'); await go.click(); await page.locator('[data-policy="ration"]').check(); await shut();

  await chapter('Fire and sickness'); await go.click(); await page.waitForTimeout(800);
  const post = await page.locator('#guide-pins span').first().boundingBox(); await page.mouse.click(post.x + post.width / 2, post.y + post.height * 1.4);
  await chapter('Fields and sky'); await page.keyboard.press('Escape'); await go.click(); await page.waitForTimeout(1500); await shot('country'); assert.ok(await guide.isVisible(), 'and in the country');
  await step('weather'); await go.click(); await shut(); await page.locator('[data-view-level="city"]').click(); await step('harvest'); await run();

  await chapter('Settlers'); await go.click(); await page.locator('.settlers').waitFor(); await shot('settlers'); await shut(); await step('day'); await run();
  // The games and the speech: the plan is given as a play, the speech without timing the pauses.
  await chapter('In the public eye'); await go.click(); await page.locator('#modal-body [data-action="games"]').click();
  await page.locator('.stage-plan input[value="comedy"]').check({ force: true }); await page.locator('.stage-plan [data-go="play"]').click();
  await page.waitForFunction(() => window.__AGER_PLAY__, null, { timeout: 90000 }); await shot('play'); await page.keyboard.press('Escape'); await page.locator('.played [data-x]').click();
  await step('Call the people'); await go.click(); await page.locator('#modal-body [data-action="contio"]').click();
  await page.waitForFunction(() => window.__AGER_CONTIO__, null, { timeout: 90000 }); await page.locator('[data-plain]').check(); await shot('speech');
  for (const voice of [0, 0, 1, 1, 2]) { await page.locator(`[data-voice="${voice}"]`).click(); await page.locator('[data-next]').click(); }
  await page.locator('[data-end]').click();
  await chapter('The reckoning'); await go.click(); await shut(); await step('stand for'); await go.click();
  await page.evaluate(() => { const form = document.querySelector('form[data-society-command="platform"]'); for (let el = form; el; el = el.parentElement) if (el.tagName === 'DETAILS') el.open = true; });
  await page.locator('form[data-society-command="platform"] button').first().click(); if (await page.locator('#modal-backdrop').isVisible()) await shut();
  await step('town votes'); await run();
  await page.waitForFunction(() => !document.querySelector('#guide').classList.contains('first-year'), null, { timeout: 540000 });
  await page.locator('.fy-verdict').getByText(/you keep your seat|another holds your seat/).waitFor(); await shot('judged'); await shut();
  assert.equal(await page.locator('[data-category]:disabled').count(), 0, 'after the year everything is open');
  assert.ok((await world()).day >= 355);
  assert.deepEqual(errors, []);
} catch (error) { for (const p of browser.contexts().flatMap(c => c.pages())) await p.screenshot({ path: 'artifacts/guided-failure.png' }).catch(() => {}); throw error; } finally { await browser.close(); }
