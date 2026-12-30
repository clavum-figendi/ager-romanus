// The first days at Cosa in the built page, on the painted map: the desk, a visit, a proposal, and a clock that stops for you.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';
import { firstCaller } from './helpers/welcome.mjs';

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), faults = [];
page.on('pageerror', e => faults.push(e.message)); await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, coram: false, graphicsQuality: 'canvas' })));
const click = selector => page.evaluate(s => { const el = document.querySelector(s); if (!el) throw Error('missing ' + s); el.click(); }, selector);
const open = async key => { await page.evaluate(k => { const b = document.createElement('button'); b.dataset.panel = k; document.body.append(b); b.click(); b.remove(); }, key); await page.waitForTimeout(300); };
const title = () => page.locator('#modal-title').textContent(), body = () => page.locator('#modal-body').textContent();
try {
  await openOffline(page, new URL('../dist/Ager Romanus.html', import.meta.url).href); await page.waitForSelector('#welcome:not([hidden])', { timeout: 120000 }); await page.waitForTimeout(3000);
  await click('[data-action="new"]'); await page.waitForSelector('dialog.campaign-briefing', { timeout: 120000 });
  assert.match(await page.locator('dialog.campaign-briefing').textContent(), /quaestor in his first year.*You may bring before the council: public money/s);
  await click('dialog.campaign-briefing .cta'); await page.waitForTimeout(1500);
  assert.ok(await firstCaller(page) >= 3, 'the first days are quiet'); await open('desk'); assert.match(await body(), /Your door|Go and see/); await click('.pl-ways [data-order]');
  await open('government'); assert.match(await body(), /What you may bring/); await page.evaluate(() => document.querySelector('[data-order-form="polity.propose"]').requestSubmit()); await page.waitForTimeout(400);
  await open('day'); const parts = await page.locator('.pl-parts li.taken').count(); assert.ok(parts >= 2, `${parts} parts of the day are taken`);
  // The vote on what you brought stops the days first, with somebody who says how it went.
  const passing = async () => { await open('day'); await click('[data-action="quiet-days"]'); await page.waitForFunction(() => !document.querySelector('#modal-backdrop').hidden || document.querySelector('#answer-card'), null, { timeout: 120000 }); return page.locator('#answer-card').count(); };
  let said = ''; for (let i = 0; i < 6 && !/for, \d+ against/.test(said); i++) { assert.ok(await passing()); said = await page.locator('#answer-card').textContent(); await click('[data-action="answer-close"]'); } assert.match(said, /for, \d+ against/); for (let i = 0; i < 8 && await passing(); i++) await click('[data-action="answer-close"]');
  assert.match(await title(), /Today|Matters|decides|changes|ending/);
  // Every page of a register keeps the register's tabs: the night watch, the garrison and the timeline stand beside their neighbours.
  for (const [first, ...rest] of [['realm:arms', 'quarter', 'signals'], ['familia', 'realm:house'], ['estate', 'country', 'almanac', 'tenants', 'land'], ['annals', 'chronicle', 'timeline']]) {
    await open(first); for (const key of [...rest, first]) { await click(`#farm-switch [data-panel="${key}"]`); await page.waitForTimeout(200); assert.equal(await page.locator('#farm-switch [aria-pressed=true]').getAttribute('data-panel'), key); assert.equal(await page.locator('#hub-tabs [aria-selected=true]').count(), 1); }
  }
  // A page that was joined to another opens the one that took it in.
  for (const [was, is] of [['posts', 'Garrison & walls'], ['feasts', 'Feasts & vows'], ['economy', 'Accounts & stores'], ['provisions', 'Your estate']]) { await open(was); assert.equal(await title(), is); }
  // The registers: the dilectus, the vote at Rome and the other ledgers, each a tap away, and a link that opens the right one.
  await open('society'); assert.match(await title(), /Civic registers/); assert.match(await body(), /Dilectus/); assert.equal(await page.locator('.ledger-nav button').count(), 5);
  for (const id of ['households', 'land', 'rites', 'letters', 'service']) { await click(`.ledger-nav [data-ledger="${id}"]`); assert.equal(await page.locator('details.governance-section[open]:visible').first().isVisible(), true); }
  await open('region'); await click('[data-goto-ledger="letters"]'); await page.waitForTimeout(300); assert.match(await page.locator('#modal-body details.governance-section[open] > summary').first().textContent(), /Letters/);
  await page.setViewportSize({ width: 320, height: 640 });
  for (const key of ['day', 'desk', 'society', 'government', 'faces', 'familia', 'books', 'country', 'journeys']) { await open(key); const [inner, outer] = await page.evaluate(() => { const m = document.querySelector('#modal-body'); return [m.scrollWidth, m.clientWidth]; }); assert.ok(inner <= outer, `${key} fits 320 pixels`); }
  assert.deepEqual(faults, []); console.log('Governed town UI PASS');
} finally { await browser.close(); }
