// Talk overheard in the street, written over the heads of those who talk: on foot when one passes them, on the map when the view is brought
// right down. One conversation at a time, with quiet after it. What is said comes from street-talk.js; here it is given to two figures who
// happen to stand or walk together. Nothing is recorded.
import { exchange, placeKind, remark, saying, talkToday } from './street-talk.js';
import { ADULT_HEIGHT, actorScale } from './scene-scale.js';
import { greeting } from './street-calls.js';

/** Seconds of quiet between two conversations, on foot and on the map; how far off one is heard, in parcels; and how close together two people are who talk. */
const QUIET = Object.freeze({ foot: [7, 13], map: [16, 28] }), EARSHOT = Object.freeze({ foot: 2.6, map: 5 }), TOGETHER = 1.05, SPAN = 13;
const TALKERS = new Set(['citizen', 'shopper', 'worker', 'customer', 'seller', 'petitioner', 'bystander', 'porter', 'reveller', 'fieldhand', 'delegate']);
/** Long enough to read: a second and a half, and more for a longer line. */
const reading = text => Math.min(6.5, 1.5 + text.length * .056);

export class StreetVoices {
  /** `layer` holds the bubble; `random` is only for when and who, never for what the simulation does. */
  constructor(layer, { random = Math.random, sound = null } = {}) {
    this.random = random; this.sound = sound; this.now = null; this.after = 4; this.met = 0;
    this.box = layer.appendChild(Object.assign(document.createElement('div'), { className: 'street-voice', hidden: true })); this.box.setAttribute('aria-hidden', 'true');
  }
  hush(wait = 4, now = performance.now() / 1000) { if (this.now) { this.now = null; this.box.hidden = true; } this.after = Math.max(this.after, now + wait); }
  /** Two who are together and near, or one alone; the first is the nearer to the listener. */
  find(renderer, at, reach, top, side) {
    const near = []; for (const a of renderer.activity?.actors ?? []) {
      if (!TALKERS.has(a.kind) || a.visible === false || a.asleep || a.culled || !a.matrix || a === renderer.unit) continue;
      const x = a.matrix.elements[12], z = a.matrix.elements[14], d = Math.hypot(x - at.x, z - at.z); if (d > reach) continue;
      const p = this.head(renderer, a); if (p.x > side && p.x < renderer.width - side && p.y > top && p.y < renderer.height - top) near.push({ a, x, z, d });
    }
    near.sort((a, b) => a.d - b.d); let best = null;
    for (const [i, one] of near.entries()) for (const two of near.slice(i + 1)) if (Math.hypot(one.x - two.x, one.z - two.z) < TOGETHER && (!best || one.d + two.d < best.sum)) best = { sum: one.d + two.d, pair: [one.a, two.a] };
    return best?.pair ?? (near.length ? [near[0].a] : null);
  }
  head(renderer, a) { const m = a.matrix.elements; return renderer.screenFor(m[12], m[13] + ADULT_HEIGHT * actorScale(a) * 1.12, m[14]); }
  /** `on`: whether anybody may be heard at all; `afoot`, `at` the listener's place, `span` the width of the picture in parcels, `night`, `sky`. */
  tick(now, world, renderer, { on, afoot, at, span, night = false, sky = 'fair' }) {
    if (!on || !at || !renderer.screenFor || !afoot && span > SPAN) { if (this.now) this.hush(3, now); return; }
    if (this.now) { this.follow(now, renderer); return; }
    if (now < this.after) return;
    const [least, most] = QUIET[afoot ? 'foot' : 'map'], people = this.find(renderer, at, EARSHOT[afoot ? 'foot' : 'map'], afoot ? 60 : 150, afoot ? 30 : Math.min(290, renderer.width * .22)); this.after = now + (people ? least + this.random() * (most - least) : 1.2); if (!people) return;
    const talk = talkToday(world, { sky, night }), place = placeKind(world.map.tiles[Math.floor(people[0].matrix.elements[14]) * world.map.width + Math.floor(people[0].matrix.elements[12])]?.building), key = ++this.met;
    if (people.length === 2) this.now = { people, ...exchange(world, talk, { women: people.map(p => !!p.woman), at: place, key }), i: -1, until: 0 };
    else { const said = remark(world, talk, { id: people[0].seed, woman: !!people[0].woman, at: place, nth: key }); this.now = { people, lines: [said.text], said, i: -1, until: 0 }; }
    this.sound?.greet?.(greeting(talk.greek ? 'greek' : 'latin', people[0].woman ? 'f' : 'm'), 0, .3); this.follow(now, renderer);
  }
  follow(now, renderer) {
    const { people, lines, source, said } = this.now;
    if (now >= this.now.until) {
      if (++this.now.i >= lines.length) { this.now = null; this.box.hidden = true; return; }
      const line = lines[this.now.i], last = this.now.i === lines.length - 1; this.now.until = now + reading(line) + (said?.own || last && source ? 1.6 : 0);
      this.box.innerHTML = said ? saying(said) : `<p>${line}</p>${last && source ? `<cite translate="no">${source}</cite>` : ''}`; this.box.classList.toggle('answer', this.now.i % 2 === 1);
    }
    const speaker = people[this.now.i % people.length], p = speaker.matrix && speaker.visible !== false && !speaker.asleep ? this.head(renderer, speaker) : null;
    this.box.hidden = !p || p.z > 1 || p.x < 0 || p.y < 40 || p.x > renderer.width || p.y > renderer.height; if (this.box.hidden) return;
    const w = this.box.offsetWidth / 2 + 8; this.box.style.transform = `translate(${Math.round(Math.max(w, Math.min(renderer.width - w, p.x)))}px, ${Math.round(Math.max(this.box.offsetHeight + 50, p.y))}px) translate(-50%, -100%)`;
  }
}
