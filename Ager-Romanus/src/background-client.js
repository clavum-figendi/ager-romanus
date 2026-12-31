// The page's side of background.js. Where a worker cannot be had (a restrictive site policy, an old browser) or never says
// that it is there, every job is refused, and the caller does the work in the page as before.
const EMBEDDED = 'ager-background', PATIENCE = 12000;
let worker, next = 0; const waiting = new Map();
/** The script: beside the hosted page, or embedded in the single file. */
function address() {
  const beside = document.documentElement.dataset.background; if (beside) return new URL(beside, document.baseURI).href;
  if (document.querySelector('script[type=module][src="src/main.js"]')) return new URL('src/background.js', document.baseURI).href;
  const block = document.getElementById(EMBEDDED); return block?.readText ? URL.createObjectURL(new Blob([block.readText()], { type: 'text/javascript' })) : null;
}
const refuse = err => { worker = null; for (const { fail } of waiting.values()) fail(err); waiting.clear(); };
function start() {
  const at = typeof Worker === 'undefined' ? null : address(); if (!at) return null;
  try {
    const made = new Worker(at, at.endsWith('/src/background.js') ? { type: 'module' } : {}), fail = why => { clearTimeout(late); made.terminate(); refuse(new Error(`The background script ${why}`)); };
    // Some browsers say nothing when a script cannot be had, and a player would wait for ever.
    const late = setTimeout(fail, PATIENCE, 'does not answer');
    made.onmessage = ({ data: { id, result, error } }) => { clearTimeout(late); const job = waiting.get(id); waiting.delete(id); if (error === undefined) job?.done(result); else job?.fail(new Error(error)); };
    made.onerror = ev => { ev.preventDefault(); fail(`failed: ${ev.message ?? ''}`); };
    return made;
  } catch { return null; }
}
export const backgroundReady = () => (worker === undefined ? worker = start() : worker) !== null;
/** Does `job` with a plain copy of `world`, taken now. */
export function inBackground(job, world) {
  if (!backgroundReady()) return Promise.reject(new Error('No background script'));
  return new Promise((done, fail) => { const id = next++; waiting.set(id, { done, fail }); try { worker.postMessage({ id, job, world }); } catch (err) { waiting.delete(id); fail(err); } });
}
