// Shops and workshops that townspeople open for themselves. Somebody does it when houses go without a thing, when a plot on
// a street can be had of the town, and when he, or a richer man behind him, has the money; he shuts it when a year has
// brought nothing. The town lets the plot, as Rome let the shops round its forum (Livy 26.27, 27.11), and a kiln
// stays away from the houses, as the charter of Urso wanted of the large ones (76). Many a keeper is a freedman or a slave
// with somebody else's money (Digest 14.3). Who opens what, and every figure, is a game value.
import { roll } from '../kernel.js';
import { openingDay } from '../towns.js';
import { tally } from '../number-words.js';
import { builtTiles, functioning, touchBuilt } from '../built.js';
import { getBuildings } from '../content.js';
import { consumeCommodity, publicStock } from '../logistics.js';
import { TRADERS, buysFrom, isShop, profit } from '../private-trade.js';
import { serviceSites } from '../settlement.js';
import { changeGroupWealth } from '../society.js';
import { CROPS, RADIUS, serviceGroup } from '../settlement-catalog.js';
import { connectedRoads, hasRoadAccess } from '../transport-graph.js';
import { HOUSE, YEAR, personOf, purse, recordOf, rights, inTown, yearNow, you } from './state.js';
import { changeTie, strangerName } from './people.js';
import { openContracts } from './contracts.js';

/** What townspeople open, in the order in which they think of it. `least`: houses that must go without before anybody tries; `out`: away from the houses. */
export const SHOPS = Object.freeze({
  tavern: { a: 'a tavern', least: 4 }, bakery: { a: 'a mill-bakery', least: 6 }, claypit: { a: 'a clay pit', out: true }, pottery: { a: 'a potter’s kiln', out: true },
  ludus: { a: 'a schoolroom', least: 3 }, winepress: { a: 'a wine press' }, oilpress: { a: 'an olive press' }, weaver: { a: 'a weaver’s and fuller’s shop' },
});
const TYPES = Object.keys(SHOPS);
let siteFree = null;
/** Whether a work could stand on a plot: the town's own check, lent by index.js. */
export function lendSites(check) { siteFree = check; }
/** Coins a month for a plot of the town's; months without profit before the shutters stay down; years in which a shop must earn what it cost. */
export const PLOT_RENT = 2; const PATIENCE = 14, PAYS_BACK = 4;
/** How far from the forum shops are looked for, and how far off a kiln must stand from it and from the next house. */
const SPAN = 13, OUTSIDE = 5, CLEAR = 2;
/** Material that stays in the town's yards when somebody else wants to buy some. */
const YARD = 60;
const away = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export const shopsOf = w => w.constitution.shops;
export const shopAt = (w, tile) => shopsOf(w).find(s => s.tile === tile) ?? null;
/** How many private shops a town of this size can feed. */
const most = w => 3 + Math.floor(w.population / 60);
/** Days that pass between one opening and the next: fewer in a large town. */
const pause = w => Math.max(30, 90 - Math.floor(w.population / 20));
/** What a shop costs to set up: wages for the builders, and timber, stone and tiles at the market price. */
export function setUp(w, type) {
  const d = getBuildings(w)[type], price = w.logistics.market.prices, goods = { ...d.materials }; goods.timber = (goods.timber ?? 0) + d.timber; goods.stone = (goods.stone ?? 0) + d.stone;
  return { wages: d.cost, goods, coins: d.cost + Object.entries(goods).reduce((n, [k, q]) => n + q * price[k], 0) };
}
/** Fruit or wool that the estates bring in during a year. */
function yearly(w, k) {
  if (k === 'wool') return Math.floor(w.herds.find(h => h.species === 'sheep').count / 2) * 4;
  return w.settlement.groves.filter(g => g.crop === k && g.bearsFrom <= w.day).reduce((n, g) => { const e = w.estates[g.estate]; return n + Math.floor(e.area * (g.mixed ? 10 : CROPS[k].yield) * e.soil / 100); }, 0);
}
/** Plots that somebody has been promised already. */
function promised(w) {
  const g = w.constitution, tiles = new Set(openContracts(w).map(x => x.tile));
  for (const x of [...g.decrees, ...g.motions]) if (x.terms?.place && !x.closed) tiles.add(x.terms.place.tile);
  return tiles;
}
/** The best plot of the town's for a trade, or null: on a street, and near those who would come, or away from those who would complain. */
function plotFor(w, type, homes, bare, ground) {
  const { least, out } = SHOPS[type], d = getBuildings(w)[type], reach = RADIUS[d.role] ?? 0, list = [];
  for (const t of ground.plots) {
    const far = away(t, ground.forum); if (far < (out ? OUTSIDE : 2) || out && homes.some(h => away(h, t) < CLEAR)) continue;
    if (d.adjacentTerrain && !ground.beside(t, d.adjacentTerrain)) continue;
    const houses = least ? bare.reduce((n, h) => n + (away(h, t) <= reach), 0) : 0; if (least && houses < least) continue;
    list.push({ tile: t.id, houses, far });
  }
  list.sort((a, b) => b.houses - a.houses || a.far - b.far || a.tile - b.tile);
  return list.slice(0, 12).find(x => !siteFree(w, { tile: x.tile, building: type })) ?? null;
}
/** The town's empty plots along its streets. */
function groundOf(w) {
  const { tiles, width, height } = w.map, forum = builtTiles(w).find(t => t.building.type === 'forum') ?? tiles[Math.floor(tiles.length / 2)], taken = promised(w), reached = connectedRoads(w.map), plots = [];
  for (let y = Math.max(0, forum.y - SPAN); y <= Math.min(height - 1, forum.y + SPAN); y++) for (let x = Math.max(0, forum.x - SPAN); x <= Math.min(width - 1, forum.x + SPAN); x++) {
    const t = tiles[y * width + x]; if (t.owner === 'public' && !t.building && !t.road && t.terrain === 'grass' && t.estateId === undefined && !taken.has(t.id) && hasRoadAccess(w.map, t.id, reached)) plots.push(t);
  }
  const beside = (t, terrain) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const x = t.x + dx, y = t.y + dy; return x >= 0 && y >= 0 && x < width && y < height && tiles[y * width + x].terrain === terrain; });
  return { forum, plots, beside };
}
/** The landed families and what they have, your own left aside: nobody sets up a shop with your money unless you say so. */
const LANDED = 3, houseWith = w => w.society.groups.filter(g => g.cohort === LANDED && g !== purse(w)).reduce((a, b) => b.wealth > a.wealth ? b : a, { wealth: 0 });
const means = (w, cohort) => cohort === LANDED ? houseWith(w).wealth : w.cohorts[cohort].wealth;
/** Whoever would put up the money: a trader for himself, or a landed family behind its freedman or its slave. */
function backer(w, coins, tile) {
  const own = means(w, TRADERS) >= coins * 2, landed = means(w, LANDED) >= coins * 4;
  return !own && !landed ? null : own && (!landed || roll(w, 'shop-backer', w.day + tile, 5) < 3) ? { cohort: TRADERS, stands: 'own' } : { cohort: LANDED, stands: roll(w, 'shop-keeper', w.day + tile, 3) ? 'freed' : 'slave' };
}
/**
 * Every trade that townspeople might take up, and how it stands today: `ready` with a plot and a price, or what is in the
 * way: `year` (nobody knows the trade yet), `served` (nobody goes without), `goods` (nothing to work with), `profit`,
 * `clay`, `plot`, `money` or `full`.
 Asked about a few trades it looks at those only.
 */
export function openings(w, types = TYPES) {
  const defs = getBuildings(w), s = serviceSites(w), standing = builtTiles(w), count = type => standing.reduce((n, t) => n + (t.building.type === type), 0), ground = groundOf(w), homes = s.houses, full = shopsOf(w).length >= most(w);
  // A roof wants tiles and a press wants jars: that is what a potter looks for.
  const roofs = homes.filter(h => h.building.level >= 2 && h.building.level < 4).length, presses = count('winepress') + count('oilpress') + (yearly(w, 'grapes') || yearly(w, 'olives') ? 1 : 0), burns = roofs >= 4 || presses > 0;
  return types.map(type => {
    const d = defs[type], { least } = SHOPS[type], { coins } = setUp(w, type), at = { type, coins, houses: 0, month: 0, tile: null, state: 'ready' }, not = state => ({ ...at, state });
    if (yearNow(w) > (d.fromYearBCE ?? Infinity)) return not('year');
    let bare = [];
    if (least) {
      const group = type === 'bakery' ? ['bakery'] : serviceGroup(d.role), there = standing.filter(t => group.includes(defs[t.building.type]?.role));
      bare = homes.filter(h => buysFrom(d.role, h) && !there.some(t => away(t, h) <= RADIUS[defs[t.building.type].role])); at.houses = bare.length;
      if (bare.length < least) return not('served');
    } else if (type === 'claypit' || type === 'pottery') {
      if (count(type) > Math.floor(w.population / 900)) return not('served'); if (!burns) return not('goods');
      if (type === 'pottery' && !standing.some(t => t.building.type === 'claypit' && functioning(t))) return not('clay');
      at.month = profit(w, d.production);
    } else {
      const [[raw, batch]] = Object.entries(d.production.inputs), year = yearly(w, raw), months = Math.min(12, Math.floor(year / batch) - 12 * count(type));
      if (count(type) && months <= 0) return not('served'); if (months < 1) return not('goods');
      at.month = Math.floor(profit(w, d.production) * months / 12); if (at.month * 12 * PAYS_BACK < coins) return not('profit');
    }
    const plot = plotFor(w, type, homes, bare, ground); if (!plot) return not('plot');
    Object.assign(at, { tile: plot.tile, houses: least ? plot.houses : 0 });
    return full ? not('full') : backer(w, coins, plot.tile) ? at : not('money');
  });
}
/** A name that is not over another door already, as far as the names of the place go round. */
function freshName(w, key, stands) {
  const taken = new Set([...shopsOf(w), ...w.people].map(x => x.name)); let name = '';
  for (let i = 0; i < 12 && (!name || taken.has(name)); i++) name = strangerName(w, `${key}-${i}`, stands);
  return name;
}
/** Somebody to stand behind the counter: a person people know, if one of them lives from trade, or a name over a door. */
function keeperFor(w, stands, tile) {
  const busy = new Set(shopsOf(w).map(s => s.person)), known = w.people.filter(p => p.household !== HOUSE && p.where === 'town' && !p.roles.length && !busy.has(p.id) && (stands === 'freed' ? p.condition === 'freed' : stands === 'own' && ['traders', 'labourers', 'freed'].includes(p.interest)));
  const p = known.length ? known[roll(w, 'shop-known', w.day + tile, known.length)] : null;
  return p ? { person: p.id, name: p.name } : { person: null, name: freshName(w, `shop-${w.day}-${tile}`, stands) };
}
/** The plot is marked out, the money is spent, and the builders begin. */
export function openShop(w, { type, tile, stands, person = null, name, rent }, pay, ctx) {
  const { wages, goods } = setUp(w, type), l = w.logistics, price = l.market.prices; pay();
  w.cohorts[0].wealth += wages;
  for (const [k, q] of Object.entries(goods)) {
    if (!q) continue; const here = publicStock(w, k) >= q + YARD, coins = q * price[k];
    if (here) { if (Object.hasOwn(w.inventory, k)) w.inventory[k] -= q; else w[k] -= q; w.treasury += coins; w.stats.privateMaterialSales += coins; } else { l.ledger[k].boundaryIn += q; l.market.cash += coins; l.market.received += coins; }
    consumeCommodity(w, k, q);
  }
  ctx.raise(w, tile, type);
  shopsOf(w).push({ tile, type, person, name, stands, since: w.day, rent, net: 0, houses: 0, lean: 0, lacks: '' });
}
const paidFrom = (w, cohort, coins) => () => { if (cohort === LANDED) changeGroupWealth(w, houseWith(w).id, -coins); else w.cohorts[cohort].wealth -= coins; };
const WHY = Object.freeze({
  tavern: x => `${tally(x.houses, 'houses')} had nowhere near to buy hot food or a cup of wine.`, bakery: x => `${tally(x.houses, 'houses')} still ground and baked for themselves.`, ludus: x => `${tally(x.houses, 'houses')} can pay somebody to teach their children letters.`,
  claypit: () => 'There is good clay on the bank, and nobody burns it yet.', pottery: () => 'Roofs want tiles and wine wants jars. The kiln stands away from the houses, because of the fire.', winepress: () => 'The grapes of the farms went to waste, or were pressed at home.', oilpress: () => 'The olives of the farms went to waste, or were pressed at home.', weaver: () => 'The wool of the farms left the town unspun.',
});
const STANDS = Object.freeze({ own: 'The money is the keeper’s own.', freed: 'The keeper is a freedman, and the money is his old master’s.', slave: 'The keeper is a slave, and answers to a landed house for every coin.' });
export const standsWords = s => STANDS[s.stands];
const rentWords = rent => rent ? `The plot is the town’s, for ${tally(rent, 'coins')} a month.` : 'The town asks no rent for the plot.';
/** Whether the plots of the town are yours to let: by your office, and with you there to be asked. */
const yours = w => { const r = rights(w, you(w), 'lease'); return (r.carry || r.decides) && inTown(w, you(w)); };
/** What an ordinary plot brings the town. Where somebody outside pays for everything, nobody asks for rent. */
export const rentFor = (w, asked = PLOT_RENT) => ['command-post'].includes(recordOf(w).status) ? 0 : asked;
/** A trade that was thought ready: looked at again on the day when somebody says yes to it. */
export function letPlot(w, wish, rent, ctx, place = null) {
  const x = openings(w, [wish.type])[0]; if (x.state !== 'ready') return null;
  const at = place ?? x, man = wish.person ? personOf(w, wish.person) : null, b = backer(w, x.coins, x.tile); if (!b) return null; const cohort = wish.stands === 'own' ? TRADERS : LANDED, from = means(w, cohort) >= x.coins ? cohort : b.cohort;
  openShop(w, { type: x.type, tile: at.tile, stands: wish.stands, person: man?.id ?? null, name: man?.name ?? wish.name, rent }, paidFrom(w, from, x.coins), ctx); w.constitution.tried.shop = w.day;
  ctx.report('economy', `${man?.name ?? wish.name} opens ${SHOPS[x.type].a}`, `${WHY[x.type](at)} ${STANDS[wish.stands]} ${rentWords(rent)}`, 'significant'); return x;
}
/** The shops of the month: those that brought nothing are shut, and somebody may open another. */
export function shopsMonth(w, ctx) {
  const g = w.constitution;
  for (const s of [...g.shops]) {
    const t = w.map.tiles[s.tile];
    if (!isShop(t) || t.building.type !== s.type) { if (t.owner === 'private' && !t.building) t.owner = 'public'; g.shops = g.shops.filter(x => x !== s); continue; }
    if (s.person && !personOf(w, s.person)) { s.person = null; s.name = freshName(w, `heir-${s.tile}-${w.day}`, s.stands); }
    if (t.building.progress < 100) continue;
    s.lean = s.net > 0 ? 0 : s.lean + 1; if (s.lean < PATIENCE) continue;
    ctx.report('economy', `${s.name} shuts ${SHOPS[s.type].a}`, `${LACKS[s.lacks] ?? LACKS.buyers} It has brought nothing for more than a year, and the plot is the town’s again.`, 'significant');
    t.building = null; t.owner = 'public'; touchBuilt(w); g.shops = g.shops.filter(x => x !== s); g.tried[`shop-${s.type}`] = w.day;
  }
  if (w.day < (g.tried.shop ?? openingDay(w)) + pause(w)) return;
  const ready = openings(w).filter(x => x.state === 'ready' && w.day >= (g.tried[`shop-${x.type}`] ?? -YEAR) + YEAR), x = ready[0]; if (!x) return;
  const { stands } = backer(w, x.coins, x.tile), wish = { type: x.type, stands, ...keeperFor(w, stands, x.tile) };
  if (yours(w) && w.day >= (g.tried['shop-asked'] ?? -YEAR) + ASKED_EVERY && !w.desk.cases.some(c => c.kind === 'plot-wanted' && c.state !== 'settled')) { g.tried['shop-asked'] = w.day; ctx.open('plot-wanted', { man: wish.person ?? '', name: wish.name, type: wish.type, stands, houses: x.houses }); return; }
  letPlot(w, wish, rentFor(w), ctx);
}
/** Your clerk lets most plots without you. Now and then somebody comes to you himself. */
const ASKED_EVERY = 150;
/** What keeps a shop idle this month. */
export const LACKS = Object.freeze({ buyers: 'Hardly anybody buys.', wine: 'There is no wine to pour.', hands: 'Nobody is free to work in it.', money: 'There is no money for materials.', clay: 'There is no clay to burn.', grapes: 'There are no grapes to press.', olives: 'There are no olives to press.', wool: 'There is no wool to spin.', amphorae: 'There are no jars to fill.' });
/** Why nobody takes up a trade that the town could use. */
export const OBSTACLE = Object.freeze({ ready: 'Somebody may open one in any month.', profit: 'It would not earn back what it costs.', clay: 'Nobody digs clay here yet.', plot: 'No empty plot of the town’s on a street would do for it.', money: 'Nobody has the money for it.', full: 'The town is too small to feed another shop.', goods: 'Hardly anything of the kind grows on these farms.' });
/** Trades that a family may put one of its people into today, each with its plot, its price and whom it would serve. */
export const chances = (w, types) => openings(w, types).filter(x => x.state === 'ready' || x.state === 'money');
export const chance = (w, type) => Object.hasOwn(SHOPS, type) ? chances(w, [type])[0] ?? null : null;
/** A plot further out, for those whom the town would rather smell from a distance: fewer houses, and nobody next door. */
export function further(w, type) {
  const ground = groundOf(w), homes = serviceSites(w).houses, d = getBuildings(w)[type], reach = RADIUS[d.role] ?? 0, near = openings(w, [type])[0]; if (near.tile === null) return null;
  const from = away(w.map.tiles[near.tile], ground.forum), list = ground.plots.filter(t => away(t, ground.forum) >= from + 2 && !homes.some(h => away(h, t) < CLEAR) && (!d.adjacentTerrain || ground.beside(t, d.adjacentTerrain))).map(t => ({ tile: t.id, far: away(t, ground.forum), houses: homes.reduce((n, h) => n + (away(h, t) <= reach), 0) })).sort((a, b) => b.houses - a.houses || a.far - b.far || a.tile - b.tile);
  return list.slice(0, 12).find(x => !siteFree(w, { tile: x.tile, building: type })) ?? null;
}
/** Somebody is refused: that trade is not asked for again within the year. */
export function refuse(w, type, person) { w.constitution.tried[`shop-${type}`] = w.day; if (person) changeTie(personOf(w, person), HOUSE, -8); }
/** Private workshops of a campaign that is older than their register: each gets its line in it. */
export const adoptShops = w => builtTiles(w).filter(t => isShop(t) && Object.hasOwn(SHOPS, t.building.type)).map(t => ({ tile: t.id, type: t.building.type, person: null, name: strangerName(w, `shop-${t.id}`, 'own'), stands: 'own', since: 0, rent: 0, net: 0, houses: 0, lean: 0, lacks: '' }));
export function validateShops(w, must, record, int) {
  const { shops } = w.constitution, tiles = new Set(); must(Array.isArray(shops) && shops.length <= 1000, 'shops');
  for (const s of shops) {
    record(s, 'tile type person name stands since rent net houses lean lacks');
    must(int(s.tile, 0, w.map.tiles.length - 1) && !tiles.has(s.tile) && Object.hasOwn(SHOPS, s.type) && Object.hasOwn(STANDS, s.stands) && typeof s.name === 'string' && s.name.length <= 60 && int(s.since, 0, w.day) && int(s.rent, 0, 20) && int(s.net, -1000, 1e5) && int(s.houses, 0, 1e4) && int(s.lean, 0, PATIENCE) && (s.lacks === '' || Object.hasOwn(LACKS, s.lacks)), 'shop'); tiles.add(s.tile);
  }
  for (const t of builtTiles(w)) must(!isShop(t) || !Object.hasOwn(SHOPS, t.building.type) || tiles.has(t.id), 'a private shop that nobody keeps');
}
