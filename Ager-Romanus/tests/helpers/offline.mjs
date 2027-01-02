import { createReadStream, existsSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

// The local game opens from disk with companion sounds and, in a Git checkout, pictures. On managed
// machines that cannot open local files (AGER_OFFLINE_FIXTURE=1) a server of our own hands over just these files, and every other request of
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

/** The file that an address of our server names, if it is a local game file. */
const fileAt = address => served.get(decodeURIComponent(new URL(address).pathname.slice(1)));
/** Whether a request stays beside the page, where a page opened from the disk would look on the disk: a check that counts what goes out to the network lets it pass. */
export const fixtureNavigation = request => FIXTURE && !!origin && request.url().startsWith(origin);

export async function openOffline(page, url, options) {
  if (!FIXTURE) return page.goto(url, options);
  const source = new URL(url), at = await serve(), sounds = new URL('Ager%20Romanus%20sounds.js', source);
  for (const file of [source, sounds]) served.set(basename(fileURLToPath(file)), fileURLToPath(file));
  const folder = new URL('Ager%20Romanus%20data/', source);
  if (existsSync(folder)) for (const file of readdirSync(folder)) {
    if (/^(art|audio|world|words)-\d+\.js$/.test(file)) served.set('Ager Romanus data/' + file, fileURLToPath(new URL(file,folder)));
  }
  // A context that has been set offline would not reach the server either: the rule below takes its place.
  await page.context().setOffline(false); await page.context().route(address => !address.href.startsWith(at), route => route.abort('internetdisconnected'));
  // A check may have shut out the network by itself: what lies beside the page comes first.
  await page.route(address => address.href.startsWith(at), route => route.continue());
  console.log('Offline document fixture', source.pathname);
  return page.goto(at + source.pathname.split('/').pop() + source.search + source.hash, options);
}
