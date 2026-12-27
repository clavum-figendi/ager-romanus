// Answers that have become a custom. A question you have settled may be settled in the same way when it comes again, without
// stopping the day. It comes back to you when something in it has changed: who pays, what it costs, what grain is worth,
// who is asking, or under whose government; and then it says what has changed.
import { tally } from '../number-words.js';
import { YEAR } from './state.js';

export const MOST = 24;
/** The price of bread as people speak of it: 0 usual or below, 1 dear, 2 a dear year. */
const priceNow = w => w.price >= 175 ? 2 : w.price >= 130 ? 1 : 0;
/** What an answer rested on. Compared field by field when the question returns. */
const grounds = (w, c, o) => ({ coins: Math.max(0, o.coins ?? 0), grain: Math.max(0, o.grain ?? 0), family: Math.max(0, o.family ?? 0), dear: priceNow(w), phase: w.constitution.phase, chest: w.treasury >= 400 ? 1 : 0 });
const key = c => c.kind === 'petition' ? `petition:${c.data.kind}` : c.kind;
export const ruleFor = (w, c) => w.desk.rules.find(r => r.kind === key(c)) ?? null;
/** Matters that must never be settled by habit: grave ones, those of several sittings, and those about one named event. */
export const maySettle = (c, v, m) => !!v && !v.grave && !m?.steps && !m?.once && !['charge', 'audit', 'letting', 'approval', 'spokesman', 'hearing', 'street'].includes(c.kind);
/** Why the old answer no longer fits, in words; null while it does. */
export function changed(w, c, r, o) {
  if (!o) return 'The answer you used to give is not among those that are open.';
  const now = grounds(w, c, o), was = r.grounds, more = (a, b) => a > b + Math.max(10, b >> 2);
  return now.phase !== was.phase ? 'The town is governed differently now.' : more(now.coins, was.coins) ? `It costs the town ${tally(now.coins, 'coins')}; it was ${was.coins}.` : more(now.grain, was.grain) ? `It takes ${now.grain} grain; it was ${was.grain}.` : more(now.family, was.family) ? `It costs your family ${tally(now.family, 'coins')}; it was ${was.family}.`
    : now.dear !== was.dear ? now.dear > was.dear ? 'Bread is dearer than it was.' : 'Bread is cheaper than it was.' : now.chest < was.chest ? 'The chest is not what it was.' : w.day - r.day > 3 * YEAR ? 'It is three years since you settled this.' : null;
}
export function keep(w, c, o, title) {
  w.desk.rules = w.desk.rules.filter(r => r.kind !== key(c)); w.desk.rules.push({ id: w.constitution.nextRule++, kind: key(c), option: o.id, label: o.label, title: title.slice(0, 90), day: w.day, used: 0, grounds: grounds(w, c, o) });
  if (w.desk.rules.length > MOST) w.desk.rules.shift();
}
export function validateCustom(w, must, record, int) {
  must(Array.isArray(w.desk.rules) && w.desk.rules.length <= MOST, 'customs');
  for (const r of w.desk.rules) { record(r, 'id kind option label title day used grounds'); record(r.grounds, 'coins grain family dear phase chest'); must(int(r.id, 0, 1e9) && int(r.day, 0, w.day) && int(r.used, 0, 1e6) && typeof r.label === 'string' && r.label.length <= 160, 'custom'); }
}
