// What the matters of single towns are written with: when a thing can happen, whom it can be about, and the small ways in
// which an answer moves people. Shared by matters-town.js, matters-elsewhere.js and matters-provinces.js.
import { daysPlayed } from '../towns.js';
import { HOUSE, fit, personOf, yearNow, you } from './state.js';
import { changeTie, owe } from './people.js';
import { doy, town } from './kit.js';

export const at = (...ids) => w => ids.includes(town(w)), starts = prefix => w => town(w).startsWith(prefix), before = (test, year) => w => test(w) && yearNow(w) > year, after = (test, year) => w => test(w) && yearNow(w) <= year;
/** From one day of a year to another: in one year of history, or in every year. */
export const during = (test, bce, from, to) => w => test(w) && yearNow(w) === bce && doy(w) >= from && doy(w) <= to, season = (test, from, to) => w => test(w) && daysPlayed(w) > 20 && doy(w) >= from && doy(w) <= to;
export const known = (w, n) => { const p = personOf(w, you(w)); p.standing = fit(p.standing + n, 0, 100); };
export const crowd = (w, interest, n) => { for (const p of w.people) if (p.interest === interest) changeTie(p, HOUSE, n); };
export const warm = (w, c, n) => { const p = personOf(w, c.data.man); if (p) changeTie(p, HOUSE, n); };
export const owesYou = (w, c) => { if (personOf(w, c.data.man)) owe(w, c.data.man, you(w), 'support', { caseId: c.id }); };
export const repute = (w, n) => { w.settlement.world.repute = fit(w.settlement.world.repute + n, 0, 100); };
export const people = (w, i, n) => { const p = w.settlement.realm.peoples[i]; if (p) p.temper = fit(p.temper + n, 0, 100); };
export const household = (w, n) => { for (const m of w.familia.members) m.resentment = fit(m.resentment + n, 0, 100); };
export const chest = (w, n) => { w.treasury = Math.max(0, w.treasury + n); };
export const free = p => p.condition !== 'enslaved' && p.sex === 'm' && !p.roles.includes('council');
export const plain = p => free(p) && ['smallholders', 'tenants', 'labourers', 'new', 'veterans'].includes(p.interest), trader = p => free(p) && ['traders', 'freed'].includes(p.interest), widow = p => p.sex === 'f' && p.condition !== 'enslaved';
/** The one thing that only somebody on the spot sees. */
export const seen = claim => [{ claim, seen: true }];
