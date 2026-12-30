import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

// The offline game is two files: the page, and the sounds that it fetches from beside it. The normal suite opens them from the disk. On managed
// machines that cannot open local files (AGER_OFFLINE_FIXTURE=1) a server of our own hands over just these two, and every other request of
// the browser fails as it does without a network. Playwright cannot hand the page over itself: Chromium takes no message above 100 MB.
const FIXTURE = process.env.AGER_OFFLINE_FIXTURE === '1', TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8' };
const served = new Map();
let folder = null, origin = '';

const serve = () => folder ??= new Promise((done, fail) => {
  const server = createServer((request, response) => {
    const file = fileAt(origin + request.url.slice(1)); if (!file) return response.writeHead(404).end();
    createReadStream(file).on('error', () => response.writeHead(404).end()).once('open', () => response.writeHead(200, { 'content-type': TYPES[file.split('.').pop()], 'cache-control': 'no-store' })).pipe(response);
  }).on('error', fail).listen(0, '127.0.0.1', () => done(origin = `http://127.0.0.1:${server.address().port}/`));
  server.unref();
});

/** The file that an address of our server names, if it is one of the two. */
const fileAt = address => served.get(decodeURIComponent(new URL(address).pathname.slice(1)));
/** Whether a request is for one of the two files, which a check that counts requests must let pass. */
export const fixtureNavigation = request => FIXTURE && !!origin && request.url().startsWith(origin) && !!fileAt(request.url());

export async function openOffline(page, url, options) {
  if (!FIXTURE) return page.goto(url, options);
  const source = new URL(url), at = await serve(), sounds = new URL('Ager%20Romanus%20sounds.js', source);
  for (const file of [source, sounds]) served.set(basename(fileURLToPath(file)), fileURLToPath(file));
  // A context that has been set offline would not reach the server either: the rule below takes its place.
  await page.context().setOffline(false); await page.context().route(address => !address.href.startsWith(at), route => route.abort('internetdisconnected'));
  // A check may have shut out the network by itself: our two files come first.
  await page.route(address => address.href.startsWith(at), route => fixtureNavigation(route.request()) ? route.continue() : route.fallback());
  console.log('Offline document fixture', source.pathname);
  return page.goto(at + source.pathname.split('/').pop() + source.search + source.hash, options);
}
