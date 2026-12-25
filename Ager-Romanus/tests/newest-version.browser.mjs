// A page kept from an earlier release moves to the published one; a tab left open offers to.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { buildHosted } from '../tools/hosted.mjs';

const into = await mkdtemp(join(tmpdir(), 'ager-newest-')); await buildHosted(into);
const page$ = await readFile(join(into, 'index.html'), 'utf8'), { build, version } = JSON.parse(await readFile(join(into, 'play/version.json'), 'utf8')), TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', wasm: 'application/wasm', webp: 'image/webp', woff2: 'font/woff2' };
let stale = true; const served = [];
const server = createServer(async (q, r) => {
  const { pathname, searchParams } = new URL(q.url, 'http://x'), file = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (pathname === '/') { served.push(searchParams.get('v')); r.setHeader('content-type', 'text/html'); r.end(stale && !searchParams.has('v') ? page$.replaceAll(build, 'feedfeedfeedfeed') : page$); return; }
  try { const bytes = await readFile(join(into, file)); r.setHeader('content-type', TYPES[file.split('.').at(-1)] ?? 'application/octet-stream'); r.end(bytes); } catch { r.statusCode = 404; r.end(); }
}).listen(0); await new Promise(done => server.once('listening', done));
const browser = await chromium.launch();
try {
  const page = await browser.newPage(); await page.goto(`http://localhost:${server.address().port}/`, { waitUntil: 'commit' });
  await page.waitForFunction(() => !!window.__AGER__, null, { timeout: 120000 });
  assert.deepEqual(served, [null, build], 'the old page went once to the new one'); assert.equal(new URL(page.url()).search, '', 'the address is clean again');
  assert.ok((await page.locator('body').innerText()).includes(version));
  await writeFile(join(into, 'play/version.json'), '{"version":"99.0.0","build":"0123456789abcdef"}');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); const bar = page.locator('#newer-version'); await bar.waitFor();
  await bar.getByRole('button', { name: 'Later' }).click(); await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await page.waitForTimeout(500);
  assert.equal(await bar.count(), 0, 'said once'); assert.equal(served.length, 2, 'an open game is never reloaded by itself');
} finally { await browser.close(); server.close(); await rm(into, { recursive: true, force: true }); }
console.log('newest version: ok');
