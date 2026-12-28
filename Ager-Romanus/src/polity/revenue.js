// Public money without a tax: rents, stall and harbour dues, fines and entry gifts, and labour owed by the day. Where
// Rome governs, Rome's magistrate pays.
import { builtTiles, functioning } from '../built.js';
import { roleTable } from '../content.js';
import { monthlyUpkeep } from '../civic-costs.js';
import { affairs, fit, recordOf } from './state.js';
import { openDecrees } from './decrees.js';
import { duesPaid } from './unrest.js';
import { yieldOf } from './regard.js';

const works = (w, roles) => { const table = roleTable(w); let n = 0; for (const t of builtTiles(w)) if (roles.includes(table.get(t.building.type)) && functioning(t)) n++; return n; };
/** Whether the town's money comes from outside: an army's chest, a founding commission, or Rome itself. */
const paidFromOutside = w => affairs(w).spend.decide.every(x => ['army-quaestor', 'metellus', 'governor', 'commissioners', 'founders', 'enroller', 'fleet-quaestor', 'garrison-officer', 'post-officer', 'spokesman'].includes(x));
/** What the month brings in, line by line, and from whom. Private fortunes pay it: nothing is made from nothing. */
export function income(w) {
  const farms = w.country.reduce((n, d) => n + d.households.estates * 3 + d.households.neighbours + d.households.tenants, 0), let_ = openDecrees(w, 'lease', 'rents').length > 0, stalls = openDecrees(w, 'market', 'measures').length > 0, upkeep = monthlyUpkeep(w);
  if (paidFromOutside(w)) return [{ id: 'chest', name: recordOf(w).status === 'command-post' ? 'From the army’s chest' : 'From Rome’s chest', coins: upkeep + 15, from: -1 }];
  return [
    { id: 'rents', name: let_ ? 'Rents on public land' : 'Old rents, half of them paid', coins: Math.floor((30 + Math.min(90, farms)) * (let_ ? 100 : 55) / 100), from: 3, by: 'lease' },
    { id: 'dues', name: stalls ? 'Stalls and measures' : 'Stalls', coins: Math.floor((8 + w.population / 40) * Math.min(2, works(w, ['market', 'macellum'])) * (stalls ? 3 : 2) / 2), from: 2, by: 'market' },
    { id: 'harbour', name: 'Harbour dues', coins: (works(w, ['landing']) ? 10 : 0) + 14 * Math.min(2, works(w, ['harbor'])) + 16 * works(w, ['emporium']), from: 2, by: 'market' },
    { id: 'plots', name: 'Plots let to shopkeepers', coins: w.constitution.shops.reduce((n, s) => n + s.rent, 0), from: 2, by: 'lease' },
    { id: 'fines', name: 'Fines and entry gifts', coins: 6 + Math.floor(w.population / 100), from: 3, by: 'justice' },
  ].map(x => ({ ...x, coins: Math.floor(x.coins * duesPaid(w) * yieldOf(w, x.by) / 10000) })).filter(x => x.coins > 0);
}
export function revenueMonth(w) {
  let sum = 0;
  for (const x of income(w)) {
    if (x.from < 0) { w.treasury += x.coins; sum += x.coins; continue; }
    const c = w.cohorts[x.from], q = Math.min(x.coins, Math.floor(c.wealth / 3)); c.wealth -= q; w.treasury += q; sum += q;
  }
  w.constitution.revenue = sum;
  // Five days a year from each man, three from each yoke (Urso 98); earlier towns borrow it, labelled general.
  if (w.day % 360 === 0) w.constitution.labourDays = 0;
  w.constitution.labourDays = fit(w.constitution.labourDays + Math.floor((w.population + w.country.reduce((n, d) => n + d.men * 2, 0)) * 5 / 48), 0, 20000);
}
