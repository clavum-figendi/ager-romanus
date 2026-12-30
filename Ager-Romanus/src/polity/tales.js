// What is told, and when. A caller at your door or a quarrel in the town is a matter like any other, with one thing
// more: the town remembers it. It may come back, with the same person and what you did the last time; if it is over,
// nothing like it is told again for two years. One teller sees to it that no long silence falls while you are in town.
import { roll } from '../kernel.js';
import { openingDay } from '../towns.js';
import { YEAR, inTown, personOf, you } from './state.js';
import { economy } from '../economy-engine.js';
import { pick } from './kit.js';
import { knows } from './played-as.js';
import { OPENINGS } from './openings.js';

/** Within how many days nothing is told twice. */
export const FRESH = 2 * YEAR + 60;
/** The shortest quiet after a matter of yours, and how much longer it may last. In winter people stay at home. */
const SPREAD = 26;
/** When somebody last came to this house before the campaign began: whoever takes office need not wait a month for the first caller. */
const BEFORE = -12;
/**
 * Notes that something of a kind has been told. `n` counts the scenes and `times` how often the story began, `stage` is the scene, `was` the answer to it, `who` the
 * person it was about. Campaigns of 6.0 and before have no `times`.
 */
export function note(w, kind, stage = 0) {
  const { told } = w.constitution, t = told[kind]; told[kind] = { day: w.day, n: (t?.n ?? 0) + 1, times: (t ? t.times ?? 1 : 0) + (stage ? 0 : 1), stage, was: null, who: null };
  // Wares and rulings (“kind/which”) may come round again after a time: the note of them goes with it. Of a dispute it stays, since it begins in other words then.
  for (const key of Object.keys(told)) if (key.includes('/') && !key.startsWith('two-stories/') && !stale(w, key)) delete told[key];
}
export const toldOf = (w, kind) => w.constitution.told[kind] ?? null;
/** How often a kind of thing had come up before this time: chooses among several ways of putting it. */
export const turn = (w, kind, list) => list[Math.max(0, (toldOf(w, kind)?.n ?? 1) - 1) % list.length];
export const stale = (w, kind) => { const t = toldOf(w, kind); return !!t && w.day - t.day < FRESH; };
export function answered(w, kind, option, who) { const t = toldOf(w, kind); if (t) { t.was = option; t.who = who; } }

const PRONOUNS = Object.freeze({ m: { he: 'he', He: 'He', him: 'him', his: 'his', His: 'His' }, f: { he: 'she', He: 'She', him: 'her', his: 'her', His: 'Her' } });
/** The words for a person, whoever it is: “he” only for a man. */
export const words = (w, id) => ({ ...PRONOUNS[personOf(w, id)?.sex ?? 'm'], name: personOf(w, id)?.name ?? 'a neighbour' });

const say = (v, w, c) => typeof v === 'function' ? v(w, c, words(w, c.data.man)) : v;
/** The first words of a story, `first` or one of its other beginnings: a campaign starts with one of them, and each time the story comes back it takes the next. */
export function opening(w, c, first) {
  const others = c.step || c.data.stage ? null : OPENINGS[c.kind], k = others ? (roll(w, `opening-${c.kind}`, 0, others.length + 1) + (toldOf(w, c.kind)?.times ?? 1) - 1) % (others.length + 1) : 0; return k ? say(others[k - 1], w, c) : first(w, c);
}
/**
 * A matter in one scene or several. `who` picks the person, `when` says where and in what season it can happen; a later
 * scene has `after`, which looks at the last answer, and `wait`, the days before it. `once` belongs to one year of history. The
 * next scene of a `chain` does not wait for a quiet moment. `since` is the release in which it came: the journals of earlier ones do not know it.
 */
export function tale({ scenes, who = null, when = () => true, since = 0, affair = 'house', place = 'Your door', where, source = 'Invented.', once = false, dated = false, chain = false, days = 12, home = place === 'Your door' }) {
  const now = c => scenes[c.data.stage];
  return Object.freeze({
    affair, place, where, source, home, dated, chain, days, tale: true, once: true, opens: () => false,
    /** The scene that could be told today, with its person, or null. */
    ready(w, kind) {
      const t = toldOf(w, kind), next = t ? scenes[t.stage + 1] : null;
      if (next && t.was !== null && (next.after?.(t, w) ?? true)) return w.day - t.day < (next.wait ?? 240) || t.who && !personOf(w, t.who) ? null : { stage: t.stage + 1, man: t.who, was: t.was, good: roll(w, `turns-out-${kind}`, t.day, 2) };
      if (t && (once || w.day - t.day < FRESH) || !knows(w, since) || !when(w)) return null;
      if(!who)return { stage: 0, man: null, was: null, good: 0 };
      const fits = p => p.where === 'town' && who(p, w), lately = new Set(w.desk.cases.map(c => c.data.man));
      const man = pick(w, kind, p => fits(p) && !lately.has(p.id)) ?? pick(w, kind, fits); return !man ? null : { stage: 0, man, was: null, good: 0 };
    },
    title: (w, c) => say(now(c).title, w, c), text: (w, c) => { const s = now(c), t = say(s.text, w, c); return typeof t === 'string' ? t : t[c.data.was] ?? Object.values(t)[0]; },
    facts: (w, c) => say(now(c).facts ?? [], w, c), fallback: (w, c) => now(c).fallback ?? (c.data.stage ? 'It is left as it is.' : 'Somebody else hears about it.'),
    options: (w, c) => say(now(c).options, w, c),
  });
}
/** Opens a scene when the town has been quiet long enough: what comes back first, then what belongs to this year, then anything else. */
export function tell(w, matters, open, busy, datedOnly = matters) {
  if (!inTown(w, you(w))) return;
  const { lastCall } = w.constitution, first=openingDay(w), since=lastCall>first?lastCall:first+(knows(w,6.5)?BEFORE:0);
  const due=economy.tale_due(w.day,since,roll(w,'quiet',since,SPREAD),busy);
  // Most days have no eligible scene. Allocate a list only when one is ready.
  let dated,back,town,callers;
  for(const [kind,m] of due ? matters : datedOnly){
    if(!m.dated&&!due&&!m.chain)continue;
    const s=m.ready(w,kind);
    if(!s||!due&&!m.dated&&!s.stage)continue;
    if(m.dated&&!s.stage||m.chain&&s.stage)dated??=[kind,s];
    else if(s.stage)(back??=[]).push([kind,s]);
    else if(m.home)(callers??=[]).push([kind,s]);
    else (town??=[]).push([kind,s]);
  }
  if(!dated&&!back&&!town&&!callers)return;
  const choice=economy.scene(due,due?roll(w,'teller',w.day,5):0,!!dated,back?.length??0,town?.length??0,callers?.length??0);
  if(!choice)return;
  if(choice===1){open(...dated);return;}
  const list=choice===2?back:choice===3?town:callers;
  open(...list[roll(w,'tale',w.day,list.length)]);
}
export function validateTales(w, must, record, int) {
  const { told, lastCall } = w.constitution; must(told && typeof told === 'object' && !Array.isArray(told) && Object.keys(told).length <= 400 && int(lastCall, 0, w.day), 'tales');
  for (const t of Object.values(told)) { record(t, Object.hasOwn(t, 'times') ? 'day n times stage was who' : 'day n stage was who'); must(int(t.day, 0, w.day) && int(t.n, 1, 1e6) && int(t.times ?? 1, 0, t.n) && int(t.stage, 0, 9) && (t.was === null || typeof t.was === 'string') && (t.who === null || typeof t.who === 'string'), 'tale'); }
}
