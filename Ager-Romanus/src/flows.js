import {provincialShare} from './civic-costs.js';
// Why a top-bar number moved: the flows behind treasury, grain, residents, timber and stone between
// two snapshots of the world's cumulative ledgers. Whatever the ledgers do not name is shown as
// "Other", so the rows always add up to the real change. Read-only.
import { getBuildings } from './content.js';
import { tally } from './number-words.js';
import { foodSummary } from './view.js';
import { settlerConditions } from './town-feedback.js';

/** The cumulative counters a flow report compares. Cheap enough to take every month. */
export function flowSnapshot(w) {
  const g = w.stats.grainLedger, consumed = k => w.logistics?.ledger?.[k]?.consumed ?? 0;
  return {
    day: w.day, journal: w.journal.length, treasury: w.treasury, grain: w.grain, population: w.population, timber: w.timber, stone: w.stone,
    province: provincialShare(w), emergency: w.stats.emergencyPaid ?? 0, tax: w.stats.taxCollected, fees: w.settlement?.fees ?? 0, trade: w.stats.tradePaid, upkeep: w.stats.maintenancePaid, sales: w.stats.privateMaterialSales, freight: w.logistics?.freight ?? 0,
    harvest: g.harvest, imports: g.imports, releases: g.releases, rations: g.rations, festivals: g.festivals, aid: g.aid, losses: g.losses,
    hunted: w.logistics?.wildlife?.reduce((total, herd) => total + herd.hunted, 0) ?? 0,
    cutTimber: w.stats.resourceProduced?.timber ?? 0, cutStone: w.stats.resourceProduced?.stone ?? 0, usedTimber: consumed('timber'), usedStone: consumed('stone'),
  };
}

const sum = (rows, net) => { const named = rows.reduce((s, r) => s + r[1], 0); return named === net ? rows : [...rows, ['Other', net - named, 'chronicle']]; };

/** Rows of [label, signed amount, icon] explaining the change of `kind` from snapshot a to world w. */
export function flowReport(w, a, kind) {
  const b = flowSnapshot(w), d = k => b[k] - a[k];
  const commissioned = w.journal.slice(a.journal).map(j => j.command).filter(c => c?.type === 'build'), defs = getBuildings(w);
  const spent = k => commissioned.reduce((s, c) => s + (defs[c.building]?.[k] ?? 0), 0);
  if (kind === 'treasury') {
    const purchases = w.journal.slice(a.journal).filter(j => j.command?.type === 'purchase').length * 120;
    return { net: d('treasury'), rows: sum([['Taxes', d('tax'), 'coin'], ['Provincial administration', -d('province'), 'rome'], ['Market-day fees', d('fees'), 'market'], ['Materials sold to builders', d('sales'), 'timber'], ['Emergency spending on overdue petitions', -d('emergency'), 'coin'], ['Upkeep of public works', -d('upkeep'), 'tools'], ['Grain bought from neighbours', -d('trade'), 'region'], ['Freight', -d('freight'), 'cart'], ['New public works', -spent('cost'), 'construction'], ['Land purchases', -purchases, 'ownership']].filter(r => r[1]), d('treasury')) };
  }
  if (kind === 'grain') return { net: d('grain'), rows: sum([['Harvest tithe', d('harvest'), 'farm'], ['Imports arrived', d('imports'), 'landing'], ['Distributions', -d('releases'), 'bread'], ['Rations', -d('rations'), 'bread'], ['Feasts', -d('festivals'), 'temple'], ['Aid, levies and exports', -d('aid'), 'region'], ['Spoilage', -d('losses'), 'granary']].filter(r => r[1]), d('grain')) };
  if (kind === 'timber' || kind === 'stone') {
    const cut = kind === 'timber' ? 'cutTimber' : 'cutStone';
    return { net: d(kind), rows: sum([[kind === 'timber' ? 'Felled by woodcutters' : 'Cut by quarries', d(cut), kind], ['Public hunting', kind === 'timber' ? -d('hunted') : 0, 'pasture'], ['New public works', -spent(kind), 'construction']].filter(r => r[1]), d(kind)) };
  }
  if (w.living) return { net: d('population'), rows: [], context: settlerConditions(w).map(c => [c.title, c.now, c.icon, c.met ? 'ok' : 'warn']) };
  const room = w.housing - w.population, health = Math.round(w.cohorts.reduce((s, c) => s + c.health * c.count, 0) / Math.max(1, w.cohorts.reduce((s, c) => s + c.count, 0)));
  return { net: d('population'), rows: [], context: [
    ['Room in homes', room > 0 ? `${tally(room.toLocaleString('en'), 'places')} free` : 'Full: new arrivals cannot settle', 'housing', room > w.population / 20 ? 'ok' : 'warn'],
    ['Households able to eat', `${foodSummary(w)}%`, 'bread', foodSummary(w) >= 90 ? 'ok' : 'warn'],
    ['Average health', `${health}%`, 'health', health >= 75 ? 'ok' : 'warn'],
  ] };
}
