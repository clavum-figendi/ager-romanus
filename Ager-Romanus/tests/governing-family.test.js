// Business at a distance takes days, a family out of office still builds for the town, towns open at
// more than one date, the ground shakes where it did, the augurs can stop a vote, and newcomers keep their status.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { TOWNS } from '../src/towns.js';
import { REALM_PETITIONS, EMPORIA, errandDays, ridingDays, passage } from '../src/realm.js';
import { sailingDays, seaRoute } from '../src/sea-lanes.js';
import { defenceOf, friend } from '../src/settlement-world.js';
import { auspiceRisk, AUSPICE_DAYS } from '../src/society.js';

const content = expandedContent(frontierContent(bundledContent()));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
const town = (scenario = 'corinth-44', seed = 3, extra = {}) => sim.createWorld(seed, { scenario, content, ...RULES, ...extra });
const ok = (w, c) => { const r = sim.command(w, c); assert.equal(r.ok, true, `${c.type}: ${r.message}`); return r; };
const refused = (w, c, code) => { const r = sim.command(w, c); assert.equal(r.ok, false); assert.equal(r.code, code, r.message); };
const errands = w => w.queue.filter(e => e.type === 'errand');

test('an envoy takes the days the road takes, and the business is done when he arrives', () => {
  const w = town(); sim.advance(w, 5);
  // The second friend: the first is Caesar, who does not outlive the Ides.
  const gift = { type: 'realm.rome', act: 'gift', friend: 1 }, favour = w.settlement.realm.rome.friends[1].favour, coins = w.treasury;
  assert.equal(errandDays(w, gift), 2 * TOWNS['corinth-44'].romeDays, 'to Rome and back');
  ok(w, { type: 'errand', command: gift });
  assert.equal(w.treasury, coins, 'nothing is paid until the legate hands over the gift');
  refused(w, { type: 'errand', command: gift }, 'ERRANDS');
  refused(w, { type: 'errand', command: { type: 'tax', rate: 5 } }, 'MALFORMED');
  const pact = { type: 'society.negotiate', neighbor: 2, policy: 'commerce', amount: 100 };
  ok(w, { type: 'errand', command: pact });
  assert.equal(errands(w).find(e => e.data.command.type === 'society.negotiate').day, w.day + ridingDays(w, 2));
  assert.equal(sim.validateWorld(w), true);
  assert.equal(sim.stateHash(sim.loadWorld(sim.saveWorld(w))), sim.stateHash(w), 'messengers on the road survive a save');
  sim.advance(w, 2 * TOWNS['corinth-44'].romeDays);
  assert.equal(errands(w).length, 0);
  assert.equal(w.settlement.realm.rome.friends[1].favour, favour + 8);
  assert.equal(sim.stateHash(sim.playReplay(sim.exportReplay(w))), sim.stateHash(w));
});

test('a messenger who arrives to find the money gone comes home with nothing done', () => {
  const w = town(); sim.advance(w, 5);
  ok(w, { type: 'errand', command: { type: 'society.negotiate', neighbor: 0, policy: 'commerce', amount: 100 } });
  w.treasury = 10; sim.advance(w, 10);
  assert.ok(w.events.some(e => e.title === 'An errand comes to nothing'));
  assert.equal(w.treasury >= 10, true);
});

test('out of office the family builds at its own cost and is remembered for it', () => {
  const w = town('cosa-218', 2);
  const purse = () => w.society.groups.find(g => g.id === w.society.actors.find(a => a.id === w.society.player).group), actor = w.society.actors.find(a => a.id === w.society.player);
  assert.equal(sim.benefaction(w), false);
  sim.advance(w, 760);
  assert.equal(sim.benefaction(w), true, 'two idle years lose this family its office');
  refused(w, { type: 'tax', rate: 5 }, 'AUTHORITY');
  const well = sim.getBuildings(w).well, t = w.map.tiles.find(t => sim.validateCommand(w, { type: 'build', building: 'well', tile: t.id }).ok);
  const before = { purse: purse().wealth, treasury: w.treasury, name: actor.legitimacy };
  ok(w, { type: 'build', building: 'well', tile: t.id });
  assert.equal(purse().wealth, before.purse - sim.benefactionCost(well));
  assert.equal(w.treasury, before.treasury + sim.benefactionCost(well) - well.cost, 'the town is paid for its timber and stone');
  assert.equal(t.building.funding, 'benefaction');
  assert.ok(actor.legitimacy > before.name || before.name === 100);
  assert.equal(sim.validateWorld(w), true);
  purse().wealth = 0;
  const next = w.map.tiles.find(x => !x.building && x.owner === 'public' && x.terrain === 'grass' && !x.road);
  refused(w, { type: 'build', building: 'well', tile: next.id }, 'FUNDS');
});

test('a town opens at each of its dates with the peoples of that year', () => {
  const base = town('placentia-218'), later = town('placentia-218', 3, { era: 1 });
  assert.equal(base.startYearBCE, 218); assert.equal(later.startYearBCE, 190); assert.equal(later.options.era, 1);
  assert.deepEqual(later.settlement.realm.peoples.map(p => p.stance), TOWNS['placentia-218'].eras[0].peoples.map(p => p.stance ?? p[0]));
  assert.throws(() => town('corinth-44', 3, { era: 1 }), /Unknown era/);
  assert.throws(() => town('placentia-218', 3, { era: 0 }), /Unknown era/);
  sim.advance(later, 40); assert.equal(sim.validateWorld(later), true);
  assert.ok(!later.decisions.some(d => d.kind.startsWith('open-')) && !Object.keys(later.petitionHistory).some(k => k.startsWith('open-')), 'the founding dilemma belongs to the founding year');
  for (const [id, t] of Object.entries(TOWNS)) for (const e of t.eras ?? []) { assert.ok(e.start < t.start && e.start >= 44, `${id}: ${e.start}`); assert.ok(!e.peoples || e.peoples.length >= t.peoples.length, id); }
});

test('every town on the sea has its own days to the distant markets, and war shuts them', () => {
  assert.ok(EMPORIA.length >= 12);
  for (const e of EMPORIA) for (const [id, t] of Object.entries(TOWNS)) if (t.harbour) assert.equal(e.days[id], sailingDays(t.harbour, e), `${id} → ${e.name}`);
  const massalia = EMPORIA.find(e => e.name === 'Massalia'), tyre = EMPORIA.find(e => e.name === 'Tyre');
  assert.ok(massalia.days['narbo-118'] < massalia.days['aquileia-181'], 'Aquileia must round the whole of Italy');
  assert.ok(tyre.days['corinth-44'] < tyre.days['carteia-171']);
  assert.ok(seaRoute(TOWNS['aquileia-181'].harbour, massalia).length > 6);
  const w = town('puteoli-194', 7, { era: 1 }), n = w.neighbors.length, at = name => n + EMPORIA.findIndex(e => e.name === name);
  assert.equal(w.startYearBCE, 105);
  if (w.routes.some(r => r.type === 'sea' && r.open)) { assert.equal(passage(w, at('Carthage'), 'sea'), null, 'Carthage lies in ruins in 105'); assert.equal(passage(w, at('Delos'), 'sea'), EMPORIA.find(e => e.name === 'Delos').days['puteoli-194']); }
});

test('disasters strike where the country is known for them, and take their course if the council does not meet', () => {
  for (const [k, p] of Object.entries(REALM_PETITIONS)) {
    if (p.unanswered) assert.ok(p.choices.some(c => c.id === p.unanswered && !c.coins), `${k}: the unanswered course costs nothing`);
    for (const id of p.places ?? []) assert.ok(TOWNS[id] && TOWNS[id].start >= p.yearBCE, `${k}: ${id} exists in ${p.yearBCE}`);
  }
  assert.ok(Object.values(TOWNS).every(t => t.hazards.every(h => Object.values(REALM_PETITIONS).some(p => p.hazard === h))));
  const w = town('cosa-218', 2);
  const sound = () => w.map.tiles.filter(t => t.building && t.building.condition < 100).length;
  sim.advance(w, 485); assert.ok(w.decisions.some(d => d.kind === 'quakes-217'), 'the earthquakes of 217 reach Cosa');
  const before = sound();
  sim.advance(w, 60);
  assert.ok(sound() > before, 'unanswered, the shocks damage buildings');
  assert.equal(w.settlement.realm.event, null); assert.equal(sim.validateWorld(w), true);
});

test('a neighbour who trusts the town sends men against raiders', () => {
  const w = town('cosa-218', 2), s = w.settlement.world;
  s.threats.push({ id: s.nextThreat++, kind: 'brigands', from: 0, strength: 40, arrives: w.day + 30, prepared: 'none', target: 'town', site: 0, sally: 0 });
  assert.equal(friend(w), null, 'no town trusts a stranger');
  s.relations[0].trust = 90; s.relations[2].trust = 70;
  assert.equal(friend(w).neighbor, 2, 'not the town the raiders come by');
  const plain = defenceOf(w, s.threats[0]); s.threats[0].prepared = 'allies';
  assert.equal(defenceOf(w, s.threats[0]), plain + 20);
});

test('the augurs can put a vote off, but not for ever, and rites make them easier', () => {
  const w = town('cosa-218', 3);
  assert.equal(auspiceRisk(w), 20);
  w.society.religion.lastRitual = w.day; assert.equal(auspiceRisk(w), 10);
  w.society.religion.lastRitual = -360;
  let postponed = 0;
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const x = town('cosa-218', seed), due = x.society.offices.map(o => o.nextElection); sim.advance(x, Math.max(...due) + AUSPICE_DAYS);
    postponed += x.society.memories.filter(m => m.kind === 'auspices').length;
    for (const o of x.society.offices) assert.ok(o.nextElection > x.day, 'the vote is held within the limit');
  }
  assert.ok(postponed > 0, 'somewhere thunder was heard');
});

test('newcomers who are not citizens settle as resident foreigners', () => {
  const w = town('aquileia-181', 4), peregrines = x => x.society.groups.filter(g => g.citizenship === 'peregrine').reduce((n, g) => n + g.count, 0);
  // Find a month when newcomers arrive, and compare it with the same month for a town with no room for them.
  for (let m = 0; m < 48; m++) {
    const full = structuredClone(w); full.stats.lastHarvest = 0;
    const before = w.living.tally.arrivals; sim.advance(w, 30); sim.advance(full, 30);
    if (w.living.tally.arrivals - before >= 2) { assert.ok(peregrines(w) > peregrines(full)); assert.equal(sim.validateWorld(w), true); return; }
  }
  assert.fail('no newcomers in four years');
});

test('the town plan is built up round the forum and the estates own their ploughland', () => {
  const w = town('narbo-118'), forum = w.map.tiles.find(t => t.building?.type === 'forum');
  const near = w.map.tiles.filter(t => t.building?.type === 'housing' && Math.max(Math.abs(t.x - forum.x), Math.abs(t.y - forum.y)) <= 6).length;
  assert.ok(near >= 30, `${near} houses within six parcels of the forum`);
  for (const e of w.map.tiles.filter(t => t.estateId !== undefined)) for (const t of w.map.tiles) if (t.terrain === 'field' && !t.building && !t.road && Math.max(Math.abs(t.x - e.x), Math.abs(t.y - e.y)) <= 2) assert.equal(t.owner, 'private');
});
