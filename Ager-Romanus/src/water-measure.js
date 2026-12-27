// How much of a governed town has water: one measure for every page and for everything that follows from it. A home is
// served by a public well or cistern when the way to its door is short enough by the streets there are (streets.js), or by
// the carriers the town has hired. Of the others, as many have a spring or a well in the yard as the town began with.
import { builtTiles, functioning } from './built.js';
import { getBuildings } from './content.js';
import { WATER_EFFORT, service } from './streets.js';
import { roadsMark, rounds, supplyPlan, reachedBy } from './water-service.js';

const kept = new WeakMap();
const sitesOf = w => { const defs = getBuildings(w), houses = [], water = []; for (const t of builtTiles(w)) { const role = defs[t.building.type]?.role; if (!functioning(t)) continue; if (role === 'housing') houses.push(t); else if (role === 'well' || role === 'cistern') water.push(t); } return { houses, water }; };
/** `reached`: the homes with a public source, by parcel; `own`: how many others have one of their own; `share`: all of them, in the hundred. */
export function waterOf(w) {
  const sites = sitesOf(w), carriers = rounds(w);
  const mark = [w.population, w.constitution.springs, roadsMark(w), ...sites.water.map(t => t.id), '', ...sites.houses.map(t => t.id), '', ...carriers.map(e => e.data.tile), w.weather].join(), known = kept.get(w.map); if (known?.mark === mark) return known.measure;
  // The detailed carrier plan includes a second Dijkstra pass and all predecessors.
  // If no team was hired, only public-source coverage is needed.
  const { served: reached, carried } = carriers.length ? supplyPlan(w, sites) : {
    served: new Set(reachedBy(w, sites.houses, sites.water).map(t => t.id)), carried: new Set(),
  };
  const homes = sites.houses.length, fetched = reached.size - carried.size, own = Math.floor((homes - reached.size) * Math.min(w.population, w.constitution.springs) / Math.max(1, w.population));
  const measure = { homes, reached, fetched, carried: carried.size, own, served: reached.size + own, share: homes ? Math.floor((reached.size + own) * 100 / homes) : 100, worst: homes && sites.water.length ? service(w, `water/${roadsMark(w)}/${sites.water.map(t => t.id)}`, sites.houses, sites.water, WATER_EFFORT).worst : null };
  kept.set(w.map, { mark, measure }); return measure;
}
/** The measure in words, the same on every page. */
export const waterText = m => `${m.served} of ${m.homes} homes have water${m.served ? ` (${[m.fetched && `${m.fetched} from a public well or cistern`, m.carried && `${m.carried} by carriers`, m.own && `${m.own} from a spring or a well in the yard`].filter(Boolean).join(', ')})` : ''}.`;
