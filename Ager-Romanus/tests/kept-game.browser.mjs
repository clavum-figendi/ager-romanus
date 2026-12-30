// The hosted game as an app: a browser may install it; whoever asks for it, or has installed it, has the whole of it on the
// device and plays without a network; a new release fetches what is new and lets the rest of the old one go; and whoever does
// neither is left alone.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { buildHosted } from '../tools/hosted.mjs';

const into = await mkdtemp(join(tmpdir(), 'ager-kept-')), wait = { timeout: 180000 }; await buildHosted(into);
const first = await readFile(join(into, 'index.html'), 'utf8'), LIST = first.match(/data-files="play\/([^"]+)"/)[1], parcel = JSON.parse(await readFile(join(into, 'play', LIST), 'utf8')), everybody = parcel.filter(([, , mark]) => !mark);
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', webmanifest: 'application/manifest+json', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', ogg: 'audio/ogg', mp3: 'audio/mpeg' };
// A folder of the server, as on GitHub Pages. `extra`: what a later release has beside the files of this one. `left`: how many files it gives before the line is cut.
let page$ = first, silent = false, left = Infinity, asked = []; const extra = new Map();
const server = createServer(async (q, r) => {
  const file = new URL(q.url, 'http://x').pathname.replace(/^\/game\//, '') || 'index.html'; asked.push(file);
  if (file.startsWith('play/') && left-- <= 0) { q.socket.destroy(); return; }
  if (file === 'index.html') { if (silent) return; r.setHeader('content-type', 'text/html'); r.end(page$); return; }
  try { const bytes = extra.get(file) ?? await readFile(join(into, file)); r.setHeader('content-type', TYPES[file.split('.').at(-1)] ?? 'application/octet-stream'); r.end(bytes); } catch { r.statusCode = 404; r.end(); }
}).listen(0); await new Promise(done => server.once('listening', done));
const url = `http://localhost:${server.address().port}/game/`, PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' };
const profile = await mkdtemp(join(tmpdir(), 'ager-profile-')), context = await chromium.launchPersistentContext(profile, PHONE), errors = [];
const ready = async page => { await page.waitForFunction(() => window.__AGER__ && !document.querySelector('#boot'), null, wait); return page; };
const open = async () => { const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message)); await page.goto(url); return ready(page); };
const stored = page => page.evaluate(async () => { const names = await caches.keys(); return names.length ? (await (await caches.open(names[0])).keys()).map(r => r.url.split('/game/')[1]).sort() : null; });
/** Like waitForFunction, for a question whose answer takes a while itself. */
const until = async (page, question, given) => { for (const end = Date.now() + wait.timeout; !await page.evaluate(question, given);) { assert.ok(Date.now() < end, String(question)); await page.waitForTimeout(100); } };
const state = page => page.locator('#keep-state').innerText(), whole = page => page.waitForFunction(() => document.querySelector('#keep-state')?.textContent === 'Ready', null, wait);
const settings = async page => { await page.locator('#welcome [data-panel="settings"]').tap(); await page.locator('#keep-setting').waitFor({ state: 'attached' }); };
try {
  // ── A visitor in a tab ──
  let page = await open(); const session = await context.newCDPSession(page);
  assert.deepEqual((await session.send('Page.getInstallabilityErrors')).installabilityErrors.map(e => e.errorId), [], 'a browser may install it');
  await page.waitForTimeout(4000); assert.equal(await stored(page), null, 'nothing is kept unasked'); assert.equal(await page.evaluate(() => navigator.serviceWorker.getRegistrations().then(r => r.length)), 0);
  assert.equal(await page.locator('#install-app').isVisible(), false); await page.evaluate(() => { window.asked = 0; dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => { window.asked++; } })); });
  const { x, y, width, height } = await page.locator('#install-app').boundingBox(); assert.ok(x >= 0 && x + width <= 390 && y + height <= 844 && height >= 44, 'the button is on the first screen, and a thumb can hit it'); await page.screenshot({ path: 'artifacts/app-title.png' });
  await page.locator('#install-app').tap(); assert.deepEqual([await page.evaluate(() => window.asked), await page.locator('#install-app').isVisible()], [1, false]);
  // ── The whole game, because somebody asks for it: on a full device, over a line that is cut, and at last ──
  await settings(page); assert.match(await state(page), /^about \d+ MB$/); const keep = page.locator('label:has(#keep-setting)'), kept = () => page.locator('#keep-setting').isChecked(); await session.send('Storage.overrideQuotaForOrigin', { origin: new URL(url).origin, quotaSize: 2e7 });
  await keep.tap(); await page.getByText('There is no room on this device for the whole game.').first().waitFor(wait); await page.waitForFunction(() => /^about/.test(document.querySelector('#keep-state').textContent), null, wait); assert.equal(await kept(), false); assert.equal(await stored(page), null, 'nothing is left lying about'); await session.send('Storage.overrideQuotaForOrigin', { origin: new URL(url).origin });
  left = 200; await keep.tap(); await page.getByText('The rest is fetched when it does.').first().waitFor(wait); assert.equal(await kept(), true); assert.match(await state(page), /^\d+ of \d+ MB$/); await keep.scrollIntoViewIfNeeded(); await page.screenshot({ path: 'artifacts/app-keeping.png' });
  const half = await stored(page); assert.ok(half.length > 100 && !half.includes(''), 'without its page it is not handed out'); left = Infinity; asked = []; await page.evaluate(() => dispatchEvent(new Event('online')));
  await whole(page); assert.deepEqual(asked.filter(file => half.includes(file)), [], 'what is here already is not fetched again'); await page.getByText('It opens and plays without a network.').first().waitFor(); assert.deepEqual(await stored(page), ['', `play/${LIST}`, ...everybody.map(([file]) => `play/${file}`)].sort(), 'the page, its list and every file for everybody');
  // ── Without a network ──
  await context.setOffline(true); asked = []; await page.reload(); await ready(page); await page.locator('[data-action="new"]').tap(); await page.getByRole('button', { name: /^Enter / }).tap(); await page.waitForFunction(() => document.body.classList.contains('playing'), null, wait);
  await page.locator('.scales [data-action="walk"]').tap(); await page.waitForFunction(() => document.body.classList.contains('walk'), null, wait); await page.waitForTimeout(3000); assert.ok(await page.evaluate(() => [...document.fonts].some(f => f.status === 'loaded')));
  const tune = `play/${everybody.find(([file, bytes]) => file.endsWith('.ogg') && bytes > 3e5)[0]}`;
  assert.deepEqual(await page.evaluate(async at => { const part = await fetch(at, { headers: { range: 'bytes=100-299' } }), rest = await fetch(at, { headers: { range: 'bytes=100-' } }), size = (await (await fetch(at)).blob()).size; return [part.status, (await part.blob()).size, part.headers.get('content-range') === `bytes 100-299/${size}`, (await rest.blob()).size === size - 100]; }, tune), [206, 200, true, true], 'a stretch of a sound');
  assert.equal(await page.evaluate(at => new Promise(done => { const a = new Audio(at); a.oncanplaythrough = () => done('plays'); a.onerror = () => done('fails'); a.load(); }), tune), 'plays'); assert.deepEqual(asked.filter(file => file !== 'sw.js'), [], 'the server is asked for nothing; only the browser itself looks for a newer worker'); assert.deepEqual(errors, []);
  // ── A new release: one file more, one fewer ──
  await context.setOffline(false); const [gone] = everybody.find(([file]) => file.endsWith('.webp')), next = [...parcel.filter(([file]) => file !== gone), ['feedfeedfeedfeed.webp', 4]]; extra.set('play/feedfeedfeedfeed.webp', Buffer.from('new!')).set('play/0123456789abcdef.json', Buffer.from(JSON.stringify(next)));
  page$ = first.replaceAll(LIST, '0123456789abcdef.json'); asked = []; await page.reload(); await ready(page); await until(page, async gone => { const all = (await (await caches.open('ager-romanus')).keys()).map(r => r.url); return all.some(u => u.endsWith('feedfeedfeedfeed.webp')) && !all.some(u => u.endsWith(gone)); }, gone);
  assert.deepEqual(asked.filter(file => file.startsWith('play/') && file !== 'play/version.json').sort(), ['play/0123456789abcdef.json', 'play/feedfeedfeedfeed.webp'], 'only what is new is fetched'); assert.ok((await stored(page)).includes('play/0123456789abcdef.json') && !(await stored(page)).includes(`play/${LIST}`));
  // ── A server that does not answer ──
  silent = true; const since = Date.now(); await page.reload(); await ready(page); assert.ok(Date.now() - since < 30000, 'the kept page opens'); assert.ok(await page.evaluate(() => document.documentElement.dataset.files.includes('0123456789abcdef'))); silent = false;
  // ── Another language, and an end to it ──
  await settings(page); await whole(page); const words = parcel.find(([, , mark]) => mark === 'fr')[0]; await page.locator('#language-setting').selectOption('fr'); await until(page, async file => !!await caches.match(new URL(`play/${file}`, document.baseURI)), words); await page.waitForFunction(() => document.querySelector('#keep-state')?.textContent === 'Prêt', null, wait);
  await page.locator('label:has(#keep-setting)').tap(); await until(page, async () => !(await caches.keys()).length && !(await navigator.serviceWorker.getRegistrations()).length); assert.match(await state(page), /^environ \d+ Mo$/); assert.ok(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('ager-romanus.settings')))); await page.reload(); await ready(page); await page.waitForTimeout(4000); assert.equal(await stored(page), null, 'and it stays so'); await page.close();
  // ── An installed game keeps itself whole ──
  page = await context.newPage(); await page.goto(url); await page.evaluate(() => localStorage.clear()); await page.addInitScript(() => { const ask = window.matchMedia; window.matchMedia = query => query === '(display-mode: standalone)' ? { matches: true } : ask.call(window, query); }); await page.reload(); await ready(page);
  await until(page, async n => (await caches.keys()).length && (await (await caches.open('ager-romanus')).keys()).length === n, everybody.length + 2); assert.deepEqual(errors, []);
} finally { await context.close(); server.closeAllConnections(); server.close(); await Promise.all([into, profile].map(d => rm(d, { recursive: true, force: true }))); }
console.log('kept game: ok');
