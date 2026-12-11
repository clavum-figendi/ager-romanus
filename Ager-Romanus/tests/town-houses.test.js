import test from 'node:test';
import assert from 'node:assert/strict';
import * as sim from '../src/sim.js';
import { expandedContent } from '../src/expansion.js';
import { frontierContent } from '../src/frontier-cities.js';
import { bundledContent } from '../src/bundled-content.js';
import { housesOf, houseVotes, followed, followerVotes, LAND_LOT, LAND_PRICE, TIE_YEARS, TIE_PRICE } from '../src/town-houses.js';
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
  assert.equal(before, Math.floor(you.clients / 2) + Math.floor(you.land / 40) + followerVotes(w, you));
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

test('houses that do not stand follow one that does, and bring it their clients at the poll', () => {
  for (const id of ['cosa-218', 'corinth-44', 'lugdunum-43']) {
    const w = town(id), list = housesOf(w), standing = list.filter(h => h.actor), waiting = list.filter(h => !h.actor);
    assert.equal(waiting.length, 3, id);
    for (const h of standing) assert.deepEqual([h.backs, h.bound], [-1, 0], id);
    for (const h of waiting) { assert.ok(standing.some(s => s.id === h.backs), id); assert.equal(followed(w, h).id, h.backs); }
    for (const h of standing) {
      const mine = waiting.filter(f => f.backs === h.id);
      assert.equal(followerVotes(w, h), mine.reduce((n, f) => n + Math.floor(f.clients / 3) + Math.floor(f.land / 80), 0), id);
      const before = houseVotes(w, h.actor); for (const f of mine) f.backs = standing.find(s => s !== h).id;
      assert.equal(houseVotes(w, h.actor), before - followerVotes(w, { id: h.id }) - mine.reduce((n, f) => n + Math.floor(f.clients / 3) + Math.floor(f.land / 80), 0), id);
      for (const f of mine) f.backs = h.id;
    }
  }
});
test('a loan binds a council house to yours for five years, and the vote counts it', () => {
  const w = town('cosa-218'), list = housesOf(w), you = list.find(h => h.actor === w.society.player), target = list.find(h => !h.actor && h.backs !== you.id);
  const command = { type: 'realm.house', act: 'bind', member: -1, house: String(target.id) };
  assert.deepEqual([sim.command(w, { ...command, house: String(you.id) }).ok, sim.command(w, { ...command, house: 'x' }).ok], [false, false], 'only a house that waits can be bound');
  const votes = houseVotes(w, w.society.player), result = sim.command(w, command);
  assert.equal(result.ok, true, result.message);
  assert.equal(target.backs, you.id); assert.equal(target.bound, w.day + TIE_YEARS * 360);
  assert.equal(houseVotes(w, w.society.player), votes + Math.floor(target.clients / 3) + Math.floor(target.land / 80));
  assert.equal(sim.command(w, command).ok, false, 'already bound');
  assert.ok(w.events.some(e => e.title.endsWith('is bound to your house') && e.text.includes(String(TIE_PRICE))));
  sim.advance(w, 360 * 2);
  const later = housesOf(w).find(h => h.id === target.id);
  if (later) assert.equal(later.backs, housesOf(w).find(h => h.actor === w.society.player).id, 'the tie outlasts the yearly reckoning');
  sim.validateWorld?.(w);
});

test('a campaign saved before the houses took sides loads, and each council house is given its place', async () => {
  const { readFileSync } = await import('node:fs');
  const text = readFileSync(new URL('./fixtures/save-1.56-cosa.json', import.meta.url), 'utf8');
  assert.equal(JSON.parse(text).state.settlement.realm.houses.some(h => 'backs' in h), false, 'the fixture is an old save');
  const w = sim.loadWorld(text), list = housesOf(w);
  assert.equal(w.day, 400); assert.equal(sim.validateWorld(w), true);
  for (const h of list) assert.ok(h.actor ? h.backs === -1 : list.some(s => s.actor && s.id === h.backs));
  sim.advance(w, 720); assert.equal(sim.validateWorld(w), true);
  assert.equal(sim.loadWorld(sim.saveWorld(w)).day, w.day, 'and saves again');
  assert.throws(() => sim.loadWorld(text.replace('"day":400', '"day":401')), /checksum|Invalid|state/i);
});
