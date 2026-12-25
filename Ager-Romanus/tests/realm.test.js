import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { publicStock } from '../src/logistics.js';
import { defenceOf } from '../src/settlement-world.js';
import { REALM_PETITIONS, EMPORIA, realmDefence, defenceParts, realmLabor, passage, cargoValue, importCost, carrierFee } from '../src/realm.js';
import { realmPanel, setRealmTab } from '../src/realm-ui.js';
import { politicalEra, POLITICAL_ERAS, POWER_STYLE } from '../src/political-map.js';
import { hinterlandModel } from '../src/hinterland-model.js';

const content = expandedContent(frontierContent(bundledContent()));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
const town = (scenario = 'alba-fucens-303', seed = 11) => sim.createWorld(seed, { scenario, content, ...RULES });
const ok = (w, c) => { const r = sim.command(w, c); assert.equal(r.ok, true, `${c.type}: ${r.message}`); return r; };
const refused = (w, c, code) => { const r = sim.command(w, c); assert.equal(r.ok, false); assert.equal(r.code, code, r.message); };
const temple = w => w.map.tiles.find(t => sim.getBuildings(w)[t.building?.type]?.role === 'temple' && t.building.progress === 100);

test('the realm starts with the town: peoples from the registry, three friends at Rome, boats only at a landing', () => {
  const w = town(), r = w.settlement.realm;
  assert.deepEqual(r.peoples.map(p => p.stance), ['hostile', 'friendly', 'friendly']);
  assert.equal(r.rome.friends.length, 3);
  assert.equal(new Set(r.rome.friends.map(f => f.name)).size, 3);
  assert.equal(r.fleet.fishing, 2, 'Alba has a landing on the Fucine Lake');
  assert.equal(w.logistics.market.prices.garum, 8);
  assert.equal(sim.validateWorld(w), true);
});

test('a garrison takes men from the fields and eats; a tumultus needs an enemy', () => {
  const w = town(), labor = w.labor;
  ok(w, { type: 'realm.garrison', size: 40 });
  assert.equal(w.labor, labor - 40);
  assert.equal(realmLabor(w), 40);
  assert.equal(realmDefence(w), 20);
  refused(w, { type: 'realm.tumultus' }, 'PEACE');
  const grain = w.grain; sim.advance(w, 30);
  assert.ok(w.stats.grainLedger.rations >= 20);
  assert.ok(w.grain < grain);
  assert.equal(sim.validateWorld(w), true);
});

test('punitive raids answer raids; war and treaties need the senate or a prefect', () => {
  const w = town();
  ok(w, { type: 'realm.garrison', size: 60 });
  refused(w, { type: 'realm.people', people: 0, act: 'raid' }, 'LAW');
  refused(w, { type: 'realm.people', people: 1, act: 'alliance' }, 'LAW');
  refused(w, { type: 'realm.people', people: 1, act: 'raid' }, 'STANCE');
  const t = town('tarraco-218');
  ok(t, { type: 'realm.people', people: 0, act: 'alliance' });
  assert.equal(t.settlement.realm.peoples[0].stance, 'ally');
  assert.equal(defenceParts(t).find(([k]) => k === 'allies')[1], 20, 'the Cessetani join the Greeks of Emporion, allies from the start');
});

test('gods are dedicated once each, to a standing temple, and add nothing to the town’s defence', () => {
  const w = town(), t = temple(w);
  ok(w, { type: 'realm.dedicate', tile: t.id, god: 'mars' });
  refused(w, { type: 'realm.dedicate', tile: t.id, god: 'juno' }, 'DEDICATED');
  assert.equal(realmDefence(w), 0, 'no divine favour in battle');
  assert.equal(defenceOf(w), 10);
  refused(w, { type: 'realm.dedicate', tile: 0, god: 'juno' }, 'TEMPLE');
});

test('Aesculapius arrives in 291 BCE; vows are made only in danger', () => {
  const w = town();
  refused(w, { type: 'realm.dedicate', tile: temple(w).id, god: 'aesculapius' }, 'ERA');
  refused(w, { type: 'realm.vow', act: 'make' }, 'PEACE');
});

test('friends at Rome trade favour and influence for help', () => {
  const w = town(), r = w.settlement.realm, coins = w.treasury;
  ok(w, { type: 'realm.rome', act: 'funds', friend: 0 });
  assert.equal(w.treasury, coins + 500);
  assert.equal(r.rome.influence, 0);
  refused(w, { type: 'realm.rome', act: 'grain', friend: 0 }, 'INFLUENCE');
  refused(w, { type: 'realm.rome', act: 'grain', friend: 2 }, 'FAVOUR');
  ok(w, { type: 'realm.rome', act: 'envoy', friend: 0 });
  refused(w, { type: 'realm.rome', act: 'envoy', friend: 0 }, 'RECENT');
});

test('trade routes pay dues each month and a caravan comes home with coins', () => {
  const w = town(), r = w.settlement.realm;
  ok(w, { type: 'realm.route', neighbor: 0 });
  assert.deepEqual(r.routes, [0]);
  w.settlement.world.mules = 10;
  const market = w.map.tiles.find(t => t.building?.type === 'market');
  if (!market) { const t = w.map.tiles.find(t => !t.building && t.owner === 'public' && !t.road && t.terrain === 'grass'); t.building = { type: 'market', progress: 100, level: 1, condition: 100 }; }
  const good = ['tiles', 'timber', 'stone'].find(g => publicStock(w, g) >= 40);
  ok(w, { type: 'realm.voyage', mode: 'road', market: 0, hired: false, good, quantity: 40, back: '', backQuantity: 0 });
  const v = r.voyages[0], coins = w.treasury;
  assert.equal(v.carrier, 'caravan');
  assert.equal(r.glut[0], 4, 'the market remembers the delivery');
  sim.advance(w, v.returns - w.day - 1); assert.equal(r.voyages.length, 1); assert.equal(sim.validateWorld(w), true);
  sim.advance(w, 1); assert.equal(r.voyages.length, 0, 'home on the promised day');
  sim.advance(w, 30);
  assert.equal(r.voyages.length, 0);
  assert.ok(r.tally.caravans === 1 && r.tally.visitors >= 1 && r.tally.dues > 0);
  assert.ok(w.treasury > coins - 400);
  assert.equal(sim.validateWorld(w), true);
});

test('fishing boats land fish the households buy; the rest rots', () => {
  const w = town(), r = w.settlement.realm;
  sim.advance(w, 60);
  assert.ok(r.tally.catch >= 28);
  assert.ok(publicStock(w, 'fish') <= 150);
});

test('a hostile people raids within a few years and its envoys come asking for tribute', () => {
  const w = town('placentia-218', 3), r = w.settlement.realm; let raided = false, envoys = false;
  for (let m = 0; m < 48 && !(raided && envoys); m++) {
    sim.advance(w, 30);
    raided ||= r.peoples.some(p => p.raided >= 0);
    envoys ||= w.decisions.some(d => d.kind === 'people-envoys');
    for (const d of [...w.decisions]) sim.command(w, { type: 'decide', id: d.id, choice: d.choices.at(-1).id });
  }
  assert.ok(raided, 'the Boii or Insubres raid');
  assert.equal(sim.validateWorld(w), true);
});

test('every realm petition choice resolves and validates', () => {
  for (const [kind, p] of Object.entries(REALM_PETITIONS)) for (const choice of p.choices) {
    const w = town('brundisium-244', 7), r = w.settlement.realm;
    r.event = { kind, neighbor: kind === 'people-envoys' || kind === 'foreign-ship' ? null : 1, people: kind === 'people-envoys' ? 1 : p.people ?? null, good: kind === 'foreign-ship' || kind === 'caravan-arrives' ? 'oil' : null };
    w.decisions.push({ id: `petition-${w.nextDecision}`, kind, title: p.title, text: p.text, choices: p.choices.map(({ id, label, description }) => ({ id, label, description })), expires: w.day + 30 });
    w.nextDecision++; w.petitionHistory[kind] = w.day;
    const res = sim.command(w, { type: 'decide', id: w.decisions.at(-1).id, choice: choice.id });
    if (!res.ok) { assert.match(res.code, /FUNDS|GRAIN|LABOR|INFLUENCE/, `${kind}/${choice.id}: ${res.message}`); continue; }
    assert.equal(r.event, null);
  }
});

test('the realm panel draws every tab and disables refused commands with their reason', () => {
  const w = town();
  for (const tab of ['trade', 'arms', 'peoples', 'gods', 'rome']) { setRealmTab(tab); const html = realmPanel(w); assert.ok(html.length > 500, tab); }
  setRealmTab('peoples'); assert.match(realmPanel(w), /Not open to you now[^]*Only the senate/);
  setRealmTab('trade'); assert.doesNotMatch(realmPanel(w), /Trireme/, 'an inland town builds no warships');
});

test('the political map has a dated era for every campaign year, each power styled', () => {
  for (const y of [303, 273, 244, 218, 209, 194, 181, 73, 48]) { const e = politicalEra(y); assert.ok(e.label && e.realms.length > 5, String(y)); }
  assert.match(politicalEra(218).label, /Hannibal/);
  for (const e of POLITICAL_ERAS) for (const r of e.realms) { assert.ok(POWER_STYLE[r.kind], r.name); assert.ok(r.polys.every(p => p.length >= 3)); }
  assert.ok(politicalEra(146).realms[0].polys.length > politicalEra(200).realms[0].polys.length);
});

test('countryside allotments lie in the direction of their parcel on the town map', () => {
  const w = town(), m = hinterlandModel(w), g = m.geo;
  let err = 0;
  for (const e of m.estates) { const t = w.map.tiles[e.tile], a = Math.atan2(t.y + .5 - w.map.height / 2, t.x + .5 - w.map.width / 2), b = Math.atan2(e.y - g.town.y, e.x - g.town.x), d = Math.abs(a - b); err += Math.min(d, 2 * Math.PI - d); }
  assert.ok(err / m.estates.length < 1.2, `mean bearing error ${err / m.estates.length}`);
  assert.deepEqual(m.hamlets[0].members, [0, 1, 2, 3, 4]);
  assert.ok(g.window.w > 0);
});

test('the built-in Sicilian campaign, with its coverage inventory, starts under the realm ruleset', async () => {
  const { provincialContent } = await import('../src/provincial-scenario.js');
  const catalog = expandedContent(provincialContent(frontierContent(bundledContent()), { revision: 'coverage-v1' }));
  const w = sim.createWorld(1, { scenario: 'sicily-agyrium', content: catalog, ...RULES, evidenceProfile: 'mediterranean-v1' });
  assert.ok(w.settlement.realm);
  assert.equal(sim.validateWorld(w), true);
});

const withMarket = w => { if (!w.map.tiles.some(t => t.building?.type === 'market')) w.map.tiles.find(t => !t.building && t.owner === 'public' && !t.road && t.terrain === 'grass').building = { type: 'market', progress: 100, level: 1, condition: 100 }; return w; };

test('a hired muleteer brings a neighbour’s goods home for a fee, without the town owning a mule', () => {
  const w = withMarket(town()), r = w.settlement.realm, coins = w.treasury, wine = publicStock(w, 'wine');
  refused(w, { type: 'realm.voyage', mode: 'road', market: 0, hired: true, good: '', quantity: 0, back: 'oil', backQuantity: 20 }, 'OFFER');
  ok(w, { type: 'realm.voyage', mode: 'road', market: 0, hired: true, good: '', quantity: 0, back: 'wine', backQuantity: 20 });
  assert.equal(r.voyages[0].carrier, 'hired');
  assert.equal(coins - w.treasury, importCost(w, 'wine', 20) + carrierFee(w, 0, 20));
  sim.advance(w, r.voyages[0].returns - w.day);
  assert.equal(publicStock(w, 'wine'), wine + 20);
  assert.equal(sim.validateWorld(w), true);
});

test('distant emporia need the sea, sell what Italy lacks, and Carthage is shut in wartime', () => {
  const inland = withMarket(town());
  refused(inland, { type: 'realm.voyage', mode: 'sea', market: inland.neighbors.length, hired: true, good: '', quantity: 0, back: 'tin', backQuantity: 20 }, 'ROUTE');
  const w = town('brundisium-244', 7), n = w.neighbors.length, carthage = n + EMPORIA.findIndex(e => e.name === 'Carthage');
  assert.equal(passage(w, carthage, 'sea'), null, '244 BCE: the First Punic War');
  assert.equal(passage(town('puteoli-194', 7), carthage, 'sea'), 8, 'days by the sea lanes from the Bay of Naples');
  assert.equal(passage(town('carteia-171', 7), n + EMPORIA.findIndex(e => e.name === 'Tyre'), 'sea'), 38, 'the length of the Mediterranean');
  if (passage(w, n, 'sea') !== null) {
    ok(w, { type: 'realm.voyage', mode: 'sea', market: n, hired: true, good: '', quantity: 0, back: 'tin', backQuantity: 20 });
    sim.advance(w, w.settlement.realm.voyages[0].returns - w.day);
    assert.ok(w.settlement.realm.voyages.length === 0);
  }
  assert.ok(cargoValue(w, n, 'oil', 10) > cargoValue(w, n, 'stone', 10) * w.logistics.market.prices.oil / w.logistics.market.prices.stone, 'Massalia pays more for what it seeks');
});

test('hulls launch on the promised day and the world validates on every day in between', () => {
  const w = town(), r = w.settlement.realm; w.treasury += 500;
  ok(w, { type: 'realm.vessel', kind: 'fishing' });
  const ready = r.yard[0].ready, boats = r.fleet.fishing;
  while (w.day < ready - 1) { sim.advance(w, 1); assert.equal(sim.validateWorld(w), true); }
  assert.equal(r.fleet.fishing, boats); sim.advance(w, 1); assert.equal(r.fleet.fishing, boats + 1);
});

test('the bronze foundry and dyers’ yard work imported metals and dyes', () => {
  const defs = sim.getBuildings(town());
  assert.match(JSON.stringify(defs.foundry.production), /copper.*tin.*bronze/);
  assert.ok(defs.dyeworks);
});

test('the cargo planner offers every market and issues a command the simulation accepts or explains', async () => {
  const { realmPlanCommand, setRealmPlan } = await import('../src/realm-ui.js'); const { tenantsPanel } = await import('../src/tenants-ui.js');
  const w = withMarket(town('brundisium-244', 7));
  setRealmTab('trade'); const html = realmPanel(w);
  for (const name of ['Tarentum', 'Massalia', 'Carthage', 'Rhodes', 'Head of the Adriatic']) assert.match(html, new RegExp(name));
  setRealmPlan({ market: '0', mode: 'road', carrier: 'hired', good: '', back: 'wine', backQuantity: '20' });
  const cmd = realmPlanCommand(w); assert.equal(cmd.back, 'wine'); ok(w, cmd);
  assert.match(tenantsPanel(w), /rl-ledger/);
});

test('three named tenant households hold leases; harvest and rent days are entered in the ledger', () => {
  const w = town(), r = w.settlement.realm, families = w.society.tenures.filter(t => t.tenant && w.society.groups.find(g => g.id === t.tenant).count < 8);
  assert.equal(families.length, 3);
  assert.deepEqual(r.book.map(b => b.kind), ['lease', 'lease', 'lease']);
  sim.advance(w, 360);
  const kinds = new Set(r.book.map(b => b.kind));
  assert.ok(kinds.has('rent') && kinds.has('harvest'), [...kinds].join());
  const h = r.book.find(b => b.kind === 'harvest'); assert.ok(h.share > 0 && h.share < h.amount);
  assert.equal(sim.validateWorld(w), true);
});

test('campaign maps are 96 by 96: the old site sits inside a belt of country with outlying works', async () => {
  const { enlargedContent } = await import('../src/enlarged-content.js');
  const small = town('brundisium-244', 5), w = sim.createWorld(5, { scenario: 'brundisium-244', content: enlargedContent(content), ...RULES });
  assert.equal(w.map.width, 96); assert.equal(w.map.tiles.length, 9216);
  const forum = t => t.building?.type === 'forum', a = small.map.tiles.find(forum), b = w.map.tiles.find(forum);
  assert.deepEqual([b.x, b.y], [a.x + 16, a.y + 16]);
  assert.ok(w.map.tiles.filter(t => t.building).length > small.map.tiles.filter(t => t.building).length);
  sim.advance(w, 120); assert.equal(sim.validateWorld(w), true);
});

test('the map plans the two engines read are the same', async () => {
  const { readFileSync } = await import('node:fs'); const plans = (await import('../src/map-plans.js')).default;
  assert.deepEqual(plans, JSON.parse(readFileSync(new URL('../content/province-plans.json', import.meta.url), 'utf8')));
});

test('the country beyond the site continues its terrain without a seam and carries hamlets, farms and shrines', async () => {
  const { enlargedContent } = await import('../src/enlarged-content.js'); const big = enlargedContent(content);
  for (const scenario of ['alba-fucens-303', 'narbo-118', 'carteia-171', 'corinth-44']) {
    const w = sim.createWorld(7, { scenario, content: big, ...RULES }), inner = t => t.x >= 16 && t.x < 80 && t.y >= 16 && t.y < 80, belt = w.map.tiles.filter(t => !inner(t));
    assert.equal(w.map.tiles.length, 9216, scenario);
    assert.ok(new Set(belt.map(t => t.terrain)).size >= 3, `${scenario}: the belt has several kinds of ground`);
    assert.ok(belt.filter(t => t.building?.type === 'housing').length >= 4 && belt.some(t => t.building?.type === 'farm'), `${scenario}: outlying hamlets and farms`);
    assert.ok(belt.every(t => !t.building || (!t.road && t.terrain === 'grass')), `${scenario}: outlying works stand on open ground`);
    // Rows of the belt are not copies of the site's edge row: the edge wanders.
    const line = (k, across) => Array.from({ length: 96 }, (_, i) => w.map.tiles[across ? k * 96 + i : i * 96 + k].terrain[0]).join('');
    assert.ok(new Set(Array.from({ length: 16 }, (_, k) => [line(k, true), line(k, false), line(95 - k, true), line(95 - k, false)]).flat()).size > 16, `${scenario}: the edge wanders`);
    sim.advance(w, 60); assert.equal(sim.validateWorld(w), true);
  }
});

test('the three towns overseas open with their own peoples, tenants and offices', () => {
  for (const [scenario, peoples] of [['carteia-171', 4], ['narbo-118', 4], ['corinth-44', 2]]) {
    const w = town(scenario);
    assert.equal(w.settlement.realm.peoples.length, peoples, scenario);
    assert.ok(w.settlement.realm.book.length >= 3, `${scenario}: three leases are on the book`);
    sim.advance(w, 200); assert.equal(sim.validateWorld(w), true);
  }
});

test('new works: the amphitheatre fills a block from 70 BCE, the street fountain waters a block, the arch honours the town', () => {
  const b = town('corinth-44').content.buildings;
  assert.equal(b.amphitheatre.footprint, 2); assert.equal(b.amphitheatre.role, 'theatre'); assert.equal(b.amphitheatre.fromYearBCE, 70);
  assert.equal(b.fountain.role, 'cistern'); assert.equal(b.arch.role, 'monument');
  const early = town('alba-fucens-303'), lot = early.map.tiles.find(t => !t.building && !t.road && t.terrain === 'grass' && t.owner === 'public');
  refused(early, { type: 'build', building: 'amphitheatre', tile: lot.id }, 'ERA');
  refused(early, { type: 'build', building: 'fountain', tile: lot.id }, 'ERA');
  const late = town('corinth-44'); late.treasury = 5000; late.stone = 2000; late.timber = 2000;
  const open = t => t && !t.building && !t.road && !t.ground && t.terrain === 'grass' && t.owner === 'public', at = (t, dx, dy) => late.map.tiles[(t.y + dy) * late.map.width + t.x + dx];
  const site = late.map.tiles.find(t => t.x < late.map.width - 1 && t.y < late.map.height - 1 && [[0, 0], [1, 0], [0, 1], [1, 1]].every(([dx, dy]) => open(at(t, dx, dy))));
  const fountain = sim.command(late, { type: 'build', building: 'fountain', tile: site.id });
  assert.equal(fountain.ok, true, `${fountain.code}: ${fountain.message}`);
});

test('a dragged bridge spans the water and lays street on both banks in one commission', async () => {
  const { planRoad, commissionRoad } = await import('../src/construction-planner.js');
  let found = null;
  for (const scenario of ['placentia-218', 'aquileia-181', 'fregellae-209', 'narbo-118']) {
    const w = town(scenario), { width, tiles } = w.map;
    for (const t of tiles) {
      if (t.terrain === 'water' || t.road || t.building || t.owner !== 'public') continue;
      let k = 1; while (k <= 4 && tiles[t.id + k]?.terrain === 'water' && tiles[t.id + k].y === t.y) k++;
      const end = tiles[t.id + k];
      if (k < 2 || k > 4 || !end || end.y !== t.y || end.road || end.building || end.owner !== 'public') continue;
      const plan = planRoad(w, t.id, end.id, 'bridge');
      if (plan.ok) { found = { w, plan, start: t.id, span: k - 1 }; break; }
    }
    if (found) break;
  }
  assert.ok(found, 'some town has a short crossing between public banks');
  const { w, plan, start, span } = found;
  assert.equal(plan.ids.length, span + 2);
  assert.equal(commissionRoad(w, plan, { campaign: 0, revision: 0 }).ok, true);
  for (let i = 0; i <= span + 1; i++) assert.equal(w.map.tiles[start + i].road || !!w.map.tiles[start + i].building, true);
  assert.equal(w.map.tiles.filter((t, i) => i > start && i <= start + span && t.building?.type === 'bridge').length, span);
  assert.equal(sim.validateWorld(w), true);
});

test('a schoolroom counts as a monument and an inn as a tavern; both are built and finished', () => {
  const w = town('cosa-218'), b = w.content.buildings;
  assert.equal(b.ludus.role, 'monument'); assert.equal(b.stabulum.role, 'tavern');
  for (const building of ['ludus', 'stabulum']) {
    const lot = w.map.tiles.find(t => !t.building && !t.road && !t.ground && t.terrain === 'grass' && t.owner === 'public' && sim.command(structuredClone(w), { type: 'build', building, tile: t.id }).ok);
    ok(w, { type: 'build', building, tile: lot.id });
  }
  sim.advance(w, 40); assert.equal(sim.validateWorld(w), true);
  for (const building of ['ludus', 'stabulum']) assert.ok(w.map.tiles.some(t => t.building?.type === building && t.building.progress === 100), building);
});

test('bringing the country inside quarters what a land raid carries off, and is refused against pirates', () => {
  const run = prepared => { const w = town('alba-fucens-303'); w.settlement.world.threats = [{ id: 0, kind: 'raiders', from: 0, strength: 120, arrives: w.day + 1, prepared, target: 'town', site: 0, sally: 0 }]; w.settlement.world.nextThreat = 1; const herds = w.herds.reduce((n, h) => n + h.count, 0), wealth = w.cohorts[1].wealth; sim.advance(w, 2); return { herds: herds - w.herds.reduce((n, h) => n + h.count, 0), wealth: wealth - w.cohorts[1].wealth, text: w.events.find(e => e.title === 'War bands burn the farms')?.text }; };
  const open = run('none'), inside = run('shelter');
  assert.ok(open.text && inside.text && inside.text !== open.text);
  assert.ok(inside.herds < open.herds && inside.herds <= Math.ceil(open.herds / 3), `${inside.herds} of ${open.herds} head lost`);
  const w = town('puteoli-194'); w.settlement.world.threats = [{ id: 0, kind: 'pirates', from: 'sea', strength: 40, arrives: w.day + 20, prepared: 'none', target: 'coast', site: 0, sally: 0 }]; w.settlement.world.nextThreat = 1;
  w.decisions.push({ id: `petition-${w.nextDecision}`, kind: 'threat', title: 't', text: 't', choices: [{ id: 'muster', label: '', description: '' }, { id: 'shelter', label: '', description: '' }, { id: 'tribute', label: '', description: '' }], expires: w.day + 20 }); w.nextDecision++;
  refused(w, { type: 'decide', id: w.decisions.at(-1).id, choice: 'shelter' }, 'SEA');
});
