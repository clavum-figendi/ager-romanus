// The Back button of a phone closes what is open, one thing at a time, and leaves only when nothing is left and it has said so.
// On a desk a browser takes an Escape that no page has seen for the same request, so that is how it is pressed here.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch(), url = process.env.GAME_URL || 'http://127.0.0.1:4173', wait = { timeout: 120000 }, LEAVES = 'Press Back once more to leave the game.';
/** `guards()`: how many requests to close the page waits for itself; those of an open dialog are the browser's. `shut(n)`: until the page has heard that the nth dialog is closed, which it does a moment after. */
async function open(options) {
  const page = await browser.newPage(options), errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.guards = window.closes = 0; document.addEventListener('close', () => window.closes++, true); const Watcher = window.CloseWatcher;
    window.CloseWatcher = class extends Watcher { constructor(...given) { super(...given); window.guards++; this.addEventListener('close', () => window.guards--); } };
    addEventListener('keydown', ev => { if (ev.isTrusted && ev.key === 'Escape') ev.stopImmediatePropagation(); }, true);
  });
  await page.goto(url); await page.waitForFunction(() => window.__AGER__ && !document.querySelector('#boot'), null, wait);
  return { page, errors, back: () => page.keyboard.press('Escape'), guards: () => page.evaluate(() => window.guards), shut: n => page.waitForFunction(n => window.closes === n, n, wait), seen: selector => page.locator(selector).first().isVisible() };
}
try {
  const { page, errors, back, guards, shut, seen } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), leaving = page.getByText(LEAVES).last();
  // ── The title page ──
  assert.equal(await guards(), 0, 'whoever has not touched the page is not held back');
  await page.locator('.welcome-options > summary').tap(); assert.equal(await guards(), 1); await back(); assert.equal(await page.locator('.welcome-options').evaluate(d => d.open), false);
  await page.locator('#welcome [data-panel="settings"]').tap(); assert.ok(await seen('#modal')); await back(); assert.equal(await seen('#modal'), false);
  await page.locator('#show-map').tap(); assert.ok(await seen('#town-atlas')); await back(); await shut(1); assert.equal(await seen('#town-atlas'), false, 'a dialog is closed by the browser'); assert.equal(await seen('.toast'), false);
  await back(); await leaving.waitFor(); assert.equal(await guards(), 0, 'the next one leaves');
  await page.evaluate(() => document.querySelector('#show-map').click()); assert.ok(await seen('#town-atlas')); await back(); await shut(2); assert.equal(await seen('#town-atlas'), false, 'a dialog that opened by itself is closed'); assert.equal(await guards(), 1, 'and only then does the page ask again');
  await page.locator('.welcome-options > summary').tap(); await back(); assert.equal(await page.locator('.welcome-options').evaluate(d => d.open), false);
  // ── A scene that fills the window ──
  await page.locator('#pastimes').tap(); await page.locator('[data-pastime="race"]').tap(); await page.locator('.stage-plan [data-go]').tap(); await page.waitForFunction(() => window.__AGER_RACE__?.race.time > .5, null, wait);
  await back(); await page.getByRole('heading', { name: 'The race is held' }).waitFor(); await page.getByRole('button', { name: 'Give up the race' }).tap(); await page.locator('.stage-plan').waitFor(wait); await page.locator('.stage-plan [data-x]').tap(); if (await seen('dialog[open]')) await back(); assert.equal(await seen('dialog[open]'), false);
  // ── The town ──
  await page.locator('[data-action="new"]').tap(); await page.getByRole('button', { name: /^Enter / }).waitFor(wait);
  const cards = () => page.locator('.about-card').count(), arrival = page.locator('dialog[open] .sure').first(); await arrival.tap(); assert.equal(await cards(), 1); await back(); assert.deepEqual([await cards(), await seen('dialog[open]')], [0, true], 'what explains something goes before the dialog in which it stands');
  await back(); assert.equal(await seen('dialog[open]'), false); await page.waitForFunction(() => document.body.classList.contains('playing'), null, wait);
  // The desk is empty on the first day, since nobody has business with you yet; on the page of the day there are names from the start.
  await page.locator('.rail [data-panel="day"]').tap(); await page.locator('#modal-body .pl-name:visible').first().tap(); await page.locator('.about-card [data-about]').first().tap(); for (const left of [2, 1, 0]) { assert.equal(await cards(), left); assert.ok(await seen('#modal'), 'a card goes before its page'); await back(); } assert.equal(await seen('#modal'), false);
  await page.locator('.rail [data-panel="settings"]').tap(); assert.ok(await seen('#modal')); await back(); assert.equal(await seen('#modal'), false);
  for (const sheet of ['build', 'time']) { await page.locator(`[data-sheet="${sheet}"]`).tap(); assert.equal(await page.evaluate(() => document.body.dataset.sheet), sheet); await back(); assert.equal(await page.evaluate(() => document.body.dataset.sheet), undefined, `${sheet} is folded`); }
  const scale = () => page.evaluate(() => document.querySelector('.scales [data-view-level][aria-pressed="true"]')?.dataset.viewLevel);
  for (const level of ['hinterland', 'world']) { await page.locator(`.scales [data-view-level="${level}"]`).tap(); await page.waitForFunction(v => document.querySelector(`.scales [data-view-level="${v}"]`).ariaPressed === 'true', level, wait); await back(); assert.equal(await scale(), 'city', `from ${level} to the town`); }
  await page.locator('.scales [data-action="walk"]').tap(); await page.waitForFunction(() => document.body.classList.contains('walk'), null, wait); await back(); assert.equal(await page.evaluate(() => document.body.classList.contains('walk')), false, 'back on the map');
  assert.equal(await guards(), 1); while (await guards()) await back(); await leaving.waitFor(); assert.ok(await page.evaluate(() => document.body.classList.contains('playing')));
  assert.deepEqual(errors, []); await page.close();
  // ── On a desk there is no such button: Escape stays with the game ──
  const desk = await open({ viewport: { width: 1280, height: 800 } }); await desk.page.locator('.welcome-options > summary').click(); assert.equal(await desk.guards(), 0); await desk.page.close();
} finally { await browser.close(); }
console.log('back button: ok');
