import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KEPT, STAY, atMarket, borderMarket, hasMarket, marketWord, onTerms, soughtHere, toSpare, visitLine, visitsOf, waresOf } from '../src/border-trade.js';
import { getBuildings } from '../src/content.js';
import { happenings } from '../src/happenings.js';
import { changePublic, commodityBalance, publicStock } from '../src/logistics.js';
import { localDay } from '../src/local-weather.js';
import { traded } from '../src/private-trade.js';
import { createActivity } from '../src/scene-activity.js';
import { terrainHeights } from '../src/scene-model.js';
import { TOWNS, peoplesOf } from '../src/towns.js';
import { advance, loadWorld, saveWorld, stateHash, validateWorld } from '../src/sim.js';
import { scenarios, startCampaign } from '../tools/start-campaign.mjs';

const open = (id = 'copia-193') => startCampaign(id, { seed: 2 }), peoplesIn = w => w.settlement.realm.peoples, nameIn = (w, p) => peoplesOf(w.options)[p.id].name;
/** The next market day without a storm. */
const fairDay = w => { do w.day += 8 - w.day % 8; while (localDay(w).sky === 'storm'); return w; };
/** Every market day of a stretch of a year, each with whoever came. */
function markets(w, days) { const came = []; for (let i = 0; i < days; i++) { fairDay(w); borderMarket(w, () => {}); came.push(atMarket(w).filter(g => g.day === w.day)); } return came; }
const wealth = w => w.treasury + w.logistics.market.cash + w.society.groups.reduce((n, g) => n + g.wealth, 0);

test('every people of every opening and era has something to look for and something to bring, and an army has not', () => {
  const { prices } = open().logistics.market; let peoples = 0;
  for (const [scenario, town] of Object.entries(TOWNS)) for (let era = 0; era <= (town.eras?.length ?? 0); era++) for (const def of peoplesOf({ scenario, era })) {
    const ware = waresOf(def); peoples++; assert.equal(!!ware, !def.party, `${scenario}/${era}: ${def.name}`); if (!ware) continue;
    assert.equal(ware.wants.length, 3); assert.equal(ware.brings.length, 2); assert.match(ware.source, /\d.*\)\.?|\.$/);
    for (const k of [...ware.wants, ...ware.brings]) assert.ok(prices[k] > 0, `${def.name}: ${k}`); assert.ok(!ware.brings.some(k => ware.wants.includes(k)), def.name);
  }
  assert.ok(peoples > 80);
});
test('all three neighbours of Anxur can barter by land with distinct cargoes', () => {
  const w = open('tarracina-329');
  const cargo = new Map();
  for (const k of ['salt', 'tools', 'wine']) {
    changePublic(w, k, 300);
    w.logistics.ledger[k].initial = (w.logistics.ledger[k].initial ?? 0) + 300;
  }
  for (const visitors of markets(w, 45)) for (const g of visitors) {
    const def = peoplesOf(w.options)[g.people];
    assert.notEqual(def.from, 'sea');
    const { brings, wants } = waresOf(def);
    assert.ok(wants.includes(g.took.good));
    assert.ok(g.brought.every(x => brings.includes(x.good)));
    cargo.set(def.name, brings.join('/'));
  }
  assert.deepEqual([...cargo.keys()].sort(), ['Antiates', 'Privernates', 'men of Fundi']);
  assert.equal(new Set(cargo.values()).size, 3);
  for (const [k, b] of Object.entries(commodityBalance(w))) assert.equal(b.error, 0, k);
});

test('whoever is at least on friendly terms comes by himself on market days, with goods for goods, and the books agree', () => {
  const w = open(); w.inventory.salt += 400; w.logistics.ledger.salt.initial = (w.logistics.ledger.salt.initial ?? 0) + 400; const friends = peoplesIn(w).filter(p => onTerms(w, p)); assert.ok(friends.length >= 2 && hasMarket(w));
  const before = wealth(w), prices = w.logistics.market.prices; let visits = 0;
  for (const came of markets(w, 40)) { assert.ok(came.length <= 3); for (const g of came) { visits++; assert.ok(friends.some(p => p.id === g.people)); const { wants, brings } = waresOf(g.def); assert.ok(wants.includes(g.took.good) && g.brought.every(b => brings.includes(b.good))); const given = g.took.quantity * prices[g.took.good], got = g.brought.reduce((n, b) => n + b.quantity * prices[b.good], 0); assert.ok(got >= given * .9 && got <= given * 1.7, visitLine(g)); } }
  assert.ok(visits > 15 && visits < 90, String(visits)); for (const [k, b] of Object.entries(commodityBalance(w))) assert.equal(b.error, 0, k);
  assert.equal(wealth(w), before, 'no coin is made or lost'); for (const p of friends) if (waresOf(peoplesOf(w.options)[p.id]).wants.includes('salt')) assert.ok(visitsOf(w, p.id).visits > 0, nameIn(w, p));
});
test('nobody comes on other terms, without a market, with the exports shut, in a storm, or for nothing', () => {
  const silent = change => { const w = open(); w.inventory.salt += 400; change(w); return markets(w, 20).every(came => !came.length); };
  assert.ok(!silent(() => {}));
  for (const stance of ['hostile', 'truce']) assert.ok(silent(w => { for (const p of peoplesIn(w)) p.stance = stance; }), stance);
  assert.ok(silent(w => { for (const p of peoplesIn(w)) p.strength = 0; })); assert.ok(silent(w => { w.settlement.exports = false; }));
  assert.ok(silent(w => { for (const k of Object.keys(w.inventory)) w.inventory[k] = 0; for (const store of w.logistics.privateInventory) for (const k of Object.keys(store)) store[k] = 0; }));
  const w = open(); w.inventory.salt += 400; do w.day += 8; while (localDay(w).sky !== 'storm' && w.day < 4000); if (localDay(w).sky === 'storm') { borderMarket(w, () => {}); assert.equal(atMarket(w).length, 0); }
  // The market itself is asked in the simulation: a town without one has no visitors.
  let bare = open('equestris-45'); for (const t of bare.map.tiles) if (t.building?.type === 'market') t.building = null; bare = advance(loadWorld(saveWorld(bare)), 80); assert.equal(hasMarket(bare), false); assert.equal(bare.settlement.realm.guests, undefined);
});
test('the town keeps what it needs: its own reserve of every good and what its households will buy', () => {
  const w = open(); w.inventory.salt = KEPT; w.logistics.privateInventory[2].salt = 0; assert.equal(toSpare(w, 'salt'), 0); w.inventory.salt = KEPT + 30; const spare = toSpare(w, 'salt'); assert.ok(spare > 0 && spare <= 30);
  for (const came of markets(w, 60)) for (const g of came) assert.ok(publicStock(w, g.took.good) >= Math.min(KEPT, publicStock(w, g.took.good) + traded(w, g.took.good)) - traded(w, g.took.good));
  assert.ok(publicStock(w, 'salt') >= KEPT);
});
test('a people over the sea comes in the sailing season and to a landing', () => {
  const w = startCampaign('brundisium-244', { seed: 2 }), sea = peoplesIn(w).find(p => peoplesOf(w.options)[p.id].from === 'sea' && !peoplesOf(w.options)[p.id].party); assert.ok(sea); sea.stance = 'friendly'; w.inventory.wine += 900; const days = [];
  for (const came of markets(w, 90)) for (const g of came) if (g.people === sea.id) days.push(g.day % 360); assert.ok(days.length); assert.ok(days.every(d => d >= 9 && d <= 249));
});
test('the first visit of a people is reported once, its people stand in the market for two days, and the pages say why', () => {
  let w = open(); const seen = []; for (let d = 0; d < 120; d++) { w = advance(w, 1); const today = atMarket(w); if (!today.length) continue; const scene = happenings(w, getBuildings(w)).find(h => h.scene === 'hillfolk'); assert.ok(scene, `day ${w.day}`); assert.equal(scene.folk.length, today.length); assert.equal(scene.until, today[0].day + STAY); assert.match(scene.title, / at market$/); for (const g of today) seen.push(g.people); }
  const told = w.events.filter(e => / at market$/.test(e.title)); assert.deepEqual(told.map(e => e.title).sort(), [...new Set(seen)].map(id => `The ${peoplesOf(w.options)[id].name} at market`).sort());
  const p = peoplesIn(w).find(p => onTerms(w, p) && soughtHere(w, p)); assert.match(marketWord(w, p), /^They come to market by themselves/); p.stance = 'hostile'; assert.match(marketWord(w, p), /before there is peace/); p.stance = 'friendly'; w.settlement.exports = false; assert.match(marketWord(w, p), /no goods out/);
});
test('their loads, beasts and people stand in the market, up to three peoples side by side, whatever they brought', () => {
  const any = value => new Proxy({}, { get: () => value }), shape = new THREE.BoxGeometry(), skin = new THREE.MeshBasicMaterial(), things = new Set(), art = { house: true, materials: { edifice: skin }, thing: name => { things.add(name); return shape; } };
  for (const id of ['copia-193', 'equestris-45', 'carthage-122', 'aquileia-181']) {
    const w = open(id), defs = getBuildings(w), friends = peoplesIn(w).filter(p => waresOf(peoplesOf(w.options)[p.id])).slice(0, 3); w.day = 40; w.settlement.realm.guests = friends.map(p => { const { wants, brings } = waresOf(peoplesOf(w.options)[p.id]); return { people: p.id, first: 40, day: 40, visits: 1, took: { good: wants[0], quantity: 6 }, brought: brings.map(good => ({ good, quantity: 8 })) }; });
    const people = quality => { const a = createActivity(w, defs, terrainHeights(w.map, w.geography), any(shape), any(skin), quality, null, false, art, null), list = a.actors.filter(x => x.happening?.scene === 'hillfolk'); for (const x of list) { assert.ok(Number.isFinite(x.matrix.elements[12] + x.matrix.elements[14]), id); assert.notEqual(w.map.tiles[Math.floor(x.z) * w.map.width + Math.floor(x.x)].terrain, 'water', id); } assert.match(a.describe(list[0]).title, / at market$/); a.dispose(); return list.length; };
    const full = people('high'); assert.ok(full >= friends.length * 6, `${id}: ${full}`); assert.ok(people('low') <= full);
  }
  assert.ok(['sacks', 'packs', 'timber'].every(name => things.has(name)), [...things].join());
});
test('the record is kept in the save, is not asked of older saves, and is not taken from a forged one', () => {
  const w = advance(open(), 120), text = saveWorld(w); assert.ok(w.settlement.realm.guests.length); assert.equal(stateHash(loadWorld(text)), stateHash(w)); assert.equal(stateHash(advance(open(), 120)), stateHash(w));
  const old = structuredClone(w); delete old.settlement.realm.guests; validateWorld(old);
  for (const forge of [g => { g.visits = 0; }, g => { g.day = w.day + 1; }, g => { g.took.good = 'gold'; }, g => { g.brought = []; }, g => { g.people = 99; }, g => { g.extra = 1; }]) { const bad = structuredClone(w); forge(bad.settlement.realm.guests[0]); assert.throws(() => validateWorld(bad), /market guests/); }
});
test('a year in every opening leaves a sound world', () => {
  for (const id of scenarios) { const w = advance(startCampaign(id, { seed: 5 }), 200); validateWorld(w); for (const g of w.settlement?.realm?.guests ?? []) assert.ok(g.visits > 0 && nameIn(w, { id: g.people })); }
});
