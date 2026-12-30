// A Roman date does not break in the middle, so it needs its room: every page of a town under its constitution and of one under the older
// rules, new and after five hundred days, on two phones and a desk. No date sticks out of the box it stands in, no page is wider than the
// screen, and none says “undefined”. What scrolls sideways by itself (a table) is let be.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const PAGES = ['day', 'position', 'advisors', 'water', 'desk', 'government', 'stage', 'posts', 'realm:arms', 'quarter', 'signals', 'feasts', 'realm:gods', 'realm:rome', 'faces', 'familia', 'realm:house', 'people', 'society', 'estate', 'weather', 'almanac', 'tenants', 'land', 'region', 'business', 'realm:trade', 'fair', 'realm:peoples', 'journeys', 'books', 'country', 'resources', 'annals', 'chronicle', 'timeline', 'history', 'provisions', 'economy', 'council'];
/** Opens a page, unfolds all of it, and tells what sticks out. */
const look = async key => {
  __AGER__.open(key); await new Promise(requestAnimationFrame); for (const d of document.querySelectorAll('#modal details')) d.open = true; await new Promise(requestAnimationFrame);
  const modal = document.querySelector('#modal'), body = document.querySelector('#modal-body'), out = [], inline = p => /^(inline|contents)$/.test(getComputedStyle(p).display); if (!modal.offsetParent) return out;
  for (const walk = document.createTreeWalker(modal, NodeFilter.SHOW_TEXT); walk.nextNode();) {
    const n = walk.currentNode; if (!n.data.includes('\u00a0') || !n.parentElement.offsetParent) continue; const r = document.createRange(); r.selectNodeContents(n); const lines = [...r.getClientRects()].filter(q => q.width);
    for (let p = n.parentElement; p !== modal; p = p.parentElement) { if (inline(p)) continue; if (/auto|scroll/.test(getComputedStyle(p).overflowX)) break; const box = p.getBoundingClientRect(); if (lines.some(q => q.right > box.right + 1.5 || q.left < box.left - 1.5)) { out.push(`“${n.data.trim()}” sticks out of ${p.tagName.toLowerCase()}.${p.className}`); break; } }
  }
  const slip = /.{0,40}(\b(undefined|NaN)\b|\[object).{0,20}/i.exec(modal.innerText); if (slip) out.push(`it says “${slip[0]}”`);
  if (body.scrollWidth > body.clientWidth + 1) out.push(`the page is ${body.scrollWidth - body.clientWidth} pixels too wide`); return out;
};
const browser = await chromium.launch(), found = [];
try {
  for (const [width, height] of [[390, 844], [360, 740], [1366, 768]]) for (const old of [false, true]) for (const days of [0, 500]) {
    const phone = width < 700, page = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone }), errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false, graphicsQuality: 'canvas', reducedMotion: true })));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173'); await page.waitForFunction(() => window.__PLAY__);
    await page.evaluate(async ([days, old]) => {
      const [{ startCampaign }, sim, { bundledContent }] = await Promise.all(['new-campaign', 'sim', 'bundled-content'].map(m => import(`/src/${m}.js`)));
      const w = old ? sim.createWorld(240, { content: bundledContent(), rules: 'living', contractRevision: 'contracts-v1' }) : startCampaign('cosa-218', { seed: 240, era: 0 }); for (let i = 0; i < days; i++) sim.advance(w); __PLAY__.start(w);
    }, [days, old]);
    await page.waitForFunction(() => document.querySelector('#welcome').hidden); for (const key of PAGES) found.push(...(await page.evaluate(look, key)).map(what => `${key} at ${width}, day ${days}: ${what}`));
    assert.deepEqual(errors, []); await page.close();
  }
  assert.deepEqual([...new Set(found)], []); console.log('Dates PASS: every date fits its place, on two phones and a desk.');
} finally { await browser.close(); }
