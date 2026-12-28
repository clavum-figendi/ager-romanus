// What the artisans and traders of a governed town do with their own money. They keep goods apart from the town's store,
// send carts for what sells, work it up in shops of their own, and serve the houses round them. Which shops there are, whose
// they are and why they were opened or shut stands in polity/shops.js. Quantities and prices are game values.
import { builtTiles, functioning } from './built.js';
import { getBuildings } from './content.js';
import { changePublic, consumeCommodity, produceCommodity, publicStock } from './logistics.js';
import { HOUSE_GOODS, RADIUS } from './settlement-catalog.js';

/** The part of the town that lives by trade: freed people and artisans. */
export const TRADERS = 2;
/** Merchants buy at two thirds of what the counter asks. */
export const wholesale = (w, k, q) => Math.floor(q * w.logistics.market.prices[k] * 2 / 3);
/** Goods that a shopkeeper still finds room for, and the timber that the town keeps for its own works. */
const ROOM = 120, TOWN_TIMBER = 60;
/** What a shop costs its keeper each month in help, fuel and repairs, and what a house spends at its counter. */
const KEEP = 3, CUSTOM = 1;
/** Services that a private house or shop may give, and the kind of building in which it is given. */
const SERVED = Object.freeze({ tavern: 'tavern', bakery: 'bakery', monument: 'ludus' });

const own = w => w.logistics.privateInventory[TRADERS];
/** Goods in the traders' own hands. Where no constitution stands, the older rules know only the town's store. */
export const traded = (w, k) => w.constitution ? own(w)[k] : 0;
/** Everything that somebody in town would sell today. */
export const onSale = (w, k) => publicStock(w, k) + traded(w, k);
export const isShop = t => !!t?.building?.private && t.building.type !== 'housing';

/** Whose money and whose store a cargo is bought with. */
export const TOWN = Object.freeze({ cargo: 'trade', coins: w => w.treasury, pay(w, n) { w.treasury -= n; w.settlement.spent += n; }, stock: (w, k) => publicStock(w, k), put(w, k, n) { changePublic(w, k, n); } });
export const TRADE = Object.freeze({ cargo: 'shops', coins: w => Math.floor(w.cohorts[TRADERS].wealth / 2), pay(w, n) { w.cohorts[TRADERS].wealth -= n; }, stock: (w, k) => traded(w, k), put(w, k, n) { own(w)[k] += n; } });

/** What the traders would like to have in hand for the next two months: for counters, for houses that ask for more, and for their own workshops. */
export function wanted(w, s, waiting) {
  const want = new Map(), add = (k, q) => q && want.set(k, (want.get(k) ?? 0) + q), defs = getBuildings(w);
  // Nobody carts a thing to town before there are houses that would buy it. Salt is wanted first, and by everybody.
  const comfort = s.tavern.length || s.baths.length;
  for (const t of s.houses) if (t.building.level >= 2) for (const [k, q] of Object.entries(HOUSE_GOODS[Math.min(4, t.building.level + 1)])) if (comfort || k === 'salt') add(k, q * 2);
  if (comfort) add('tiles', Math.min(24, waiting * 4));
  add('wine', s.tavern.length * 4);
  for (const t of s.workshops) for (const [k, q] of Object.entries(defs[t.building.type].production.inputs)) if (k !== 'timber') add(k, q);
  return want;
}

/** A month's work in the private workshops, with whatever hands the public works have left over. Returns the hands that remain. */
export function workshopsMonth(w, labor) {
  const l = w.logistics, stock = own(w), defs = getBuildings(w), books = new Map(w.constitution.shops.map(s => [s.tile, s]));
  for (const t of builtTiles(w)) {
    const d = defs[t.building.type], p = d?.production, book = books.get(t.id); if (!book || !p || !functioning(t)) continue;
    const { inputs, outputs } = p, price = l.market.prices, spare = k => Math.max(0, publicStock(w, k) - (k === 'timber' ? TOWN_TIMBER : 0));
    const wants = Object.entries(inputs).map(([k, q]) => [k, Math.max(0, q - stock[k])]), missing = wants.find(([k, q]) => k !== 'timber' && spare(k) < q);
    const bill = wants.reduce((n, [k, q]) => n + q * price[k], 0);
    book.lacks = Object.keys(outputs).every(k => stock[k] >= ROOM) ? 'buyers' : missing ? missing[0] : labor < p.labor ? 'hands' : TRADE.coins(w) < bill ? 'money' : '';
    if (book.lacks) { book.net = -1; continue; }
    labor -= p.labor;
    for (const [k, q] of wants) if (q) {
      // Fuel that the town cannot spare is cut in somebody's wood and brought in by the load.
      const here = Math.min(q, spare(k)), brought = q - here;
      if (here) { changePublic(w, k, -here); w.treasury += here * price[k]; }
      if (brought) { l.ledger[k].boundaryIn += brought; l.market.cash += brought * price[k]; l.market.received += brought * price[k]; }
      TRADE.pay(w, q * price[k]); stock[k] += q;
    }
    for (const [k, q] of Object.entries(inputs)) { stock[k] -= q; consumeCommodity(w, k, q); }
    for (const [k, q] of Object.entries(outputs)) { stock[k] += q; produceCommodity(w, k, q); w.stats.commodityProduced[k] = (w.stats.commodityProduced[k] ?? 0) + q; }
    book.net = profit(w, p);
  }
  return labor;
}
/** What one month of work is worth to the man who owns the workshop, before he has sold it. */
export const profit = (w, { inputs, outputs }) => {
  const price = w.logistics.market.prices, sum = (goods, part) => Object.entries(goods).reduce((n, [k, q]) => n + Math.floor(q * price[k] * part / 12), 0);
  return sum(outputs, 9) - sum(inputs, 10) - KEEP;
};

const away = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
/** The shop of each kind to which a house sends: the nearest within reach. A schoolmaster lives from houses that are more than comfortable. */
export const SERVICES = Object.keys(SERVED);
export const buysFrom = (role, house) => role !== 'monument' || house.building.level >= 3;
/** Money over the counter: a coin a month from every house to the nearest tavern, baker or schoolmaster who works for himself. */
export function countersMonth(w, s) {
  const books = new Map(w.constitution.shops.map(x => [x.tile, x])), defs = getBuildings(w);
  for (const role of SERVICES) {
    const open = s[role].filter(t => books.has(t.id)), custom = new Map(open.map(t => [t, 0])); if (!open.length) continue;
    for (const h of s.houses) {
      if (!buysFrom(role, h)) continue; let best = null, far = RADIUS[role] + 1;
      for (const t of open) { const d = away(t, h); if (d < far) { far = d; best = t; } }
      if (best) custom.set(best, custom.get(best) + 1);
    }
    for (const [t, houses] of custom) {
      const book = books.get(t.id); let due = houses * CUSTOM;
      for (const c of [0, 1, 3]) { const q = Math.min(due, Math.floor(w.cohorts[c].wealth / 4)); w.cohorts[c].wealth -= q; w.cohorts[TRADERS].wealth += q; due -= q; }
      book.houses = houses; book.lacks = ''; book.net = houses * CUSTOM - due + (role === 'tavern' ? 2 * w.logistics.market.prices.wine - wholesale(w, 'wine', 2) : 0) - KEEP;
    }
  }
  // A tavern whose jars are empty has sent its guests home.
  const poured = new Set(s.tavern);
  for (const t of builtTiles(w)) { const book = books.get(t.id); if (book && defs[t.building.type].role === 'tavern' && functioning(t) && !poured.has(t)) { book.lacks = 'wine'; book.net = -KEEP; } }
}
