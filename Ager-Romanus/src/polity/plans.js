// What an engineer would say about a decree for public works: which building, on which plot, for which houses; what stands
// already and only wants mending; and where a street is missing. The magistrates follow him, and he lays it before you.
import { getBuildings } from '../content.js';
import { functioning } from '../built.js';
import { reachOf, serviceGroup } from '../settlement-catalog.js';
import { missingStreet } from '../transport-graph.js';
import { yearNow } from './state.js';

const away = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const NEVER = new Set(['road', 'bridge', 'arch', 'ludus', 'necropolis']);         // these are for somebody to place by hand
const houses = w => { const defs = getBuildings(w); return w.map.tiles.filter(t => functioning(t) && defs[t.building.type]?.role === 'housing'); };
/**
 * Up to three kinds of building for the wanted roles, what the town has not got first and the cheapest first, each with the
 * public plots near the forum: those from which most houses gain what they lack, and the nearest where that makes no difference.
 */
export function sites(w, roles, coins, promised = new Set()) {
  const defs = getBuildings(w), standing = Map.groupBy(w.map.tiles.filter(t => t.building), t => t.building.type), homes = houses(w), centre = w.map.tiles.find(t => t.building?.type === 'forum') ?? w.map.tiles[Math.floor(w.map.tiles.length / 2)];
  /** The houses that have no work of this kind within reach, or null where houses are not what it is for. */
  const without = building => {
    const group = reachOf(defs[building]) && serviceGroup(defs[building].role); if (!group) return null;
    const there = w.map.tiles.filter(t => functioning(t) && group.includes(defs[t.building.type]?.role)); return homes.filter(h => !there.some(t => away(t, h) <= reachOf(defs[t.building.type])));
  };
  const types = Object.keys(defs).filter(k => defs[k].placeable && !NEVER.has(k) && roles.includes(defs[k].role) && defs[k].cost <= coins && !(yearNow(w) > defs[k].fromYearBCE)).map(building => ({ building, bare: without(building), have: standing.get(building)?.length ?? 0 }))
    .filter(x => x.have <= w.population / 400 || x.bare?.length).sort((a, b) => !!a.have - !!b.have || defs[a.building].cost - defs[b.building].cost || a.building.localeCompare(b.building)).slice(0, 3);
  const plots = w.map.tiles.filter(t => t.owner === 'public' && !t.building && !t.road && !promised.has(t.id) && away(t, centre) < 14).sort((a, b) => Math.hypot(a.x - centre.x, a.y - centre.y) - Math.hypot(b.x - centre.x, b.y - centre.y) || a.id - b.id).slice(0, 120);
  return types.map(({ building, bare }) => ({ building, plots: plots.map(t => ({ tile: t.id, served: bare ? bare.filter(h => away(t, h) <= reachOf(defs[building])).length : 0 })).sort((a, b) => b.served - a.served) }));
}
/** The public building of these roles that is in the worst repair, if it is worth sending for a mason. */
export const mendable = (w, roles, below = 85) => { const defs = getBuildings(w); return w.map.tiles.filter(t => t.building && t.owner === 'public' && !t.building.private && t.building.progress === 100 && t.building.condition < below && defs[t.building.type]?.placeable && roles.includes(defs[t.building.type].role)).sort((a, b) => a.building.condition - b.building.condition || a.id - b.id)[0] ?? null; };
/** Half of the price of a new one, for what is missing of it. */
export const mendCost = (w, t) => Math.max(10, Math.ceil(getBuildings(w)[t.building.type].cost * (100 - t.building.condition) / 200));
/** Days a mason and his men need. */
export const mendDays = t => 6 + Math.ceil((100 - t.building.condition) / 4);
/** The plots to pave so that one more house has a street to the forum. */
export const street = w => missingStreet(w.map, houses(w).map(t => t.id));
