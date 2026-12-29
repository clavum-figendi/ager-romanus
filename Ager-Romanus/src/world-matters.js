// What waits for you, standing where it is: every open matter, a private hearing, an offer at the market and the forum before a
// vote have a face over the place they are about, in the town or its fields, and are heard and answered there. The desk and
// the day keep the same business as lists; nothing is only here.
import { escapeHTML as e } from './view.js';
import { faceHTML } from './face-picture.js';
import { standing } from './answer-ui.js';
import { ico } from './icons.js';
import { clearStage, people, spotOf, stage } from './visit-ui.js';
import { talkBody, worthALook } from './polity-ui.js';
import { isYours, openCases, view } from './polity/desk.js';
import { hearingView } from './polity/hearing.js';
import { sealView } from './polity/seal.js';
import { inDays } from './polity-ui-kit.js';
import { nextPoll, yourCandidate } from './polity/government.js';
import { inTown, personOf, titleIn, you } from './polity/state.js';
import { footed, overlaps, within } from './map-chrome.js';

/** How many matters of the desk are shown at once, and how near a vote must be to walk the forum for it, in days. */
const MOST = 9, CANVASS = 150;
/** The width and the height of a face with its rim, and the width its words need beside it, in pixels. */
const WIDE = 52, TALL = 54, LINE = 360, NONE = [];

/** All that waits for you in person: your matters, the few of others' in which you may have a word and that press, and what is no business of the desk. */
export function onTheMap(w) {
  const soonest = (a, b) => a.due - b.due, all = openCases(w), mine = all.filter(c => isYours(w, c)).sort(soonest);
  const others = all.filter(c => !isYours(w, c) && worthALook(w, c) && people(w, c).length && (c.due - w.day <= 12 || view(w, c)?.grave)).sort(soonest);
  const marks = [...mine, ...others.slice(0, 2)].slice(0, MOST).flatMap(c => {
    const v = view(w, c); return v ? [{ id: c.id, at: c, title: v.title, place: v.place ?? c.place, due: c.due, person: people(w, c)[0], icon: c.kind === 'petition' ? 'petition' : 'council', mine: isYours(w, c), grave: !!v.grave }] : [];
  });
  const h = hearingView(w); if (h && !['wait', 'end'].includes(h.stage)) marks.push({ id: 'private-hearing', at: { id: 'private-hearing', where: h.venue ?? 'own' }, title: h.title, place: h.venueLabel ?? h.place, due: h.due, person: h.parties[0], icon: 'domus', mine: true, action: 'private-hearing' });
  const s = sealView(w); if (s?.phase === 'offer') marks.push({ id: 'under-seal', at: { id: 'under-seal', where: 'market' }, title: s.title, place: s.place, due: s.due, person: s.person && personOf(w, s.person), icon: 'amphora', mine: true, action: 'under-seal' });
  // Before a vote the forum itself is waiting for you.
  const poll = voteAhead(w); if (poll && w.constitution.walked <= w.day && yourCandidate(w, poll.office) && inTown(w, you(w))) marks.push({ id: 'walk', at: { id: 'walk', where: 'forum' }, title: 'Walk the forum', place: `The vote for ${titleIn(w, poll.office)}`, due: poll.day, person: null, icon: 'laurel', mine: true, action: 'walk-forum' });
  return marks;
}

export class WorldMatters {
  /** `tools`: `renderer`, `world()`, `definitions()`, `paint(el)`, `hear(id)` to have a matter heard, and `say(open)` when the card opens or closes. */
  constructor(layer, tools) {
    this.layer = layer; this.tools = tools; this.marks = []; this.boxes = this.bars = NONE; this.key = ''; this.now = null; this.was = null;
    layer.addEventListener('click', ev => { const b = ev.target.closest('[data-matter]'); if (b) tools.hear(b.dataset.matter); });
  }
  /** Reads what waits anew; `revision` changes with every order that is given. */
  refresh(revision, busy = false) {
    const w = this.tools.world(), key = w?.constitution ? `${w.day}/${revision}` : ''; if (busy || this.now || key === this.key) return; this.key = key;
    const marks = key ? onTheMap(w) : [], kept = new Map(this.marks.map(m => [m.id, m])); this.marks = [];
    for (const mark of marks) {
      const at = spotOf(w, this.tools.definitions(), mark.at); if (!at) continue;
      const left = mark.due === null ? Infinity : mark.due - w.day, when = mark.due === null ? '' : inDays(w, mark.due);
      const html = `${mark.person ? faceHTML(mark.person.id, mark.person.name, 'small') : `<span class="face small glyph">${ico(mark.icon, 26)}</span>`}<span class="matter-line"><b>${e(mark.title)}</b><small>${e([mark.place, when].filter(Boolean).join(' · '))}</small></span>`;
      // A face that is still waiting keeps its place on the page, and its picture.
      const old = kept.get(mark.id), el = old?.html === html ? old.el : document.createElement('button'); kept.delete(mark.id);
      if (el !== old?.el) { old?.el.remove(); el.type = 'button'; el.innerHTML = html; if (mark.action) el.dataset.action = mark.action; else el.dataset.matter = mark.id; this.layer.append(el); }
      el.className = `matter ${mark.mine ? 'mine' : 'other'}${mark.grave ? ' grave' : ''}${left <= 4 ? ' soon' : ''}`; el.setAttribute('aria-label', [mark.title, mark.place, when && `settled ${when}`].filter(Boolean).join(', '));
      this.marks.push({ id: mark.id, html, el, x: at.x, z: at.z, matter: !mark.action });
    }
    for (const { el } of kept.values()) el.remove(); this.tools.paint(this.layer); this.seen = '';
  }
  /** Keeps the faces over their places as the view moves, and clear of the `bars` of the page. `boxes`: the room they take. */
  place(show, seen, bars = NONE) {
    const on = show && this.marks.length > 0; if (this.layer.hidden === on) this.layer.hidden = !on; if (!on) { this.boxes = NONE; this.seen = ''; return; } if (seen === this.seen && bars === this.bars) return; this.seen = seen; this.bars = bars;
    const r = this.tools.renderer, lift = Math.min(70, 260 / r.span), boxes = [];
    for (const m of this.marks) {
      const p = r.screenForPoint(m.x, m.z); let box = p && footed(p.x, p.y - lift, WIDE, TALL), before;
      // Whoever would stand in front of another stands beside him: at his very edge. Worked out from its middle, a box can fall short of
      // that edge by a hair and never get clear of it.
      if (box) while (before = boxes.find(b => overlaps(b, box))) box = [before[2], box[1], before[2] + WIDE, box[3]];
      const hide = !box || p.z > 1 || m.id === this.now || !within(box, r.width, r.height) || bars.some(b => overlaps(b, box)); if (m.el.hidden !== hide) m.el.hidden = hide; if (hide) continue;
      const x = box[0] + WIDE / 2; boxes.push(box); m.el.classList.toggle('leftward', x > r.width - LINE);
      m.el.style.transform = `translate(${x.toFixed(1)}px,${box[3].toFixed(1)}px) translate(-50%,-100%)`;
    }
    this.boxes = boxes;
  }
  /** Whether the face of a matter can be seen in the town as it is shown. */
  inSight(id) { const m = !this.layer.hidden && this.marks.find(m => m.id === id); return !!m && !m.el.hidden; }
  get talking() { return this.now; }
  /** Goes to a matter and lets it speak. */
  open(id) {
    const w = this.tools.world(), c = w.desk.cases.find(x => x.id === id && x.state !== 'settled'), to = c && stage(w, this.tools.definitions(), c); if (!to) return false; const r = this.tools.renderer;
    if (!this.now) this.was = r.rig ? { ...r.rig.state } : null; this.now = id; this.tools.say(true); r.fly?.(to, 1.4); this.show(); return true;
  }
  show() {
    const w = this.tools.world(), c = w.desk.cases.find(x => x.id === this.now), v = c && c.state !== 'settled' ? view(w, c) : null; if (!v) { this.close(); return; }
    let box = document.getElementById('talk-card'); const fresh = !box; box ??= document.body.appendChild(Object.assign(document.createElement('div'), { id: 'talk-card' })); this.shown = `${c.step}:${c.seen}:${w.day}`;
    const named = people(w, c), count = this.marks.filter(m => m.matter).length; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', v.title);
    box.innerHTML = `<header>${named.length ? `<div class="talk-people">${named.map((p, i) => `<span>${faceHTML(p.id, p.name, i ? 'small' : 'large')}<span><b>${e(p.name)}</b><small>${e(standing(w, p.id))}</small></span></span>`).join('')}</div>` : ''}<small class="talk-place">${e(v.place ?? c.place)} · ${isYours(w, c) ? 'settled without you' : 'settled'} ${inDays(w, c.due)}</small><h3>${e(v.title)}</h3></header><div data-business-clock></div>${talkBody(w, c)}<footer>${count > 1 ? `<button type="button" class="secondary" data-action="talk-next">Next: ${count - 1} more</button>` : ''}<button type="button" class="secondary" data-action="talk-leave">Later</button></footer>`;
    this.tools.paint(box); if (fresh) box.querySelector('[data-order]:not([aria-disabled])')?.focus({ preventScroll: true });
  }
  /** After an order or a day: the card says what is so now, or goes. */
  check() { if (!this.now) return; const w = this.tools.world(), c = w.desk.cases.find(x => x.id === this.now); if (!c || c.state === 'settled') { if (!document.getElementById('answer-card')) this.close(); return; } if (`${c.step}:${c.seen}:${w.day}` !== this.shown) this.show(); }
  next() { const marks = this.marks.filter(m => m.matter), i = marks.findIndex(m => m.id === this.now), m = marks[(i + 1) % marks.length]; if (m && m.id !== this.now) this.open(m.id); }
  /** `silent`: something else has taken over the view. */
  close(silent = false) { if (!this.now) return; this.now = null; document.getElementById('talk-card')?.remove(); clearStage(); this.seen = ''; this.tools.say(false); if (!silent && this.was) this.tools.renderer.fly?.(this.was, 1.1); this.was = null; }
}
/** Whether a vote is near enough to walk the forum for. */
export const voteAhead = w => { const p = nextPoll(w); return p && p.day - w.day <= CANVASS ? p : null; };
