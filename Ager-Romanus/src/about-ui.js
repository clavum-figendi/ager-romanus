// Whatever is marked with a reference explains itself where it stands: a name, a sign, a word, a figure. Pointing at it opens
// its card beside it, and a card may hold others, which open in turn. A press keeps a card open; on a small screen it comes
// up from the lower edge. No page is left for it, and what lies beneath stays as it was.
import { about } from './about.js';
import { onBack } from './back-button.js';
import { ico } from './icons.js';
import { outcomeCard } from './outcome-ui.js';

/** How long somebody must point before a card opens, how long it waits for a pointer that has left it, its distance from what it is about, and what the head of a visit takes. */
const WAIT = 200, GRACE = 240, GAP = 8, EDGE = 8, HEAD = 62;
const MARKED = '[data-about],[data-why],[data-face],.pl-do.opt>button:is([data-order],[data-foretold]),.coram-answer[data-command]';
/** The button of an answer itself: pressing it gives the order. */
const ANSWER = '[data-order],[data-command],[data-foretold]';
const sheet = matchMedia('(max-width: 720px), (hover: none)');
/** What is the same in every town, and is explained before one has been entered. */
const COMMON = /^(?:sure|unit|case):/;
/** The reference behind an element: its own, or what an order would do; `here`: the card lies ready beside it. */
const refOf = el => el.dataset.about || el.dataset.why || (el.dataset.face ? `person:${el.dataset.face}` : el.dataset.order || el.dataset.command ? 'outcome' : 'foretold' in el.dataset ? 'here' : '');
/** The button that gives the order to which a sign belongs. */
const orderNear = el => el.matches('[data-order],[data-command]') ? el : el.closest('.pl-do,.coram-option')?.querySelector('[data-order],[data-command]');

/**
 * The layer of cards for the whole page. `world` gives the town of the moment, or null where nothing can be explained; `paint` draws the
 * pictures of a card; `heard` is told when one opens.
 */
export function createCards({ world, paint, heard }) {
  const stack = []; let opening = 0, closing = 0, touched = false;
  function html(el) {
    const w = world(), ref = refOf(el); if (!ref || !w && !COMMON.test(ref)) return '';
    const here = ref === 'here', own = (el.querySelector(':scope > template') ?? (here ? el.closest('.pl-do')?.querySelector(':scope > template') : null))?.innerHTML ?? ''; if (here) return own;
    // What a disc rests on is told by the disc itself: it stands at the head of its card.
    if (ref !== 'outcome') { const body = about(w, ref); return body && own ? body.replace('</header>', `</header><div class="about-note">${own}</div>`) : body; }
    const button = orderNear(el); return button ? outcomeCard(w, JSON.parse(button.dataset.order ?? button.dataset.command), button.querySelector('b')?.textContent ?? button.textContent.trim()) : '';
  }
  /** What is being explained is seen and heard to be so. */
  const mark = (el, on) => { el.classList.toggle('explained', on); if (el.ariaExpanded !== null) el.ariaExpanded = String(on); };
  const levelOf = node => stack.findIndex(c => c.box.contains(node));
  function drop(level = 0, focus = false) {
    clearTimeout(opening); for (const c of stack.splice(level)) { c.box.remove(); c.back?.destroy(); mark(c.el, false); if (focus && c.el.isConnected) c.el.focus({ preventScroll: true }); }
    const top = stack.at(-1); if (top) top.box.classList.remove('under');
  }
  /** The card on top goes, and what it is about has the focus again: with Escape, and with the Back button of a phone. */
  const lastAway = () => drop(stack.length - 1, true);
  /**
   * Where a card stands: below what it is about if there is room, else above it, else beside it, and always within the window. Where the
   * next answer lies right beneath the one that is pointed at, beside it first: the way down to the others stays free. In a visit the
   * place beside the answers belongs to the words of the caller: the card lies over the answers, as wide as they are, if there is room.
   */
  function place({ box, el }) {
    if (sheet.matches) return; const answer = el.matches(ANSWER) ? el.closest('.pl-do,.coram-option') : null, list = answer?.closest('.coram-answers')?.getBoundingClientRect();
    if (list) {
      box.classList.add('broad'); box.style.width = `${list.width}px`; const top = list.top - GAP - box.offsetHeight;
      if (top >= HEAD) { box.style.left = `${list.left}px`; box.style.top = `${top}px`; return; } box.classList.remove('broad'); box.style.width = '';
    }
    const a = (answer ?? el).getBoundingClientRect(), b = box.getBoundingClientRect(), next = answer?.nextElementSibling?.getBoundingClientRect(), column = !!next?.height && next.top >= a.bottom - 1 && next.left < a.right;
    const spots = { below: [a.left, a.bottom + GAP], above: [a.left, a.top - GAP - b.height], right: [a.right + GAP, a.top], left: [a.left - GAP - b.width, a.top] }, room = { below: spots.below[1] + b.height <= innerHeight - EDGE, above: spots.above[1] >= EDGE, right: spots.right[0] + b.width <= innerWidth - EDGE, left: spots.left[0] >= EDGE };
    const [x, y] = spots[(column ? ['right', 'left', 'above', 'below'] : ['below', 'above', 'right', 'left']).find(k => room[k]) ?? 'below'];
    box.style.left = `${Math.max(EDGE, Math.min(innerWidth - b.width - EDGE, x))}px`; box.style.top = `${Math.max(EDGE, Math.min(innerHeight - b.height - EDGE, y))}px`;
  }
  function open(el, pinned) {
    const body = html(el); if (!body) return false; const level = levelOf(el) + 1; clearTimeout(closing); drop(level); // what was about to close has given way to this one
    const box = document.createElement('div'); box.className = `about-card${sheet.matches ? ' sheet' : ''}${pinned ? ' pinned' : ''}`; box.setAttribute('role', 'dialog'); box.tabIndex = -1; box.popover = 'manual';
    box.innerHTML = `<div class="about-bar">${level && sheet.matches ? '<button type="button" class="about-back" data-about-back aria-label="Back">←</button>' : ''}<button type="button" class="about-close" data-about-close aria-label="Close">${ico('close', 18)}</button></div><div class="about-body">${body}</div>`;
    if (el.matches('.trace-mark')) box.querySelector('[data-trace]')?.remove(); // it is on the map already
    // Beneath a native dialog the rest of the page is shut: the card belongs to the dialog then.
    (el.closest('dialog[open]') ?? el.closest('.stage') ?? document.body).append(box); if (sheet.matches) stack.at(-1)?.box.classList.add('under');
    box.setAttribute('aria-label', box.querySelector('strong')?.textContent ?? ''); box.showPopover?.(); paint(box); const card = { box, el, pinned, back: onBack(lastAway) }; stack.push(card); mark(el, true); place(card); heard?.(refOf(el)); return true;
  }
  // The page may move beneath a mouse that lies still: nobody is pointing at anything then.
  let x = -1, y = -1; document.addEventListener('pointermove', ev => { x = ev.clientX; y = ev.clientY; }, { capture: true, passive: true });
  const mouse = ev => ev.pointerType !== 'touch' && !sheet.matches && (ev.clientX !== x || ev.clientY !== y);
  document.addEventListener('pointerover', ev => {
    if (!mouse(ev)) return; const el = ev.target.closest?.(MARKED), level = levelOf(ev.target); clearTimeout(opening); clearTimeout(closing);
    if (el && !stack.some(c => c.el === el)) opening = setTimeout(() => { if (el.isConnected && el.matches(':hover')) open(el, false); }, WAIT);
    // Cards that nobody points at any more go, from the last one down to the one that is pointed at.
    const keep = Math.max(level, el ? stack.findIndex(c => c.el === el) : -1), from = stack.findIndex((c, i) => i > keep && !c.pinned); if (from >= 0) closing = setTimeout(() => drop(from), GRACE);
  });
  document.addEventListener('pointerdown', ev => { touched = ev.pointerType === 'touch'; if (stack.length && levelOf(ev.target) < 0 && !ev.target.closest?.(MARKED)) drop(); }, true);
  document.addEventListener('click', ev => {
    const b = ev.target.closest?.('button'); if (!b) return; const at = levelOf(b);
    if ('aboutClose' in b.dataset) { ev.stopPropagation(); drop(sheet.matches ? 0 : at, true); return; }
    if ('aboutBack' in b.dataset) { ev.stopPropagation(); drop(at, true); return; }
    if (b.matches(ANSWER)) { drop(); return; }
    // A name that leads to a page is followed there; its card is for the hand that rests on it.
    if (!b.matches(MARKED) || b.dataset.panel || !world() && !COMMON.test(refOf(b))) { if (at >= 0) queueMicrotask(() => drop()); return; }
    ev.stopPropagation(); ev.preventDefault(); clearTimeout(opening); const own = stack.findIndex(c => c.el === b);
    if (own >= 0 && !stack[own].pinned) { stack[own].pinned = true; stack[own].box.classList.add('pinned'); } else if (own >= 0) drop(own); else if (open(b, true) && !touched) stack.at(-1).box.focus({ preventScroll: true });
  }, true);
  window.addEventListener('keydown', ev => {
    if (!stack.length) return; if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); lastAway(); return; }
    // A card in front keeps the arrows and the space bar to itself.
    if (levelOf(document.activeElement) >= 0 && !['Tab', 'Enter', ' '].includes(ev.key)) ev.stopImmediatePropagation();
  }, true);
  document.addEventListener('focusin', ev => { const el = ev.target.closest?.(MARKED); if (el?.matches(':focus-visible') && !el.matches('[data-order],[data-command]') && levelOf(el) < 0 && !stack.some(c => c.el === el)) drop(); });
  addEventListener('resize', () => drop()); document.addEventListener('scroll', ev => { if (levelOf(ev.target) < 0) drop(); }, { capture: true, passive: true });
  return Object.freeze({
    /** Shuts every card. */
    close: () => drop(), get open() { return stack.length; },
    /** After the page beneath has been drawn anew: a card whose sign is gone goes with it. */
    check() { const gone = stack.findIndex(c => !c.el.isConnected); if (gone >= 0) drop(gone); },
    show: (el, pinned = true) => open(el, pinned),
  });
}
