// Shops that people of the town open for themselves: where, for whom, with whose money, what they work with, and how they end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { startCampaign } from '../tools/start-campaign.mjs';
import { openings as campaigns } from './helpers/openings.mjs';
import { advance, command, getBuildings, loadWorld, saveWorld, stateHash, validateWorld } from '../src/sim.js';
import { commodityBalance, publicStock } from '../src/logistics.js';
import { TRADERS, isShop, onSale, traded } from '../src/private-trade.js';
import { grows, houseOutlook, sell, serviceSites } from '../src/settlement.js';
import { SHOPS, chance, openings, setUp, shopAt, shopsOf } from '../src/polity/shops.js';
import { keepers, shopName, tradeName } from '../src/polity/estate.js';
import { purse, settleFor } from '../src/polity/index.js';
import { income } from '../src/polity/revenue.js';
import { reconcileSociety } from '../src/society.js';
import { hasRoadAccess } from '../src/transport-graph.js';
import { shopCard, shopsPanel } from '../src/shops-ui.js';
import { estatePanel } from '../src/estate-ui.js';

const until = (w, day) => { while (w.day < day) advance(w, Math.min(30, day - w.day)); return w; };
const away = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const levels = w => { const n = [0, 0, 0, 0, 0]; for (const t of serviceSites(w).houses) n[t.building.level]++; return n; };

test('in every opening people open shops within two years, on the town’s plots by a street, and houses grow beyond the second step', () => {
  let grown = 0;
  for (const w of campaigns()) {
    const treasury = w.treasury; until(w, 720); const { shops } = w.constitution, defs = getBuildings(w), forum = w.map.tiles.find(t => t.building?.type === 'forum'), homes = serviceSites(w).houses;
    assert.ok(shops.length >= 2, `${w.constitution.id}: ${shops.length} shops`); assert.ok(treasury && validateWorld(w) !== null);
    for (const s of shops) {
      const t = w.map.tiles[s.tile]; assert.ok(isShop(t) && t.owner === 'private' && t.building.type === s.type, `${s.type} stands on its plot`); assert.ok(hasRoadAccess(w.map, t.id), `${s.type} is on a street`);
      assert.ok(!(defs[s.type].fromYearBCE < w.startYearBCE - Math.floor(s.since / 360)), `${s.type} is known in that year`);
      if (SHOPS[s.type].out) { assert.ok(away(t, forum) >= 5, `${s.type} keeps off the forum`); assert.ok(homes.every(h => h.id === t.id || h.building.private || away(h, t) >= 2), `${s.type} keeps off the houses`); }
    }
    const n = levels(w); if (n[3] + n[4]) grown++; assert.ok(n[4] <= Math.ceil(homes.length / 4) + 1, 'one house in four at most is a fine one, and a house that has burnt down since is counted no more');
    assert.ok(Object.values(commodityBalance(w)).every(b => b.error === 0), 'the goods add up');
  }
  assert.ok(grown >= 18, `houses grew in ${grown} towns`);
});
test('the same seed gives the same shops, and a saved town goes on as it would have', () => {
  const a = until(startCampaign('cosa-218', { seed: 7 }), 400), b = until(startCampaign('cosa-218', { seed: 7 }), 400); assert.equal(stateHash(a), stateHash(b));
  const c = loadWorld(saveWorld(a)); assert.equal(stateHash(until(c, 500)), stateHash(until(b, 500)));
});
test('a campaign from before the shops takes them up when it is loaded', () => {
  const w = until(startCampaign('puteoli-194', { seed: 3 }), 60), file = JSON.parse(saveWorld(w)), g = file.state.constitution; assert.deepEqual(g.shops, []);
  delete g.shops; g.estate.shops.push({ person: w.people[0].id, trade: 'cloth', since: 10, worth: 100, due: 3 }); file.checksum = stateHash(file.state);
  const again = loadWorld(JSON.stringify(file)); assert.deepEqual(again.constitution.shops, []); assert.equal(again.constitution.estate.shops[0].tile, null, 'a shop of the older kind stays in the front room of a house');
  until(again, 400); assert.ok(again.constitution.shops.length); validateWorld(again);
});
test('a real save of 4.3.0 opens, and its people begin to open shops', () => {
  const w = loadWorld(gunzipSync(readFileSync(new URL('./fixtures/cosa-197-day-113-v4.3.0.rsave.gz', import.meta.url))).toString()), before = w.day; until(w, before + 360); validateWorld(w); assert.ok(w.constitution.shops.length >= 2);
});
test('at the counter everybody is paid for his own goods, the town first', () => {
  const w = startCampaign('colony', { seed: 240 }), l = w.logistics; for (const [k, q] of [['wine', 5]]) { l.privateInventory[TRADERS][k] += q; l.ledger[k].boundaryIn += q; w.inventory[k] += 3; l.ledger[k].boundaryIn += 3; }
  const chest = w.treasury, traders = w.cohorts[TRADERS].wealth, all = w.cohorts.reduce((n, c) => n + c.wealth, 0), price = l.market.prices.wine; assert.equal(onSale(w, 'wine'), 8);
  sell(w, 'wine', 4); assert.deepEqual([publicStock(w, 'wine'), traded(w, 'wine')], [0, 4]); assert.equal(w.treasury, chest + 3 * price);
  assert.equal(w.cohorts.reduce((n, c) => n + c.wealth, 0), all - 3 * price); assert.ok(w.cohorts[TRADERS].wealth <= traders + price); assert.ok(Object.values(commodityBalance(w)).every(b => b.error === 0));
});
test('a kiln waits for clay, a bakery for its time, and no olive is pressed on the Po', () => {
  const cosa = until(startCampaign('cosa-218', { seed: 240 }), 60), at = (w, type) => openings(w, [type])[0].state; assert.equal(at(cosa, 'bakery'), 'year'); assert.equal(at(cosa, 'pottery'), 'clay');
  assert.equal(tradeName(cosa, 'bakery'), 'a flour mill'); assert.equal(tradeName(startCampaign('corinth-44'), 'bakery'), 'a bakery');
  const north = startCampaign('placentia-218', { seed: 240 }); assert.equal(grows(north, 'olives'), false); assert.equal(at(north, 'oilpress'), 'goods'); assert.ok(north.settlement.groves.every(g => g.crop !== 'olives')); assert.ok(grows(north, 'grapes')); assert.equal(grows(startCampaign('lugdunum-43'), 'grapes'), false); assert.ok(grows(cosa, 'olives'));
});
test('a tavern without wine is found out, and a shop that brings nothing is shut and its plot goes back to the town', () => {
  const w = until(startCampaign('colony', { seed: 240 }), 200), s = w.constitution.shops.find(x => x.type === 'tavern'); assert.ok(s); assert.ok(shopCard(w, s.tile).includes('Kept by'));
  s.lean = 13; s.net = -3; s.lacks = 'wine'; w.cohorts[TRADERS].wealth = 0; w.logistics.privateInventory[TRADERS].wine > 0 && (w.logistics.ledger.wine.consumed += w.logistics.privateInventory[TRADERS].wine, w.logistics.privateInventory[TRADERS].wine = 0);
  for (const g of w.society.groups) if (g.cohort === TRADERS) { w.society.aggregate[TRADERS].wealth -= g.wealth; g.wealth = 0; }
  until(w, 240); assert.equal(shopAt(w, s.tile), null); assert.deepEqual([w.map.tiles[s.tile].owner, w.map.tiles[s.tile].building], ['public', null]); assert.ok(w.events.some(e => / shuts a tavern$/.test(e.title))); validateWorld(w);
});
test('the town has the rent of its plots, and somebody who holds the right is asked now and then', () => {
  const w = until(startCampaign('cosa-218', { seed: 240 }), 400), rent = w.constitution.shops.reduce((n, s) => n + s.rent, 0), line = income(w).find(x => x.id === 'plots'); assert.ok(rent > 0 && line.coins > 0 && line.coins <= rent * 2);
  const asked = w.desk.cases.filter(c => c.kind === 'plot-wanted'); assert.ok(asked.length); assert.ok(asked.every(c => c.state === 'settled')); assert.ok(shopsPanel(w).includes('Shops of the townspeople'));
});
test('whoever is refused stays away for a year, and whoever is sent further out goes there', () => {
  const asks = seed => { const w = startCampaign('cosa-218', { seed }); while (w.day < 400 && !w.desk.cases.some(c => c.kind === 'plot-wanted' && c.state !== 'settled')) advance(w, 1); return w; };
  const w = asks(240), c = w.desk.cases.find(x => x.kind === 'plot-wanted'); assert.ok(c); const answer = option => { const x = loadWorld(saveWorld(w)); x.desk.cases.find(y => y.id === c.id).owner = x.people.find(p => p.roles.includes('head')).id; const r = command(x, { type: 'polity.case', case: c.id, way: 'decide', option, person: '' }); assert.ok(r.ok, r.message); return x; };
  const no = answer('no'); assert.equal(no.constitution.shops.length, 0); until(no, w.day + 200); assert.ok(no.constitution.shops.every(s => s.type !== c.data.type));
  const out = answer('out'), near = answer('let'), forum = w.map.tiles.find(t => t.building?.type === 'forum'), far = x => away(w.map.tiles[x.constitution.shops[0].tile], forum); assert.ok(far(out) >= far(near) + 2); assert.equal(answer('free').constitution.shops[0].rent, 0);
});
test('one of your freed people keeps a real shop with your money, and a third of it is yours', () => {
  const w = until(startCampaign('corinth-44', { seed: 240 }), 300), man = keepers(w)[0], x = Object.keys(SHOPS).map(k => chance(w, k)).find(Boolean); assert.ok(man && x);
  assert.equal(command(w, { type: 'polity.estate', act: 'shop', what: 'plot:bakery-of-gold', person: man.id }).ok, false); reconcileSociety(w); const before = purse(w).wealth, rich = before >= x.coins; if (!rich) return;
  assert.ok(command(w, { type: 'polity.estate', act: 'shop', what: `plot:${x.type}`, person: man.id }).ok); assert.equal(purse(w).wealth, before - setUp(w, x.type).coins); const mine = w.constitution.estate.shops.at(-1); assert.equal(mine.tile, x.tile); assert.equal(shopAt(w, x.tile).person, man.id); assert.equal(shopName(w, mine), SHOPS[x.type].a);
  assert.ok(estatePanel(w).includes(SHOPS[x.type].a.replace(/^a /, 'a '))); until(w, 660); validateWorld(w); const s = w.constitution.estate.shops.find(y => y.tile === x.tile); if (s) assert.ok(s.due >= 0);
});
test('a landed house that sets up a shop pays for it alone, and yours pays nothing', () => {
  const w = until(startCampaign('cosa-218', { seed: 240 }), 90), c = w.desk.cases.find(c => c.kind === 'plot-wanted'); assert.ok(c && c.data.stands !== 'own'); reconcileSociety(w);
  const landed = () => w.society.groups.filter(g => g.cohort === 3), before = new Map(landed().map(g => [g.id, g.wealth])), { coins } = setUp(w, c.data.type); settleFor(w, c.id, 'let');
  assert.ok(shopsOf(w).some(s => s.name === c.data.name)); assert.deepEqual(landed().map(g => before.get(g.id) - g.wealth).filter(Boolean), [coins]); assert.equal(purse(w).wealth, before.get(purse(w).id));
});
test('a fine house needs a family of means, and the houses by the forum are rebuilt first', () => {
  const w = until(startCampaign('sinope-45', { seed: 240 }), 1080), s = serviceSites(w), fine = s.houses.filter(t => t.building.level === 4), forum = w.map.tiles.find(t => t.building?.type === 'forum'), mean = list => list.reduce((n, t) => n + away(t, forum), 0) / list.length;
  assert.ok(fine.length && mean(fine) < mean(s.houses)); const next = s.houses.find(t => t.building.level === 3 && houseOutlook(w, t, s).lacking?.startsWith('a family')); if (fine.length === Math.ceil(s.houses.length / 4)) assert.ok(next);
});
