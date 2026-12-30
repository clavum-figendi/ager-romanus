// The Back button of a phone, and the swipe that stands for it. A browser gives them to a page as a request to close what
// is open (CloseWatcher); a page that does not ask is left at once, with whatever was open on it. A <dialog> asks for itself.
const THERE = !!globalThis.CloseWatcher && matchMedia('(pointer: coarse)').matches;
/** The next press of Back calls `shut`: the last to ask is the first to be told. `destroy()` of what is returned takes the request back; without such a button there is none. */
export function onBack(shut) { if (!THERE) return null; const watcher = new CloseWatcher(); watcher.onclose = shut; return watcher; }
/**
 * `step` closes what lies on top and says whether there was anything. When nothing is left, `warn` says that the next press
 * leaves, and it does, unless the game has been touched in between. Whoever has not touched the page yet is never held back.
 */
export function guardBack(step, warn) {
  if (!THERE) return; let guard = null;
  // Under an open dialog the page waits until that is closed.
  const arm = () => { if (!guard && !document.querySelector('dialog:modal')) guard = onBack(() => { guard = null; if (step()) arm(); else warn(); }); };
  for (const type of ['pointerdown', 'close']) document.addEventListener(type, arm, true);
}
