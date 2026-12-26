// Public works as an engineer lays them before you: a plot chosen for the doors it serves, the hands and the money it takes,
// who is pleased, a cheaper repair beside the new work, and streets that reach the houses that have none.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, loadWorld, saveWorld, stateHash, validateCommand } from '../src/sim.js';
import { you } from '../src/polity/state.js';
import { mendable, sites, street } from '../src/polity/plans.js';
import { PURPOSES } from '../src/polity/purposes.js';
import { polityPanel } from '../src/polity-ui.js';
import { hasRoadAccess } from '../src/transport-graph.js';

/** Cosa with you as chief magistrate and a decree of your own for works. */
function charged(purpose, budget = 400) {
  const w = startCampaign('cosa-218', { seed: 77 }), g = w.constitution; g.offices.quaestor = g.offices.quaestor.filter(h => h.holder !== you(w));
  g.offices['chief-magistrate'][0].holder = you(w); w.treasury = 5000;
  g.decrees.push({ id: g.nextDecree++, caseId: null, affair: PURPOSES[purpose].affair, proposer: you(w), decidedBy: ['council'], terms: { purpose, place: null, limit: 0, used: 0 }, budget, spent: 0, fund: 'public', until: w.day + 300, closed: false });
  advance(w, 1); return [w, g.decrees.find(d => d.proposer === you(w) && d.terms.purpose === purpose)];
}

test('the engineer puts a well where most houses gain one', () => {
  const [w] = charged('water'), [first] = sites(w, PURPOSES.water.works, 400), served = first.plots.map(p => p.served);
  assert.ok(served[0] >= Math.max(...served)); assert.deepEqual(served, served.toSorted((a, b) => b - a));
});

test('the desk shows ground, doors, price, hands, upkeep and thanks, and the button is a lawful order', () => {
  const [w] = charged('water'), html = polityPanel(w, 'government', {});
  for (const word of ['The engineer’s plan', '<dt>Ground</dt>', '<dt>Doors</dt>', '<dt>Price</dt>', '<dt>Hands</dt>', '<dt>Every month</dt>', '<dt>Thanks</dt>']) assert.ok(html.includes(word), word);
  const plan = JSON.parse(html.match(/pl-plan"[\s\S]*?data-order="([^"]+)"/)[1].replaceAll('&quot;', '"'));
  assert.equal(plan.type, 'build'); assert.ok(validateCommand(w, plan).ok); assert.ok(command(w, plan).ok);
});

test('a worn building can be mended for less than a new one costs', () => {
  const [w, d] = charged('water'), well = w.map.tiles.find(t => t.building?.type === 'well'); well.building.condition = 40;
  assert.equal(mendable(w, PURPOSES.water.works), well);
  assert.match(polityPanel(w, 'government', {}), /Mend the public well/);
  assert.ok(command(w, { type: 'polity.mend', decree: d.id, tile: well.id }).ok); assert.ok(d.spent > 0 && d.spent < 120);
  assert.equal(validateCommand(w, { type: 'polity.mend', decree: d.id, tile: well.id }).ok, false, 'one mason, one roof');
  assert.equal(stateHash(loadWorld(saveWorld(w))), stateHash(w));
  advance(w, 40); assert.ok(well.building.condition > 90); assert.ok(w.events.some(x => x.title === 'Mended: public well'));
});

test('a decree for streets reaches a house that had none', () => {
  const [w] = charged('streets', 200), forum = w.map.tiles.find(t => t.building?.type === 'forum'), plot = w.map.tiles.find(t => t.owner === 'public' && !t.building && !t.road && t.terrain === 'grass' && !hasRoadAccess(w.map, t.id) && Math.hypot(t.x - forum.x, t.y - forum.y) < 14);
  Object.assign(plot, { owner: 'private', building: { type: 'housing', progress: 100, level: 1, condition: 100, private: true } });
  const plots = street(w); assert.ok(plots.length); assert.match(polityPanel(w, 'government', {}), /A street to the nearest house without one/);
  const before = w.map.tiles.filter(t => t.road || t.building?.type === 'road').length, id = w.constitution.decrees.at(-1).id;
  assert.ok(command(w, { type: 'polity.carry', decree: id, quantity: 0 }).ok);
  assert.ok(w.map.tiles.filter(t => t.road || t.building?.type === 'road').length > before);
});
