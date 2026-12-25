// What is said of a town follows from how it is governed, and people come or go by it. One order posts the night crews.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startCampaign } from '../tools/start-campaign.mjs';
import { advance, command, loadWorld, saveWorld, validateCommand } from '../src/sim.js';
import { drawn, judged, lotsOpen, overseer, regardOf, talk, watered, yardsMonth, yieldOf } from '../src/polity/regard.js';
import { contractable, supplied } from '../src/polity/contracts.js';
import { posts } from '../src/polity/registers.js';
import { crews, protectedSites } from '../src/quarter.js';
import { patrol, patrolPath } from '../src/street-business.js';
import { builtTiles, touchBuilt } from '../src/built.js';
import { you } from '../src/polity/state.js';

const town = (id = 'narbo-118', seed = 11) => startCampaign(id, { seed });
const decree = (w, affair, purpose, budget = 240) => { const d = { id: w.constitution.nextDecree++, caseId: null, affair, proposer: you(w), decidedBy: [], terms: { purpose, place: null, limit: 0, used: 0 }, budget, spent: 0, until: w.day + 360, closed: false, fund: 'public', rebate: 0 }; w.constitution.decrees.push(d); return d; };

test('a town is only as good as the worst of what nobody can do without', () => {
  const w = town(), before = regardOf(w); assert.ok(talk(w).length === 8 && talk(w)[0].value <= talk(w).at(-1).value);
  for (const t of builtTiles(w)) if (['well', 'cistern'].includes(t.building.type)) t.building = null; touchBuilt(w); w.constitution.springs = 0;
  assert.equal(watered(w), 0); assert.ok(regardOf(w) <= before - 10, 'no water weighs more than its share');
});
test('fair dealing: looking for yourself earns more, one bad judgement undoes several', () => {
  const w = town(), j = () => w.constitution.justice; w.constitution.justice = 50;
  judged(w, 1, false); assert.equal(j(), 51); judged(w, 1, true); assert.equal(j(), 56); judged(w, -1, true); assert.equal(j(), 51);
});
test('nobody comes to a bad place, and a bad place empties', () => {
  const w = town('corinth-44'); w.constitution.regard.now = 40; assert.equal(drawn(w), 0); assert.equal(lotsOpen(w), false); w.constitution.regard.now = 90; assert.ok(drawn(w) > 130);
  decree(w, 'lease', 'plots'); assert.equal(lotsOpen(w), true);
  const good = town('corinth-44'), bad = town('corinth-44'); for (const [x, wells] of [[good, true], [bad, false]]) for (let d = 0; d < 720; d += 30) { x.constitution.justice = wells ? 100 : 0; if (!wells) { x.constitution.unrest.stage = Math.max(2, x.constitution.unrest.stage); } advance(x, 30); }
  assert.ok(good.population > bad.population, `${good.population} against ${bad.population}`); assert.ok(bad.constitution.left > good.constitution.left);
  assert.equal(loadWorld(saveWorld(good)).population, good.population);
});
test('what is due comes in through somebody’s hands', () => {
  const w = town('cosa-218'), p = overseer(w, 'market'); assert.ok(p); p.skills.trade = 60; p.traits = ['honest']; const honest = yieldOf(w, 'market'); p.traits = ['greedy']; assert.equal(honest - yieldOf(w, 'market'), 28);
});
test('the yards fill while a decree pays the men, and stop when it is spent', () => {
  const w = town('cosa-218'), d = decree(w, 'works', 'yards', 40); w.timber = w.stone = 0; const chest = w.treasury;
  yardsMonth(w); assert.ok(w.timber > 0 && w.stone > 0); assert.equal(chest - w.treasury, 20); const once = w.timber; yardsMonth(w); yardsMonth(w); assert.equal(w.timber, once * 2); assert.equal(d.spent, 40);
});
test('a contractor brings what the yards lack, and nothing is left behind by looking', () => {
  const w = town('cosa-218'); w.timber = w.stone = 0; const d = decree(w, 'works', 'water', 260);
  assert.ok(contractable(w, { type: 'build', building: 'well' }, d)); assert.equal(supplied(w, 'well', () => w.timber > 0 && w.stone > 0), true); assert.equal(w.timber + w.stone, 0);
});
test('one order posts every night crew: one stands, one walks, and there are two in all', () => {
  const w = town('cosa-218'); decree(w, 'alarm', 'watch', 400); const streets = w.map.tiles.filter(t => t.road), a = streets[0], b = streets.find(t => { const n = patrolPath(w.map, a.id, t.id).length; return n > 4; }); assert.ok(b);
  assert.equal(validateCommand(w, { type: 'civic.patrol', tile: a.id, to: b.id }).ok, false, 'the older order is gone here');
  w.constitution.offices['chief-magistrate'][0].holder = you(w); const r = command(w, { type: 'quarter', duty: 'fire', tile: a.id, to: b.id }); assert.ok(r.ok, r.message);
  assert.deepEqual(patrol(w), patrolPath(w.map, a.id, b.id)); for (const id of patrol(w)) assert.ok(protectedSites(w, 'fire').has(id));
  assert.equal(posts(w).night.filter(p => /lamp patrol/i.test(p.name)).length, 1); assert.equal(crews(w).length, 1);
  assert.equal(command(w, { type: 'quarter', duty: 'fire', tile: a.id, to: b.id }).ok, false, 'one crew walks at a time');
  assert.deepEqual(crews(loadWorld(saveWorld(w))), crews(w));
});
