import { ungoverned } from './helpers/free-page.mjs';
import {openOffline} from './helpers/offline.mjs';
// Characters & stories in the packaged game: Fregellae's Liris bridge petition answered at the
// council, then the career, goals, people and story arc read in the Res gestae panel.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { pickCampaign } from './helpers/welcome.mjs';
import { validateWorld } from '../src/sim.js';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { if (!sessionStorage.getItem('story')) { sessionStorage.setItem('story', '1'); localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, graphicsQuality: 'canvas' })); } });
  await openOffline(page,pathToFileURL(resolve('dist/Ager Romanus.html')).href);
  await pickCampaign(page, 'fregellae-209');
  await ungoverned(page);await page.locator('[data-action="new"]').click(); await page.getByRole('button', { name: /^Enter /, exact: true }).click();
  await page.waitForFunction(() => window.__AGER__?.snapshot().day === 0);
  let w = await page.evaluate(() => __AGER__.snapshot());
  assert.equal(w.options.settlementRevision, 'settlement-v6');
  assert.deepEqual(w.settlement.story.arcs.map(a => a.id), ['liris', 'fregellae-125']);
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  await page.locator('[data-speed="5"]').click();
  await page.waitForFunction(() => __AGER__.snapshot().decisions.some(d => d.kind === 'liris-bridge'), {}, { timeout: 60000 });
  await page.locator('#pause').click();
  if (await page.locator('#modal').isVisible()) await page.keyboard.press('Escape');
  await page.locator('[data-panel="council"]').first().click();
  const petition = page.locator('article.petition').filter({ hasText: 'The Liris bridge lies broken' });
  assert.match(await petition.textContent(), /Hannibal/); assert.doesNotMatch(await petition.textContent(), /Livy|undefined/); assert.match(await petition.locator('.sure').first().innerHTML(), /Livy 26\.9/, 'the source stands behind the disc');
  await petition.locator('[data-choice="ferry"]').click();
  await page.waitForFunction(() => __AGER__.snapshot().settlement.story.arcs[0].stage === 1);
  w = await page.evaluate(() => __AGER__.snapshot());
  assert.deepEqual(w.settlement.story.arcs[0].picks, ['ferry']);
  assert.equal(w.journal.at(-1).command.type, 'decide');
  await page.keyboard.press('Escape');
  await page.locator('.rail button[data-panel="goals"]').click();
  // The town's story is folded under the goals.
  await page.locator('.honours-book > summary').click();
  const story = page.locator('#modal-body .story');
  await story.waitFor();
  const text = await story.textContent();
  for (const s of ['Newly in office', 'This year’s goals', 'Publius Plautius Proculus', 'Patron in Rome', 'The Liris crossing', 'Your choices: Keep the ferry', 'Hasdrubal crosses the Alps, 207 BCE']) assert.ok(text.includes(s), `story panel shows ${s}`);
  assert.equal(await story.locator('.story-person').count(), 4);
  assert.ok(!text.includes('\u2020'), 'invented people carry no mark; only attested ones are linked');
  assert.equal(validateWorld(await page.evaluate(() => __AGER__.snapshot())), true);
  if (process.env.STORY_SHOT) await story.screenshot({ path: process.env.STORY_SHOT });
  assert.deepEqual(errors, []);
  console.log('Story browser PASS: Liris petition answered at the council; career, goals, people and arc in Res gestae.');
} finally { await browser.close(); }
