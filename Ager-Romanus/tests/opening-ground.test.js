import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, command, createWorld } from '../src/sim.js';
import { mandates, pledgeStatus } from '../src/public-promise.js';
import { parcelFacts } from '../src/parcel-info.js';
import { ownerPlots, roomAdvice } from '../src/town-feedback.js';
import { connectedRoads, hasRoadAccess } from '../src/transport-graph.js';
import { canonicalHash } from '../src/kernel.js';
import { validateContent } from '../src/content.js';
import { scenarios, startCampaign } from './helpers/free-town.mjs';

const beside = (w, t) => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dy]) => w.map.tiles[(t.y + dy) * w.map.width + t.x + dx]).filter(n => Math.abs(n.x - t.x) <= 1);
const months = (w, n) => { for (let m = 0; m < n; m++) { advance(w, 30); for (const d of [...w.decisions]) assert.ok(d.choices.some(c => command(w, { type: 'decide', id: d.id, choice: c.id }).ok), d.kind); } return w; };
/** Leads a lane of one parcel to every plot that has no street. */
const lanes = w => { for (const plot of ownerPlots(w)) if (!beside(w, plot).some(n => n.road)) { const front = beside(w, plot).find(n => n.owner === 'public' && !n.building && beside(w, n).some(r => r.road)); if (front) assert.ok(command(w, { type: 'build', building: 'road', tile: front.id }).ok); } return w; };

test('every new campaign opens with allotted lots and hills that can feed a quarry', () => {
  for (const scenario of scenarios) {
    const w = startCampaign(scenario), plots = ownerPlots(w), reached = connectedRoads(w.map);
    assert.ok(plots.length >= 5 && plots.length <= 6, `${scenario}: ${plots.length} plots`);
    assert.ok(plots.some(t => hasRoadAccess(w.map, t.id, reached)), `${scenario}: one plot fronts a street`);
    for (const d of w.logistics.deposits) if (d.commodity === 'stone') assert.equal(d.capacity, 240, scenario);
    assert.equal(w.deposits.iron, 1200, scenario); const woods = w.logistics.deposits.filter(d => d.commodity === 'timber');
    assert.ok(woods.length && woods.every(d => d.capacity === 144), scenario);
    assert.equal(w.deposits.timber, woods.length * 144, scenario);
    assert.ok(w.housing >= 570 && w.housing <= 680, scenario);
    assert.match(roomAdvice(w), /one house a season/);
    for (const t of plots) assert.match(parcelFacts(w, t.id).lines.map(l => l.text).join(' '), hasRoadAccess(w.map, t.id, reached) ? /A street reaches it/ : /No street from the forum reaches it yet/, scenario);
  }
});

test('promises to settle households need lanes, and lanes are enough', () => {
  const settling = Object.entries(mandates).flatMap(([id, [, ...paths]]) => paths.flatMap(([, ...goals], i) => { const at = goals.indexOf('homes'); return at < 0 ? [] : [[id, i + 1, at / 2]]; }));
  assert.equal(settling.length, 10);
  for (const [scenario, choice, goal] of settling) {
    const homes = w => pledgeStatus(w, choice).targets[goal], idle = homes(months(startCampaign(scenario), 24)), served = homes(months(lanes(startCampaign(scenario)), 24));
    assert.ok(idle.value > 0 && idle.value < idle.target, `${scenario}: ${idle.value} of ${idle.target} with nothing done`);
    assert.ok(served.value >= served.target, `${scenario}: ${served.value} of ${served.target} once lanes are laid`);
  }
});

test('a quarry repays its stone many times over', () => {
  const w = startCampaign('alba-fucens-303'), reached = connectedRoads(w.map), hill = w.map.tiles.find(t => t.terrain === 'hill' && t.owner === 'public' && !t.building && hasRoadAccess(w.map, t.id, reached));
  assert.ok(command(w, { type: 'build', building: 'quarry', tile: hill.id }).ok);
  months(w, 14);
  assert.equal(w.stats.resourceProduced.stone, 240);
});

test('content without a building season keeps the earlier rule, and bad ground is refused', () => {
  const w = startCampaign('cosa-218'), altered = change => { const { hash: _hash, ...content } = structuredClone(w.content); change(content.scenarios['cosa-218'].initial); content.hash = canonicalHash(content); return content; };
  // Nobody comes from across the border here: what the traders earn from them would build a house of itself.
  const early = createWorld(w.seed, { ...w.options, content: altered(i => { delete i.settling; delete i.districtHouse; }) }); for (const p of early.settlement.realm.peoples) p.strength = 0; const before = months(early, 12);
  assert.equal(before.stats.privateBuildings, 0);
  for (const change of [i => { i.settling = 45; }, i => { i.districtHouse = 0; }, i => { i.settling = 0; }, i => { i.deposits = { stone: 1, iron: 1 }; }, i => { i.deposits = { stone: -1, iron: 1, timber: 1 }; }]) assert.throws(() => validateContent(altered(change)), /deposits|settling|districtHouse|fields/);
});
