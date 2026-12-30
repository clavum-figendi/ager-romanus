// The small tools that every matter is written with: an option, a person picked by lot, a day of the year, a purse opened.
import { roll } from '../kernel.js';
import { daysPlayed } from '../towns.js';
import { HOUSE, YEAR, fit, nameOf, recordOf, yearNow } from './state.js';
import { knows } from './played-as.js';

export const o = (id, label, text, more = {}) => Object.freeze({ id, label, text, leans: {}, fair: 0, ...more });
export const who = (w, c, role) => c.data[role] ? nameOf(w, c.data[role]) || 'a neighbour' : 'a neighbour';
export const pick = (w, key, test) => { const list = w.people.filter(p => !p.roles.includes('roman') && !p.roles.includes('household') && p.household !== HOUSE && test(p)); return list.length ? list[roll(w, `pick-${key}`, w.day, list.length)].id : null; };
export const town = w => recordOf(w).id, any = () => true, year = w => Math.floor(w.day / YEAR), doy = w => w.day % YEAR;
export const on = (ids, day) => w => ids.includes(town(w)) && w.day === day;
export const inYear = (ids, bce, day) => w => ids.includes(town(w)) && yearNow(w) === bce && doy(w) === day;
const MONTH = 30, MIDDLE = 15;
/** Comes up in one of so many months, each kind on a day of its own, by lot: before 6.6 it was always the middle of the month. */
export const often = (key, odds, test = any) => w => {
  const middle = w.day - w.day % MONTH + MIDDLE, day = knows(w, 6.6) ? middle - MIDDLE + roll(w, `day-${key}`, middle, MONTH) : middle;
  return w.day === day && daysPlayed(w) > 60 && roll(w, `matter-${key}`, middle, odds) === 0 && test(w);
};
/** Whether a matter of this kind came up within so many days. */
export const recent = (w, kind, days) => w.desk.cases.some(c => c.kind === kind && w.day - c.opened < days);
/** Like `often`, but never twice within `gap` days. */
export const seldom = (kind, odds, gap, test = any) => w => often(kind, odds, test)(w) && !recent(w, kind, gap);
export const give = (w, n) => { const q = Math.min(w.grain, n); w.grain -= q; w.stats.grainLedger.aid += q; };
/** Grain that comes in from outside the town’s own harvest. */
export const shipIn = (w, n) => { w.grain += n; w.stats.grainLedger.imports += n; };
/** Stone or timber that comes from outside the works of the town, or goes out of its store: booked, so that the stores add up. */
export const stock = (w, kind, n) => { const q = Math.max(-w[kind], n), book = w.logistics.ledger[kind]; w[kind] += q; if (q > 0) book.boundaryIn += q; else book.boundaryOut -= q; };
export const rome = (w, n) => { const r = w.settlement.realm.rome; r.influence = fit(r.influence + n, 0, 100); };
export const patron = (w, n) => { const f = w.settlement.realm.rome.friends[0]; f.favour = fit(f.favour + n, 0, 100); };
export const mood = (w, i, n) => { w.country[i].mood = fit(w.country[i].mood + n, 0, 100); };
export const service = (w, n) => { w.constitution.service = fit(w.constitution.service + n, 0, 100); };
