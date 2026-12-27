import {occupiedOrAll} from './built.js';
import { civicEngine } from './civic-engine.js';
// How far a house is from bread and water by the streets it really has: slopes, crossings and gates counted, blocks and
// marsh walked round. One bounded search from all the sources at once, kept until a day passes or an order is given.
import { paths } from './water-service.js';
import { neighbours } from './quarter.js';
import { getBuildings } from './content.js';

/** Effort within which a household gets its bread and its water. One is a parcel of paved street on the level; open ground counts three, a parcel of climb two more. */
export const BREAD_EFFORT = 20, WATER_EFFORT = 14;
const LIMIT = 48, kept = new WeakMap();
const mark = w => `${w.day}/${w.journal?.length ?? 0}/${w.map.tiles.length}`;
/** Effort from the nearest of these works to every parcel within the limit. */
function reach(w, key, sources) {
  const stamp = mark(w), known = kept.get(w.map);
  const table = known?.stamp === stamp ? known : { stamp, at: new Map() }; if (table !== known) kept.set(w.map, table);
  if (!table.at.has(key)) {
    const engine = civicEngine(w);
    if (engine) {
      const field = engine.distances(w.map, sources, LIMIT);
      table.at.set(key, { get: id => field[id] === 255 ? undefined : field[id] });
    } else table.at.set(key, paths(w.map, sources, LIMIT).cost);
  }
  return table.at.get(key);
}
/** A house stands beside its street: what counts is the way to the doorstep. */
const doorstep = (w, cost, t) => neighbours(w.map, t).reduce((n, x) => Math.min(n, cost.get(x.id) ?? Infinity), cost.get(t.id) ?? Infinity);
const compass = (t, f) => { const dx = t.x - f.x, dy = t.y - f.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 4) return 'beside the forum'; const ns = Math.abs(dy) * 2 > Math.abs(dx) ? dy < 0 ? 'north' : 'south' : '', ew = Math.abs(dx) * 2 > Math.abs(dy) ? dx < 0 ? 'west' : 'east' : ''; return `${ns}${ns && ew ? '-' : ''}${ew} of the forum`; };
/** Every house against the works that should serve it: who is within the effort, who is not, and the worst case by name. */
export function service(w, key, houses, sources, effort) {
  const cost = reach(w, key, sources), defs = getBuildings(w), forum = occupiedOrAll(w.map).find(t => t.building && defs[t.building.type]?.role === 'forum') ?? w.map.tiles[w.map.tiles.length >> 1];
  let worst = null; const cut = [], far = new Map();
  for (const t of houses) { const d = doorstep(w, cost, t); far.set(t.id, d); if (d > effort) cut.push(t); if (!worst || d > worst.effort) worst = { tile: t.id, effort: d, where: compass(t, forum) }; }
  return { cut, far, worst, served: houses.length - cut.length };
}
