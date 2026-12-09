import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { PETITIONS } from '../src/settlement-story.js';
import { flowSnapshot, flowReport } from '../src/flows.js';

const content = expandedContent(frontierContent(bundledContent()));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', evidenceProfile: 'mediterranean-v1', chronicleRevision: 'local-v1', settlementRevision: 'settlement-v4' };
const town = (scenario = 'cosa-218', seed = 5) => sim.createWorld(seed, { scenario, content, ...RULES });
const markets = w => w.map.tiles.filter(t => t.building?.type === 'market' && t.building.progress === 100).length;

function untilBenefaction(w) {
  for (let d = 0; d < 1440 && !w.decisions.some(x => x.kind === 'benefaction'); d += 30) { w.factions[1].support = 90; sim.advance(w, 30); }
  return w;
}

test('a leading man offers a benefaction once the landed families are content', () => {
  assert.deepEqual(PETITIONS.benefaction.choices.map(c => c.id), ['repair', 'coins', 'decline']);
  const w = untilBenefaction(town());
  const d = w.decisions.find(x => x.kind === 'benefaction');
  assert.ok(d, 'the petition opens');
  assert.ok(w.day >= 360, 'not in the first year');
  const held = w.authority.spend;
  w.authority.spend = false;
  const before = w.treasury, landed = w.factions[1].support;
  assert.equal(sim.command(w, { type: 'decide', id: d.id, choice: 'coins' }).ok, true, 'a gift needs no spending authority');
  assert.equal(w.treasury, before + 300);
  assert.equal(w.factions[1].support, Math.min(100, landed + 3));
  w.authority.spend = held;
  assert.equal(sim.validateWorld(w), true);
});

test('the restoring benefactor renews the most worn public building', () => {
  const w = untilBenefaction(town());
  const d = w.decisions.find(x => x.kind === 'benefaction');
  const pub = w.map.tiles.filter(t => t.building && t.building.progress === 100 && !t.building.private && t.building.type !== 'annex');
  pub[0].building.condition = 30; pub[1].building.condition = 40;
  assert.equal(sim.command(w, { type: 'decide', id: d.id, choice: 'repair' }).ok, true);
  assert.equal(pub[0].building.condition, 100);
  assert.equal(pub[1].building.condition, 40, 'only one building');
});

test('nundinae: every eighth day stall-holders pay fees at each working market', () => {
  const w = town();
  assert.ok(markets(w) > 0);
  let last = w.settlement.fees;
  for (let i = 0; i < 40; i++) {
    sim.advance(w, 1);
    const paid = w.settlement.fees - last; last = w.settlement.fees;
    if (w.day % sim.NUNDINAE) assert.equal(paid, 0, `no fees on day ${w.day}`);
    else assert.ok(paid > 0, `fees on market day ${w.day}`);
  }
  assert.ok(w.settlement.fees > 0);
  assert.equal(sim.validateWorld(w), true);
});

test('market fees are named in the treasury explanation and stop without a market', () => {
  const w = town(), base = flowSnapshot(w);
  sim.advance(w, 16);
  const row = flowReport(w, base, 'treasury').rows.find(r => r[0] === 'Market-day fees');
  assert.ok(row && row[1] === w.settlement.fees);
  const bare = town();
  for (const t of bare.map.tiles) if (t.building?.type === 'market') t.building.condition = 0;
  sim.advance(bare, 16);
  assert.equal(bare.settlement.fees, 0);
});
