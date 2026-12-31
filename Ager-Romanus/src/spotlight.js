// Whoever is shown the game is shown one thing at a time: a light on what is to be pressed, a hand that points at it, the rest of
// the page dimmed, and somebody who says in two lines what it is for. There is no button to go on: what is lit is pressed itself.
// All of it lies in one layer over everything. It moves into whatever dialog is open, since nothing outside of that can be
// pressed, follows what it marks as pages open, close and scroll, and keeps clear of what is to be read.
import { faceHTML } from './face-picture.js';
import { ico } from './icons.js';
import { escapeHTML as e } from './view.js';

const ROOM = 7, EVERY = 110, GAP = 14, HAND = 46, EDGE = 8, NARROW = 760, SCROLLS = '#modal-body, #rounds, #build-tray, .works, #construction-categories', BUSY = '.hud, .rail, .scales, #rounds > header';
/** A hand with the forefinger out, seen from the back; its tip is at the top left. */
const HAND_ART = `<svg viewBox="0 0 48 48" width="${HAND}" height="${HAND}" aria-hidden="true"><path d="M9 5.4c2.2-1.3 4.7-.5 5.9 1.6l8 13.9c.5-1.9 2.4-3 4.2-2.6 1.3.3 2.2 1.1 2.7 2.2.8-1.2 2.3-1.8 3.7-1.4 1.3.3 2.2 1.2 2.6 2.3 1-.8 2.4-1 3.6-.4 1.1.5 1.8 1.4 2.2 2.6l2.3 7.4c1.2 4-.4 8.200-3.900 10.300l-8.700 5.100c-3.100 1.800-7 1.500-9.800-.7L9.900 36.200c-1.700-1.400-2-3.800-.7-5.500 1.300-1.600 3.600-1.900 5.300-.8l3.600 2.300L7.300 11.300C6.100 9.200 6.900 6.600 9 5.400z" fill="#f0c9a0" stroke="#3a2415" stroke-width="2.200" stroke-linejoin="round"/><path d="M23 21l4.700 8.100M29.800 20.500l4.200 7.300M36.100 21.400l3.500 6" fill="none" stroke="#3a2415" stroke-width="1.800" stroke-linecap="round"/></svg>`;
const hole = r => `M${r.left} ${r.top}H${r.right}V${r.bottom}H${r.left}Z`, size = r => Object.assign(r, { width: r.right - r.left, height: r.bottom - r.top });
const visible = (el, r) => r.width > 4 && r.height > 4 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && (el.checkVisibility?.({ checkVisibilityCSS: true, checkOpacity: true }) ?? true);
/** What can be seen of an element: a list may be longer than the page it is scrolled in. */
function seen(el) {
  const { left, top, right, bottom } = el.getBoundingClientRect(), page = el.closest(SCROLLS); if (!page || page === el) return size({ left, top, right, bottom });
  const p = page.getBoundingClientRect(); return size({ left: Math.max(left, p.left), top: Math.max(top, p.top), right: Math.min(right, p.right), bottom: Math.min(bottom, p.bottom) });
}
const shared = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
/** What is to be read, with a margin round it that ends where the light on what is to be pressed begins. */
function beside(r, lit) {
  const b = size({ left: r.left - ROOM, top: r.top - ROOM, right: r.right + ROOM, bottom: r.bottom + ROOM }); if (!shared(b, lit)) return b;
  const [from, to] = Math.min(b.right, lit.right) - Math.max(b.left, lit.left) < Math.min(b.bottom, lit.bottom) - Math.max(b.top, lit.top) ? ['left', 'right'] : ['top', 'bottom'];
  if (r[from] < lit[from]) b[to] = lit[from]; else b[from] = lit[to]; return size(b);
}

/** Whether a layer is raised above all others; a browser that cannot raise it lets it lie where it is in the page. */
const isUp = el => el.isConnected && !!el.showPopover && el.matches(':popover-open'), lower = el => { if (isUp(el)) el.hidePopover(); };

export class Spotlight {
  /**
   * `dark()`: whether something has come up for which the layer goes out until it is gone; `ground()`: the box on the screen of the
   * ground marked on the map, or null; `paint(el)`: puts the faces into a card; `press(action, el)`: one of the card’s own buttons.
   */
  constructor({ dark = () => false, ground = () => null, paint = () => {}, press = () => {} } = {}) {
    Object.assign(this, { dark, ground, paint, course: null, tap: null, last: 0, at: '', said: '', calm: false, led: '' });
    this.root = Object.assign(document.createElement('div'), { className: 'spot', popover: 'manual', hidden: true });
    this.root.innerHTML = `<i class="spot-veil"></i><b class="spot-ring" aria-hidden="true"></b><span class="spot-hand">${HAND_ART}</span><section class="spot-card" aria-live="polite"></section>`;
    [this.veil, this.ring, this.hand, this.card] = this.root.children; document.body.append(this.root);
    // A stray press shows once more where the light is; whoever presses beside it again, or scrolls, wants to look round.
    let strays = 0; this.veil.addEventListener('pointerdown', ev => { ev.preventDefault(); if (strays++ % 2) this.quieten(); else { this.root.classList.remove('nudge'); void this.root.offsetWidth; this.root.classList.add('nudge'); } });
    for (const type of ['wheel', 'touchmove']) this.veil.addEventListener(type, () => this.quieten(), { passive: true });
    this.card.addEventListener('click', ev => { const b = ev.target.closest('[data-spot]'); if (b) press(b.dataset.spot, b); });
  }
  quieten() { this.calm = true; this.root.classList.add('calm'); }
  /**
   * What is to be shown: `{ key, level, title, count, speaker, taps }`, or null for nothing. `level` is 'full' (every step and why),
   * 'short' (where to press) or 'goal' (only what is wanted); `count` is “3 of 8”; `taps` are the possible presses, the nearest first.
   */
  show(course) { this.course = course; if (!course) this.hide(); else if (course.level === 'goal') this.goal(course); }
  hide() { lower(this.root); this.root.hidden = true; this.at = this.said = ''; this.tap = null; }
  /** Raises the layer into the topmost dialog, or onto the page. */
  raise() {
    const host = [...document.querySelectorAll('dialog[open]')].findLast(d => d.matches(':modal')) ?? document.body;
    if (this.root.parentNode !== host || !this.root.isConnected) { lower(this.root); host.append(this.root); this.at = ''; }
    // A dialog or a tooltip that has come up since lies above it: it is raised again.
    const over = document.querySelector('.stage'); if (over !== this.over) lower(this.root); this.over = over; this.root.hidden = false;
    if (!isUp(this.root)) this.root.showPopover?.();
  }
  /** The first of the presses that is on the page: { tap, el, box }; one that has no place of its own answers for the page it names. */
  find(taps) {
    for (const [n, tap] of taps.entries()) {
      if (tap.when) { const el = document.querySelector(tap.when); if (el && visible(el, el.getBoundingClientRect())) return { n, tap, el: null, box: null }; continue; }
      if (tap.ground) { const box = this.ground(); if (box) return { n, tap, el: null, box: size(box) }; continue; }
      for (const selector of tap.at) for (const el of document.querySelectorAll(selector)) {
        const whole = el.getBoundingClientRect(); if (whole.width < 4 || !(el.checkVisibility?.({ checkVisibilityCSS: true }) ?? true)) continue; const box = seen(el), key = `${this.course.key}/${n}/${selector}`;
        // Further down the page: it is brought into view once, and then left to whoever scrolls.
        const page = this.led !== key && el.parentElement.closest(SCROLLS); if (page && (box.height < Math.min(whole.height, page.clientHeight) * .8 || box.width < Math.min(whole.width, page.clientWidth) * .8)) { this.led = key; el.scrollIntoView({ block: whole.height > page.clientHeight * .7 ? 'start' : 'center', inline: 'center', behavior: this.still ? 'auto' : 'smooth' }); }
        if (visible(el, box) && !this.covered(el, box)) return { n, tap, el, box };
      }
    }
    return null;
  }
  /** Whether something other than this layer lies over the middle of an element. */
  covered(el, r) { const top = document.elementsFromPoint(Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), Math.min(innerHeight - 2, Math.max(1, r.top + Math.min(r.height / 2, 60)))).find(x => !this.root.contains(x)); return !!top && !el.contains(top) && !top.contains(el); }
  /** Called with every picture; looks at the page some times in a second. */
  update(now, still = false) {
    const { course } = this; if (!course || course.level === 'goal' || now - this.last < EVERY) { if (course?.level === 'goal' && now - this.last >= EVERY) { this.last = now; this.goal(course); } return; }
    this.last = now; this.still = still; if (this.dark()) { this.hide(); return; } const found = this.find(course.taps); if (!found) { this.hide(); return; }
    const { n, tap, el, box } = found, key = `${course.key}/${n}/${tap.press}`; if (key !== this.tap) { this.tap = key; this.calm = false; this.root.classList.remove('calm', 'nudge'); }
    this.raise(); this.say(course, tap);
    const lit = box && size({ left: Math.round(Math.max(3, box.left - ROOM)), top: Math.round(Math.max(3, box.top - ROOM)), right: Math.round(Math.min(innerWidth - 3, box.right + ROOM)), bottom: Math.round(Math.min(innerHeight - 3, box.bottom + ROOM)) });
    const clear = tap.clear.flatMap(s => [...document.querySelectorAll(s)]).filter(x => !x.contains(el)).map(x => x.getBoundingClientRect()).filter(r => r.width && r.height), { offsetWidth: w, offsetHeight: h } = this.card;
    const at = [innerWidth, innerHeight, w, h, course.level, this.calm, ...lit ? [lit.left, lit.top, lit.right, lit.bottom] : ['none'], ...clear.flatMap(r => [r.left, r.top, r.right, r.bottom].map(Math.round))].join(); if (at === this.at) return; this.at = at;
    const press = !!lit && !!tap.press; this.root.classList.toggle('still', still); this.ring.hidden = !lit || !!tap.bare; this.hand.hidden = !press; this.veil.hidden = !press || tap.open || course.level !== 'full';
    if (lit) Object.assign(this.ring.style, { left: `${lit.left}px`, top: `${lit.top}px`, width: `${lit.width}px`, height: `${lit.height}px` });
    const place = this.place(lit, press, clear, w, h), card = size({ left: place.x, top: place.y, right: place.x + w, bottom: place.y + h }); this.card.style.translate = `${place.x}px ${place.y}px`;
    if (press) this.point(lit, card);
    // What is to be read stays as bright as what is to be pressed.
    if (!this.veil.hidden) this.veil.style.clipPath = `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0Z${[lit, ...clear.map(r => beside(r, lit)).filter(r => r.width > 0 && r.height > 0)].map(hole).join('')}")`;
  }
  /** The hand stands at the edge that the voice leaves free, and never beyond the screen. */
  point(lit, card) {
    const x = Math.min(innerWidth - HAND, Math.max(0, lit.left + lit.width / 2 - 4)), below = lit.bottom - Math.min(16, lit.height * .3), up = below + HAND > innerHeight || shared(card, size({ left: x, top: below, right: x + HAND, bottom: below + HAND })) > 60;
    this.hand.classList.toggle('from-above', up); this.hand.style.translate = `${Math.round(x)}px ${Math.round(up ? Math.max(0, lit.top + Math.min(16, lit.height * .3) - HAND) : below)}px`;
  }
  /** Where the voice stands: the place that covers least of what is lit and of what is to be read, the nearest one if several do. */
  place(lit, press, clear, w, h) {
    const W = innerWidth, H = innerHeight, narrow = W < NARROW, mid = (W - w) / 2, far = GAP + (press ? HAND * .6 : 0), spots = lit ? narrow
      ? [[mid, lit.bottom + far], [mid, lit.top - h - GAP], [mid, H - h - EDGE], [mid, EDGE]]
      : [[lit.right + GAP, lit.top + lit.height / 2 - h / 2], [lit.left - w - GAP, lit.top + lit.height / 2 - h / 2], [lit.left + lit.width / 2 - w / 2, lit.bottom + far], [lit.left + lit.width / 2 - w / 2, lit.top - h - GAP], [mid, H - h - 24], [W - w - 24, H - h - 24], [24, H - h - 24], [mid, 24]]
      : [[narrow ? mid : 24, H - h - (narrow ? EDGE : 24)], [mid, EDGE], [mid, H / 2 - h / 2], [W - w - EDGE, H - h - EDGE], [EDGE, EDGE]];
    const busy = [...document.querySelectorAll(BUSY)].filter(x => x.checkVisibility?.() ?? true).map(x => x.getBoundingClientRect());
    let best = null; for (const [i, [px, py]] of spots.entries()) {
      const x = Math.round(Math.min(W - w - EDGE, Math.max(EDGE, px))), y = Math.round(Math.min(H - h - EDGE, Math.max(EDGE, py))), box = size({ left: x, top: y, right: x + w, bottom: y + h });
      const cost = (lit ? shared(box, lit) * 8 : 0) + busy.reduce((sum, r) => sum + shared(box, r) * .5, 0) + clear.reduce((sum, r) => sum + shared(box, r) * 3, 0) + (Math.abs(px - x) + Math.abs(py - y)) * 2 + i; if (!best || cost < best.cost) best = { x, y, cost }; if (cost < spots.length) break;
    }
    return best;
  }
  /** Writes the card, when what it says has changed. */
  say({ level, title, count, speaker, offer }, { why, press, go }) {
    // Whoever wants no more than where to press is spared the reasons, unless there is nothing else to say.
    const full = level === 'full', button = (act, label, kind) => `<button type="button" class="${kind}" data-spot="${act}">${e(label)}</button>`;
    const html = `${(full || offer) && speaker ? faceHTML(speaker.id, speaker.name, 'small') : ''}<div><header><b>${e(title)}</b>${count ? `<small>${e(count)}</small>` : ''}</header>${why && (full || !press) ? `<p>${e(why)}</p>` : ''}${press ? `<p class="spot-press">${ico('target', 18)}<span>${e(press)}</span></p>` : ''}</div><footer>${button('hide', offer ? 'No more hints' : 'Hide hints', 'spot-hide')}${offer ? button('later', 'Not now', 'spot-more') + button('open', 'Show me', 'cta') : ''}${go ? button('seen', go, 'cta') : ''}</footer>`;
    if (html === this.said) return; this.said = html; this.card.className = `spot-card ${offer ? 'full' : level}`; this.card.innerHTML = html; this.paint(this.card);
  }
  /** Only what is wanted, in a corner of the map: whoever finds the way himself is not shown it. */
  goal({ title, count, wish }) {
    if (this.dark() || document.querySelector('dialog[open], .stage, #modal-backdrop:not([hidden]), #answer-card')) { this.hide(); return; } this.raise();
    const html = `<div><header><b>${e(title)}</b>${count ? `<small>${e(count)}</small>` : ''}</header><p>${e(wish)}</p></div><footer><button type="button" class="spot-hide" data-spot="show">Show hints</button></footer>`;
    if (html !== this.said) { this.said = html; this.card.className = 'spot-card goal'; this.card.innerHTML = html; this.card.style.translate = ''; this.at = ''; } this.ring.hidden = this.hand.hidden = this.veil.hidden = true;
  }
}
