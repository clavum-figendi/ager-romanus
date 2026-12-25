import { ungoverned } from './helpers/free-page.mjs';
import {openOffline} from './helpers/offline.mjs';
// Lessons in the packaged game: the ladder on the title screen, lesson 1 played through the
// interface with only its tools shown, the completion panel, lesson 2's wider interface, and
// progress kept across a reload. Then a real campaign shows its goals and standing.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { pickCampaign } from './helpers/welcome.mjs';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.getItem('lessons')) { sessionStorage.setItem('lessons', '1'); localStorage.clear(); localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: true, audio: false, graphicsQuality: 'canvas' })); } });
  await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
  await page.waitForFunction(() => !!window.__AGER__);
  assert.equal(await page.locator('.lesson-step').count(), 7);
  assert.match(await page.locator('.lesson-step.next').textContent(), /A well and a street/);

  await page.locator('.lesson-ladder summary').click();
  await page.locator('[data-lesson="lesson-1"]').click();
  await page.locator('#modal-title', { hasText: 'Lesson 1' }).waitFor();
  await page.locator('#modal [data-action="close"]').first().click();
  // Only the lesson's tools, panels and views are offered.
  const visible = sel => page.locator(sel).evaluateAll(es => es.filter(e => e.offsetParent !== null).map(e => e.dataset.panel || e.dataset.viewLevel || e.dataset.tool));
  assert.deepEqual((await visible('.rail [data-panel]')).sort(), ['goals', 'history', 'settings']);
  // A map switch with one position is no switch.
  assert.deepEqual(await visible('.scales [data-view-level]'), []);
  assert.match(await page.locator('#goals-card').textContent(), /0\/3/);

  const at = (x, y) => y * 28 + x, click = async id => { const p = await page.evaluate(i => __AGER__.screenForTile(i), id); await page.mouse.click(p.x, p.y); };
  await page.locator('[data-category]').first().click();
  const tray = await page.locator('#build-tray [data-tool]').evaluateAll(es => es.map(e => e.dataset.tool));
  assert.ok(tray.every(t => ['road', 'well'].includes(t)), `lesson tray: ${tray}`);
  const pick = async tool => { for (const c of await page.locator('[data-category]').all()) { await c.click(); const b = page.locator(`#build-tray [data-tool="${tool}"]`); if (await b.count()) { await b.click(); return; } } throw new Error(`no ${tool}`); };
  await pick('well'); await click(at(14, 15));
  const drag = async (a, z) => { if (!await page.locator('#build-tray [data-tool="road"]').isVisible()) await page.locator('[data-category="routes"]').click(); await page.locator('#build-tray [data-tool="road"]').click(); const p = await page.evaluate(i => __AGER__.screenForTile(i), a), q = await page.evaluate(i => __AGER__.screenForTile(i), z); await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(q.x, q.y, { steps: 12 }); await page.mouse.up(); await page.locator('[data-action="commission-road"]').click(); };
  await drag(at(13, 17), at(13, 20)); await drag(at(9, 17), at(12, 17)); await drag(at(14, 17), at(16, 17));
  await page.keyboard.press('Escape');
  await page.locator('[data-speed="20"]').click(); if ((await page.locator('#pause').getAttribute('aria-label')) === 'Resume') await page.locator('#pause').click();
  await page.locator('#modal .lesson-done').waitFor({ timeout: 90000 });
  assert.match(await page.locator('#goals-card').textContent(), /3\/3/);
  await page.locator('#modal [data-lesson="lesson-2"]').click();
  await page.locator('#modal-title', { hasText: 'Lesson 2' }).waitFor();
  await page.locator('#modal [data-action="close"]').first().click();
  assert.deepEqual((await visible('.rail [data-panel]')).sort(), ['economy', 'goals', 'history', 'people', 'settings']);

  await page.reload(); await page.waitForFunction(() => !!window.__AGER__);
  if (!(await page.locator('#welcome').isVisible())) await page.locator('[data-action="menu"]').first().click().catch(() => {});
  await page.waitForFunction(() => document.querySelector('.lesson-step.done'));
  assert.match(await page.locator('.lesson-step.next').textContent(), /The first harvest/, 'progress survives a reload');

  // A real campaign: the whole interface, the term's goals and standing.
  await pickCampaign(page, 'colony'); await ungoverned(page);await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  assert.ok((await visible('.rail [data-panel]')).length >= 7, 'campaign shows every hub');
  assert.match(await page.locator('#goals-card').textContent(), /Goals 0\/\d · [\w ]+ \d+/);
  await page.locator('#goals-card .goals-head').click();
  assert.match(await page.locator('#modal-body').textContent(), /Grow to 650 residents[\s\S]*Standing/);
  assert.deepEqual(errors, []);
  console.log('Lessons: ladder, gated lesson 1 played to completion, lesson 2, progress after reload, campaign goals: OK');
} finally { await browser.close(); }
