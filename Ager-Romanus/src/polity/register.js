// Who lived in each town at its date, by legal condition. The shares are invented, and differ by place and time: a camp of
// settlers has few enslaved people in it, a port of 105 BCE has many. Free people without a vote follow the record.
import { colonialRoll, recordFor } from './state.js';

const ENSLAVED = Object.freeze({ 'tarracina-329': 3, 'fregellae-328': 2, 'latin-colony': 6, 'roman-colony': 8, 'command-post': 6, 'provincial-city': 18, 'cosa-197': 5, 'cosa-218': 6, 'alba-303': 2, 'placentia-218': 2, 'placentia-190': 4, 'aquileia-181': 3, 'narbo-118': 5, 'palma-123': 4, 'carthage-122': 3, 'puteoli-194': 5, 'puteoli-105': 21, 'corinth-44': 13, 'sinope-45': 15, 'narbo-45': 16, 'carthage-44': 12, 'lugdunum-43': 8, 'luna-177': 5, 'copia-193': 5, 'copia-72': 22, 'turris-41': 8, 'buthrotum-43': 10, 'aleria-81': 9, 'equestris-45': 7, 'muranum-132': 14, 'alba-91': 14, 'fregellae-177': 11, 'ostia-240': 6, 'ostia-218': 9 });
const FREED = Object.freeze({ 'tarracina-329': 2, 'fregellae-328': 2, 'corinth-44': 30, 'turris-41': 26, 'puteoli-105': 12, 'narbo-45': 8, 'carthage-44': 8, 'latin-colony': 3, default: 4 });
/** Heads in each part of the register for a town of the size it has today. */
export function registerOf(w) {
  const rec = w.options.constitutionRevision && recordFor(w.options, w.startYearBCE), [a, , c, d] = w.cohorts.map(x => x.count), all = w.population;
  if (!rec) { const local = w.options.scenario === 'sicily-agyrium'; return { peregrine: local ? 45 : 25, enslaved: local ? 70 : 55, foreignFreed: 10, freed: 20, richFreed: 5 }; }
  const town = rec.people.filter(g => g.lives === 'town' && !/^New (settlers|families)/.test(g.name)), out = town.filter(g => !g.votes).reduce((n, g) => n + g.count, 0), whole = town.reduce((n, g) => n + g.count, 0) || 1;
  const of = (share, cap) => Math.max(1, Math.min(cap, Math.floor(all * share / 100))), enslaved = of(ENSLAVED[rec.id] ?? ENSLAVED[rec.status] ?? 7, Math.floor(a / 4)), freed = of(FREED[rec.id] ?? FREED[rec.status] ?? FREED.default, Math.floor(a / 4));
  // For the fourth-century rolls the figure outside the settlement list includes
  // *all* dependants. Partition them once, keeping the enrolled total intact.
  const roll = colonialRoll(w), foreignFreed = Math.max(1, Math.floor(c / 5));
  const other = Math.floor(all * out / whole) - (roll ? foreignFreed + enslaved : 0);
  return { roll, peregrine: Math.max(1, Math.min(a - enslaved - freed - 2, other)), enslaved, foreignFreed, freed, richFreed: Math.max(1, Math.floor(d / 8)) };
}
