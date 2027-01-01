// Nothing that lies on a map lies over anything else: the bars of the page, the knock, the key of a lens, the finder and the
// cards of a work and of a parcel, on a desk, a tablet and a phone both ways, over each of the maps, in short words and long.
import assert from 'node:assert/strict'; import { chromium } from 'playwright';
const browser = await chromium.launch(), faults = [];
const BARS = ['.hud', '.rail', '.scales', '#lens-toggle', '#overlay-legend', '#knock', '.finder', '#goals-card', '#dispatch', '.chart-room', '.works', '.clock', '#placement', '#guide', '#inspector'];
try {
  for (const [width, height, language = 'en'] of [[1440, 900], [1280, 720], [1024, 768], [820, 1180], [932, 430], [844, 390], [667, 375], [390, 844], [360, 740], [1440, 900, 'de'], [1280, 800, 'el'], [1180, 780, 'la'], [844, 390, 'es'], [390, 844, 'fr']]) {
    const page = await browser.newPage({ viewport: { width, height } }); page.on('pageerror', e => faults.push(e.message));
    await page.addInitScript(language => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ language, audio: false, guide: false, reducedMotion: true, graphicsQuality: 'canvas' })), language);
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173'); await page.waitForFunction(() => !!window.__AGER__);
    await page.evaluate(() => { const s = document.querySelector('#scenario'); s.value = 'tarraco-218'; s.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('[data-action="new"]').click(); });
    await page.waitForFunction(() => document.querySelector('#welcome').hidden && __AGER__.snapshot()); await page.keyboard.press('Escape'); await page.locator('#matter-marks .matter').first().waitFor({ state: 'attached' });
    const look = async view => { await page.waitForTimeout(700); faults.push(...await page.evaluate(([bars, where]) => {
      const boxes = bars.flatMap(q => { const el = document.querySelector(q); if (!el?.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return []; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 ? [[q, r.left, r.top, r.right, r.bottom]] : []; }), out = [];
      for (const [i, a] of boxes.entries()) { if (a[1] < -1 || a[2] < -1 || a[3] > innerWidth + 1 || a[4] > innerHeight + 1) out.push(`${where}: ${a[0]} runs out of the window [${a.slice(1).map(Math.round)}]`); for (const b of boxes.slice(i + 1)) if (Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 2 && Math.min(a[4], b[4]) - Math.max(a[2], b[2]) > 2) out.push(`${where}: ${a[0]} [${a.slice(1).map(Math.round)}] and ${b[0]} [${b.slice(1).map(Math.round)}]`); }
      for (const el of document.querySelectorAll('.hud .stat, .rail button, .scales button, #construction-categories button')) if (el.checkVisibility() && el.scrollWidth > el.clientWidth + 1) out.push(`${where}: the words of ${el.dataset.label} run over their button (${el.scrollWidth}/${el.clientWidth})`);
      return out;
    }, [BARS, `${width}×${height} ${language} ${view}`])); };
    const press = q => page.evaluate(q => [...document.querySelectorAll(q)].find(b => b.checkVisibility())?.click(), q);
    await look('town'); await press('#lens-toggle'); await press('[data-overlay="thirsty"]'); if (await page.locator('#lens-list').isVisible()) await press('#lens-toggle'); await look('lens');
    for (const level of ['hinterland', 'world', 'city']) { await press(`[data-view-level="${level}"]`); await look(level); }
    await press('[data-sheet="build"]'); await press('[data-category="water"]'); await press('.card:not(.blocked)'); await page.locator('#placement').waitFor(); await look('placing');
    await press('#placement .pl-x'); await press('[data-sheet][aria-expanded="true"]');
    try { await page.locator('#city-landmarks [data-landmark]:visible').first().waitFor(); }
    catch (cause) { throw new Error(`No civic marker after placement at ${width}×${height} ${language}`, { cause }); }
    await press('#city-landmarks [data-landmark]'); await page.locator('#inspector').waitFor(); await look('parcel');
    // On a desk a work can be chosen while the card of a parcel is open.
    if (width > 1000) { await press('[data-category="civic"]'); await press('.card:not(.blocked)'); await page.locator('#placement').waitFor(); await look('placing beside a parcel'); } await page.close();
  }
  assert.deepEqual(faults, []); console.log('PASS clear-map');
} finally { await browser.close(); }
