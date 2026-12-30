// “Your position” in the built page, on a narrow phone and by keyboard: one tap from the badge, no time spent in reading,
// and a “?” that opens in place, stays open when the page is drawn again, and folds away.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openOffline } from './helpers/offline.mjs';
import { waitFor } from './helpers/welcome.mjs';

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: 320, height: 640 } }), faults = [];
page.on('pageerror', e => faults.push(e.message)); await page.addInitScript(() => localStorage.setItem('ager-romanus.settings.v1', JSON.stringify({ guide: false, audio: false })));
const click = selector => page.evaluate(s => { const el = document.querySelector(s); if (!el) throw Error('missing ' + s); el.click(); }, selector);
const open = async key => { await page.evaluate(k => { const b = document.createElement('button'); b.dataset.panel = k; document.body.append(b); b.click(); b.remove(); }, key); await page.waitForTimeout(300); };
const title = () => page.locator('#modal-title').textContent(), body = () => page.locator('#modal-body').textContent(), parts = () => page.locator('.pl-parts li.taken').count();
try {
  await openOffline(page, new URL('../dist/Ager Romanus.html', import.meta.url).href); await page.waitForSelector('#welcome:not([hidden])', { timeout: 120000 }); await page.waitForTimeout(3000);
  await click('[data-action="new"]'); await page.waitForSelector('dialog.campaign-briefing', { timeout: 120000 }); await click('dialog.campaign-briefing .cta'); await page.waitForTimeout(1500);
  await open('day'); const before = await parts(); await click('[data-action="close"]');
  await click('#office-chip'); await page.waitForTimeout(300); assert.match(await title(), /Your position/);
  for (const part of ['Your next three steps', 'Ways to more', 'How you stand', 'What you can do', 'What can cost you', 'If you fall', 'How this town is governed', 'How to play']) assert.ok((await body()).includes(part), part);
  assert.equal(await page.locator('.pl-steps > li').count(), 3);
  // By keyboard: the first mark is reached, its card opened with Enter and closed with Escape, and the focus is back on it.
  const card = page.locator('.about-card'), mark = page.locator('.pl-position .why-mark:visible').first(); await mark.focus(); await page.keyboard.press('Enter'); assert.equal(await card.count(), 1); assert.match(await card.textContent(), /What moves it/); assert.equal(await mark.getAttribute('aria-expanded'), 'true');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); assert.equal(await card.count(), 1); await page.keyboard.press('Escape'); assert.equal(await card.count(), 0); assert.equal(await mark.getAttribute('aria-expanded'), 'false'); assert.equal(await mark.evaluate(el => el === document.activeElement), true);
  // Every section opens without the page growing wider than the phone.
  await page.evaluate(() => document.querySelectorAll('.pl-position details').forEach(d => { d.open = true; })); const [inner, outer] = await page.evaluate(() => { const m = document.querySelector('#modal-body'); return [m.scrollWidth, m.clientWidth]; }); assert.ok(inner <= outer + 1, `${inner} in ${outer}`);
  await open('day'); assert.equal(await parts(), before, 'reading takes no time');
  // A refusal explains itself, a caller at the door takes one part, and How to play points here.
  await waitFor(page, null, 120, 'go'); const way = page.locator('.pl-ways').first(), near = /Have a word/.test(await way.textContent()); assert.match(await way.textContent(), /Have a word|Go and see/);
  // A word at the door takes one part of the day, a way through the town two.
  await way.locator('.pl-terms', { hasText: near ? /one part of the day/i : /2 parts of the day/i }).first().waitFor(); await open('howto'); assert.match(await body(), /Learning the game[\s\S]*Matters come to the desk[\s\S]*The world outside[\s\S]*The signs[\s\S]*Everything explained/);
  // Every entry of the index has something to say.
  await page.evaluate(() => document.querySelectorAll('#modal-body details').forEach(d => { d.open = true; })); const silent = await page.evaluate(() => [...document.querySelectorAll('.howto-index [data-about]')].filter(b => { b.click(); const text = document.querySelector('.about-card')?.textContent ?? ''; b.click(); return text.length < 24; }).map(b => b.dataset.about)); assert.deepEqual(silent, []);
  await click('#modal-body .signs-key [data-about="time:day"]'); assert.equal(await card.count(), 1); await page.keyboard.press('Escape');
  // Wherever a card opens it looks as it does on a page: what a dialog or a stage says of its own buttons, headings and small print stops short of it.
  const strange = await page.evaluate(() => {
    const look = box => [box, ...box.querySelectorAll('*')].filter(n => !n.closest('svg')).map(n => { const s = getComputedStyle(n); return ['color', 'backgroundColor', 'backgroundImage', 'fontSize', 'fontWeight', 'fontFamily', 'letterSpacing', 'textTransform', 'textShadow', 'display', 'position', 'paddingTop', 'paddingLeft', 'marginTop', 'minHeight', 'borderRadius', 'boxShadow'].map(k => s[k]).join(); }).join('|');
    const hosts = [['dialog', { id: 'inquest' }], ...['hearing', 'civic-story', 'seal-scene', 'openings', 'campaign-briefing', 'stage-plan games', 'stage-plan played'].map(className => ['dialog', { className }]), ...['coram', 'contio', 'abroad', 'ludi', 'tabula'].map(k => ['section', { className: `stage ${k}` }])];
    return [...document.querySelectorAll('.signs-key :is([data-about="res:chest"], [data-about="group:smallholders"], [data-about="turn:owed"], .sure.partly)')].flatMap(b => {
      b.click(); const card = document.querySelector('.about-card'), plain = look(card), odd = hosts.filter(([tag, attrs]) => { const host = Object.assign(document.createElement(tag), attrs), copy = card.cloneNode(true); document.body.append(host); host.append(copy); host.showModal?.(); copy.showPopover(); const other = look(copy) !== plain; host.remove(); return other; }); b.click(); return odd.map(([, x]) => `${x.id ?? x.className}: ${b.dataset.about}`); }); });
  assert.deepEqual(strange, []);
  await open('position'); const refused = await page.locator('.pl-why [data-why^="refusal:"]').count(); assert.ok(refused > 0); await click('.pl-why [data-why^="refusal:"]'); assert.equal(await card.count(), 1);
  // An order given from the page is carried out like any other.
  await click('.pl-own [data-order*="polity.inspect"]'); await page.waitForTimeout(400); await open('day'); assert.ok(await parts() > before, 'the ride has taken part of the day');
  assert.deepEqual(faults, []); console.log('Your position PASS');
} finally { await browser.close(); }
