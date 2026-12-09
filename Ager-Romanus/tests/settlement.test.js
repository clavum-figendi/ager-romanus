import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { commodityBalance, logisticsGraph } from '../src/logistics.js';
import { housingCapacity, houseOutlook, serviceSites } from '../src/settlement.js';
import { HOUSE_LEVELS } from '../src/settlement-catalog.js';
import { provincialContent } from '../src/provincial-scenario.js';

const content = expandedContent(frontierContent(bundledContent()));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', evidenceProfile: 'mediterranean-v1', settlementRevision: 'settlement-v1' };
const town = (scenario = 'colony', seed = 31) => sim.createWorld(seed, { scenario, content, ...RULES });
const sites = (w, building) => w.map.tiles.filter(t => sim.validateCommand(w, { type: 'build', building, tile: t.id }).ok);
const houses = w => w.map.tiles.filter(t => t.building?.type === 'housing' && t.building.progress === 100);
const nearest = (w, building, to) => sites(w, building).sort((a, b) => Math.max(Math.abs(a.x - to.x), Math.abs(a.y - to.y)) - Math.max(Math.abs(b.x - to.x), Math.abs(b.y - to.y)) || a.id - b.id)[0];

test('Towns & trades is opt-in and needs Living rules with Contracts v1', () => {
  assert.throws(() => sim.createWorld(1, { content, settlementRevision: 'settlement-v1' }), /Living rules and Contracts v1/);
  assert.throws(() => sim.createWorld(1, { content, ...RULES, settlementRevision: 'settlement-v9' }), /Unknown settlement revision/);
  const plain = sim.createWorld(31, { scenario: 'colony', content, rules: 'living', contractRevision: 'contracts-v1', evidenceProfile: 'mediterranean-v1' });
  assert.equal(Object.hasOwn(plain, 'settlement'), false);
  assert.equal(Object.hasOwn(plain.content.buildings, 'winepress'), false, 'released catalogues are untouched');
  const w = town();
  for (const id of ['claypit', 'pottery', 'winepress', 'oilpress', 'weaver', 'saltworks', 'cistern', 'bakery', 'tavern', 'baths', 'theatre', 'warehouse', 'monument']) assert.ok(w.content.buildings[id], id);
  assert.equal(w.settlement.groves.length, 3);
  assert.ok(w.settlement.groves.every(g => g.mixed && w.logistics.crops[g.estate].crop === 'grain'), 'mixed plantings keep their grain');
  const cosa = town('cosa-218'), open = new Set(logisticsGraph(cosa).edges.filter(e => e.open && /^estate\d+:haul$/.test(e.id)).map(e => Number(e.id.slice(6, -5))));
  assert.ok(cosa.settlement.groves.every(g => open.has(g.estate)), 'planted estates get a cart track where public ground allows');
  assert.equal(sim.validateWorld(w), true);
});

test('era and coastal rules gate the new works', () => {
  const w = town();
  const baths = sim.validateCommand(w, { type: 'build', building: 'baths', tile: sites(w, 'well')[0].id });
  assert.equal(baths.code, 'ERA'); assert.match(baths.message, /150 BCE.*240 BCE/);
  assert.equal(sim.validateCommand(w, { type: 'build', building: 'bakery', tile: sites(w, 'well')[0].id }).code, 'ERA');
  const inland = town('fregellae-209'), salt = inland.map.tiles.map(t => sim.validateCommand(inland, { type: 'build', building: 'saltworks', tile: t.id })).find(r => r.code === 'TERRAIN' && /sea/.test(r.message));
  assert.ok(salt, 'inland towns cannot make salt');
  const sicily = town('sicily-agyrium');
  sicily.treasury = 5000; sicily.timber = 400; sicily.stone = 400; sicily.inventory.tiles = 60;
  assert.ok(sites(sicily, 'baths').length > 0, 'baths are available in 73 BCE');
  assert.ok(sites(town('cosa-218'), 'saltworks').length > 0, 'Cosa lies on the sea');
});

test('houses climb comfort steps as services and goods arrive, and fall back without them', () => {
  const w = town();
  const home = houses(w).sort((a, b) => a.id - b.id)[0];
  assert.equal(houseOutlook(w, home).lacking !== null, true);
  w.treasury = 20000; w.timber = 2000; w.stone = 2000;
  w.logistics.ledger.timber.boundaryIn += 1760; w.logistics.ledger.stone.boundaryIn += 1800;
  for (const b of ['cistern', 'market']) { const t = nearest(w, b, home); assert.ok(sim.command(w, { type: 'build', building: b, tile: t.id }).ok, b); }
  sim.advance(w, 120);
  assert.equal(home.building.level >= 2 || houseOutlook(w, home).level >= 2, true);
  assert.equal(w.housing, housingCapacity(w));
  assert.equal(w.housing, houses(w).reduce((n, t) => n + HOUSE_LEVELS[t.building.level].capacity, 0));
  const reached = houses(w).filter(t => t.building.level >= 2);
  assert.ok(reached.length > 0, 'some houses became comfortable');
  // Wreck every water source: comfortable houses lose a step next month.
  for (const t of w.map.tiles) if (t.building && ['well', 'cistern'].includes(w.content.buildings[t.building.type].role)) t.building.condition = 0;
  sim.advance(w, 31);
  assert.ok(reached.every(t => t.building.level === 1), 'houses fall back without water');
  assert.equal(sim.validateWorld(w), true);
});

test('vintage travels to town, is pressed into wine and sold, with every unit accounted for', () => {
  const w = town('cosa-218', 11);
  w.treasury = 20000; w.timber += 600; w.stone += 600; w.logistics.ledger.timber.boundaryIn += 600; w.logistics.ledger.stone.boundaryIn += 600;
  for (const b of ['claypit', 'pottery', 'winepress', 'oilpress', 'tavern']) { const t = sites(w, b)[0]; assert.ok(t, b); assert.ok(sim.command(w, { type: 'build', building: b, tile: t.id }).ok, b); }
  for (let y = 0; y < 3; y++) sim.advance(w, 360);
  const s = w.settlement;
  assert.ok(s.bought.grapes > 0 && s.bought.olives > 0, 'the town bought fruit');
  assert.ok(w.stats.commodityProduced.wine > 0 && w.stats.commodityProduced.amphorae > 0, 'kiln and press worked');
  assert.ok(s.revenue > 0);
  for (const [k, b] of Object.entries(commodityBalance(w))) assert.equal(b.error, 0, k);
  assert.equal(sim.validateWorld(w), true);
  const text = sim.saveWorld(w);
  assert.equal(sim.saveWorld(sim.loadWorld(text)), text);
});

test('export policy is a journaled command that replays exactly', () => {
  const w = town('cosa-218', 5);
  assert.equal(sim.command(w, { type: 'settlement.exports', enabled: 'no' }).code, 'MALFORMED');
  assert.deepEqual(sim.command(w, { type: 'settlement.exports', enabled: false }), { ok: true });
  assert.equal(w.settlement.exports, false);
  sim.advance(w, 200);
  assert.ok(sim.command(w, { type: 'settlement.exports', enabled: true }).ok);
  sim.advance(w, 400);
  const replay = sim.playReplay(sim.exportReplay(w));
  assert.equal(sim.stateHash(replay), sim.stateHash(w));
  const plain = sim.createWorld(5, { scenario: 'cosa-218', content, rules: 'living', contractRevision: 'contracts-v1' });
  assert.equal(sim.command(plain, { type: 'settlement.exports', enabled: true }).code, 'MALFORMED', 'unknown outside the ruleset');
});

test('a newly planted vineyard bears only after it is established', () => {
  const w = town('colony', 8);
  const family = w.society.actors.find(a => a.id === w.society.player).group;
  const estate = w.society.tenures.find(t => t.owner === family).estate;
  let r;
  for (let d = 0; d < 360 && !(r = sim.command(w, { type: 'logistics.crop', estate, crop: 'grapes' })).ok; d += 5) sim.advance(w, 5);
  assert.ok(r.ok, r.message);
  const grove = w.settlement.groves.find(g => g.estate === estate);
  assert.equal(grove.mixed, false); assert.equal(grove.bearsFrom, w.day + 720);
  const owner = w.estates[estate].owner, before = w.logistics.privateInventory[owner].grapes;
  sim.advance(w, 400);
  assert.equal(w.logistics.crops[estate].lastHarvest < grove.bearsFrom, true, 'no vintage before establishment');
  assert.ok(w.logistics.privateInventory[owner].grapes >= before - w.settlement.bought.grapes);
  sim.advance(w, 720);
  assert.ok(w.logistics.crops[estate].lastHarvest >= grove.bearsFrom, 'the established vineyard is harvested');
  assert.equal(sim.validateWorld(w), true);
});

test('the Sicilian coverage inventory accounts for every new work and crop', () => {
  const catalogue = expandedContent(provincialContent(frontierContent(bundledContent()), { revision: 'coverage-v1' }));
  const w = sim.createWorld(3, { scenario: 'sicily-agyrium', content: catalogue, ...RULES, populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1' });
  const coverage = w.content.scenarioContracts['sicily-agyrium'].coverage.find(r => r.id === 'settlement-works');
  assert.ok(coverage.targets.some(t => t.table === 'crops' && t.id === 'grapes'));
  sim.advance(w, 60); assert.equal(sim.validateWorld(w), true);
});

test('service sites and outlook are pure reads', () => {
  const w = town(), hash = sim.stateHash(w);
  const s = serviceSites(w);
  for (const t of s.houses) houseOutlook(w, t, s);
  assert.equal(sim.stateHash(w), hash);
});
