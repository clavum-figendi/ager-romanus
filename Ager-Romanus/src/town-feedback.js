import { tally } from './number-words.js';
import {houseCapacity} from './settlement.js';
import {harvestNeeded} from './district.js';
import {gateDays} from './travellers.js';
// Client-only observations. The native and JS kernels share the same queue and report log.
export function newsSince(events, last) {
  const fresh = [];
  for (const ev of events) {
    if (ev.id <= last) break;
    fresh.push(ev);
  }
  return fresh;
}

// Presentation only. Keep the original event log, including its severity and order, intact.
export const priorityLabels = { critical: 'Critical', decision: 'Decision required', opportunity: 'Opportunity', routine: 'Routine' };
const rank = { critical: 3, decision: 2, opportunity: 1, routine: 0 };

export function priority(w, ev) {
  if (ev.severity === 'urgent') return 'critical';
  if (w?.decisions.some(d => d.title === ev.title && d.text === ev.text &&
      (w.petitionHistory?.[d.kind] ?? ev.day) === ev.day)) return 'decision';
  // Only positive, actionable changes. A poor harvest is itself significant.
  if ((ev.category === 'construction' && ev.title === 'Marsh drained') ||
      (ev.category === 'agriculture' && ev.title === 'Harvest gathered' && ev.severity === 'info') ||
      (ev.category === 'region' && ev.title === 'Material delivered')) return 'opportunity';
  return 'routine';
}

export function feedReports(w) {
  return w.events.filter(ev => {
    const kind = priority(w, ev);
    return kind === 'decision' || (w.day - ev.day <= 45 && (ev.severity !== 'info' || kind === 'opportunity'));
  }).sort((a, b) => rank[priority(w, b)] - rank[priority(w, a)]).slice(0, 4);
}

export function headline(batch, illustrated, w) {
  let best, score = -1;
  for (const ev of batch) {
    const kind = priority(w, ev);
    if (kind === 'critical') return ev;
    // Unillustrated info is a fallback, not a reason to suppress an announcement.
    const weight = ev.severity === 'significant' ? 2 : illustrated(ev) ? 1 : 0;
    const value = weight ? rank[kind] * 3 + weight : 0;
    if (value > score) { best = ev; score = value; }
  }
  return best;
}

/** Days to the next quarter day, when settlers come if they come at all. */
export const daysToSettlers = w => 90 - w.day % 90;
/**
 * The five conditions that living.migration sets before any family settles, in its order: each with what it stands at,
 * whether it holds today, and what a magistrate can do about it.
 */
export function settlerConditions(w) {
  const room = w.housing - w.population, stored = w.estates.reduce((n, e) => n + e.grain, w.grain), last = w.stats.lastHarvest ?? 0, food = Math.min(...w.cohorts.map(c => c.food)), n = v => v.toLocaleString('en');
  return [
    { id: 'room', icon: 'housing', title: 'Room in the houses', met: room > 4, now: room > 0 ? `${n(room)} places free` : 'full', label: 'Need homes', reason: 'Fewer than five places free', get help() { return roomAdvice(w); } },
    { id: 'food', icon: 'bread', title: 'Every group eats', met: food >= 80, now: `worst fed: ${food}%, needs 80%`, label: 'Need food', reason: 'At least one group has food access below 80%', help: w.constitution ? 'The books say whether money or supply is missing. A decree can open the public store or send for grain.' : 'Distribute public grain or keep the standing ration open.' },
    { id: 'health', icon: 'health', title: 'A healthy town', met: w.health >= 60, now: `${w.health}, needs 60`, label: 'Poor health', reason: 'Health below 60', help: 'Clean water, enough to eat and dry ground raise it.' },
    { id: 'stores', icon: 'granary', title: 'Half a year’s grain', met: stored >= w.population * 18, now: `${n(stored)} in town and on the farms, needs ${n(w.population * 18)}`, label: 'Need stores', reason: 'Town and farms hold less than half a year of grain', help: w.constitution ? 'Propose to buy grain abroad before the lean months, or let a good price bring the dealers.' : 'Buy grain from a neighbour before the lean months.' },
    { id: 'harvest', icon: 'grain', title: 'A good last harvest', met: last >= harvestNeeded(w, stored), now: last ? `${n(last)}, needs ${n(harvestNeeded(w, stored))}` : 'no harvest yet in your term', label: 'Settlers wait', reason: last ? 'Last harvest below the amount needed' : 'Awaiting the first harvest', help: w.constitution ? 'Men called up or put to work on roads in the reaping weeks are missing from it.' : 'Leave hands free at harvest time.' },
  ];
}
/** Vacant private ground on which an owner could still build: grass, off the road, with nothing on it. */
export const ownerPlots = w => w.map.tiles.filter(t => t.owner === 'private' && t.terrain === 'grass' && !t.building && !t.road);
/** How this town can make more room, which depends on whether any owner has a plot left to build on. */
export const roomAdvice = w => ownerPlots(w).length
  ? `Owners build on their own vacant plots once a street reaches them${w.content.scenarios[w.options.scenario].initial.settling ? ', one house a season, and faster when the town is nearly full. They buy the timber and stone from your stores.' : ' and the town is nearly full.'} Lay streets to those plots.`
  : `No owner has a vacant plot left here. Room grows as houses do: water within 4 parcels and a market within 6 let a house be rebuilt for ${tally(houseCapacity(w,2), 'people')} instead of ${houseCapacity(w,1)}.`;

/** What the season brings, in words for a wide bar and in `signs` for a narrow one: a sign, then the days until it comes or the sign of what is missing. */
export function seasonalOutlook(w) {
  if (w.options.information === 'strict') return {};
  const next = w.queue.find(item => item.type === 'harvest'), outlook = { signs: {} };
  if (next) {
    const days = `${next.day - w.day}d`;
    outlook.grain = `Harvest ${days}`; outlook.signs.grain = ['sickle', days];
  }
  // Mirror living.migration before the random party size. These are conditions now,
  // not a forecast of population change or a promise that the gates stay open.
  if (w.living) {
    const days = daysToSettlers(w), missing = settlerConditions(w).find(c => !c.met);
    outlook.population = missing?.label ?? `Settlers in ${days}d`; outlook.signs.population = ['wagon', missing?.icon ?? `${days}d`];
    outlook.migration = `Migration in ${tally(days, 'days')} if conditions allow · ${missing?.reason ?? 'Conditions favour new settlers at the next quarter day'}`;
  }
  return outlook;
}

export function forecast(base, w, key) {
  if (!base || w.options.information === 'strict') return null;
  const span = w.day - base.day;
  if (span < 7) return null;
  const delta = w[key] - base[key];
  return { span, monthly: Math.round(delta * 30 / span),
    days: delta < 0 ? Math.ceil(w[key] * span / -delta) : null };
}

export function activeSites(w) {
  const sites = new Map();
  for (const job of w.queue) if (job.type === 'construction') {
    const id = job.data.tile, b = w.map.tiles[id]?.building;
    if (b && b.progress < 100) sites.set(id, b.type);
  }
  return sites;
}

// Track each parcel independently. Roads turn into bare road tiles on completion.
export function siteChanges(before, after, w, defs) {
  const changes = [];
  for (const [id, type] of before) {
    if (after.get(id) === type) continue;
    const tile = w.map.tiles[id], def = defs[type];
    if (!tile || !def) continue;
    const complete = ['road', 'bridge'].includes(def.role) ? tile.road :
      tile.building?.type === type && tile.building.progress === 100;
    if (complete) changes.push({ id, type, title: def.name + ' completed' });
  }
  return changes;
}

export function roadFraction(trip, fraction = 0) {
  // Only the first and last two days of long journeys are visible on the town map.
  const visible = trip.to?.local ? trip.span : gateDays(trip);
  return Math.min(1, Math.max(0, (trip.k * trip.span + (trip.out ? fraction : -fraction)) / visible));
}
