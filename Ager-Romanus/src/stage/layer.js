// The full-window layer a great scene plays on: a canvas, a place for its controls, one clock, keys and touch, and a way out.
export const cannotStage = 'This browser cannot draw the scene. The games go on without it.';
/** `touch` is what a scene with few people in it may ask of a phone that kept up with the town. */
/** 0 for phones, software drawing and chips that were slow with the town (pace.js), 1 as a rule, 2 when the player asked for the most. */
export function stageQuality({ graphicsQuality: setting, graphicsLevel } = {}, touch = 0) {
  if (setting === 'low' || setting === 'canvas' || setting !== 'ultra' && graphicsLevel?.at > 1) return 0;
  const probe = document.createElement('canvas').getContext('webgl2'), info = probe?.getExtension('WEBGL_debug_renderer_info'), name = info ? probe.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  if (/swiftshader|llvmpipe|software/i.test(name)) return setting === 'ultra' ? 1 : 0;
  if (matchMedia('(pointer: coarse)').matches) return setting === 'ultra' ? 1 : touch;
  return setting === 'ultra' ? 2 : 1;
}
/** The keys of the scenes that are open; the scene opened last lies on top. */
const open = new Set();
/** Does what Escape does in the scene on top, for a Back button that sends no key; false when no scene is open. */
export function leaveScene() { const top = [...open].at(-1); top?.get('escape')?.(); return !!top; }
export function openLayer(kind, label) {
  const root = document.createElement('section'), before = document.activeElement;
  root.className = 'stage ' + kind; root.setAttribute('aria-label', label); root.tabIndex = -1;
  root.innerHTML = '<canvas aria-hidden="true"></canvas><div class="stage-shade" aria-hidden="true"></div><div class="stage-ui"></div>';
  document.body.append(root); document.body.classList.add('staged'); root.focus({ preventScroll: true });
  const canvas = root.firstChild, ui = root.lastChild, held = new Set(), taps = new Map(), stop = [];
  let raf = 0, last = 0, tick = null, sample = null, size = null, slow = null, frames = 0, spent = 0; open.add(taps);
  const listen = (target, type, fn, options) => { target.addEventListener(type, fn, options); stop.push(() => target.removeEventListener(type, fn, options)); };
  const loop = now => { raf = requestAnimationFrame(loop); const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; // a picture may have been asked for before the clock was set
    if (document.hidden) return;
    tick?.(dt);
    // Under some thirty pictures a second for a second and a half, the scene is asked to make less of itself.
    spent += dt;
    if (++frames >= 12 && spent > 1.5) { if (spent / frames > .034) slow?.(); frames = spent = 0; }
  };
  // The game's own shortcuts sleep while a scene is on.
  const names = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ' ': 'space', Escape: 'escape', c: 'c', Enter: 'enter', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five' };
  // Sample the previous direction before changing it. A press and release can occur between two pictures.
  const holdKey = (key, down, ev) => {
    if (down === held.has(key)) return;
    if (sample && !document.hidden) sample(ev.timeStamp);
    if (down) held.add(key); else held.delete(key);
  };
  listen(window, 'keydown', ev => {
    const k = names[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key];
    ev.stopPropagation();
    if (ev.target.closest?.('button,input,select,summary') && (k === 'space' || k === 'enter')) return;
    if (!k || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    ev.preventDefault();
    if (!held.has(k) && !ev.repeat) taps.get(k)?.();
    holdKey(k, true, ev);
  }, true);
  listen(window, 'keyup', ev => { ev.stopPropagation(); holdKey(names[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key], false, ev); }, true);
  listen(document, 'visibilitychange', () => { if (document.hidden) held.clear(); });
  listen(window, 'blur', () => held.clear()); listen(window, 'resize', () => size?.());
  return {
    root, canvas, ui, held, onKey: (k, fn) => taps.set(k, fn), onSize: fn => { size = fn; }, onSlow: fn => { slow = fn; }, listen,
    onHeldChange(fn) { sample = fn; },
    /** A button that counts as a key for as long as it is pressed. */
    hold(button, key) {
      const down = ev => { ev.preventDefault(); button.setPointerCapture?.(ev.pointerId); holdKey(key, true, ev); taps.get(key)?.(); button.classList.add('down'); }, up = ev => { holdKey(key, false, ev); button.classList.remove('down'); };
      listen(button, 'pointerdown', down); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(button, t, up);
      listen(button, 'contextmenu', ev => ev.preventDefault());
    },
    run(fn) { tick = fn; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
    close() { cancelAnimationFrame(raf); tick = null; for (const fn of stop) fn(); open.delete(taps); root.remove(); if (!open.size) document.body.classList.remove('staged'); before?.focus?.({ preventScroll: true }); }
  };
}
