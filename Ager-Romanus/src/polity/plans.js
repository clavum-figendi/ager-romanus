// What an engineer would say about a decree for public works: which building, on which plot, for which houses; what stands
// already and only wants mending; and where a street is missing. The magistrates follow him, and he lays it before you.
import { getBuildings } from '../content.js';
import { builtTiles, functioning } from '../built.js';
import { ONCE, hasOne, reachOf, serviceGroup } from '../settlement-catalog.js';
import { missingStreet } from '../transport-graph.js';
import { openContracts } from './contracts.js';
import { yearNow } from './state.js';

const away = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const NEVER = new Set(['road', 'bridge', 'arch', 'ludus', 'necropolis']);         // these are for somebody to place by hand
/** A crossroads shrine belongs to a neighbourhood, not to a house. */
const NEIGHBOURS = 3;
const houses = w => { const defs = getBuildings(w); return builtTiles(w).filter(t => functioning(t) && defs[t.building.type]?.role === 'housing'); };
/**
 * Up to three kinds of building for the wanted roles, what the town has not got first and the cheapest first, each with the
 * public plots near the forum: those from which most houses gain what they lack, and the nearest where that makes no difference.
 */
export function sites(w, roles, coins, promised = new Set()) {
  const defs = getBuildings(w), tendered = new Map(openContracts(w).map(x => [x.tile, x.building])), kindOn = t => t.building?.type ?? tendered.get(t.id), occupied = tendered.size ? w.map.tiles.filter(kindOn) : builtTiles(w),
    standing = Map.groupBy(occupied, kindOn), homes = houses(w), centre = occupied.find(t => t.building?.type === 'forum') ?? w.map.tiles[Math.floor(w.map.tiles.length / 2)];
  /** The houses that have no work of this kind within reach, or null where houses are not what it is for. */
  const without = building => {
    const group = reachOf(defs[building]) && serviceGroup(defs[building].role); if (!group) return null;
    const there = occupied.filter(t => group.includes(defs[kindOn(t)]?.role)); return homes.filter(h => !there.some(t => away(t, h) <= reachOf(defs[kindOn(t)])));
  };
  const types = Object.keys(defs).filter(k => defs[k].placeable && !NEVER.has(k) && roles.includes(defs[k].role) && defs[k].cost <= coins && !(yearNow(w) > defs[k].fromYearBCE)).map(building => ({ building, bare: without(building), have: standing.get(building)?.length ?? 0 }))
    .filter(x => ONCE.includes(x.building) ? !x.have && !hasOne(w, x.building) : x.bare ? x.bare.length : x.have <= w.population / 400).sort((a, b) => !!a.have - !!b.have || defs[a.building].cost - defs[b.building].cost || a.building.localeCompare(b.building));
  if (!types.length) return [];
  // Only the 27×27 square around the forum can qualify. Keep the original
  // distance comparison and tile-id tie break, including at the town edges.
  const {width, height, tiles} = w.map, plots = [];
  for (let y = Math.max(0, centre.y-13); y <= Math.min(height-1, centre.y+13); y++)
    for (let x = Math.max(0, centre.x-13); x <= Math.min(width-1, centre.x+13); x++) {
      const t = tiles[y*width+x];
      if (t.owner === 'public' && !t.building && !t.road && !promised.has(t.id)) plots.push(t);
    }
  plots.sort((a,b) => Math.hypot(a.x-centre.x,a.y-centre.y) - Math.hypot(b.x-centre.x,b.y-centre.y) || a.id-b.id);
  if (plots.length > 120) plots.length = 120;
  // One need, one building: a work for the houses goes where some lack it, and never within reach of another of its kind.
  const choices = [];
  for (const {building, bare} of types) {
    const reach = reachOf(defs[building]), least = defs[building].role === 'shrine' ? NEIGHBOURS : 1, same = standing.get(building) ?? [];
    const ranked = [];
    for (const t of plots) {
      let served = 0;
      if (bare) {
        for (const h of bare) if (away(t,h) <= reach) served++;
        if (served < least || same.some(h => away(h,t) <= reach)) continue;
      }
      ranked.push({tile:t.id, served});
    }
    if (ranked.length) choices.push({building, plots:ranked.sort((a,b) => b.served-a.served)});
    if (choices.length === 3) break;
  }
  return choices;
}
/** The public building of these roles that is in the worst repair, if it is worth sending for a mason. */
export const mendable = (w, roles, below = 85) => { const defs = getBuildings(w); return builtTiles(w).filter(t => t.building && t.owner === 'public' && !t.building.private && t.building.progress === 100 && t.building.condition < below && defs[t.building.type]?.placeable && roles.includes(defs[t.building.type].role)).sort((a, b) => a.building.condition - b.building.condition || a.id - b.id)[0] ?? null; };
/** Half of the price of a new one, for what is missing of it. */
export const mendCost = (w, t) => Math.max(10, Math.ceil(getBuildings(w)[t.building.type].cost * (100 - t.building.condition) / 200));
/** Days a mason and his men need. */
export const mendDays = t => 6 + Math.ceil((100 - t.building.condition) / 4);
/** The plots to pave so that one more house has a street to the forum. */
export const street = w => missingStreet(w.map, houses(w).map(t => t.id));
