import {economy} from './economy-engine.js';
import { charterOf, sicilian } from './founding.js';
import {districtSize} from './district.js';
import {supplyPlan,nearWater,reachedBy} from './water-service.js';
// Towns & trades (opt-in settlementRevision 'settlement-v1'; new Living + Contracts v1 campaigns).
// Estates grow vines and olives; the town buys the harvest, which travels by road like any cargo;
// kilns, presses and weavers turn it into amphorae, wine, oil and cloth; households buy those goods
// and their houses grow more comfortable as services and goods reach them. Without the revision
// nothing here runs, so released saves, replays and hashes are unchanged.
import { canonicalHash, clamp, roll } from './kernel.js';
import { builtTiles, touchBuilt, functioning, housingSites, buildingIndex, touchHousing } from './built.js';
import { validateContent, deepFreeze, getBuildings, roleTable } from './content.js';
import { publicStock, changePublic, consumeCommodity, produceCommodity, route, ship, syncProducts, logisticsGraph, graphPass } from './logistics.js';
import { canSwitchCrop } from './agriculture-work.js';
import { connectedRoads, hasRoadAccess } from './transport-graph.js';
import { harvestDayOf } from './living.js';
import { newContracts } from './contracts.js';
import { TOWN, TRADE, TRADERS, countersMonth, isShop, onSale, traded, wanted, wholesale } from './private-trade.js';
import { changeGroupWealth } from './society.js';
import { ONCE, hasOne, BUILDINGS_V2, BUILDINGS_V5, BUILDINGS_V6, REALM_COMMODITIES, REALM_PRICES, LARGE_WORKS, GENERATED_SCENARIO, GENERATED_NEIGHBORS, PLACE_COORDINATES, CROPS, PRICES, PERENNIAL, TRADE_GOODS, HOUSE_LEVELS, HOUSE_GOODS, RADIUS, BUILDINGS, COMMODITIES } from './settlement-catalog.js';
import { prepareGround, groundIssue, footprint, footprintIssue, groundMonth, validateGround } from './settlement-geography.js';
import { initializeStory, monthlyStory, validateStory } from './settlement-story.js';
import { initializeWorld, monthlyWorld, validateWorldState, validateWorldOptions, worldSyntax, worldIssue, executeWorldCommand, muleLoad, raiseRaid } from './settlement-world.js';
import { TOWNS as REGISTRY, daysPlayed, openingDay, townOf } from './towns.js';
import { initializeRealm, monthlyRealm, realmSyntax, realmIssue, executeRealm, validateRealm } from './realm.js';

export const SETTLEMENT_REVISION = 'settlement-v6';
const LEVELS = Object.freeze({ 'settlement-v1': 1, 'settlement-v2': 2, 'settlement-v3': 3, 'settlement-v4': 4, 'settlement-v5': 5, 'settlement-v6': 6 });
export const settlementLevel = w => LEVELS[w?.options?.settlementRevision] ?? 0;
export const yearBCE = w => w.startYearBCE - Math.floor(w.day / 360);
const COMFORTS = ['salt', 'oil', 'wine', 'cloth'];
const PROCESSORS = [['grapes', 'winepress', 40, 'wine'], ['olives', 'oilpress', 40, 'oil'], ['wool', 'weaver', 20, 'cloth']];
// Italian estates trained vines and olives among their cereals (coltura promiscua): these mixed
// plantings yield a little fruit and keep growing grain. Full conversion gives more, and no grain.
const INITIAL_GROVES = ['grapes', 'olives', 'grapes'];
const MAX_CONVERSIONS = 4;
const zeros = keys => Object.fromEntries(keys.map(k => [k, 0]));
/** A site serves the houses within its role's radius, or within its own `reach` where the work declares one (an aqueduct). */
const near = (t, list, r, defs) => list.some(o => Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)) <= (defs[o.building.type].reach ?? r));
const coastal = w => w.options.scenario === 'harbor' || townOf(w.options.scenario)?.coastal || w.geography?.atlasId === 'ostia-castrum';

export function validateSettlementOptions(o) {
  validateWorldOptions(o, LEVELS[o.settlementRevision] ?? 0);
  if (!Object.hasOwn(o, 'settlementRevision')) return;
  if (!Object.hasOwn(LEVELS, o.settlementRevision)) throw new Error('Unknown settlement revision');
  if (o.rules !== 'living' || o.contractRevision !== 'contracts-v1') throw new Error('Towns & trades requires Living rules and Contracts v1');
}

// Catalogue tiers: level 1, level 2 (ground and large works), 5 (civic works) and 6 (the realm); 3 and 4 add none.
const tierOf = level => level >= 5 ? level : Math.min(level, 2);
const caches = { 1: new WeakMap(), 2: new WeakMap(), 5: new WeakMap(), 6: new WeakMap() };
const worksAt = level => ({ ...BUILDINGS, ...(level >= 2 ? BUILDINGS_V2 : {}), ...(level >= 5 ? BUILDINGS_V5 : {}), ...(level >= 6 ? BUILDINGS_V6 : {}) });
/** Adds the goods, crops and works of a ruleset level to a catalogue (additive; existing definitions win). */
export function settlementContent(base, rulesetLevel = 1) {
  const level = tierOf(rulesetLevel), cache = caches[level];
  if (cache.has(base)) return cache.get(base);
  const db = structuredClone(base), works = worksAt(level);
  for (const [k, [name, unit]] of Object.entries({ ...COMMODITIES, ...(level >= 6 ? REALM_COMMODITIES : {}) })) db.commodities[k] ??= { name, unit, initial: 0 };
  for (const [k, d] of Object.entries(CROPS)) db.crops[k] ??= structuredClone(d);
  for (const [k, d] of Object.entries(works)) if (!Object.hasOwn(db.buildings, k)) db.buildings[k] = { ...structuredClone(d), ...(level >= 2 && LARGE_WORKS.includes(k) ? { footprint: 2 } : {}) };
  if (level >= 2) db.scenarios[GENERATED_SCENARIO.id] ??= structuredClone(GENERATED_SCENARIO);
  for (const c of Object.values(db.scenarioContracts ?? {})) if (!c.coverage.some(r => r.id === 'settlement-works')) c.coverage.push({
    id: 'settlement-works', targets: [...Object.keys(works).map(id => ({ table: 'buildings', id, origin: 'settlement' })), ...Object.keys(CROPS).filter(id => !Object.hasOwn(base.crops, id)).map(id => ({ table: 'crops', id, origin: 'settlement' }))], history: [], classification: 'abstraction',
    bias: 'Kilns, presses, workshops, baths, taverns and theatres are generic Roman forms of the period.',
    abstraction: 'Fixed monthly recipes, service radii and comfort steps.', gap: 'No site-specific evidence for these works in this district.',
  });
  delete db.hash; db.hash = canonicalHash(db); validateContent(db);
  const result = deepFreeze(db); cache.set(base, result); cache.set(result, result); return result;
}

/** Era, ground, footprint and coastal restrictions for a public work; null when it may be built. */
export function settlementBuildIssue(w, d, t) {
  if (Object.hasOwn(d, 'fromYearBCE') && yearBCE(w) > d.fromYearBCE) return { code: 'ERA', message: `${d.name} becomes available in ${d.fromYearBCE} BCE (it is now ${yearBCE(w)} BCE).` };
  if (w.constitution && d.role === 'comitium' && sicilian(w)) return { code: 'ERA', message: 'A Greek city meets in its theatre. It has no use for a Roman comitium.' };
  const one = w.constitution && ONCE.find(k => getBuildings(w)[k]?.name === d.name); if (one && hasOne(w, one)) return { code: 'LIMIT', message: `The town has its ${d.name.toLowerCase()}. It needs no second one.` };
  // The Fucine lake, the Po and the Rhône are broad on the map, but there is no salt in them.
  if (d.visual === 'saltworks' && townOf(w.options.scenario)?.coastal === false) return { code: 'TERRAIN', message: 'Salt pans need the sea. Inland towns buy salt from traders.' };
  if (settlementLevel(w) >= 2) { const issue = groundIssue(w, d, t) ?? footprintIssue(w, d, t); return issue ? { code: 'TERRAIN', message: issue } : null; }
  if (d.visual === 'saltworks' && !coastal(w)) return { code: 'TERRAIN', message: 'Salt pans need the sea. Inland towns buy salt from traders.' };
  return null;
}
/** A large work's other parcels become annexes pointing at the main parcel. */
export function placeAnnexes(w, d, t) {
  if (settlementLevel(w) < 2 || (d.footprint ?? 1) === 1) return;
  for (const c of footprint(w, d, t).slice(1)) c.building = { type: 'annex', progress: 100, level: 1, condition: 100, of: t.id };
  touchBuilt(w);
}

export function initializeSettlement(w) {
  if (!settlementLevel(w)) return;
  if (w.day !== openingDay(w)) throw new Error('Towns & trades starts with a new campaign');
  for (const id of Object.keys(worksAt(settlementLevel(w)))) if (!Object.hasOwn(w.content.buildings, id)) throw new Error('Towns & trades needs its catalogue');
  if (settlementLevel(w) >= 2) {
    // A city that was old before it was a colony keeps the large works it had.
    for (const t of w.map.tiles) { const d = w.content.buildings[t.building?.type]; if (d) placeAnnexes(w, d, t); }
    prepareGround(w); placeRoads(w);
  }
  const l = w.logistics;
  Object.assign(l.market.prices, PRICES, settlementLevel(w) >= 6 ? REALM_PRICES : {});
  w.settlement = { revision: w.options.settlementRevision, supply: zeros(COMFORTS), groves: [], lastShiftYear: -1,
    bought: zeros(['grapes', 'olives', 'wool']), sold: zeros([...COMFORTS, 'tiles']), exported: zeros(EXPORTS), spoiled: zeros(TRADE_GOODS), revenue: 0, spent: 0, fees: 0, best: 1, exports: true };
  // Owners plant cash crops where carts can reach town: road-linked estates first, then the nearest.
  for (const [i, estate] of byAccess(w, w.estates.map(e => e.id)).slice(0, INITIAL_GROVES.length).entries()) {
    const crop = INITIAL_GROVES[i]; if (w.options.constitutionRevision && !grows(w, crop)) continue;
    cartTrack(w, estate);
    w.settlement.groves.push({ estate, crop, bearsFrom: w.day, mixed: true });
  }
  w.settlement.groves.sort((a, b) => a.estate - b.estate);
  if (settlementLevel(w) >= 4) initializeWorld(w);
  if (settlementLevel(w) >= 3) initializeStory(w);
  if (settlementLevel(w) >= 6) initializeRealm(w);
}

/** Estate ids ordered by cart access to town: open haul road first, then distance to a street. */
function byAccess(w, ids) {
  const open = new Set(logisticsGraph(w).edges.filter(e => e.open && /^estate\d+:haul$/.test(e.id)).map(e => Number(e.id.slice(6, -5))));
  const roads = w.map.tiles.filter(t => t.road), tile = new Map();
  for (const t of w.map.tiles) if (t.estateId !== undefined && !tile.has(t.estateId)) tile.set(t.estateId, t);
  const gap = id => { const t = tile.get(id); return roads.reduce((m, r) => Math.min(m, Math.abs(r.x - t.x) + Math.abs(r.y - t.y)), 1e9); };
  return ids.map(id => [id, open.has(id) ? 0 : 1, gap(id)]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]).map(([id]) => id);
}
/** An old cart track: the shortest run of open public ground from an estate to the streets. */
function cartTrack(w, estate) {
  const map = w.map, reached = connectedRoads(map), start = map.tiles.find(t => t.estateId === estate);
  if (hasRoadAccess(map, start.id, reached)) return;
  const step = t => [[0, -1], [-1, 0], [1, 0], [0, 1]].map(([dx, dy]) => map.tiles[(t.y + dy) * map.width + t.x + dx]).filter(n => n && Math.abs(n.x - t.x) + Math.abs(n.y - t.y) === 1);
  const open = t => t.owner === 'public' && t.terrain !== 'water' && t.ground !== 'marsh' && !t.building && !t.road, prev = new Map(), queue = [];
  for (const n of step(start)) if (open(n)) { prev.set(n.id, -1); queue.push(n.id); }
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    if (hasRoadAccess(map, id, reached)) { for (let at = id; at !== -1; at = prev.get(at)) map.tiles[at].road = true; touchBuilt(w); return; }
    for (const n of step(map.tiles[id])) if (open(n) && !prev.has(n.id)) { prev.set(n.id, id); queue.push(n.id); }
  }
}
const TOWNS = { colony: 'Ostia', 'sicily-agyrium': 'Agyrium', ...Object.fromEntries(Object.entries(REGISTRY).map(([id, t]) => [id, t.town])) };
/** Neighbour names for a generated map, and road, river and sea journeys measured on the real map
 *  (carts about 12 km a day, barges 10, coasters 40, plus a day to load) where both places are known. */
function placeRoads(w) {
  if (w.options.scenario === GENERATED_SCENARIO.id) w.neighbors.forEach((n, i) => { n.name = (charterOf(w.options)?.neighbours ?? GENERATED_NEIGHBORS)[i]; });
  const home = PLACE_COORDINATES[TOWNS[w.options.scenario]]; if (!home) return;
  const km = ([lon1, lat1], [lon2, lat2]) => { const k = Math.PI / 180, x = (lon2 - lon1) * k * Math.cos((lat1 + lat2) * k / 2), y = (lat2 - lat1) * k; return Math.max(1, Math.round(Math.hypot(x, y) * 6371)); };
  for (const r of w.routes) {
    const there = PLACE_COORDINATES[w.neighbors[r.from].name]; if (!there) continue;
    const d = km(home, there); w.neighbors[r.from].distance = d;
    r.travelDays = Math.min(360, Math.ceil(d / (r.type === 'road' ? 12 : r.type === 'river' ? 10 : 40)) + 1);
  }
}
/** True when another batch of these outputs would only spoil in full stores. */
export function storesFull(w, outputs) {
  const room = 300 + 600 * serviceSites(w).warehouse;
  return Object.keys(outputs).every(k => TRADE_GOODS.includes(k) && publicStock(w, k) >= room);
}

/** Vines and olives are set out between the grain harvest and autumn sowing, on an uncommitted field. */
export function canPlant(w, a, crop) {
  if (!w.settlement || !Object.hasOwn(PERENNIAL, crop)) return canSwitchCrop(w, a, crop);
  const doy = (w.day - 1 + 360) % 360 + 1, r = a.work;
  return doy >= 121 && doy <= 210 && !(a.crop === 'grain' && r && r.seedSpent > 0 && w.day > r.sowStart && w.day <= r.harvestDay);
}

/** Keeps the grove register in step with an estate's crop (player or autonomous change). */
export function cropChanged(w, estate, crop) {
  const s = w.settlement; if (!s) return;
  s.groves = s.groves.filter(g => g.estate !== estate);
  if (Object.hasOwn(PERENNIAL, crop)) { s.groves.push({ estate, crop, bearsFrom: w.day + PERENNIAL[crop], mixed: false }); s.groves.sort((a, b) => a.estate - b.estate); }
}
/** Young vines and olive trees bear nothing until they are established. */
export const bearing = (w, estate) => { const g = w.settlement?.groves.find(g => g.estate === estate); return !g || g.mixed || g.bearsFrom <= w.day; };
/** Fruit from mixed plantings, picked in the month their crop ripens. */
function pickMixed(w) {
  const doy = (w.day - 1) % 360 + 1, l = w.logistics;
  for (const g of w.settlement.groves) {
    const h = harvestDayOf(w, w.content.crops[g.crop], g.crop);
    if (!g.mixed || h > doy || h <= doy - 30) continue;
    const e = w.estates[g.estate], q = Math.floor(e.area * 10 * e.soil / 100);
    l.privateInventory[e.owner][g.crop] += q; produceCommodity(w, g.crop, q); w.stats.commodityProduced[g.crop] = (w.stats.commodityProduced[g.crop] ?? 0) + q;
  }
}

export function houseCapacity(w, level) {
  return Math.floor((districtSize(w) || 28) * HOUSE_LEVELS[level].capacity / 28);
}

export function housingCapacity(w) {
  const known=buildingIndex(w)?.capacity;
  if(known!==undefined)return known;
  const sites=housingSites(w,roleTable(w)),index=buildingIndex(w);
  let a=0,b=0,c=0,d=0;
  for(const t of sites){
    if(!functioning(t))continue;
    switch(t.building.level){
      case 1:a++;break;
      case 2:b++;break;
      case 3:c++;break;
      case 4:d++;break;
      default:throw new Error('Invalid house level');
    }
  }
  const capacity=economy.housing(districtSize(w)||28,a,b,c,d,HOUSE_LEVELS[1].capacity,
    HOUSE_LEVELS[2].capacity,HOUSE_LEVELS[3].capacity,HOUSE_LEVELS[4].capacity);
  if(index)index.capacity=capacity;
  return capacity;
}

/** Working service sites by kind, gathered once per review. */
export function serviceSites(w) {
  const roles = getBuildings(w), s = { water: [], market: [], temple: [], bakery: [], granary: [], baths: [], tavern: [], theatre: [], monument: [], necropolis: [], shrine: [], comitium: [], basilica: [], macellum: [], warehouse: 0, houses: [], producers: {}, workshops: [] };
  for (const t of builtTiles(w)) {
    if (!functioning(t)) continue;
    const d = roles[t.building.type], r = d?.role;
    if (r === 'well' || r === 'cistern') s.water.push(t);
    else if (r === 'housing') s.houses.push(t);
    else if (r === 'warehouse') s.warehouse++;
    else if (r === 'producer' && w.constitution && isShop(t)) s.workshops.push(t);
    else if (r === 'producer') s.producers[t.building.type] = (s.producers[t.building.type] ?? 0) + 1;
    else if (Object.hasOwn(s, r) && Array.isArray(s[r])) s[r].push(t);
  }
  if(w.queue?.some(e=>e.type==='water'))s.carried=supplyPlan(w,s).carried;
  if(w.constitution)s.reached=new Set(reachedBy(w,s.houses,s.water).map(t=>t.id));
  return s;
}

/** Under a constitution one house in so many can be a fine one: at Cosa the leading families had the few large plots by the forum, and everybody else a small one. The share is a game value. */
const FINE_HOUSES = 4;
/** What a family pays the builders for a prosperous and for an elegant house, and how many people it takes to keep one more gang of builders at work. */
const REBUILD = Object.freeze({ 3: 40, 4: 120 }), GANG = 400;
/** Highest comfort step a house could reach now, and the first thing it lacks. */
export function houseOutlook(w, t, s = serviceSites(w)) {
  const defs = getBuildings(w), supply = w.settlement.supply, bakeries = yearBCE(w) <= defs.bakery.fromYearBCE;
  const steps = [
    [s.carried?.has(t.id) || (s.reached ? s.reached.has(t.id) : nearWater(t, s.water, defs)), s.reached ? 'water: a well or cistern near by the streets there are, or a carrier' : 'water within 4 parcels (well or cistern), an aqueduct within 12 or a carrier'], [near(t, s.market, RADIUS.market, defs) || near(t, s.macellum, RADIUS.macellum, defs), 'a market within 6'],
    [near(t, s.temple, RADIUS.temple, defs) || near(t, s.shrine, RADIUS.shrine, defs), 'a sanctuary within 8'], [supply.salt >= 50, 'salt on sale'], [near(t, s.bakery, RADIUS.bakery, defs) || near(t, s.granary, RADIUS.granary, defs), 'bread: a granary within 8 or a mill-bakery within 6'],
    [near(t, s.baths, RADIUS.baths, defs) || near(t, s.tavern, RADIUS.tavern, defs), 'baths or a stocked tavern within 6'], [supply.oil >= 50, 'olive oil on sale'],
    [near(t, s.theatre, RADIUS.theatre, defs) || near(t, s.monument, RADIUS.monument, defs), 'a theatre within 10 or a statue, arch, porticus or schoolroom within 8'], [!bakeries || near(t, s.bakery, RADIUS.bakery, defs), 'a mill-bakery within 6'],
    [supply.wine >= 50, 'wine on sale'], [supply.cloth >= 50, 'cloth on sale'],
  ];
  if (w.constitution) steps.push([t.building.level === 4 || s.houses.reduce((n, h) => n + (h.building.level === 4), 0) < Math.ceil(s.houses.length / FINE_HOUSES), 'a family of such means: about one house in four belongs to one']);
  const gates = [2, 7, steps.length];
  let level = 1;
  for (const [i, end] of gates.entries()) { if (steps.slice(i ? gates[i - 1] : 0, end).every(([ok]) => ok)) level = i + 2; else break; }
  return { level, lacking: level < 4 ? steps.slice(level > 1 ? gates[level - 2] : 0, gates[level - 1]).find(([ok]) => !ok)?.[1] ?? null : null };
}

/** The houses in the order of their distance from the forum. */
function nearestForum(w, houses) {
  const f = builtTiles(w).find(t => t.building.type === 'forum') ?? houses[0], span = t => (t.x - f.x) ** 2 + (t.y - f.y) ** 2;
  return [...houses].sort((a, b) => span(a) - span(b) || a.id - b.id);
}
// Inhabitants pay for comforts from up to half their means, wealthiest first.
const payable = w => w.cohorts.reduce((n, c) => n + Math.floor(c.wealth / 2), 0);
function pay(w, cost) {
  // Under a constitution everybody pays by his means, and the wealthiest only what is left over by the rounding.
  if (w.constitution) { const means = w.cohorts.map(c => Math.floor(c.wealth / 2)), all = means.reduce((n, m) => n + m, 0), whole = cost; for (const [i, c] of w.cohorts.entries()) { const q = all ? Math.min(means[i], Math.floor(whole * means[i] / all)) : 0; c.wealth -= q; cost -= q; } }
  for (const i of [3, 2, 1, 0]) { const c = w.cohorts[i], q = Math.min(cost, Math.floor(c.wealth / 2)); c.wealth -= q; cost -= q; if (!cost) break; }
  if (cost) throw new Error('Settlement payment exceeds household means');
}
/** Over the counter: the town's own goods first, then those of the traders. Each is paid for what was his. */
export function sell(w, k, q) {
  const price = w.logistics.market.prices[k], theirs = Math.max(0, q - publicStock(w, k)), ours = q - theirs;
  pay(w, price * q); consumeCommodity(w, k, q);
  if (ours) { changePublic(w, k, -ours); w.treasury += price * ours; w.settlement.revenue += price * ours; }
  if (theirs) { TRADE.put(w, k, -theirs); w.cohorts[TRADERS].wealth += price * theirs; }
}
/** Changes every household group's health and republishes cohort and town health. */
export function publishHealth(w, delta) {
  for (const g of w.society.groups) g.health = clamp(g.health + delta, 0, 100);
  for (const c of w.cohorts) {
    const members = w.society.groups.filter(g => g.cohort === c.id);
    c.health = c.count ? Math.floor(members.reduce((n, g) => n + g.health * g.count, 0) / c.count) : 0;
    w.society.aggregate[c.id].health = c.health;
  }
  w.health = Math.floor(w.cohorts.reduce((n, c) => n + c.health * c.count, 0) / Math.max(1, w.population));
}
const inTransit = (w, k) => w.logistics.shipments.reduce((n, p) => n + (p.status !== 'arrived' && p.to === 'city' && p.commodity === k ? p.quantity : 0), 0);

/** Coastal salt reaches inland markets overland: merchants restock from the coast (a boundary
 *  inflow) and sell to towns that run short, carting it from the cheapest neighbouring road. */
function saltTraders(w, s) {
  const l = w.logistics, restock = Math.min(20, 500 - l.market.goods.salt);
  if (restock > 0) { l.market.goods.salt += restock; l.ledger.salt.boundaryIn += restock; }
  if (!s.market.length || publicStock(w, 'salt') + inTransit(w, 'salt') >= 40) return;
  const q = Math.min(60, l.market.goods.salt); if (!q) return;
  const [from, plan] = cheapestIn(w, q);
  const price = q * (l.market.prices.salt + 1); if (!plan || w.treasury < price + plan.cost) return;
  cartIn(w, 'salt', q, price, from, plan);
}
const cheapest = plans => plans.filter(([, p]) => p).sort((a, b) => a[1].cost - b[1].cost)[0] ?? [];
const cheapestIn = (w, q) => graphPass(w, () => cheapest(w.neighbors.map(n => ['n' + n.id, route(w, 'n' + n.id, 'city', q)])));
/** Merchant goods leave the external market, are paid for, and travel by road from a neighbour. */
function cartIn(w, k, q, price, from, plan, buyer = TOWN) {
  const l = w.logistics;
  l.market.goods[k] -= q; l.market.cash += price; l.market.received += price; l.freight += plan.cost; buyer.pay(w, price + plan.cost);
  ship(w, { from, to: 'city', commodity: k, quantity: q, owner: buyer.cargo, plan });
}
/** The least a carter sets out for, and the most that one man buys at a time. */
const LOAD = [10, 60];
/** Goods that no carter brings: clay is dug where it is burned. */
const HEAVY = new Set(['clay']);
/** What does not grow at a place. The olive freezes on the plain of the Po and at Lugdunum; vines were hardly known there before the Empire, and wine came up the river in jars (Diodorus 5.26). */
const NORTH = 44.3;
export const grows = (w, crop) => { const place = PLACE_COORDINATES[TOWNS[w.options.scenario]]; return !place || (crop === 'olives' || crop === 'oil' ? place[1] < NORTH : crop !== 'grapes' && crop !== 'wine' || !['lugdunum-43', 'equestris-45'].includes(w.options.scenario)); };
/** Wine and oil that the farms of the territory press themselves and will sell in a month: the large ones a load, the small ones a jar here and there. Game values. */
const pressedOnFarms = (w, k) => ['wine', 'oil'].includes(k) && grows(w, k) ? w.country.reduce((n, d) => n + d.households.estates * 2 + Math.floor(d.households.neighbours / 6), 0) : 0;
/** Bought at a farm gate and carted in. The money stays with the families whose land it is. */
function fromFarms(w, k, need) {
  const q = Math.min(need, pressedOnFarms(w, k)), price = wholesale(w, k, q); if (q < LOAD[0] / 2 || TRADE.coins(w) < price + q) return 0;
  const [from, plan] = graphPass(w, () => cheapest(w.estates.filter(e => e.owner === 3).map(e => ['estate' + e.id, route(w, 'estate' + e.id, 'city', q)]))), freight = plan ? plan.cost : q;
  TRADE.pay(w, price + freight); w.logistics.freight += freight; w.cohorts[w.country.some(d => d.households.estates) ? 3 : 1].wealth += price; produceCommodity(w, k, q); w.stats.commodityProduced[k] = (w.stats.commodityProduced[k] ?? 0) + q;
  if (plan) ship(w, { from, to: 'city', commodity: k, quantity: q, owner: TRADE.cargo, plan }); else TRADE.put(w, k, q);
  return q;
}
/** The traders send for what they could sell, as long as the counter pays for the road. Nobody can do without salt: that they bring at a loss, and make it good on the rest. */
function stockUp(w, s) {
  const l = w.logistics, waiting = s.houses.filter(t => t.building.level >= 2 && t.building.level < houseOutlook(w, t, s).level).length;
  for (const [k, want] of wanted(w, s, waiting)) {
    if (HEAVY.has(k)) continue;
    const raw = PROCESSORS.some(p => p[0] === k); let need = want - onSale(w, k) - inTransit(w, k);
    if (raw) { if (need > 0) gather(w, k, need, TRADE); continue; }
    if (need <= 0 || need * 3 < want) continue;
    need = clamp(need, ...LOAD); need -= fromFarms(w, k, need); if (need < LOAD[0] / 2) continue; // nobody harnesses a mule for less than a load
    const q = clamp(need, ...LOAD), price = wholesale(w, k, q), [from, plan] = cheapestIn(w, q);
    if (!plan || price + plan.cost > Math.min(q * l.market.prices[k] * (k === 'salt' ? 2 : 1), TRADE.coins(w))) continue;
    const restock = Math.max(0, q - l.market.goods[k]); l.market.goods[k] += restock; l.ledger[k].boundaryIn += restock;
    cartIn(w, k, q, price, from, plan, TRADE);
  }
}
/** Road and freight for a merchant's cargo offer, or null when no road is open or the treasury cannot pay both. */
export function cargoPlan(w, { quantity, price }) { const [from, plan] = cheapestIn(w, quantity); return plan && w.treasury >= price + plan.cost ? { from, plan } : null; }
/** Buys a merchant's cargo: the goods enter the market from outside the region, then come by road. */
export function buyCargo(w, offer) {
  const { from, plan } = cargoPlan(w, offer), l = w.logistics;
  l.market.goods[offer.good] += offer.quantity; l.ledger[offer.good].boundaryIn += offer.quantity;
  cartIn(w, offer.good, offer.quantity, offer.price, from, plan);
}

/** Export merchants buy the town's surplus above a working reserve at two-thirds of the price
 *  and cart it to the cheapest neighbouring road or quay (when the council allows exports). */
const EXPORTS = ['wine', 'oil', 'cloth', 'tiles', 'amphorae'];
function exportMerchants(w) {
  const l = w.logistics, st = w.settlement; if (!st.exports) return;
  const out = (k, q, seller) => {
    if (q < 10) return;
    const [to, plan] = graphPass(w, () => cheapest([['external', route(w, 'city', 'external', q)], ...w.neighbors.map(n => ['n' + n.id, route(w, 'city', 'n' + n.id, q)])]));
    const price = Math.floor(q * l.market.prices[k] * 2 / 3), town = seller === TOWN; if (!plan || l.market.cash < price || (town ? w.treasury + price : price) < plan.cost) return;
    seller.put(w, k, -q); l.market.cash -= price; l.market.spent += price; l.freight += plan.cost; st.exported[k] += q;
    if (town) { w.treasury += price - plan.cost; st.revenue += price; st.spent += plan.cost; } else seller.pay(w, plan.cost - price);
    ship(w, { from: 'city', to, commodity: k, quantity: q, owner: seller.cargo, plan });
  };
  for (const k of EXPORTS) { out(k, Math.min(publicStock(w, k) - 150, 80), TOWN); if (w.constitution) out(k, Math.min(traded(w, k) - 40, 80), TRADE); }
}

export const DRAINAGE = Object.freeze({ coins: 80, timber: 10, labor: 12 });
export const settlementSyntax = (c, w) => settlementLevel(w) > 0 && (settlementLevel(w) >= 6 && c.type?.startsWith('realm.') ? realmSyntax(c, w) : Object.keys(c).length === 2 && (
  (c.type === 'settlement.exports' && typeof c.enabled === 'boolean') || (settlementLevel(w) >= 4 && worldSyntax(c)) ||
  (c.type === 'settlement.drain' && settlementLevel(w) >= 2 && Number.isSafeInteger(c.tile) && c.tile >= 0 && c.tile < w.map.tiles.length)));
export function settlementIssue(w, c) {
  if (!settlementSyntax(c, w)) return { ok: false, code: 'MALFORMED', message: 'This towns & trades command has invalid fields.' };
  if (c.type.startsWith('realm.')) return realmIssue(w, c);
  if (c.type === 'settlement.exports') return w.authority.trade ? null : { ok: false, code: 'AUTHORITY', message: 'Your office cannot regulate trade.' };
  if (c.type !== 'settlement.drain') return worldIssue(w, c);
  const t = w.map.tiles[c.tile];
  if (!w.authority.construct || !w.authority.spend) return { ok: false, code: 'AUTHORITY', message: 'Your office cannot commission drainage.' };
  if (t.ground !== 'marsh' || t.owner !== 'public') return { ok: false, code: 'TERRAIN', message: 'Only public marsh can be drained.' };
  if (w.treasury < DRAINAGE.coins || w.timber < DRAINAGE.timber) return { ok: false, code: 'RESOURCES', message: `Drainage ditches cost ${DRAINAGE.coins} coins and ${DRAINAGE.timber} timber.` };
  return w.labor < DRAINAGE.labor ? { ok: false, code: 'LABOR', message: `Digging ditches needs ${DRAINAGE.labor} free hands.` } : null;
}
export function executeSettlementCommand(w, c, ctx = {}) {
  if (c.type.startsWith('realm.')) { executeRealm(w, c, ctx); return; }
  if (c.type === 'settlement.exports') { w.settlement.exports = c.enabled; return; }
  if (c.type !== 'settlement.drain') { executeWorldCommand(w, c, ctx); return; }
  const t = w.map.tiles[c.tile];
  w.treasury -= DRAINAGE.coins; w.timber -= DRAINAGE.timber; consumeCommodity(w, 'timber', DRAINAGE.timber); delete t.ground;
  ctx.report?.('construction', 'Marsh drained', 'Ditches carry the water away: dry ground to build on, and less fever.');
}

/** The town buys enough vintage, olives and wool to keep its presses and looms busy. */
function buyHarvests(w, s) {
  for (const [k, type, batch] of PROCESSORS) gather(w, k, (s.producers[type] ?? 0) * batch * 2 - publicStock(w, k) - inTransit(w, k), TOWN);
  syncProducts(w);
}
/** Fruit and wool from the estates that have them, until there is enough or the money is gone. */
function gather(w, k, want, buyer) {
  const l = w.logistics, st = w.settlement, sellers = k === 'wool' ? l.productStores.map(p => p.estate) : st.groves.filter(g => g.crop === k).map(g => g.estate);
  for (const estate of sellers) {
    if (want <= 0) break;
    const cohort = w.estates[estate].owner; if (buyer === TRADE && cohort === TRADERS && k !== 'wool') continue; // an artisan's own fruit is in the traders' hands already
    const held = k === 'wool' ? l.productStores[estate].goods.wool : l.privateInventory[cohort][k];
    const q = Math.min(held, want, 150); if (q <= 0) continue;
    // Carts on a farm track carry 150 at road freight; without one, hired mules bring 40 at a coin each.
    const plan = route(w, 'estate' + estate, 'city', q), n = plan ? q : Math.min(q, settlementLevel(w) >= 4 ? muleLoad(w) : 40), freight = plan ? plan.cost : n;
    const price = n * l.market.prices[k]; if (buyer.coins(w) < price + freight) break;
    if (k === 'wool') { l.productStores[estate].goods.wool -= n; changeGroupWealth(w, w.society.tenures.find(t => t.estate === estate).owner, price); }
    else { l.privateInventory[cohort][k] -= n; w.cohorts[cohort].wealth += price; }
    buyer.pay(w, price + freight); l.freight += freight; st.bought[k] += n; want -= n;
    if (plan) ship(w, { from: 'estate' + estate, to: 'city', commodity: k, quantity: n, owner: buyer.cargo, plan }); else buyer.put(w, k, n);
  }
}

/** At most one estate a year turns from grain to vines or olives while presses stand short. */
function shiftCrops(w, s, ctx) {
  const st = w.settlement, l = w.logistics, year = Math.floor(w.day / 360);
  if (year <= st.lastShiftYear) return;
  const player = w.society.actors.find(a => a.id === w.society.player).group;
  for (const [crop, type, , product] of PROCESSORS.slice(0, 2)) {
    const presses = s.producers[type] ?? 0;
    if (!presses || w.constitution && !grows(w, crop) || publicStock(w, product) >= 150 * presses || st.groves.filter(g => !g.mixed).length >= MAX_CONVERSIONS) continue;
    const ids = l.crops.filter(a => a.crop === 'grain' && w.society.tenures.find(t => t.estate === a.estate).owner !== player && canPlant(w, a, crop)).map(a => a.estate);
    const a = ids.length ? l.crops[byAccess(w, ids)[0]] : null;
    if (!a) continue;
    Object.assign(a, { crop, planted: w.day, lastHarvest: w.day }); if (newContracts(w)) a.work = null;
    cropChanged(w, a.estate, crop); st.lastShiftYear = year;
    ctx.report?.('agriculture', `${w.estates[a.estate].name.replace(/ \(schematic\)$/, '')} plants ${crop === 'grapes' ? 'vines' : 'olives'}`,
      `With presses short of fruit, the owners trade grain for a cash crop. It bears in ${PERENNIAL[crop] / 360} years and grows no grain meanwhile.`, 'significant');
    return;
  }
}

export function monthlySettlement(w, ctx = {}) {
  const st = w.settlement; if (!st) return;
  const s = serviceSites(w);
  pickMixed(w);
  // Baths burn timber and taverns pour wine; an unsupplied one serves nobody this month.
  s.baths = s.baths.filter(() => { if (w.timber < 3) return false; w.timber -= 3; consumeCommodity(w, 'timber', 3); return true; });
  const taverns = s.tavern;
  s.tavern = taverns.filter(() => { if (onSale(w, 'wine') < 2 || payable(w) < 2 * w.logistics.market.prices.wine) return false; sell(w, 'wine', 2); return true; });
  if (!w.constitution) saltTraders(w, s);
  // Households buy the goods their comfort needs, as far as stock and means allow.
  const demand = zeros(COMFORTS);
  for (const t of s.houses) for (const [k, q] of Object.entries(HOUSE_GOODS[t.building.level])) demand[k] += q;
  for (const k of COMFORTS) {
    if (!demand[k]) { st.supply[k] = onSale(w, k) > 0 ? 100 : 0; continue; }
    const q = Math.min(demand[k], onSale(w, k), Math.floor(payable(w) / w.logistics.market.prices[k]));
    if (q) { sell(w, k, q); st.sold[k] += q; }
    st.supply[k] = Math.floor(q * 100 / demand[k]);
  }
  // Each house moves at most one comfort step a month; going up to 3 or 4 needs roof tiles.
  const tilePrice = w.logistics.market.prices.tiles * 4;
  // Under a constitution the houses by the forum come first, a rebuilding is paid for, and there are only so many builders.
  let gangs = w.constitution ? 1 + Math.floor(w.population / GANG) : Infinity;
  for (const t of w.constitution ? nearestForum(w, s.houses) : s.houses) {
    const b = t.building, target = houseOutlook(w, t, s).level;
    if (target > b.level) {
      if (b.level >= 2) {
        const wages = w.constitution ? REBUILD[b.level + 1] : 0; if (!gangs || onSale(w, 'tiles') < 4 || payable(w) < tilePrice + wages) continue;
        gangs--; sell(w, 'tiles', 4); st.sold.tiles += 4; pay(w, wages); w.cohorts[0].wealth += wages;
      }
      b.level++; touchHousing(w);
      if (b.level > st.best) {
        st.best = b.level;
        ctx.report?.('population', `The first ${HOUSE_LEVELS[b.level].name.toLowerCase()}`, `Services and goods within reach let a household rebuild: room for ${houseCapacity(w, b.level)} people instead of ${houseCapacity(w, 1)}.`, 'significant');
      }
      // A family does not give up its house because the wine is late: under a constitution it takes about half a year.
    } else if (target < b.level && (!w.constitution || roll(w, 'house-given-up', w.day + t.id, 6) === 0)) { b.level--; touchHousing(w); }
  }
  if (s.baths.length) publishHealth(w, 1);
  if (settlementLevel(w) >= 2) {
    groundMonth(w, ctx, delta => publishHealth(w, delta), s.houses, t => {
      if (getBuildings(w)[t.building.type]?.role !== 'granary' || !w.grain) return;
      const lost = Math.min(w.grain, Math.ceil(w.grain / 50)); w.grain -= lost; w.stats.losses += lost; w.stats.grainLedger.losses += lost;
    });
    // Burial outside the walls: the priests mind its absence after the first year.
    const priests = w.factions[2];
    if (s.necropolis.length) { if (priests.support < 70) priests.support++; }
    else if (daysPlayed(w) >= 360 && priests.support > 40) { priests.support--; if (w.day % 360 === 0) ctx.report?.('religion', 'No burial ground', 'Families must carry their dead far along the roads. The priesthood asks for a burial ground outside the walls.', 'significant'); }
  }
  if (s.theatre.length && w.factions[0].support < 75) w.factions[0].support++;
  if (s.monument.length && w.factions[1].support < 75) w.factions[1].support++;
  // The assembly gives every order a hearing: the least contented gains first.
  if (s.comitium.length) { const low = w.factions.reduce((a, f) => f.support < a.support ? f : a); if (low.support < 70) low.support++; }
  // Court fees and stall rents.
  const income = (s.basilica.length ? Math.floor(w.population / 40) : 0) + (s.macellum.length ? 3 * builtTiles(w).filter(t => functioning(t) && ['pasture', 'fishery'].includes(getBuildings(w)[t.building.type]?.role)).length : 0);
  w.treasury += income; st.revenue += income;
  buyHarvests(w, s);
  if (w.constitution) { countersMonth(w, s); stockUp(w, { ...s, tavern: taverns }); syncProducts(w); }
  exportMerchants(w);
  shiftCrops(w, s, ctx);
  // Delivered trade cargo leaves the shipment register after a month, so saves stay small.
  w.logistics.shipments = w.logistics.shipments.filter(p => !(p.owner !== 'public' && p.status === 'arrived' && w.day - p.depart > 30));
  // Stores beyond the warehouses' room spoil, break or are pilfered.
  const room = 300 + 600 * s.warehouse; let lost = 0;
  for (const k of TRADE_GOODS) { const over = publicStock(w, k) - room; if (over > 0) { changePublic(w, k, -over); consumeCommodity(w, k, over); st.spoiled[k] += over; lost += over; } }
  if (lost && w.day % 90 === 0) ctx.report?.('economy', 'Goods spoil in crowded stores', `${lost} units of trade goods were lost beyond the ${room} the town can store of each. Build a warehouse or sell the surplus.`, 'significant');
  if (settlementLevel(w) >= 4) monthlyWorld(w, ctx);
  if (settlementLevel(w) >= 6) monthlyRealm(w, { ...ctx, raid: (kind, from, strength) => raiseRaid(w, kind, from, strength, ctx) });
  if (settlementLevel(w) >= 3) monthlyStory(w, ctx);
}

export function validateSettlement(w, requireState, int) {
  if (!settlementLevel(w)) { requireState(!Object.hasOwn(w, 'settlement'), 'settlement state without its revision'); return; }
  const s = w.settlement, keys = obj => Object.keys(obj ?? {}).sort().join();
  requireState(keys(s) === `best,bought,exported,exports,fees,groves,lastShiftYear,${settlementLevel(w) >= 6 ? 'realm,' : ''}revenue,revision,sold,spent,spoiled,${settlementLevel(w) >= 3 ? 'story,' : ''}supply${settlementLevel(w) >= 4 ? ',world' : ''}` && s.revision === w.options.settlementRevision && typeof s.exports === 'boolean', 'settlement record');
  requireState(keys(s.supply) === [...COMFORTS].sort().join() && COMFORTS.every(k => int(s.supply[k], 0, 100)), 'settlement supply');
  requireState(keys(s.bought) === 'grapes,olives,wool' && keys(s.sold) === [...COMFORTS, 'tiles'].sort().join() && keys(s.spoiled) === [...TRADE_GOODS].sort().join() && keys(s.exported) === [...EXPORTS].sort().join(), 'settlement ledgers');
  for (const v of [...Object.values(s.bought), ...Object.values(s.sold), ...Object.values(s.exported), ...Object.values(s.spoiled), s.revenue, s.spent, s.fees]) requireState(int(v), 'settlement ledger value');
  requireState(int(s.lastShiftYear, -1, Math.floor(w.day / 360)) && int(s.best, 1, 4) && Array.isArray(s.groves) && s.groves.length <= w.estates.length, 'settlement progress');
  let last = -1;
  for (const g of s.groves) {
    requireState(keys(g) === 'bearsFrom,crop,estate,mixed' && typeof g.mixed === 'boolean' && int(g.estate, last + 1, w.estates.length - 1) && Object.hasOwn(PERENNIAL, g.crop) && (g.mixed ? !Object.hasOwn(PERENNIAL, w.logistics.crops[g.estate].crop) : w.logistics.crops[g.estate].crop === g.crop) && int(g.bearsFrom, 0, w.day + PERENNIAL[g.crop]), 'grove record');
    last = g.estate;
  }
  requireState(w.logistics.crops.every(a => !Object.hasOwn(PERENNIAL, a.crop) || s.groves.some(g => g.estate === a.estate && !g.mixed)), 'perennial crop without grove record');
  const roles = getBuildings(w);
  for (const id of Object.keys(worksAt(settlementLevel(w)))) requireState(Object.hasOwn(roles, id), 'settlement catalogue');
  if (settlementLevel(w) >= 2) validateGround(w, requireState, int);
  if (settlementLevel(w) >= 3) validateStory(w, requireState, int);
  if (settlementLevel(w) >= 4) validateWorldState(w, requireState, int);
  if (settlementLevel(w) >= 6) validateRealm(w, requireState, int);
  for (const t of w.map.tiles) if (t.building && roles[t.building.type]?.role === 'housing') requireState(int(t.building.level, 1, 4), 'house comfort step');
}

// Apply only when starting the built-in campaign. The saved catalogue carries the
// local rule to both cores, leaving older worlds and custom definitions intact.
export function fregellaeContent(base) {
  if (base.buildings.baths) return base;
  const db = structuredClone(settlementContent(base, LEVELS[SETTLEMENT_REVISION]));
  const baths = db.buildings.baths;
  delete baths.fromYearBCE;
  baths.description = baths.description.replace(' Available from 150 BCE.', '');
  baths.history = 'Fregellae had public baths by the mid-third century BCE. A second phase followed around 185 to 150 BCE. The game uses one bath building for both phases. Source: University of Padua, TESS, Fregellae, terme, record 9308.';
  delete db.hash;
  db.hash = canonicalHash(db);
  validateContent(db);
  return deepFreeze(db);
}
