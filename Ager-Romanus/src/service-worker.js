// The worker beside the hosted page. Only whoever keeps the whole game on a device has it (kept-game.js). The files are named
// by their contents, so that a kept copy is always the right one. The page comes from the network, where a new release is
// seen first, and from the device when the network fails or takes too long.
import { STORE } from './kept-game.js';

const PATIENCE = 4000, home = new URL('./', location.href), kept = request => caches.match(request, { cacheName: STORE, ignoreVary: true });

/** A player of sounds asks for a stretch of a file, and some take nothing else for an answer. */
async function stretch(copy, range) {
  const [, from, to] = /^bytes=(\d+)-(\d*)$/.exec(range) ?? []; if (!from) return copy;
  const whole = await copy.blob(), part = whole.slice(+from, to ? +to + 1 : whole.size);
  return new Response(part, { status: 206, headers: { 'content-type': copy.headers.get('content-type'), 'content-length': part.size, 'content-range': `bytes ${from}-${+from + part.size - 1}/${whole.size}` } });
}
async function file(request) {
  const copy = await kept(request), range = request.headers.get('range');
  return copy ? range ? stretch(copy, range) : copy : fetch(request);
}
/** Whoever has asked for a newer release (tools/hosted-page.js) waits for it as long as it takes. */
async function page(request, asked) {
  const answer = fetch(request), copy = kept(home.href), good = answer.then(a => a.ok || !a.status ? a : Promise.reject(a)); // a redirection has no status
  const late = new Promise(done => { setTimeout(done, PATIENCE); }).then(() => copy).then(c => c ?? good);
  try { return await (asked ? good : Promise.race([good, late])); } catch { return await copy ?? answer; }
}

addEventListener('install', () => skipWaiting());
addEventListener('activate', ev => ev.waitUntil(clients.claim()));
addEventListener('fetch', ev => {
  const { request } = ev, { origin, pathname, searchParams } = new URL(request.url);
  if (request.method !== 'GET' || origin !== home.origin) return;
  if (request.mode !== 'navigate') { if (pathname.startsWith(`${home.pathname}play/`)) ev.respondWith(file(request)); }
  else if ([home.pathname, `${home.pathname}index.html`].includes(pathname)) ev.respondWith(page(request, searchParams.has('v')));
});
