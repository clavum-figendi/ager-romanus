// Lessons in the packaged game: the ladder on the title screen, the first lesson played through the interface with only
// its own pages shown, the page that closes it, the wider interface of the next, and progress kept across a reload. Then
// a campaign with its goals.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { openOffline } from './helpers/offline.mjs';
import { pickCampaign } from './helpers/welcome.mjs';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.getItem('lessons')) { sessionStorage.setItem('lessons', '1'); localStorage.clear(); localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: true, audio: false, graphicsQuality: 'canvas' })); } });
  await openOffline(page, pathToFileURL(resolve('dist/Ager Romanus.html')).href);
  await page.waitForFunction(() => !!window.__AGER__);
  assert.equal(await page.locator('.lesson-step').count(), 8);
  assert.match(await page.locator('.lesson-step.next').textContent(), /A day at Cosa/);
  await page.locator('.lesson-ladder summary').click(); await page.locator('[data-lesson="lesson-1"]').click();
  await page.locator('#modal-title', { hasText: 'Lesson 1' }).waitFor(); assert.ok(await page.locator('#modal .lesson-painting').isVisible());
  await page.locator('#modal [data-action="close"]').first().click();
  // Only the lesson's pages and views are offered, and nothing to build.
  const visible = sel => page.locator(sel).evaluateAll(es => es.filter(e => e.offsetParent !== null).map(e => e.dataset.panel || e.dataset.viewLevel || e.dataset.tool));
  const rail = async () => (await visible('.rail [data-panel]')).sort();
  assert.deepEqual(await rail(), ['day', 'desk', 'goals', 'history', 'settings']); assert.deepEqual(await visible('.scales [data-view-level]'), []); assert.deepEqual(await visible('[data-category]'), []);
  assert.match(await page.locator('#goals-card').textContent(), /0\/4/);
  const open = key => page.locator(`.rail [data-panel="${key}"]`).click(), close = () => page.locator('#modal [data-action="close"]').first().click();
  await open('day'); assert.match(await page.locator('#modal-body').textContent(), /Dawn.*Morning.*Afternoon.*Evening/s); await close();
  // The matter of the chest: go and look, then settle it with what was seen.
  // Only the most urgent matter lies open; the others are a line each.
  const unfold = async () => { const line = page.locator('#modal-body details:not([open]) > summary', { hasText: 'The chest does not balance' }); if (await line.count()) await line.click(); };
  await open('desk'); await unfold(); const chest = page.locator('.pl-card', { hasText: 'The chest does not balance' }); await chest.locator('.pl-ways [data-order]').first().click(); await page.waitForTimeout(400);
  await page.evaluate(() => __AGER__.advance?.(1)); await page.waitForTimeout(400); await open('desk').catch(() => {}); await unfold();
  await page.locator('.pl-card', { hasText: 'The chest does not balance' }).locator('.pl-choices [data-order]:not([aria-disabled="true"])').first().click(); await page.waitForTimeout(400);
  for (let i = 0; i < 5 && (await page.locator('#modal-backdrop').isVisible() || await page.locator('#answer-card').count()); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  assert.match(await page.locator('#goals-card').textContent(), /3\/4/);
  // Time stops when somebody needs you, as the lesson says: whoever only wants the week to pass sets it going again.
  const over = page.locator('#modal .lesson-done'); await page.locator('[data-speed="5"]').click();
  for (let i = 0; i < 180 && !await over.isVisible(); i++) { if (await page.locator('#modal-backdrop').isVisible()) await page.keyboard.press('Escape'); else if ((await page.locator('#pause').getAttribute('aria-label')) === 'Resume') await page.locator('#pause').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(500); }
  await over.waitFor({ timeout: 5000 }); assert.match(await page.locator('#goals-card').textContent(), /4\/4/);
  await page.locator('#modal [data-lesson="lesson-2"]').click(); await page.locator('#modal-title', { hasText: 'Lesson 2' }).waitFor(); await close();
  assert.deepEqual(await rail(), ['day', 'desk', 'faces', 'goals', 'history', 'settings']);

  await page.waitForTimeout(2000);                                          // Chrome writes what a page of a file keeps a moment later
  await page.reload(); await page.waitForFunction(() => !!window.__AGER__);
  // Either the title page comes, or the campaign that was open: then the menu leads there.
  for (let i = 0; i < 40 && !await page.locator('.lesson-step.done').count(); i++) { if (!await page.locator('#welcome').isVisible()) await page.locator('[data-action="menu"]').first().click({ timeout: 1000 }).catch(() => {}); await page.waitForTimeout(500); } assert.match(await page.locator('.lesson-step.next').textContent(), /Somebody must agree/, 'progress survives a reload');

  // A campaign: every register, and what one might aim at.
  await pickCampaign(page, 'cosa-218'); await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter / }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0); if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  assert.ok((await visible('.rail [data-panel]')).length >= 7, 'a campaign shows every register'); assert.match(await page.locator('#goals-card').textContent(), /Of ordinary standing 50/); assert.ok(await page.locator('#goals-card .aim-rings i').count() >= 2, 'how near each aim is stands beside the name');
  await page.locator('#goals-card .goals-head').click(); const goals = await page.locator('#modal-body').textContent();
  assert.match(goals, /What you might aim at[\s\S]*Your name in the town/); assert.doesNotMatch(goals, /Career|Dignitas|This year’s goals|faction/);
  assert.deepEqual(errors, []);
  console.log('Lessons: ladder, first lesson played to its end, the next one, progress after a reload, goals of a campaign: OK');
} finally { await browser.close(); }
