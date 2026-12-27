// How grain gets from the farms to the table in campaigns whose content sets `townSupply`. Without it the market keeps
// its earlier rule, where any household could buy from any estate, so old saves and replays play on as they were.
//
// Carts need a road from the farms, households a market they can walk to, and the public reserve a dry floor. Where one
// of them fails, porters, pack animals and gardens still bring in a share of the food. The thresholds are balance choices.
import { connectedRoads, hasRoadAccess } from './transport-graph.js';
import { builtTiles, functioning } from './built.js';
import { getBuildings } from './content.js';
import { BREAD_EFFORT, service } from './streets.js';
import { waterOf } from './water-measure.js';

/** Parcels a household goes for its bread and for its water. */
export const MARKET_WALK = 12, WATER_WALK = 10;
/** Share of homes, in percent, that must reach a market or water before the rest can rely on their neighbours. */
const ENOUGH = 50;
/** What the stalls in the forum can do by themselves, in percent of a market. */
const FORUM = 50;
/** Farms on the road that bring in the harvest of the twenty estates. */
export const FARMS_NEEDED = 3;
/** Share of its food, in percent, that a town still gets on foot. */
const CARRIED = 45;
/** Public grain that keeps in sheds and jars, and in each granary. */
const SHEDS = 1000, GRANARY = 6500;

export const hasTownSupply = w => w.content?.scenarios?.[w.options?.scenario]?.initial?.townSupply === 1;

const near = (t, sites, reach) => sites.some(s => Math.max(Math.abs(s.x - t.x), Math.abs(s.y - t.y)) <= reach);
const scaled = (n, enough) => Math.min(100, Math.floor(n * 100 / Math.max(1, enough)));

/** The town's supply today, in percent and in units of grain, or null under the earlier rule. */
export function townSupply(w) {
  if (!hasTownSupply(w)) return null;
  const roles = getBuildings(w), roads = connectedRoads(w.map), sites = { housing: [], market: [], water: [], farm: [], granary: [] };
  for (const t of builtTiles(w)) {
    if (!functioning(t)) continue;
    const role = roles[t.building.type]?.role;
    sites[role === 'macellum' ? 'market' : role === 'well' || role === 'cistern' ? 'water' : role]?.push(t);
  }
  const onRoad = t => hasRoadAccess(w.map, t.id, roads), markets = sites.market.filter(onRoad), homes = sites.housing.length;
  // Under a constitution the way counts, not the distance on the map.
  const bread = w.constitution && service(w, 'bread', sites.housing, markets.length ? markets : builtTiles(w).filter(t => roles[t.building.type]?.role === 'forum'), BREAD_EFFORT), drink = w.constitution && waterOf(w);
  const cutHomes = bread ? bread.cut : sites.housing.filter(t => !onRoad(t) || !near(t, markets, MARKET_WALK)), cutFarms = sites.farm.filter(t => !onRoad(t)), served = homes - cutHomes.length;
  const watered = drink ? drink.served : sites.housing.filter(t => near(t, sites.water, WATER_WALK)).length, farms = sites.farm.length - cutFarms.length;
  const market = bread && !markets.length ? roads.size ? FORUM : 0 : Math.max(scaled(served * 100, homes * ENOUGH), roads.size ? FORUM : 0), haul = scaled(farms, FARMS_NEEDED);
  return {
    homes, served, watered, farms, cutHomes, cutFarms, granaries: sites.granary.length, market, haul,
    // Half of the homes keep a town in health, because neighbours share; the page shows what there is.
    water: drink ? drink.share : scaled(watered * 100, homes * ENOUGH), healthy: scaled(watered * 100, homes * ENOUGH) === 100, room: SHEDS + GRANARY * sites.granary.length,
    ...(bread ? { stalls: markets.length, worst: { bread: bread.worst, water: drink.worst }, drink } : {}),
    share: CARRIED + Math.floor((100 - CARRIED) * Math.min(market, haul) / 100),
  };
}

/** The worst-served house, in words. An average would hide it. */
export const worstWord = (x, what) => !x ? '' : x.effort === Infinity ? ` A house ${x.where} is out of all reach of ${what}.` : ` The worst off fetch their ${what} from ${x.effort} parcels’ walk, ${x.where}.`;
/** What stops grain from reaching the table, for the report and the panels. */
export function supplyFault(s) {
  if (!s || s.share === 100) return '';
  return s.haul <= s.market
    ? (s.farms ? 'Only ' + s.farms + ' farms stand on a road to the forum' : 'No farm stands on a road to the forum') + '. ' + FARMS_NEEDED + ' are needed to cart in the harvest.'
    : s.worst && !s.stalls ? 'There is no market house: only the stalls in the forum sell bread.' + worstWord(s.worst.bread, 'bread')
    : s.worst ? `${s.cutHomes.length} of ${s.homes} homes are too far from a market by the streets they have.${worstWord(s.worst.bread, 'bread')}`
    : 'Too few homes have a street and a working market within ' + MARKET_WALK + ' parcels: only the stalls in the forum sell bread.';
}

/** Months of bread in the barns and the public store after a harvest, and whether that falls short of the next one. */
export function larderNote(w) {
  if (!hasTownSupply(w)) return { text: '', short: false };
  const months = Math.floor((w.grain + w.estates.reduce((n, e) => n + Math.max(0, e.grain - e.seed), 0)) / Math.max(1, w.population * 3)), short = months < 12;
  return { short, text: ' Barns and public store hold bread for ' + months + ' months.' + (short ? ' The next harvest is twelve away: buy grain while the roads and the sea are open.' : '') };
}
