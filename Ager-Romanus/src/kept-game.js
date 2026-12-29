// The whole game kept on this device, so that it opens and plays without a network. Only the hosted page has a list of its
// files (tools/hosted.mjs); the single page and the sources have nothing to keep. A file is named by its contents and fetched
// once. The page takes its place last, when all that it names is there: what is kept is always one whole release. The worker
// beside the page hands it out (service-worker.js).
export const STORE = 'ager-romanus';
const AT_ONCE = 6;
const at = path => new URL(path, document.baseURI).href;

export const canKeep = () => !!document.documentElement.dataset.files && 'serviceWorker' in navigator && 'caches' in window;

let run = null;
/**
 * Fetches what this device lacks of the release on screen and lets go what only older ones used. `marks` name the files that
 * this player needs besides those for everybody: a language, a format of sound. `tell` hears how many bytes are here, and of
 * how many. Resolves to true when the game has become whole here for the first time. A second call puts an end to the first.
 */
export async function keepGame(marks, tell) {
  run?.abort();
  const mine = run = new AbortController(), { files } = document.documentElement.dataset, list = at(files), page = at('./');
  const ask = async address => {
    const answer = await fetch(address, { signal: mine.signal, priority: 'low' });
    if (!answer.ok) throw new Error(`${address} could not be fetched (${answer.status})`);
    return answer;
  };
  try {
    await navigator.serviceWorker.register(at('sw.js'));
    navigator.storage?.persist?.(); // for the saves as much as for the files
    const store = await caches.open(STORE), here = new Set((await store.keys()).map(request => request.url)), listed = await ask(list), copy = listed.clone();
    const needed = new Map((await listed.json()).filter(([, , mark]) => !mark || marks.includes(mark)).map(([file, bytes]) => [at(`play/${file}`), bytes]));
    const missing = [...needed].filter(([address]) => !here.has(address)), weigh = files => files.reduce((sum, [, bytes]) => sum + bytes, 0), all = weigh([...needed]);
    let done = all - weigh(missing); tell(done, all);
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      for (let next; (next = missing.pop());) { await store.put(next[0], await ask(next[0])); mine.signal.throwIfAborted(); tell(done += next[1], all); }
    }));
    if (!here.has(list)) {
      // A server may answer with the page of another release for some minutes: an address of its own gets past its memory.
      const text = await (await ask(`${page}?v=${files}`)).text();
      if (!text.includes(files)) throw new Error('Another release has been published meanwhile');
      await store.put(page, new Response(text, { headers: { 'content-type': 'text/html; charset=utf-8' } })); await store.put(list, copy);
    }
    await Promise.all([...here].filter(address => address !== page && address !== list && !needed.has(address)).map(address => store.delete(address)));
    return !here.has(page);
  } catch (error) { mine.abort(); throw error; }
}

/** Lets the kept game go. Saves are no part of it. */
export async function dropGame() {
  run?.abort();
  await (await navigator.serviceWorker.getRegistration())?.unregister();
  await caches.delete(STORE);
}
