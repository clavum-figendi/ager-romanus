import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';
import { firstCaller } from './helpers/welcome.mjs';

const file = pathToFileURL(resolve(process.env.OFFLINE_CANDIDATE || 'dist/Ager Romanus.html')).href;
const PAGES = ['day', 'position', 'desk', 'government', 'stage', 'posts', 'feasts', 'quarter', 'signals', 'realm:gods', 'realm:arms', 'realm:rome', 'realm:house', 'realm:trade', 'realm:peoples', 'faces', 'groups', 'charges', 'familia', 'people', 'society', 'estate', 'weather', 'almanac', 'tenants', 'land', 'region', 'business', 'fair', 'journeys', 'books', 'country', 'resources', 'annals', 'chronicle', 'timeline', 'howto', 'water', 'goals', 'credits', 'advanced'];
const browser = await chromium.launch();
const labels = {
  fr: ['Paramètres', 'Commencer'], es: ['Ajustes', 'Empezar'], it: ['Impostazioni', 'Inizia'],
  de: ['Einstellungen', 'Beginnen'], la: ['Optiones', 'Incipe'], el: ['Ρυθμίσεις', 'Έναρξη'],
  en: ['Settings', 'Begin']
};
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    const key = 'ager-romanus.settings.v1';
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
      graphicsQuality: 'canvas', audio: false, reducedMotion: true, guide: false
    }));
  });
  const open = () => page.evaluate(() => window.__AGER__.open('settings'));
  const select = page.locator('#language-setting');
  const begin = page.locator('#welcome [data-action=new]');
  const change = async code => {
    await select.selectOption(code);
    await page.waitForFunction(code => document.documentElement.lang === code, code);
    assert.equal(await select.inputValue(), code);
    for (const id of ['#latin-setting', '#latin-names']) {
      assert.equal(await page.locator(id).isDisabled(), code === 'la');
      assert.equal(await page.locator(id).isChecked(), code === 'la');
    }
    assert.equal(await page.locator('#modal-title').textContent(), labels[code][0]);
    assert.equal((await begin.textContent()).trim(), labels[code][1]);
    assert.equal(await page.locator('#welcome [data-panel=settings]').getAttribute('aria-label'), labels[code][0]);
    assert.ok(await page.locator('#modal-body').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  };
  if (process.env.LOCALIZATION_URL) await page.goto(process.env.LOCALIZATION_URL);
  else await openOffline(page, file, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.__AGER__);
  await page.locator('#welcome [data-panel=settings]').click();
  for (const code of Object.keys(labels)) await change(code);
  await change('fr');
  // Newly added text and tooltips must follow the current language. A later
  // game update must supersede the original value even after a language change.
  const sample = page.locator('#test-message');
  await page.evaluate(() => {
    const node = document.createElement('span');
    node.id = 'test-message';
    node.title = 'Begin';
    node.textContent = 'Settings';
    document.body.append(node);
  });
  assert.equal(await sample.textContent(), 'Paramètres');
  assert.equal(await sample.getAttribute('title'), 'Commencer');
  await sample.evaluate(node => { node.firstChild.data = 'Begin'; });
  assert.equal(await sample.textContent(), 'Commencer');
  await change('el');
  assert.equal(await sample.textContent(), 'Έναρξη');
  await change('en');
  assert.equal(await sample.textContent(), 'Begin');
  assert.equal(await sample.getAttribute('title'), 'Begin');
  await change('fr');
  await page.waitForTimeout(2000); // Chrome writes what a page of a file keeps a moment later
  await page.reload();
  await page.waitForFunction(() => !!window.__AGER__ && document.documentElement.lang === 'fr');
  assert.equal((await begin.textContent()).trim(), 'Commencer');
  await begin.click();
  const dialog = page.locator('dialog.campaign-briefing');
  await dialog.getByRole('button', { name: 'Entrer à Cosa' }).click();
  const hash = () => page.evaluate(() => window.__AGER__.hash());
  await open();
  const before = await hash();
  await page.setViewportSize({ width: 390, height: 844 });
  for (const code of Object.keys(labels)) {
    await change(code);
    assert.equal(await hash(), before);
    // The words under the signs of the bar change with the language, and none is cut.
    const bar = await page.evaluate(() => [...document.querySelectorAll('.rail button[data-short]')].filter(b => b.offsetParent).map(b => ({ word: b.dataset.short, over: b.scrollWidth - b.clientWidth })));
    assert.ok(bar.length === 8, bar.map(b => b.word).join()); assert.deepEqual(bar.filter(b => b.over > 0), [], `words cut under the signs in “${code}”`); assert.equal(bar[0].word, { en: 'Goals', de: 'Ziele', fr: 'Buts', es: 'Metas', it: 'Mete', la: 'Metae', el: 'Στόχοι' }[code]);
  }
  // What fits a phone in English has to fit it in every language, with every fold of the page open.
  await page.setViewportSize({ width: 360, height: 800 });
  for (const code of Object.keys(labels)) {
    await change(code);
    const wide = await page.evaluate(async pages => {
      const body = document.querySelector('#modal-body'), out = [], frame = () => new Promise(requestAnimationFrame);
      for (const key of pages) {
        window.__AGER__.open(key); await frame(); for (const fold of body.querySelectorAll('details')) fold.open = true; await frame();
        if (body.scrollWidth > body.clientWidth + 1) out.push(`${key} by ${body.scrollWidth - body.clientWidth}`);
      }
      window.__AGER__.open('settings'); return out;
    }, PAGES);
    assert.deepEqual(wide, [], `pages wider than a phone in “${code}”`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await change('de');
  await page.locator('#latin-setting').evaluate(el => el.click());
  assert.equal(await select.inputValue(), 'de');
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.__AGER__.open('day'));
  assert.equal(await page.locator('#modal-title').textContent(), 'Heute');
  assert.equal(await hash(), before);
  // Whoever stands before you says whole sentences in the player’s language, not a word of it here and there.
  await firstCaller(page); const met = await hash();
  await page.locator('#knock:not([hidden]), #matter-marks [data-matter]:not([hidden])').first().evaluate(b => b.click());
  await page.waitForFunction(() => ['tell', 'choose'].includes(window.__AGER_CORAM__?.stage));
  const told = await page.locator('.coram-beat').innerText();
  assert.ok(told.length > 30, told);
  assert.doesNotMatch(told, /\b(?:the|and|he|she|his|her|with|has|is|are|you)\b/i);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !window.__AGER_CORAM__);
  assert.equal(await hash(), met);
  assert.deepEqual(errors, []);
  console.log('PASS language changes, accessible labels, persistence, mobile settings, every page on a phone, a scene and the campaign hash');
} finally { await browser.close(); }
