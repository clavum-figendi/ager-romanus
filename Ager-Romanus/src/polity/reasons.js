// Why people think of you as they do. Whatever moves your name, a friendship or your credit at Rome is measured where it
// happens and written down with its cause, so that a page can say “since you sent the carts to the older colonists”
// and not only that the figure has changed. The record explains; no rule reads it.
import { quoted } from '../kernel.js';
import { HOUSE, holds, officesOf, personOf, recordOf, rights, AFFAIRS, you } from './state.js';

/** How much each figure must move at once to be worth a line, and how many lines are kept for it. */
const SMALL = Object.freeze({ name: 1, rome: 1, patron: 1, service: 1 }), TIE = 5, KEPT = 6, TIES = 48, PER_EVENT = 4;
/** What is being measured now, innermost last: a cause inside a cause takes its share first. */
const open = [];
function measure(w) {
  const me = you(w), { influence, friends } = w.settlement.realm.rome, m = new Map([['rome', influence], ['patron', friends[0].favour], ['service', w.constitution.service]]), p = personOf(w, me);
  if (p) m.set('name', p.standing); for (const x of w.people) if (x.household !== HOUSE) m.set(x.id, x.ties[HOUSE] ?? 0);
  return { me, m };
}
/** Runs something and notes what it did to your figures. `cause` ends a sentence that begins “since”; a function is asked only if there is something to explain. `told` hears everything that moved, however little. */
export function because(w, cause, run, told = null) {
  if (!w.constitution) return run();
  const before = measure(w), frame = new Map(); open.push(frame);
  try { return run(); } finally {
    open.pop();
    const outer=open.at(-1),moved=[],every=told?new Map():null;
    function observe(k,v){
      const old=before.m.get(k);
      if(old===undefined)return;
      const all=v-old,own=all-(frame.get(k)??0);
      if(all&&outer)outer.set(k,(outer.get(k)??0)+all);
      if(own&&every)every.set(k,own);
      if(Math.abs(own)>=(SMALL[k]??TIE))moved.push([k,own]);
    }
    const rome=w.settlement.realm.rome;
    observe('rome',rome.influence);
    observe('patron',rome.friends[0].favour);
    observe('service',w.constitution.service);
    const p=before.me===you(w)&&personOf(w,before.me);
    if(p)observe('name',p.standing);
    for(const x of w.people)if(x.household!==HOUSE)observe(x.id,x.ties[HOUSE]??0);
    const why = moved.length ? typeof cause === 'function' ? cause() : cause : null;
    if (why) write(w, moved, why);
    told?.(every);
  }
}
function write(w, moved, why) {
  const known = moved.filter(([k]) => k in SMALL), ties = moved.filter(([k]) => !(k in SMALL)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]) || a[0].localeCompare(b[0])).slice(0, PER_EVENT), g = w.constitution;
  for (const [of, n] of [...known, ...ties]) g.reasons.push({ day: w.day, of, n, why: why.slice(0, 200) });
  const count = new Map(); let tied = 0;
  g.reasons = g.reasons.reverse().filter(r => { if (!(r.of in SMALL)) return ++tied <= TIES; const n = (count.get(r.of) ?? 0) + 1; count.set(r.of, n); return n <= KEPT; }).reverse();
}
/** The causes noted for one figure, newest first. */
export const reasonsFor = (w, of, since = 0) => w.constitution.reasons.filter(r => r.of === of && r.day >= since).reverse();
/** A cause as part of a sentence. A headline by itself is no clause: it is what people spoke of. */
export const clause = why => /^“/.test(why) ? `people spoke of ${why}` : why;
/** The headline that was reported while something ran, for whatever gives no better cause of its own. */
export const headline = (w, mark) => { const e = w.events[0]; return e && e.id >= mark ? quoted(e.title) : null; };

// ── What you may do, and when it last changed ──
const RIGHT = ['propose', 'carry', 'decides', 'votes', 'block'];
/** Your rights in every affair, each a small number. */
export const powers = w => Object.fromEntries(AFFAIRS.map(a => { const r = rights(w, you(w), a); return [a, RIGHT.reduce((n, k, i) => n + (r[k] ? 1 << i : 0), 0)]; }));
/** Names the rights in such a number. */
export const rightsIn = n => RIGHT.filter((_, i) => n & 1 << i);
export const newPlace = w => ({ you: you(w), phase: w.constitution.phase, offices: officesOf(w, you(w)), council: !!personOf(w, you(w))?.roles.includes('council'), powers: powers(w) });
/** Compares your place with yesterday’s. A change is kept, so that one page can say what you gained and lost, and what to do first. */
export function placeDay(w) {
  const g = w.constitution, was = g.place, offices = officesOf(w, you(w)), council = !!personOf(w, you(w))?.roles.includes('council');
  if (was.you === you(w) && was.phase === g.phase && was.council === council && was.offices.length === offices.length && was.offices.every(o => holds(w, was.you, o))) return;
  g.turned = { day: w.day, from: was }; g.place = newPlace(w);
}
export function validateReasons(w, must, record, int) {
  const { reasons, place, turned } = w.constitution, spot = p => { record(p, 'you phase offices council powers'); must(Object.hasOwn(recordOf(w).phases, p.phase) && Array.isArray(p.offices) && p.offices.length <= 12 && typeof p.council === 'boolean' && Object.keys(p.powers).length === AFFAIRS.length && Object.values(p.powers).every(n => int(n, 0, 31)), 'place'); };
  must(Array.isArray(reasons) && reasons.length <= TIES + KEPT * Object.keys(SMALL).length, 'reasons'); for (const r of reasons) { record(r, 'day of n why'); must(int(r.day, 0, w.day) && int(r.n, -200, 200) && typeof r.of === 'string' && typeof r.why === 'string' && r.why.length <= 200, 'reason'); }
  spot(place); if (turned) { record(turned, 'day from'); must(int(turned.day, 0, w.day), 'turned'); spot(turned.from); }
}

