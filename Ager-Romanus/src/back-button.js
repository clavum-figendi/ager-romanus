// The Back button of a phone, and the swipe that stands for it. A browser gives them to a page as a request to close what
// is open (CloseWatcher); a page that does not ask is left at once, with whatever was open on it. A <dialog> asks for itself.
/**
 * `step` closes what lies on top and says whether there was anything. When nothing is left, `warn` says that the next press
 * leaves, and it does, unless the game has been touched in between. Whoever has not touched the page yet is never held back.
 */
export function guardBack(step, warn) {
  if (!globalThis.CloseWatcher || !matchMedia('(pointer: coarse)').matches) return;
  let guard = null;
  // The last to ask is the first to be told: under an open dialog the page waits until that is closed.
  const arm = () => { if (guard || document.querySelector('dialog:modal')) return; guard = new CloseWatcher(); guard.onclose = () => { guard = null; if (step()) arm(); else warn(); }; };
  for (const type of ['pointerdown', 'close']) document.addEventListener(type, arm, true);
}
