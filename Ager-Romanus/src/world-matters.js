// What waits for you, standing where it is: every open matter has a face over the place it is about, in the town or its
// fields, and is heard and answered there. The desk keeps the same matters as a list; nothing is only here.
import { escapeHTML as e } from './view.js';
import { faceHTML } from './face-picture.js';
import { standing } from './answer-ui.js';
import { ico } from './icons.js';
import { clearStage, people, spotOf, stage } from './visit-ui.js';
import { talkBody, worthALook } from './polity-ui.js';
import { isYours, openCases, view } from './polity/desk.js';
import { inDays } from './polity-ui-kit.js';
import { nextPoll, yourCandidate } from './polity/government.js';
import { inTown, titleIn, you } from './polity/state.js';

const MOST = 9;

/** The matters shown on the map: all of yours, and of the others' the few you may have a word in and that press. */
export function onTheMap(w) {
  const all = openCases(w), mine = all.filter(c => isYours(w, c)).sort((a, b) => a.due - b.due), others = all.filter(c => !isYours(w, c) && worthALook(w, c) && people(w, c).length && (c.due - w.day <= 12 || view(w, c)?.grave)).sort((a, b) => a.due - b.due);
  return [...mine, ...others.slice(0, 2)].slice(0, MOST);
}
const portrait = (w, c) => { const p = people(w, c)[0]; return p ? faceHTML(p.id, p.name, 'small') : `<span class="face small glyph">${ico(c.kind === 'petition' ? 'petition' : 'council', 26)}</span>`; };

export class WorldMatters {
  /** `tools`: `renderer`, `world()`, `definitions()`, `paint(el)`, `still()`, `say(open)` when the card opens or closes. */
  constructor(layer, tools) {
    this.layer = layer; this.tools = tools; this.marks = []; this.key = ''; this.now = null; this.was = null;
    layer.addEventListener('click', ev => { const b = ev.target.closest('[data-matter]'); if (b) this.open(b.dataset.matter); });
  }
  /** Reads the matters anew where they have changed. */
  refresh(busy = false) {
    const w = this.tools.world(); if (busy) return; const list = w?.constitution ? onTheMap(w) : [], key = w ? `${w.day}|${w.constitution?.walked}|${list.map(c => `${c.id}:${c.step}:${c.seen}`).join('|')}` : '';
    if (key === this.key || this.now) return; this.key = key;
    const taken = []; this.layer.replaceChildren(); this.marks = [];
    for (const c of list) {
      const v = view(w, c), at = v && spotOf(w, this.tools.definitions(), c); if (!at) continue;
      // Several who wait at one door stand beside one another.
      const shared = taken.filter(t => Math.hypot(t.x - at.x, t.z - at.z) < .9).length; taken.push(at);
      const b = document.createElement('button'), left = c.due - w.day, mine = isYours(w, c); b.type = 'button'; b.className = `matter ${mine ? 'mine' : 'other'} ${v.grave ? 'grave' : ''} ${left <= 4 ? 'soon' : ''}`; b.dataset.matter = c.id;
      b.setAttribute('aria-label', `${v.title}, ${v.place ?? c.place}, settled ${inDays(w, c.due)}`); b.innerHTML = `${portrait(w, c)}<span class="matter-line"><b>${e(v.title)}</b><small>${e(v.place ?? c.place)} · ${inDays(w, c.due)}</small></span>`;
      this.layer.append(b); this.marks.push({ id: c.id, el: b, x: at.x, z: at.z, shared });
    }
    // Before a vote the forum itself is waiting for you.
    const poll = w?.constitution && voteAhead(w), forum = poll && w.constitution.walked <= w.day && yourCandidate(w, poll.office) && inTown(w, you(w)) ? w.map.tiles.find(t => t.building?.type === 'forum') : null;
    if (forum) { const b = document.createElement('button'); b.type = 'button'; b.className = 'matter mine walk'; b.dataset.action = 'walk-forum'; b.setAttribute('aria-label', 'Walk the forum before the vote'); b.innerHTML = `<span class="face small glyph">${ico('laurel', 28)}</span><span class="matter-line"><b>Walk the forum</b><small>The vote for ${e(titleIn(w, poll.office))} is ${inDays(w, poll.day)}</small></span>`; this.layer.append(b); this.marks.push({ id: 'walk', el: b, x: forum.x + .5, z: forum.y + 1.4, shared: 0 }); }
    this.tools.paint(this.layer); this.seen = '';
  }
  /** Keeps the faces over their places as the view moves. */
  place(show, seen) {
    const on = show && this.marks.length > 0; if (this.layer.hidden === on) this.layer.hidden = !on; if (!on || seen === this.seen) return; this.seen = seen; const r = this.tools.renderer;
    for (const m of this.marks) {
      const p = r.screenForPoint(m.x, m.z), out = !p || p.z > 1 || p.x < 20 || p.x > r.width - 20 || p.y < 96 || p.y > r.height - 60, hide = out || m.id === this.now; if (m.el.hidden !== hide) m.el.hidden = hide;
      if (!hide) m.el.style.transform = `translate(${(p.x + m.shared * 46).toFixed(1)}px,${(p.y - Math.min(70, 260 / r.span)).toFixed(1)}px) translate(-50%,-100%)`;
    }
  }
  get talking() { return this.now; }
  /** Goes to a matter and lets it speak. */
  open(id) {
    const w = this.tools.world(), c = w.desk.cases.find(x => x.id === id && x.state !== 'settled'), to = c && stage(w, this.tools.definitions(), c); if (!to) return false; const r = this.tools.renderer;
    if (!this.now) this.was = r.rig ? { ...r.rig.state } : null; this.now = id; this.tools.say(true); r.fly?.(to, 1.4); this.show(); return true;
  }
  show() {
    const w = this.tools.world(), c = w.desk.cases.find(x => x.id === this.now), v = c && c.state !== 'settled' ? view(w, c) : null; if (!v) { this.close(); return; }
    let box = document.getElementById('talk-card'); const fresh = !box; box ??= document.body.appendChild(Object.assign(document.createElement('div'), { id: 'talk-card' })); this.shown = `${c.step}:${c.seen}:${w.day}`;
    const named = people(w, c), count = this.marks.filter(m => m.id !== 'walk').length; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', v.title);
    box.innerHTML = `<header>${named.length ? `<div class="talk-people">${named.map((p, i) => `<span>${faceHTML(p.id, p.name, i ? 'small' : 'large')}<span><b>${e(p.name)}</b><small>${e(standing(w, p.id))}</small></span></span>`).join('')}</div>` : ''}<small class="talk-place">${e(v.place ?? c.place)} · ${isYours(w, c) ? 'settled without you' : 'settled'} ${inDays(w, c.due)}</small><h3>${e(v.title)}</h3></header>${talkBody(w, c)}<footer>${count > 1 ? `<button type="button" class="secondary" data-action="talk-next">Next: ${count - 1} more</button>` : ''}<button type="button" class="secondary" data-action="talk-leave">Later</button></footer>`;
    this.tools.paint(box); if (fresh) box.querySelector('[data-order]:not([aria-disabled])')?.focus({ preventScroll: true });
  }
  /** After an order or a day: the card says what is so now, or goes. */
  check() { if (!this.now) return; const w = this.tools.world(), c = w.desk.cases.find(x => x.id === this.now); if (!c || c.state === 'settled') { if (!document.getElementById('answer-card')) this.close(); return; } if (`${c.step}:${c.seen}:${w.day}` !== this.shown) this.show(); }
  next() { const marks = this.marks.filter(m => m.id !== 'walk'), i = marks.findIndex(m => m.id === this.now), m = marks[(i + 1) % marks.length]; if (m && m.id !== this.now) this.open(m.id); }
  /** `silent`: something else has taken over the view. */
  close(silent = false) { if (!this.now) return; this.now = null; document.getElementById('talk-card')?.remove(); clearStage(); this.seen = ''; this.tools.say(false); if (!silent && this.was) this.tools.renderer.fly?.(this.was, 1.1); this.was = null; }
}
/** Whether a vote is near enough to walk the forum for. */
export const voteAhead = w => { const p = nextPoll(w); return p && p.day - w.day <= 150 ? p : null; };
