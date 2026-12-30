// The light on the one thing to press next: a ring round it, and for a moment the rest of the page dimmed. It lies over
// everything, takes no press itself, and follows what it marks as pages open, close and scroll. Whoever speaks of it stays
// as bright as what he speaks of.
const ROOM = 7, EVERY = 110, SPEAKER = '#guide:not([hidden]), #guide-strip', PAGE = '#modal-body';
const hole = r => `M${r.left} ${r.top}H${r.right}V${r.bottom}H${r.left}Z`;
const shown = (el, r = el.getBoundingClientRect()) => r.width > 4 && r.height > 4 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && (el.checkVisibility?.({ checkVisibilityCSS: true, checkOpacity: true }) ?? true);
/** What can be seen of an element: a list may be longer than the page it is scrolled in. */
function seen(el) {
  const { left, top, right, bottom } = el.getBoundingClientRect(), page = el.closest(PAGE)?.getBoundingClientRect(), r = { left, top: Math.max(top, page?.top ?? top), right, bottom: Math.min(bottom, page?.bottom ?? bottom) };
  return Object.assign(r, { width: r.right - r.left, height: r.bottom - r.top });
}
/** Whether something else lies over the middle of an element. */
const covered = (el, r) => { const top = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), Math.min(innerHeight - 2, Math.max(1, r.top + Math.min(r.height / 2, 60)))); return !!top && !el.contains(top) && !top.contains(el); };

export class Spotlight {
  /** `dark`: whether something has come up for which the light goes out until it is gone. */
  constructor(dark = () => false) {
    this.dark = dark; this.ring = Object.assign(document.createElement('div'), { className: 'spot' }); this.ring.setAttribute('aria-hidden', 'true'); this.ring.popover = 'manual'; this.ring.innerHTML = '<i></i><b></b>'; [this.veil, this.mark] = this.ring.children; document.body.append(this.ring);
    this.targets = []; this.last = 0; this.key = ''; this.over = null;
    // Whoever presses something has seen it: the page is bright again, and the ring stays.
    document.addEventListener('pointerdown', () => this.ring.classList.add('calm'), true); document.addEventListener('keydown', () => this.ring.classList.add('calm'), true);
  }
  /** Marks the first of these selectors that is to be seen; `key` changes with every step. An empty list puts the light out. */
  point(targets, key = '') { this.targets = targets; if (key !== this.key) { this.key = key; this.ring.classList.remove('calm'); this.last = 0; } if (!targets.length) this.hide(); }
  hide() { if (this.ring.matches(':popover-open')) this.ring.hidePopover(); this.at = null; }
  /** Called with every picture; looks at the page some times in a second. */
  update(now, still = false) {
    if (!this.targets.length || now - this.last < EVERY) return; this.last = now; if (this.dark()) { this.hide(); return; } let el = null, r = null;
    for (const s of this.targets) { for (const x of document.querySelectorAll(s)) { const box = seen(x); if (shown(x, box) && !covered(x, box)) { el = x; r = box; break; } } if (el) break; }
    if (!el) { this.hide(); return; }
    // A dialog that has come up since lies above the ring: it is raised again.
    const over = document.querySelector('dialog[open], .stage'); if (!this.ring.showPopover) return; if (over !== this.over && this.ring.matches(':popover-open')) this.ring.hidePopover(); this.over = over; if (!this.ring.matches(':popover-open')) this.ring.showPopover();
    const box = { left: Math.round(Math.max(3, r.left - ROOM)), top: Math.round(Math.max(3, r.top - ROOM)), right: Math.round(Math.min(innerWidth - 3, r.right + ROOM)), bottom: Math.round(Math.min(innerHeight - 3, r.bottom + ROOM)) };
    const says = [...document.querySelectorAll(SPEAKER)].filter(s => s !== el && !s.contains(el) && shown(s)).map(s => [s, s.getBoundingClientRect()]).filter(([s, box]) => !covered(s, box)).map(([, box]) => box), at = [innerWidth, innerHeight, ...Object.values(box), ...says.flatMap(s => [s.left, s.top, s.right, s.bottom].map(Math.round))].join(); if (at === this.at) return; this.at = at;
    Object.assign(this.mark.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.right - box.left}px`, height: `${box.bottom - box.top}px` }); this.veil.style.clipPath = `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0Z${hole(box)}${says.map(hole).join('')}")`; this.ring.classList.toggle('still', still);
  }
}
