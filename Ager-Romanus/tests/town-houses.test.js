import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { housesOf, houseVotes, LAND_LOT, LAND_PRICE } from '../src/town-houses.js';
import { TOWNS } from '../src/towns.js';
import { inscriptionsHTML } from '../src/town-glance.js';

const content = expandedContent(frontierContent(bundledContent()));
const RULES = { rules: 'living', contractRevision: 'contracts-v1', chronicleRevision: 'local-v1', populationRevision: 'legal-populations-v1', governanceRevision: 'republican-governance-v1', settlementRevision: 'settlement-v6' };
const town = (scenario, seed = 3) => sim.createWorld(seed, { scenario, content, ...RULES });

test('every town opens with its six leading houses and yours; the first three stand for office', () => {
  for (const scenario of Object.keys(TOWNS)) {
    const w = town(scenario), list = housesOf(w), s = w.society;
    assert.equal(list.length, 7, scenario);
    assert.deepEqual(list.slice(0, 3).map(h => h.actor), ['fabia', 'junius', 'terentia']);
    for (const h of list.slice(0, 3)) assert.equal(s.actors.find(a => a.id === h.actor).name, h.name);
    assert.equal(list.at(-1).actor, s.player);
    assert.ok(list.some(h => h.priest === 'pontifex') && list.some(h => h.priest === 'augur'));
    assert.equal(sim.validateWorld(w), true);
  }
});

test('land, clients and a priesthood bring votes; land can be bought from the family purse', () => {
  const w = town('cosa-218'), you = housesOf(w).at(-1), before = houseVotes(w, w.society.player);
  assert.equal(before, Math.floor(you.clients / 2) + Math.floor(you.land / 40));
  const r = sim.command(w, { type: 'realm.house', act: 'buy', member: -1, house: '' });
  assert.equal(r.ok, true); assert.equal(you.land, 240 + LAND_LOT);
  assert.ok(LAND_PRICE > 0); assert.equal(sim.validateWorld(w), true);
});

test('over generations houses die out, new men rise, the candidate seats stay filled and every work is inscribed', () => {
  const w = town('corinth-44', 5), names = new Set(housesOf(w).map(h => h.name));
  for (let y = 0; y < 40; y++) {
    sim.advance(w, 360);
    for (const d of [...w.decisions]) d.choices.some(c => sim.command(w, { type: 'decide', id: d.id, choice: c.id }).ok);
    if (y % 4 === 0) for (const t of w.map.tiles) if (!t.building && !t.road && t.owner === 'public' && sim.command(w, { type: 'build', building: 'well', tile: t.id }).ok) break;
  }
  const list = housesOf(w);
  assert.equal(sim.validateWorld(w), true);
  assert.ok(list.some(h => !names.has(h.name)), 'some heads have changed');
  assert.equal(list.filter(h => ['fabia', 'junius', 'terentia'].includes(h.actor)).length, 3);
  for (const h of list.filter(h => h.actor && h.actor !== w.society.player)) assert.equal(w.society.actors.find(a => a.id === h.actor).name, h.name);
  const stones = w.settlement.realm.inscriptions;
  assert.ok(stones.length >= 1 && stones.every(x => x.type === 'well' && x.names.length >= 1));
  const stone = inscriptionsHTML(w, sim.getBuildings(w)).replaceAll('\u200b', '');
  assert.match(stone, /PVTEVM FACIVNDVM·COERAV/);
});
