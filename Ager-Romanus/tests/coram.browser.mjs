// Months of a town in person: the days run, whoever has something to ask stands before you, is answered, and the days run on.
// Under every answer stands what it asks before it can be given, without any scene before it (reduced motion), and whoever points at one is told all that comes of it, beside the answers and never over the next one.
// Whoever comes with a quarrel, a bargain or a missing sack leads on to a scene of his own, and the days go on after it.
// Also: his face on the map, or the knock where he is out of sight, opens the same scene, Escape leaves it with nothing changed, and no canvas is left behind.
import assert from 'node:assert/strict'; import { chromium } from 'playwright'; import { firstCaller } from './helpers/welcome.mjs';
const towns = (process.env.CORAM_TOWNS || 'cosa-218,tarraco-218,colony').split(','), days = Number(process.env.CORAM_DAYS || 60), browser = await chromium.launch();
try {
  for (const town of towns) {
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } }), errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'warning' && /cannot draw the scene/.test(m.text())) errors.push(m.text()); });
    await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ audio: false, guide: false, reducedMotion: true, graphicsQuality: 'low' })));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173'); await page.waitForFunction(() => !!window.__AGER__);
    await page.evaluate(id => { const s = document.querySelector('#scenario'); s.value = id; s.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('[data-action="new"]').click(); }, town);
    await page.waitForFunction(() => document.querySelector('#welcome').hidden && __AGER__.snapshot(), null, { timeout: 90000 }); await page.waitForTimeout(1500); await page.keyboard.press('Escape');
    const settled = () => page.waitForFunction(() => window.__AGER_CORAM__ && !['enter'].includes(__AGER_CORAM__.stage), null, { timeout: 60000 });
    await firstCaller(page); const face = page.locator('#knock:not([hidden]), #matter-marks [data-matter]:not([hidden])').first(); await face.waitFor({ timeout: 90000 }); const hash = await page.evaluate(() => __AGER__.hash()); await face.evaluate(b => b.click()); await settled();
    while (await page.locator('.coram [data-on]').count()) { await page.locator('.coram [data-on]').first().click(); await page.waitForTimeout(150); } const answers_ = page.locator('.coram-option:not(.shut)'); await answers_.first().locator('.pl-tell').waitFor({ state: 'attached' });
    if (await answers_.count() > 1) { await answers_.first().locator('.coram-answer').hover(); await page.locator('.about-card').waitFor(); assert.match(await page.locator('.about-card').innerText(), /What comes of it/); await answers_.nth(1).locator('.coram-answer').hover({ timeout: 5000 }); await page.waitForFunction(() => document.querySelectorAll('.coram-option')[1].matches(':hover')); await page.mouse.move(2, 2); await page.waitForFunction(() => !document.querySelector('.about-card')); }
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !window.__AGER_CORAM__); assert.equal(await page.evaluate(() => __AGER__.hash()), hash, 'nothing was changed by listening'); assert.equal(await page.locator('.coram').count(), 0);
    const seen = new Set(), leads = new Set(); let answers = 0, bare = 0; const start = Date.now();
    while (Date.now() - start < 200000) {
      const now = await page.evaluate(() => {
        const s = window.__AGER_CORAM__, day = __AGER__.snapshot().day; if (s) { const pick = q => document.querySelector(`.coram ${q}`); if (s.stage === 'enter') return { day, wait: 1 }; if (pick('.coram-option > .pl-terms:empty')) return { day, wait: 1, bare: 1 }; const set = s.about.set, over = [...document.querySelectorAll('.coram-page')].some(e => e.scrollWidth > e.clientWidth + 1); const b = pick('[data-next]') ?? pick('[data-end]') ?? pick('[data-on]') ?? pick('[data-look]:not([aria-disabled])') ?? pick('[data-answer]:not([aria-disabled])') ?? pick('[data-later]') ?? pick('[data-sit]:not([disabled])') ?? pick('[data-strike][aria-pressed="false"]') ?? pick('[data-plea]') ?? pick('[data-close]') ?? pick('[data-hurry]'); const answered = 'answer' in (b?.dataset ?? {}); b?.click(); return { day, set, answered, over, dim: [...document.querySelectorAll('.coram-beat .word')].some(x => getComputedStyle(x).opacity === '0'), text: document.querySelector('.coram-page')?.innerText }; }
        const led = [...document.querySelectorAll('dialog[open]')].find(d => d.matches('.hearing, .seal-scene, #inquest')); if (led) { led.close(); return { day, led: led.id || led.className }; }
        const card = document.querySelector('#answer-card .cta'); if (card) { card.click(); return { day }; } const modal = document.querySelector('#modal'); if (modal && !modal.hidden && modal.getBoundingClientRect().width) { document.querySelector('[data-action="close"]')?.click(); return { day }; }
        document.querySelector('[data-speed="5"]')?.click(); const b = document.createElement('button'); b.dataset.action = 'quiet-days'; document.body.append(b); b.click(); b.remove(); return { day }; });
      bare = now.bare ? bare + 1 : 0; assert.ok(bare < 40, 'every answer tells its price'); if (now.set) seen.add(now.set); if (now.led) leads.add(now.led); assert.ok(!now.dim, 'every name can be read, also when nothing moves'); if (now.answered) answers++; assert.ok(!now.over, 'no page runs over the side'); assert.doesNotMatch(now.text ?? '', /undefined|NaN|\[object/); if (now.day >= days) break; await page.waitForTimeout(now.set || now.wait ? 250 : 1200);
    }
    const day = await page.evaluate(() => __AGER__.snapshot().day); console.log(town, 'day', day, 'answers', answers, [...seen].join(' '), '·', [...leads].join(' ')); assert.ok(leads.size > 0, 'somebody led on to a scene of his own'); assert.deepEqual(errors, []); assert.ok(answers > 0, 'somebody was answered'); await page.close();
  }
  console.log('PASS coram');
} finally { await browser.close(); }
