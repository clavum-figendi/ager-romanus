import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { flowSnapshot, flowReport } from '../src/flows.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';

const site = (w, building) => w.map.tiles.find(t => sim.validateCommand(w, { type: 'build', building, tile: t.id }).ok).id;

test('flow reports name taxes, upkeep, works and purchases, and always add up to the real change', () => {
  const w = sim.createWorld(240), base = flowSnapshot(w);
  assert.ok(sim.command(w, { type: 'build', building: 'clinic', tile: site(w, 'clinic') }).ok);
  assert.ok(sim.command(w, { type: 'purchase', tile: w.map.tiles.find(t => sim.validateCommand(w, { type: 'purchase', tile: t.id }).ok).id }).ok);
  sim.advance(w, 95);
  for (const kind of ['treasury', 'grain', 'timber', 'stone']) {
    const r = flowReport(w, base, kind);
    assert.equal(r.rows.reduce((s, [, n]) => s + n, 0), r.net, kind);
    assert.equal(r.net, w[kind] - base[kind]);
  }
  const money = Object.fromEntries(flowReport(w, base, 'treasury').rows.map(([k, n]) => [k, n]));
  assert.equal(money['New public works'], -sim.getBuildings(w).clinic.cost);
  assert.equal(money['Land purchases'], -120);
  assert.ok(money.Taxes > 0 && money['Upkeep of public works'] < 0);
  const people = flowReport(w, base, 'population');
  assert.equal(people.net, w.population - base.population);
  assert.deepEqual(people.context.map(c => c[0]), ['Room in homes', 'Households able to eat', 'Average health']);
});

test('cancelling a project returns the unspent share and clears its parcels, in every ruleset', () => {
  const w = sim.createWorld(240), tile = site(w, 'clinic'), d = sim.getBuildings(w).clinic, before = { treasury: w.treasury, timber: w.timber, stone: w.stone };
  sim.command(w, { type: 'build', building: 'clinic', tile });
  assert.ok(sim.command(w, { type: 'construction.cancel', tile }).ok, 'a project cancelled on the day it was ordered');
  assert.deepEqual({ treasury: w.treasury, timber: w.timber, stone: w.stone }, before, 'returns everything');
  assert.equal(w.map.tiles[tile].building, null);
  sim.command(w, { type: 'build', building: 'clinic', tile }); sim.advance(w, 4);
  const progress = w.map.tiles[tile].building.progress, treasury = w.treasury;
  assert.ok(progress > 0 && progress < 100);
  sim.command(w, { type: 'construction.cancel', tile });
  assert.equal(w.treasury - treasury, Math.floor(d.cost * (100 - progress) / 100));
  for (const bad of [{ tile }, { tile: w.map.tiles.find(t => t.building?.progress === 100).id }, { tile: -1 }, { tile, extra: 1 }]) assert.equal(sim.command(w, { type: 'construction.cancel', ...bad }).ok, false);
  assert.equal(sim.stateHash(sim.playReplay(sim.exportReplay(w))), sim.stateHash(w), 'cancellations replay and leave no stale construction event');
  sim.command(w, { type: 'build', building: 'clinic', tile }); sim.advance(w, 200);
  assert.equal(w.map.tiles[tile].building.progress, 100, 'a rebuilt project on the same parcel completes normally');
  // A large work's annex parcels go with it (stocks are set by hand here, so this world is not replayed).
  const town = sim.createWorld(251, { scenario: 'generated-colony', content: expandedContent(frontierContent(bundledContent())), rules: 'living', contractRevision: 'contracts-v1', settlementRevision: 'settlement-v4' });
  const big = 'warehouse', d2 = sim.getBuildings(town)[big];
  assert.ok(d2.footprint > 1);
  for (const k of Object.keys(d2.materials ?? {})) town.inventory[k] = 999;
  town.timber = town.stone = 999;
  const anchor = site(town, big);
  sim.command(town, { type: 'build', building: big, tile: anchor });
  assert.ok(town.map.tiles.some(t => t.building?.of === anchor));
  assert.ok(sim.command(town, { type: 'construction.cancel', tile: anchor }).ok);
  assert.ok(!town.map.tiles.some(t => t.building?.of === anchor));
});
