import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';

const file = pathToFileURL(resolve(process.env.OFFLINE_CANDIDATE || 'dist/Ager Romanus.html')).href;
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
  }
  await change('de');
  await page.locator('#latin-setting').evaluate(el => el.click());
  assert.equal(await select.inputValue(), 'de');
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.__AGER__.open('day'));
  assert.equal(await page.locator('#modal-title').textContent(), 'Der Tag');
  // Whoever stands before you says whole sentences in the player’s language, not a word of it here and there.
  await page.keyboard.press('Escape');
  await page.locator('#knock:not([hidden]), #matter-marks [data-matter]:not([hidden])').first().evaluate(b => b.click());
  await page.waitForFunction(() => ['tell', 'choose'].includes(window.__AGER_CORAM__?.stage));
  const told = await page.locator('.coram-beat').innerText();
  assert.ok(told.length > 30, told);
  assert.doesNotMatch(told, /\b(?:the|and|he|she|his|her|with|has|is|are|you)\b/i);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !window.__AGER_CORAM__);
  assert.equal(await hash(), before);
  assert.deepEqual(errors, []);
  console.log('PASS language changes, accessible labels, persistence, mobile settings, a scene and the campaign hash');
} finally { await browser.close(); }
